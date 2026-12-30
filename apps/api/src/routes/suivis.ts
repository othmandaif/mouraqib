import { Router, Response } from 'express'
import { z } from 'zod'
import { Prisma, StatutSuivi, TypeSuivi } from '@prisma/client'
import { prisma } from '../utils/prisma'
import { requireAuth, AuthRequest } from '../middleware/auth'
import { verifierAjoutDossier } from '../middleware/subscription'
import { libellesMahakim } from '../services/juridictions/referentiel'
import { creerDossier } from '../services/dossiers/creation'
import { juridictionDe, lireNumero } from '../services/dossiers/liens'
import { ETAPES, STATUTS_FINIS, prochainRappel, statutApresPaiement } from '../services/suivis/etapes'
import { cleServices, demanderLecture, lisible, type ListeServices } from '../services/suivis/lecture'
import { TYPES_POLICE } from '../services/scraper/suivisMahakim'
import { redisConnection, searchQueue } from '../jobs/queues'
import { limiter } from '../middleware/securite'
import { jourMaroc } from '../utils/dateMaroc'

/** Procès-verbaux de la police judiciaire et exécutions contre les assurances, tenus par l'avocat. Partagés par le cabinet. */
const router = Router()

const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => { const d = new Date(`${v}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v }, 'Date invalide')
const passe = jour.refine((v) => v <= jourMaroc(new Date()), 'Date dans le futur')
const texte = (max: number) => z.string().trim().max(max).nullable().optional().transform((v) => (v === '' ? null : v))
const centimes = z.number().int().min(1).max(2_000_000_000)
const Champs = z.object({
  numero: texte(60), service: texte(160), typePolice: z.number().int().min(0).max(TYPES_POLICE.length - 1).nullable().optional(), datePv: passe.nullable().optional(), compagnie: texte(160), numeroInaba: texte(60),
  montantCentimes: centimes.nullable().optional(), courAppel: texte(120), tribunal: texte(120), objet: texte(300),
  rappelJours: z.number().int().min(0).max(180).optional(), clientId: z.string().max(40).nullable().optional(), dossierId: z.string().max(40).nullable().optional(),
})
const Creation = Champs.extend({ type: z.nativeEnum(TypeSuivi), statut: z.nativeEnum(StatutSuivi).optional() })
  .refine((d) => (d.type === 'PV' ? !!d.numero : !!d.compagnie), 'Numéro du procès-verbal ou compagnie manquant')
  .refine((d) => !d.statut || (ETAPES[d.type].includes(d.statut) && d.statut !== 'PV_DOSSIER'), 'Étape invalide')
const Etape = z.object({ statut: z.nativeEnum(StatutSuivi), date: passe, note: texte(500) })
const Paiement = z.object({ montantCentimes: centimes, date: passe, reference: texte(80), note: texte(500) })

const INCLURE = {
  etapes: { orderBy: [{ date: 'desc' }, { createdAt: 'desc' }] },
  client: { select: { id: true, nom: true } }, dossier: { select: { id: true, numeroDossier: true, titreAffaire: true } },
} satisfies Prisma.SuiviInclude
const enDate = (v: string) => new Date(`${v}T00:00:00Z`)
const presenter = ({ lu, ...s }: Prisma.SuiviGetPayload<{ include: typeof INCLURE }>) => ({ ...s,
  // auto : mahakim est lu chaque jour ; trouve : il l'a déjà montré
  auto: lisible(s), trouve: !!lu, fini: STATUTS_FINIS.includes(s.statut), recuCentimes: s.etapes.reduce((t, e) => t + (e.montantCentimes ?? 0), 0) })

const trouver = (req: AuthRequest) => prisma.suivi.findFirst({ where: { id: req.params.id, userId: { in: req.equipe! } }, include: INCLURE })
const rendre = async (res: Response, id: string, statut = 200) => { res.status(statut).json(presenter(await prisma.suivi.findUniqueOrThrow({ where: { id }, include: INCLURE }))) }
/** Client et dossier choisis : ceux du cabinet seulement. */
async function rattachementsValides(req: AuthRequest, d: { clientId?: string | null; dossierId?: string | null }): Promise<boolean> {
  const mien = { userId: { in: req.equipe! } }
  return (!d.clientId || !!(await prisma.client.findFirst({ where: { id: d.clientId, ...mien }, select: { id: true } })))
    && (!d.dossierId || !!(await prisma.dossier.findFirst({ where: { id: d.dossierId, ...mien }, select: { id: true } })))
}

router.get('/', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const type = z.nativeEnum(TypeSuivi).safeParse(req.query.type)
  const dossierId = typeof req.query.dossier === 'string' ? req.query.dossier : undefined
  const l = await prisma.suivi.findMany({
    where: { userId: { in: req.equipe! }, ...(type.success ? { type: type.data } : {}), ...(dossierId ? { dossierId } : {}) },
    include: INCLURE, orderBy: { updatedAt: 'desc' }, take: 500,
  })
  // Ouverts d'abord, le prochain rappel en tête
  res.json(l.map(presenter).sort((a, b) => Number(a.fini) - Number(b.fini) || (a.rappelAt?.getTime() ?? Infinity) - (b.rappelAt?.getTime() ?? Infinity) || 0))
})

// Services de police d'un tribunal, pour choisir le libellé exact de mahakim. Pas encore en mémoire : lecture lancée, le site redemande
router.get('/services', requireAuth, limiter('services-police', 200, 600), async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = z.object({ courAppel: z.string().min(2).max(120), tribunal: z.string().max(120).optional(), type: z.coerce.number().int().min(0).max(TYPES_POLICE.length - 1) }).safeParse(req.query)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  // Libellés du référentiel seulement : chaque demande nouvelle ouvre une page sur mahakim
  const j = libellesMahakim('2101', parse.data.courAppel, parse.data.tribunal || undefined)
  if (!j) { res.status(400).json({ error: 'Juridiction incompatible' }); return }
  const s = { courAppel: j.courAppel, tribunal: j.tribunalPrimaire ?? null, typePolice: parse.data.type }
  const cle = cleServices(s)
  const v = await redisConnection.get(cle)
  if (v) { res.json(JSON.parse(v)); return }
  await redisConnection.set(cle, JSON.stringify({ statut: 'encours' } satisfies ListeServices), 'EX', 180, 'NX')
  await searchQueue.add('services-police', s, { removeOnComplete: true, removeOnFail: true })
  res.json({ statut: 'encours' } satisfies ListeServices)
})

router.post('/:id/verifier', requireAuth, limiter('suivi-verifier', 20, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const s = await trouver(req)
  if (!s) { res.status(404).json({ error: 'Suivi non trouvé' }); return }
  if (STATUTS_FINIS.includes(s.statut) || !(await demanderLecture(s))) { res.status(400).json({ error: 'Informations insuffisantes pour mahakim' }); return }
  res.status(202).json({ ok: true })
})

router.post('/', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = Creation.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const { type, datePv, rappelJours = 15, ...d } = parse.data
  if (!(await rattachementsValides(req, d))) { res.status(404).json({ error: 'Dossier ou client non trouvé' }); return }
  const statut = d.statut ?? ETAPES[type][0]
  const origine = d.dossierId && !d.clientId ? await prisma.dossier.findUnique({ where: { id: d.dossierId }, select: { clientId: true } }) : null
  const s = await prisma.suivi.create({
    data: {
      ...d, type, statut, rappelJours, datePv: datePv ? enDate(datePv) : null, clientId: d.clientId ?? origine?.clientId ?? null, userId: req.userId!,
      rappelAt: STATUTS_FINIS.includes(statut) ? null : prochainRappel(rappelJours), etapes: { create: { statut, date: enDate(jourMaroc(new Date())) } },
    },
  })
  if (!STATUTS_FINIS.includes(statut)) await demanderLecture(s)
  await rendre(res, s.id, 201)
})

router.patch('/:id', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = Champs.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const s = await trouver(req)
  if (!s) { res.status(404).json({ error: 'Suivi non trouvé' }); return }
  const { datePv, ...d } = parse.data
  if (!(await rattachementsValides(req, d))) { res.status(404).json({ error: 'Dossier ou client non trouvé' }); return }
  if ((s.type === 'PV' && d.numero === null) || (s.type === 'ASSURANCE' && d.compagnie === null)) { res.status(400).json({ error: 'Champ obligatoire vide' }); return }
  // Autre numéro, tribunal ou service : ce que mahakim montrait ne concerne plus ce suivi
  const autre = (['numero', 'courAppel', 'tribunal', 'service', 'typePolice'] as const).some((k) => d[k] !== undefined && d[k] !== s[k])
  const maj = await prisma.suivi.update({
    where: { id: s.id },
    data: {
      ...d, ...(autre ? { luAt: null, lu: Prisma.DbNull } : {}), ...(datePv !== undefined ? { datePv: datePv ? enDate(datePv) : null } : {}),
      ...(d.rappelJours !== undefined && !STATUTS_FINIS.includes(s.statut) ? { rappelAt: prochainRappel(d.rappelJours) } : {}),
    },
  })
  if (autre && !STATUTS_FINIS.includes(maj.statut)) await demanderLecture(maj)
  await rendre(res, s.id)
})

// Nouvelle étape, ou « rien de neuf » (même étape, avec une note) : dans les deux cas le rappel repart de zéro
router.post('/:id/etapes', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = Etape.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const s = await trouver(req)
  if (!s) { res.status(404).json({ error: 'Suivi non trouvé' }); return }
  const { statut, date, note } = parse.data
  // « Dossier ouvert » demande son numéro : POST /:id/dossier
  if (!ETAPES[s.type].includes(statut) || (statut === 'PV_DOSSIER' && !s.dossierId)) { res.status(400).json({ error: 'Étape invalide' }); return }
  await prisma.$transaction([
    prisma.etapeSuivi.create({ data: { suiviId: s.id, statut, date: enDate(date), note } }),
    prisma.suivi.update({ where: { id: s.id }, data: { statut, rappelAt: STATUTS_FINIS.includes(statut) ? null : prochainRappel(s.rappelJours) } }),
  ])
  await rendre(res, s.id)
})

router.post('/:id/paiements', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = Paiement.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const s = await trouver(req)
  if (!s || s.type !== 'ASSURANCE') { res.status(404).json({ error: 'Suivi non trouvé' }); return }
  const { date, ...p } = parse.data
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Suivi" WHERE id = ${s.id} FOR UPDATE` // deux paiements au même instant : le total reste juste
    const recu = (await tx.etapeSuivi.aggregate({ where: { suiviId: s.id }, _sum: { montantCentimes: true } }))._sum.montantCentimes ?? 0
    const statut = statutApresPaiement(s.statut, s.montantCentimes, recu + p.montantCentimes)
    await tx.etapeSuivi.create({ data: { suiviId: s.id, statut, date: enDate(date), ...p } })
    await tx.suivi.update({ where: { id: s.id }, data: { statut, rappelAt: STATUTS_FINIS.includes(statut) ? null : prochainRappel(s.rappelJours) } })
  })
  await rendre(res, s.id, 201)
})

// Étape ou paiement saisi par erreur : retiré, et l'étape précédente redevient l'étape actuelle
router.delete('/:id/etapes/:etapeId', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const s = await trouver(req)
  if (!s || !s.etapes.some((e) => e.id === req.params.etapeId)) { res.status(404).json({ error: 'Étape non trouvée' }); return }
  const reste = s.etapes.filter((e) => e.id !== req.params.etapeId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  if (!reste.length) { res.status(400).json({ error: 'Dernière étape' }); return }
  const statut = reste[0].statut
  await prisma.$transaction([
    prisma.etapeSuivi.delete({ where: { id: req.params.etapeId } }),
    prisma.suivi.update({ where: { id: s.id }, data: { statut, rappelAt: STATUTS_FINIS.includes(statut) ? null : s.rappelAt ?? prochainRappel(s.rappelJours) } }),
  ])
  await rendre(res, s.id)
})

// PV : le tribunal a ouvert un dossier. Son numéro suffit : il est ajouté au suivi mahakim et relié au procès-verbal
const Ouverture = z.object({ numero: z.string().trim().min(5).max(40), courAppel: z.string().trim().max(120).optional(), tribunalPrimaire: z.string().trim().max(120).optional() })
router.post('/:id/dossier', requireAuth, verifierAjoutDossier, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = Ouverture.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const s = await trouver(req)
  if (!s || s.type !== 'PV') { res.status(404).json({ error: 'Suivi non trouvé' }); return }
  const n = lireNumero(parse.data.numero)
  if (!n) { res.status(400).json({ error: 'Numéro invalide' }); return }
  const j = parse.data.courAppel ? { courAppel: parse.data.courAppel, tribunalPrimaire: parse.data.tribunalPrimaire } : juridictionDe(n.codeRole, s.tribunal ?? s.courAppel ?? '')
  if (!j) { res.status(422).json({ error: 'Tribunal à choisir', code: 'JURIDICTION' }); return }
  const r = await creerDossier(req, { ...n, courAppel: j.courAppel, tribunalPrimaire: j.tribunalPrimaire, saisieManuelle: true, clientId: s.clientId ?? undefined })
  const dossierId: string | undefined = r.statut < 300 ? r.corps.id : r.corps.dossierId
  if (!dossierId) { res.status(r.statut).json(r.corps); return }
  await prisma.$transaction([
    prisma.etapeSuivi.create({ data: { suiviId: s.id, statut: 'PV_DOSSIER', date: enDate(jourMaroc(new Date())), note: `${n.anneeDossier}/${n.codeRole}/${n.numeroDossier}` } }),
    prisma.suivi.update({ where: { id: s.id }, data: { statut: 'PV_DOSSIER', dossierId, rappelAt: null } }),
  ])
  await rendre(res, s.id, 201)
})

router.delete('/:id', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const r = await prisma.suivi.deleteMany({ where: { id: req.params.id, userId: { in: req.equipe! } } })
  if (!r.count) { res.status(404).json({ error: 'Suivi non trouvé' }); return }
  res.json({ ok: true })
})

export default router
