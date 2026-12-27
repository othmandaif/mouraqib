import { Router, Response } from 'express'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../utils/prisma'
import { requireAuth, requireRole, AuthRequest } from '../middleware/auth'
import { limiter } from '../middleware/securite'
import { finDeDelai, jourMaroc } from '../utils/dateMaroc'
import { codeDe } from '../services/abonnements/parrainage'
import { etatAbonnement, prixDe } from '../services/abonnements/offres'
import { ETATS_FINIS, VUES, filtreVue } from '../services/commercial/prospects'
import { TAUX_PREMIERE_ANNEE, TAUX_RENOUVELLEMENT, moisMaroc } from '../services/commercial/commissions'
import { MODULES, cheminVideo, estModule, versionVideo } from '../services/commercial/formation'

/**
 * Espace du commercial (indépendant, extérieur à l'équipe). Il ne voit que : les avocats à démarcher, ses propres clients
 * (nom, téléphone, abonnement) et ses commissions. Jamais les dossiers ni les données des clients des avocats.
 */
const router = Router()
router.use(requireAuth)

// ─── Formation : aussi ouverte à l'administrateur, qui dépose les vidéos ───
router.get('/formation', requireRole('COMMERCIAL', 'ADMIN'), async (req: AuthRequest, res: Response): Promise<void> => {
  const [u, versions] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: req.userId! }, select: { formationFaite: true } }),
    Promise.all(MODULES.map(versionVideo)),
  ])
  res.json(MODULES.map((code, i) => ({ code, video: versions[i], fait: u.formationFaite.includes(code) })))
})

router.get('/formation/:code/video', requireRole('COMMERCIAL', 'ADMIN'), async (req: AuthRequest, res: Response): Promise<void> => {
  if (!estModule(req.params.code) || !(await versionVideo(req.params.code))) { res.status(404).json({ error: 'Vidéo introuvable' }); return }
  // sendFile répond aux demandes partielles (Range) : avance rapide, lecture sur iPhone
  res.sendFile(cheminVideo(req.params.code), { headers: { 'Content-Type': 'video/mp4', 'Cache-Control': 'private, max-age=86400' }, dotfiles: 'allow' })
})

router.use(requireRole('COMMERCIAL'))

router.put('/formation/:code', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = z.object({ fait: z.boolean() }).safeParse(req.body)
  if (!parse.success || !estModule(req.params.code)) { res.status(400).json({ error: 'Module inconnu' }); return }
  const code = req.params.code
  const { formationFaite } = await prisma.user.findUniqueOrThrow({ where: { id: req.userId! }, select: { formationFaite: true } })
  const reste = formationFaite.filter((c) => c !== code)
  await prisma.user.update({ where: { id: req.userId! }, data: { formationFaite: parse.data.fait ? [...reste, code] : reste } })
  res.json({ ok: true })
})

const finAujourdhui = () => finDeDelai(new Date(), 0)
const totalCentimes = (l: { montantCentimes: number }[]) => l.reduce((s, c) => s + c.montantCentimes, 0)

/** Accueil : récompense du mois, chiffres, avocats par état, contacts des 14 derniers jours, lien personnel. */
router.get('/accueil', async (req: AuthRequest, res: Response): Promise<void> => {
  const moi = req.userId!
  const maintenant = new Date()
  const mois = moisMaroc(maintenant)
  const aujourdhui = jourMaroc(maintenant)
  // Fenêtre large, puis tri par jour marocain
  const depuis = new Date(Math.min(maintenant.getTime() - 15 * 86_400_000, Date.parse(`${mois}-01T00:00:00Z`) - 86_400_000))
  const [parEtat, rappels, suivis, clients, commissions, code] = await Promise.all([
    prisma.prospect.groupBy({ by: ['etat'], where: { commercialId: moi }, _count: true }),
    prisma.prospect.count({ where: filtreVue('rappels', moi, finAujourdhui()) }),
    prisma.suiviProspect.findMany({ where: { commercialId: moi, etat: { not: 'A_APPELER' }, createdAt: { gte: depuis } }, select: { prospectId: true, createdAt: true } }),
    prisma.user.findMany({ where: { commercialId: moi }, select: { statut: true, abonnements: { where: { statut: 'ACTIF' }, orderBy: { dateDebut: 'desc' }, take: 1 } } }),
    prisma.commission.findMany({ where: { commercialId: moi }, select: { moisAnnee: true, montantCentimes: true, verseeAt: true } }),
    codeDe(moi),
  ])
  // Un avocat rappelé trois fois dans la journée compte pour un contact ce jour-là
  const contactes = (garder: (jour: string) => boolean) => new Set(suivis.filter((s) => garder(jourMaroc(s.createdAt))).map((s) => s.prospectId)).size
  const etats = clients.filter((c) => c.statut === 'ACTIF' && c.abonnements[0]).map((c) => etatAbonnement(c.abonnements[0]).etat)
  res.json({
    mois,
    recompense: totalCentimes(commissions.filter((c) => c.moisAnnee === mois)),
    aRecevoir: totalCentimes(commissions.filter((c) => !c.verseeAt)),
    totalGagne: totalCentimes(commissions),
    taux: { premiereAnnee: TAUX_PREMIERE_ANNEE, renouvellement: TAUX_RENOUVELLEMENT },
    lien: `${process.env.WEB_URL ?? ''}/register?parrain=${code}`,
    rappels,
    contacts: { aujourdhui: contactes((j) => j === aujourdhui), mois: contactes((j) => j.startsWith(mois)) },
    parJour: Array.from({ length: 14 }, (_, i) => jourMaroc(new Date(maintenant.getTime() - (13 - i) * 86_400_000))).map((jour) => ({ jour, n: contactes((j) => j === jour) })),
    parEtat: Object.fromEntries(parEtat.map((e) => [e.etat, e._count])),
    clients: {
      total: clients.length,
      enAttente: clients.filter((c) => c.statut === 'EN_ATTENTE').length,
      payants: etats.filter((e) => e === 'PAYE' || e === 'A_RENOUVELER').length,
      aRelancer: etats.filter((e) => ['ATTENTE_PAIEMENT', 'A_RENOUVELER', 'GRACE', 'EXPIRE', 'BLOQUE'].includes(e)).length,
    },
  })
})

// ─── Annuaire des avocats à contacter ───

const CHAMPS = { id: true, nom: true, telephone: true, telephone2: true, mobile: true, ville: true, priorite: true, etat: true, contacteAt: true, rappelAt: true, commercialId: true, compteId: true } as const
const ETATS_CHOISIS = ['A_APPELER', 'CONTACTE', 'SANS_REPONSE', 'A_RAPPELER', 'INTERESSE', 'RENDEZ_VOUS', 'CLIENT', 'REFUSE', 'NUMERO_FAUX'] as const
const TAILLE = 25

const ListeSchema = z.object({
  vue: z.enum(VUES).default('a_contacter'), page: z.coerce.number().int().min(1).max(10_000).default(1),
  q: z.string().trim().max(80).optional(), ville: z.string().max(80).optional(), etat: z.enum(ETATS_CHOISIS).optional(),
})

// Débit limité : la liste se consulte page par page, elle ne s'aspire pas (numéros personnels, loi 09-08)
router.get('/prospects', limiter('prospects', 400, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = ListeSchema.safeParse(req.query)
  if (!parse.success) { res.status(400).json({ error: 'Recherche invalide' }); return }
  const { vue, page, q, ville, etat } = parse.data
  const chiffres = q?.replace(/\D/g, '').replace(/^(00212|212|0)/, '') ?? ''
  const where: Prisma.ProspectWhereInput = {
    AND: [
      filtreVue(vue, req.userId!, finAujourdhui()),
      ville ? { ville } : {},
      etat ? { etat } : {},
      q ? { OR: [{ nom: { contains: q, mode: 'insensitive' } }, ...(chiffres.length >= 4 ? [{ telephone: { contains: chiffres } }, { telephone2: { contains: chiffres } }] : [])] } : {},
    ],
  }
  const [total, prospects] = await Promise.all([
    prisma.prospect.count({ where }),
    prisma.prospect.findMany({
      where, skip: (page - 1) * TAILLE, take: TAILLE,
      select: { ...CHAMPS, suivis: { where: { note: { not: null }, commercialId: req.userId! }, orderBy: { createdAt: 'desc' }, take: 1, select: { note: true } } },
      orderBy: vue === 'rappels' ? [{ rappelAt: 'asc' }, { id: 'asc' }] : vue === 'miens' ? [{ contacteAt: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }] : [{ priorite: 'asc' }, { nom: 'asc' }, { id: 'asc' }],
    }),
  ])
  res.json({ total, page, taille: TAILLE, prospects: prospects.map(({ suivis, commercialId, compteId, ...p }) => ({ ...p, pris: !!commercialId, compteOuvert: !!compteId, note: suivis[0]?.note ?? null })) })
})

router.get('/villes', async (req: AuthRequest, res: Response): Promise<void> => {
  const l = await prisma.prospect.groupBy({ by: ['ville'], where: { OR: [{ commercialId: null }, { commercialId: req.userId! }] }, _count: true, orderBy: { _count: { ville: 'desc' } } })
  res.json(l.map((v) => ({ ville: v.ville, n: v._count })))
})

const aMoiOuLibre = (req: AuthRequest) => ({ id: req.params.id, OR: [{ commercialId: null }, { commercialId: req.userId! }] })

router.get('/prospects/:id/suivi', limiter('prospects', 400, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const p = await prisma.prospect.findFirst({
    where: aMoiOuLibre(req),
    select: { suivis: { orderBy: { createdAt: 'desc' }, take: 50, select: { id: true, etat: true, note: true, createdAt: true, commercialId: true } } },
  })
  if (!p) { res.status(404).json({ error: 'Avocat introuvable' }); return }
  res.json(p.suivis.map(({ commercialId, ...s }) => ({ ...s, moi: commercialId === req.userId })))
})

const SuiviSchema = z.object({
  etat: z.enum(ETATS_CHOISIS),
  note: z.string().trim().max(1000).optional(),
  rappelAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v).nullable().optional(),
})

/** Changer l'état : le premier commercial qui agit prend l'avocat en charge ; revenir à « à appeler » le libère. */
router.patch('/prospects/:id', limiter('prospects-suivi', 600, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = SuiviSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const { etat, note, rappelAt } = parse.data
  const libere = etat === 'A_APPELER'
  const ok = await prisma.$transaction(async (tx) => {
    // Condition dans l'écriture : si deux commerciaux cliquent en même temps, un seul l'obtient
    const r = await tx.prospect.updateMany({
      where: { ...aMoiOuLibre(req), ...(etat === 'CLIENT' ? {} : { compteId: null }) },
      data: {
        etat, commercialId: libere ? null : req.userId!, ...(libere ? {} : { contacteAt: new Date() }),
        ...(libere || ETATS_FINIS.includes(etat) ? { rappelAt: null } : rappelAt !== undefined ? { rappelAt: rappelAt ? new Date(`${rappelAt}T09:00:00Z`) : null } : {}),
      },
    })
    if (!r.count) return false
    await tx.suiviProspect.create({ data: { prospectId: req.params.id, commercialId: req.userId!, etat, note: note || null } })
    return true
  })
  if (!ok) { res.status(409).json({ error: 'Cet avocat est déjà suivi' }); return }
  res.json({ ok: true })
})

// ─── Mes clients et ma récompense ───

router.get('/clients', async (req: AuthRequest, res: Response): Promise<void> => {
  const [clients, commissions] = await Promise.all([
    prisma.user.findMany({
      where: { commercialId: req.userId! }, orderBy: { createdAt: 'desc' }, take: 1000,
      select: { id: true, prenom: true, nom: true, telephone: true, statut: true, demande: true, createdAt: true, activeAt: true, abonnements: { where: { statut: 'ACTIF' }, orderBy: { dateDebut: 'desc' }, take: 1 } },
    }),
    prisma.commission.groupBy({ by: ['clientId'], where: { commercialId: req.userId! }, _sum: { montantCentimes: true } }),
  ])
  const gagne = new Map(commissions.map((c) => [c.clientId, c._sum.montantCentimes ?? 0]))
  res.json(clients.map(({ abonnements: [a], demande, ...c }) => ({
    ...c, ville: (demande as { ville?: string } | null)?.ville ?? null, offreVoulue: (demande as { offre?: string } | null)?.offre ?? null,
    abonnement: a ? { plan: a.plan, prix: prixDe(a), ...etatAbonnement(a) } : null, // jamais la note interne
    gagne: gagne.get(c.id) ?? 0,
  })))
})

/** Récompense mois par mois, avec le détail des paiements des clients. */
router.get('/recompense', async (req: AuthRequest, res: Response): Promise<void> => {
  res.json({ mois: moisMaroc(new Date()), ...(await detailCommissions(req.userId!)) })
})

export async function detailCommissions(commercialId: string) {
  const l = await prisma.commission.findMany({ where: { commercialId }, orderBy: { createdAt: 'desc' } })
  const noms = new Map((await prisma.user.findMany({ where: { id: { in: [...new Set(l.map((c) => c.clientId))] } }, select: { id: true, prenom: true, nom: true } })).map((u) => [u.id, `${u.prenom} ${u.nom}`]))
  const parMois = new Map<string, typeof l>()
  for (const c of l) parMois.set(c.moisAnnee, [...(parMois.get(c.moisAnnee) ?? []), c])
  return {
    parMois: [...parMois].sort(([a], [b]) => b.localeCompare(a)).map(([mois, lignes]) => ({
      mois, total: totalCentimes(lignes), reste: totalCentimes(lignes.filter((c) => !c.verseeAt)),
      lignes: lignes.map((c) => ({ id: c.id, client: noms.get(c.clientId) ?? null, plan: c.plan, base: c.baseCentimes, montant: c.montantCentimes, date: c.createdAt, verseeAt: c.verseeAt })),
    })),
  }
}

export default router
