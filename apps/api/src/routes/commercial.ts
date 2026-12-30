import { Router, Response } from 'express'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../utils/prisma'
import { requireAuth, requireRole, AuthRequest } from '../middleware/auth'
import { limiter } from '../middleware/securite'
import { finDeDelai, jourMaroc } from '../utils/dateMaroc'
import { etatAbonnement, prixDe } from '../services/abonnements/offres'
import { ETATS_FINIS, VUES, filtreVue } from '../services/commercial/prospects'
import { TAUX_PREMIERE_ANNEE, TAUX_RENOUVELLEMENT, moisMaroc } from '../services/commercial/commissions'
import { CoordonneesSchema, facturesDe, pdfFacture } from '../services/commercial/factures'
import { cheminVideo, estModule, estVideo, versionVideo, videosEnLigne } from '../services/commercial/formation'

/**
 * Espace du commercial (indépendant, extérieur à l'équipe). Il ne voit que : la liste commune des avocats à démarcher, ses propres
 * clients (nom, téléphone, abonnement) et ses factures de commission. Jamais les dossiers ni les données des clients des avocats.
 */
const router = Router()
router.use(requireAuth)

// ─── Formation : aussi ouverte à l'administrateur, qui dépose les vidéos ───
router.get('/formation', requireRole('COMMERCIAL', 'ADMIN'), async (req: AuthRequest, res: Response): Promise<void> => {
  const [u, videos] = await Promise.all([prisma.user.findUniqueOrThrow({ where: { id: req.userId! }, select: { formationFaite: true } }), videosEnLigne()])
  res.json({ faits: u.formationFaite, videos })
})

router.get('/formation/:video/video', requireRole('COMMERCIAL', 'ADMIN'), async (req: AuthRequest, res: Response): Promise<void> => {
  const { video } = req.params
  if (!estVideo(video) || !(await versionVideo(video))) { res.status(404).json({ error: 'Vidéo introuvable' }); return }
  // sendFile répond aux demandes partielles (Range) : avance rapide, lecture sur iPhone
  res.sendFile(cheminVideo(video), { headers: { 'Content-Type': 'video/mp4', 'Cache-Control': 'private, max-age=86400' }, dotfiles: 'allow' })
})

router.use(requireRole('COMMERCIAL'))

router.put('/formation/:code', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = z.object({ fait: z.boolean() }).safeParse(req.body)
  if (!parse.success || !estModule(req.params.code)) { res.status(400).json({ error: 'Module inconnu' }); return }
  const code = req.params.code
  const { formationFaite } = await prisma.user.findUniqueOrThrow({ where: { id: req.userId! }, select: { formationFaite: true } })
  const reste = formationFaite.filter((c) => c !== code)
  await prisma.user.update({ where: { id: req.userId! }, data: { formationFaite: parse.data.fait ? [...reste, code].slice(-300) : reste } })
  res.json({ ok: true })
})

const finAujourdhui = () => finDeDelai(new Date(), 0)
/** Clients validés, et demandes en attente où l'avocat a nommé ce commercial (l'administrateur n'a pas encore validé). */
const mesClients = (moi: string): Prisma.UserWhereInput => ({ OR: [{ commercialId: moi }, { commercialId: null, statut: 'EN_ATTENTE', demande: { path: ['commercialId'], equals: moi } }] })
const totalCentimes = (l: { montantCentimes: number }[]) => l.reduce((s, c) => s + c.montantCentimes, 0)

/** Tableau de bord : commission du mois, chiffres, avocats par état, contacts des 14 derniers jours, rappels du jour. */
router.get('/accueil', async (req: AuthRequest, res: Response): Promise<void> => {
  const moi = req.userId!
  const maintenant = new Date()
  const mois = moisMaroc(maintenant)
  const aujourdhui = jourMaroc(maintenant)
  // Fenêtre large, puis tri par jour marocain
  const depuis = new Date(Math.min(maintenant.getTime() - 15 * 86_400_000, Date.parse(`${mois}-01T00:00:00Z`) - 86_400_000))
  const [parEtat, rappels, aRappeler, libres, suivis, clients, commissions] = await Promise.all([
    prisma.prospect.groupBy({ by: ['etat'], where: { commercialId: moi }, _count: true }),
    prisma.prospect.count({ where: filtreVue('rappels', moi, finAujourdhui()) }),
    prisma.prospect.findMany({ where: filtreVue('rappels', moi, finAujourdhui()), orderBy: [{ rappelAt: 'asc' }, { id: 'asc' }], take: 6, select: { id: true, nom: true, ville: true, telephone: true, etat: true, rappelAt: true } }),
    prisma.prospect.count({ where: filtreVue('a_contacter', moi, finAujourdhui()) }),
    prisma.suiviProspect.findMany({ where: { commercialId: moi, etat: { not: 'A_APPELER' }, createdAt: { gte: depuis } }, select: { prospectId: true, createdAt: true } }),
    prisma.user.findMany({ where: mesClients(moi), select: { statut: true, abonnements: { where: { statut: 'ACTIF' }, orderBy: { dateDebut: 'desc' }, take: 1 } } }),
    prisma.commission.findMany({ where: { commercialId: moi }, select: { moisAnnee: true, montantCentimes: true, verseeAt: true } }),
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
    rappels, aRappeler, libres,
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

// ─── Liste commune des avocats ───

const CHAMPS = { id: true, nom: true, telephone: true, telephone2: true, mobile: true, ville: true, priorite: true, etat: true, contacteAt: true, rappelAt: true, commercialId: true, compteId: true, commercial: { select: { prenom: true, nom: true } } } as const
const ETATS_CHOISIS = ['A_APPELER', 'CONTACTE', 'SANS_REPONSE', 'A_RAPPELER', 'INTERESSE', 'RENDEZ_VOUS', 'INSCRIT', 'CLIENT', 'REFUSE', 'NUMERO_FAUX'] as const
const TAILLE = 25

const ListeSchema = z.object({
  vue: z.enum(VUES).default('tous'), page: z.coerce.number().int().min(1).max(10_000).default(1),
  q: z.string().trim().max(80).optional(), ville: z.string().max(80).optional(), etat: z.enum(ETATS_CHOISIS).optional(), commercial: z.string().max(40).optional(),
})

type Ligne = Prisma.ProspectGetPayload<{ select: typeof CHAMPS }>
/** `modifiable` : libre ou suivi par moi. `responsable` : le commercial qui suit cet avocat, visible par tous. */
const formater = ({ commercialId, compteId, commercial, ...p }: Ligne, moi: string) => ({
  ...p, compteOuvert: !!compteId, modifiable: !commercialId || commercialId === moi,
  responsable: commercialId && commercial ? { id: commercialId, nom: `${commercial.prenom} ${commercial.nom}`, moi: commercialId === moi } : null,
})

// Débit limité : la liste se consulte page par page, elle ne s'aspire pas (numéros personnels, loi 09-08)
router.get('/prospects', limiter('prospects', 900, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = ListeSchema.safeParse(req.query)
  if (!parse.success) { res.status(400).json({ error: 'Recherche invalide' }); return }
  const { vue, page, q, ville, etat, commercial } = parse.data
  const moi = req.userId!
  const chiffres = q?.replace(/\D/g, '').replace(/^(00212|212|0)/, '') ?? ''
  const where: Prisma.ProspectWhereInput = {
    AND: [
      filtreVue(vue, moi, finAujourdhui()),
      ville ? { ville } : {},
      etat ? { etat } : {},
      commercial ? { commercialId: commercial } : {},
      q ? { OR: [{ nom: { contains: q, mode: 'insensitive' } }, ...(chiffres.length >= 4 ? [{ telephone: { contains: chiffres } }, { telephone2: { contains: chiffres } }] : [])] } : {},
    ],
  }
  const [total, prospects] = await Promise.all([
    prisma.prospect.count({ where }),
    prisma.prospect.findMany({
      where, skip: (page - 1) * TAILLE, take: TAILLE,
      select: { ...CHAMPS, suivis: { where: { note: { not: null }, commercialId: moi }, orderBy: { createdAt: 'desc' }, take: 1, select: { note: true } } },
      orderBy: vue === 'rappels' ? [{ rappelAt: 'asc' }, { id: 'asc' }] : vue === 'miens' || etat || commercial ? [{ contacteAt: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }] : [{ priorite: 'asc' }, { nom: 'asc' }, { id: 'asc' }],
    }),
  ])
  res.json({ total, page, taille: TAILLE, prospects: prospects.map(({ suivis, ...p }) => ({ ...formater(p, moi), note: suivis[0]?.note ?? null })) })
})

/** Filtres de la liste : villes, commerciaux de l'équipe, nombre d'avocats par vue. */
router.get('/filtres', async (req: AuthRequest, res: Response): Promise<void> => {
  const moi = req.userId!
  const [villes, equipe, comptes] = await Promise.all([
    prisma.prospect.groupBy({ by: ['ville'], _count: true, orderBy: { _count: { ville: 'desc' } } }),
    prisma.user.findMany({ where: { role: 'COMMERCIAL', prospects: { some: {} } }, select: { id: true, prenom: true, nom: true }, orderBy: { prenom: 'asc' } }),
    Promise.all(VUES.map((v) => prisma.prospect.count({ where: filtreVue(v, moi, finAujourdhui()) }))),
  ])
  res.json({ villes: villes.map((v) => ({ ville: v.ville, n: v._count })), equipe: equipe.map((c) => ({ id: c.id, nom: `${c.prenom} ${c.nom}`, moi: c.id === moi })), vues: Object.fromEntries(VUES.map((v, i) => [v, comptes[i]])) })
})

const PAR_COLONNE = 40
/** Pipeline : mes avocats, une colonne par étape (les plus récents d'abord). */
router.get('/pipeline', limiter('prospects', 900, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const moi = req.userId!
  const etats = ETATS_CHOISIS.filter((e) => !['A_APPELER', 'NUMERO_FAUX'].includes(e))
  res.json(await Promise.all(etats.map(async (etat) => {
    const where = { commercialId: moi, etat }
    const [total, l] = await Promise.all([prisma.prospect.count({ where }), prisma.prospect.findMany({ where, select: CHAMPS, take: PAR_COLONNE, orderBy: [{ contacteAt: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }] })])
    return { etat, total, prospects: l.map((p) => formater(p, moi)) }
  })))
})

/** Fiche : état, responsable et historique, visibles par tous. Une note n'est montrée qu'à celui qui l'a écrite. */
router.get('/prospects/:id', limiter('prospects', 900, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const moi = req.userId!
  const p = await prisma.prospect.findUnique({
    where: { id: req.params.id },
    select: { ...CHAMPS, suivis: { orderBy: { createdAt: 'desc' }, take: 50, select: { id: true, etat: true, note: true, createdAt: true, commercialId: true, commercial: { select: { prenom: true, nom: true } } } } },
  })
  if (!p) { res.status(404).json({ error: 'Avocat introuvable' }); return }
  const { suivis, ...reste } = p
  res.json({ ...formater(reste, moi), suivis: suivis.map(({ commercialId, commercial, note, ...s }) => ({ ...s, note: commercialId === moi ? note : null, auteur: commercial ? `${commercial.prenom} ${commercial.nom}` : null, moi: commercialId === moi })) })
})

const SuiviSchema = z.object({
  etat: z.enum(ETATS_CHOISIS),
  note: z.string().trim().max(1000).optional(),
  rappelAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v).nullable().optional(),
})

/**
 * Changer l'état : le premier commercial qui agit prend l'avocat en charge et lui seul peut ensuite le modifier ; revenir à
 * « à contacter » le libère. « Client » est automatique (premier paiement) ; un avocat inscrit garde son état, notes et rappels restent possibles.
 */
router.patch('/prospects/:id', limiter('prospects-suivi', 600, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = SuiviSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const { etat, note, rappelAt } = parse.data
  const moi = req.userId!
  const libere = etat === 'A_APPELER'
  const ok = await prisma.$transaction(async (tx) => {
    // Conditions dans l'écriture : si deux commerciaux cliquent en même temps, un seul l'obtient
    const r = await tx.prospect.updateMany({
      where: { id: req.params.id, AND: [{ OR: [{ commercialId: null }, { commercialId: moi }] }, { OR: [...(etat === 'CLIENT' ? [] : [{ compteId: null }]), { etat, commercialId: moi }] }] },
      data: {
        etat, commercialId: libere ? null : moi, ...(libere ? {} : { contacteAt: new Date() }),
        ...(libere || ETATS_FINIS.includes(etat) ? { rappelAt: null } : rappelAt !== undefined ? { rappelAt: rappelAt ? new Date(`${rappelAt}T09:00:00Z`) : null } : {}),
      },
    })
    if (!r.count) return false
    await tx.suiviProspect.create({ data: { prospectId: req.params.id, commercialId: moi, etat, note: note || null } })
    return true
  })
  if (!ok) { res.status(409).json({ error: 'Cet avocat est déjà suivi' }); return }
  res.json({ ok: true })
})

// ─── Mes clients et mes factures ───

router.get('/clients', async (req: AuthRequest, res: Response): Promise<void> => {
  const [clients, commissions] = await Promise.all([
    prisma.user.findMany({
      where: mesClients(req.userId!), orderBy: { createdAt: 'desc' }, take: 1000,
      select: { id: true, prenom: true, nom: true, telephone: true, statut: true, demande: true, createdAt: true, activeAt: true, commercialId: true, abonnements: { where: { statut: 'ACTIF' }, orderBy: { dateDebut: 'desc' }, take: 1 } },
    }),
    prisma.commission.groupBy({ by: ['clientId'], where: { commercialId: req.userId! }, _sum: { montantCentimes: true } }),
  ])
  const gagne = new Map(commissions.map((c) => [c.clientId, c._sum.montantCentimes ?? 0]))
  res.json(clients.map(({ abonnements: [a], demande, commercialId, ...c }) => ({
    ...c, valide: !!commercialId, ville: (demande as { ville?: string } | null)?.ville ?? null, offreVoulue: (demande as { offre?: string } | null)?.offre ?? null,
    abonnement: a ? { plan: a.plan, prix: prixDe(a), ...etatAbonnement(a) } : null, // jamais la note interne
    gagne: gagne.get(c.id) ?? 0,
  })))
})

router.get('/factures', async (req: AuthRequest, res: Response): Promise<void> => {
  const [factures, u] = await Promise.all([facturesDe(req.userId!), prisma.user.findUniqueOrThrow({ where: { id: req.userId! }, select: { coordonneesFacture: true } })])
  res.json({ factures, coordonnees: u.coordonneesFacture ?? null, taux: { premiereAnnee: TAUX_PREMIERE_ANNEE, renouvellement: TAUX_RENOUVELLEMENT } })
})

router.get('/factures/:ref/pdf', limiter('commission-pdf', 60, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  await envoyerFacture(res, req.userId!, req.params.ref)
})

router.put('/coordonnees', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = CoordonneesSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: 'Coordonnées invalides' }); return }
  await prisma.user.update({ where: { id: req.userId! }, data: { coordonneesFacture: parse.data } })
  res.json({ ok: true })
})

export async function envoyerFacture(res: Response, commercialId: string, ref: string): Promise<void> {
  const f = await pdfFacture(commercialId, ref)
  if (!f) { res.status(404).json({ error: 'Facture introuvable' }); return }
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="${f.nom}"`)
  res.send(f.pdf)
}

export default router
