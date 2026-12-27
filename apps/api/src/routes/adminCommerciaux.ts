import express, { Router, Response } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '../utils/prisma'
import type { AuthRequest } from '../middleware/auth'
import { champNom, champTelephone, motDePasseProvisoire } from '../services/auth/comptes'
import { etatAbonnement } from '../services/abonnements/offres'
import { ImportSchema, importerProspects } from '../services/commercial/prospects'
import { MODULES, PARTIE_MAX, estModule, recevoirPartie, supprimerVideo } from '../services/commercial/formation'
import { moisMaroc } from '../services/commercial/commissions'
import { placeDisponible } from '../services/pieces/stockage'
import { detailCommissions } from './commercial'

/** Administration des commerciaux. Monté dans routes/admin.ts, derrière requireRole('ADMIN'). */
const router = Router()

router.get('/commerciaux', async (_req: AuthRequest, res: Response): Promise<void> => {
  const [l, commissions, prospects] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'COMMERCIAL' }, orderBy: { createdAt: 'asc' },
      select: {
        id: true, prenom: true, nom: true, email: true, telephone: true, statut: true, doitChangerMdp: true, formationFaite: true, createdAt: true,
        sessions: { orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true } },
        clientsCommercial: { select: { abonnements: { where: { statut: 'ACTIF' }, orderBy: { dateDebut: 'desc' }, take: 1 } } },
      },
    }),
    prisma.commission.findMany({ select: { commercialId: true, moisAnnee: true, montantCentimes: true, verseeAt: true } }),
    prisma.prospect.groupBy({ by: ['commercialId'], where: { commercialId: { not: null } }, _count: true }),
  ])
  const mois = moisMaroc(new Date())
  const somme = (id: string, f: (c: (typeof commissions)[number]) => boolean) => commissions.filter((c) => c.commercialId === id && f(c)).reduce((s, c) => s + c.montantCentimes, 0)
  res.json(l.map(({ sessions, clientsCommercial, formationFaite, ...c }) => ({
    ...c, derniereConnexion: sessions[0]?.createdAt ?? null,
    formation: { faits: formationFaite.length, total: MODULES.length },
    prospects: prospects.find((p) => p.commercialId === c.id)?._count ?? 0,
    clients: clientsCommercial.length,
    payants: clientsCommercial.filter((u) => u.abonnements[0] && ['PAYE', 'A_RENOUVELER'].includes(etatAbonnement(u.abonnements[0]).etat)).length,
    recompenseMois: somme(c.id, (x) => x.moisAnnee === mois), aVerser: somme(c.id, (x) => !x.verseeAt),
  })))
})

const CommercialSchema = z.object({ prenom: champNom, nom: champNom, email: z.string().trim().toLowerCase().email(), telephone: champTelephone })

router.post('/commerciaux', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = CommercialSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  if (await prisma.user.findUnique({ where: { email: parse.data.email } })) { res.status(409).json({ error: 'Email déjà utilisé' }); return }
  const provisoire = motDePasseProvisoire()
  const u = await prisma.user.create({ data: { ...parse.data, role: 'COMMERCIAL', statut: 'ACTIF', activeAt: new Date(), passwordHash: await bcrypt.hash(provisoire, 12), doitChangerMdp: true } })
  res.status(201).json({ id: u.id, motDePasseProvisoire: provisoire })
})

router.get('/commerciaux/:id/commissions', async (req: AuthRequest, res: Response): Promise<void> => {
  res.json(await detailCommissions(req.params.id))
})

/** Récompense d'un mois remise au commercial. Un paiement client enregistré ensuite dans ce mois restera « à verser ». */
router.post('/commerciaux/:id/verser', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = z.object({ mois: z.string().regex(/^\d{4}-\d{2}$/) }).safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: 'Mois invalide' }); return }
  const r = await prisma.commission.updateMany({ where: { commercialId: req.params.id, moisAnnee: parse.data.mois, verseeAt: null }, data: { verseeAt: new Date() } })
  if (!r.count) { res.status(409).json({ error: 'Rien à verser pour ce mois' }); return }
  res.json({ ok: true })
})

/** Client rattaché à un commercial (ou à aucun) : vaut pour les paiements suivants, les commissions passées ne changent pas. */
router.patch('/comptes/:id/commercial', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = z.object({ commercialId: z.string().max(40).nullable() }).safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: 'Commercial invalide' }); return }
  if (!(await commercialValide(parse.data.commercialId))) { res.status(400).json({ error: 'Commercial invalide' }); return }
  const r = await prisma.user.updateMany({ where: { id: req.params.id, role: { notIn: ['ADMIN', 'COMMERCIAL'] } }, data: { commercialId: parse.data.commercialId } })
  if (!r.count) { res.status(404).json({ error: 'Compte introuvable' }); return }
  res.json({ ok: true })
})

/** Absent ou null : accepté (aucun commercial). */
export const commercialValide = async (id: string | null | undefined) => !id || !!(await prisma.user.findFirst({ where: { id, role: 'COMMERCIAL' }, select: { id: true } }))

router.get('/prospects/stats', async (_req: AuthRequest, res: Response): Promise<void> => {
  const l = await prisma.prospect.groupBy({ by: ['etat'], _count: true })
  res.json({ total: l.reduce((s, e) => s + e._count, 0), parEtat: Object.fromEntries(l.map((e) => [e.etat, e._count])) })
})

router.post('/prospects/import', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = ImportSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: 'Fichier illisible : colonnes Nom, Téléphone et Ville attendues' }); return }
  res.json(await importerProspects(parse.data.prospects))
})

// ─── Vidéos de formation : envoyées par parties (voir PARTIE_MAX) ───
const PartieSchema = z.object({ envoi: z.string().regex(/^[a-z0-9]{8,40}$/), debut: z.coerce.number().int().min(0), fin: z.enum(['0', '1']) })

router.post('/formation/:code/video', express.raw({ type: 'application/octet-stream', limit: PARTIE_MAX + 1024 }), async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = PartieSchema.safeParse(req.query)
  if (!parse.success || !estModule(req.params.code) || !Buffer.isBuffer(req.body)) { res.status(400).json({ error: 'Envoi invalide' }); return }
  if (!(await placeDisponible(req.body.length))) { res.status(507).json({ error: 'Stockage momentanément indisponible' }); return }
  const r = await recevoirPartie(req.params.code, parse.data.envoi, parse.data.debut, req.body, parse.data.fin === '1')
  if (r === 'ok') { res.json({ ok: true }); return }
  if (r === 'desordre') { res.status(409).json({ error: 'Envoi interrompu, recommencez' }); return }
  res.status(r === 'trop-lourd' ? 413 : 415).json({ error: r === 'trop-lourd' ? 'Vidéo trop lourde (200 Mo maximum)' : 'Vidéo au format MP4 attendue' })
})

router.delete('/formation/:code/video', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!estModule(req.params.code)) { res.status(404).json({ error: 'Vidéo introuvable' }); return }
  await supprimerVideo(req.params.code)
  res.json({ ok: true })
})

export default router
