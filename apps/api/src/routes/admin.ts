import { numeroAlertes } from '../services/whatsapp/numero'
import { Router, Response } from 'express'
import { prisma } from '../utils/prisma'
import { requireAuth, requireRole, AuthRequest } from '../middleware/auth'
import { NLPService } from '../services/nlp/nlpService'
import { scraperQueue, nlpQueue, alertQueue, deadlineQueue, redisConnection } from '../jobs/queues'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'crypto'
import { OFFRES, PLANS_VENDUS as PLANS, estOffreCabinet, etatAbonnement, ouverture, prixDe, prolonger, finCouverture, estBloque, finOfferte } from '../services/abonnements/offres'
import { ABONNEMENT_BLOQUE, reprendreSuivi } from '../services/abonnements/suivi'
import { supprimerCompteDefinitivement } from '../services/auth/suppression'
import { Prisma } from '@prisma/client'
import { logger } from '../utils/logger'
import { controleSecurite } from '../services/deadlines/controleSecurite'
import { motDePasseProvisoire, champNom, champTelephone, emailAutorise } from '../services/auth/comptes'
import { lienActivation } from '../services/auth/activation'

import { creerFicheDepuisDemande } from '../services/annuaire/fiches'
import { recompenserParrain } from '../services/abonnements/parrainage'
import commerciauxRouter, { commercialValide } from './adminCommerciaux'
import { ETATS_FINIS, delierProspect, majProspect, suiviParTelephone, telephoneNormalise } from '../services/commercial/prospects'
import { enregistrerCommission } from '../services/commercial/commissions'
const router = Router()
/** Comptes de l'équipe (administrateurs, commerciaux) : absents des listes de comptes d'avocats. */
const HORS_EQUIPE = { notIn: ['ADMIN', 'COMMERCIAL'] } satisfies Prisma.EnumUserRoleFilter
const nlpService = new NLPService()

router.use(requireAuth, requireRole('ADMIN'))
router.use(commerciauxRouter)

// Statistiques globales
router.get('/stats', async (_req: AuthRequest, res: Response): Promise<void> => {
  const [users, dossiers, evenements, echeances, alertes] = await Promise.all([
    prisma.user.count(),
    prisma.dossier.count({ where: { estActif: true } }),
    prisma.evenement.count(),
    prisma.echeance.count({ where: { estComplete: false, estExpire: false } }),
    prisma.alerte.count({ where: { statut: 'EN_ATTENTE' } }),
  ])

  const nlpStats = await nlpService.getStats()

  res.json({ users, dossiers, evenements, echeances, alertesPending: alertes, nlpStats })
})

// Liste des utilisateurs
router.get('/users', async (_req: AuthRequest, res: Response): Promise<void> => {
  const users = await prisma.user.findMany({
    select: {
      id: true, email: true, nom: true, prenom: true, role: true,
      whatsappVerifie: true, createdAt: true,
      abonnements: { where: { statut: 'ACTIF' }, select: { plan: true }, take: 1 },
      _count: { select: { dossiers: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  res.json(users)
})

// Forcer une vérification de tous les dossiers non vus depuis 6 h
router.post('/scrape', async (_req: AuthRequest, res: Response): Promise<void> => {
  await scraperQueue.add('planifier', { force: true })
  res.json({ message: 'Planification lancée' })
})

// Forcer NLP
router.post('/nlp', async (_req: AuthRequest, res: Response): Promise<void> => {
  await nlpQueue.add('process-pending', {})
  res.json({ message: 'NLP lancé' })
})

// Statut des queues
router.get('/queues', async (_req: AuthRequest, res: Response): Promise<void> => {
  const [scraperCounts, nlpCounts, alertCounts, deadlineCounts] = await Promise.all([
    scraperQueue.getJobCounts(),
    nlpQueue.getJobCounts(),
    alertQueue.getJobCounts(),
    deadlineQueue.getJobCounts(),
  ])

  res.json({
    scraper: scraperCounts,
    nlp: nlpCounts,
    alerts: alertCounts,
    deadlines: deadlineCounts,
  })
})

// Changer le plan d'un utilisateur (test/support)
router.post('/users/:id/plan', async (req: AuthRequest, res: Response): Promise<void> => {
  const { plan, maxDossiers } = req.body

  await prisma.abonnement.updateMany({
    where: { userId: req.params.id, statut: 'ACTIF' },
    data: { statut: 'ANNULE' },
  })

  await prisma.abonnement.create({
    data: {
      userId: req.params.id,
      plan,
      statut: 'ACTIF',
      maxDossiers: maxDossiers ?? OFFRES[plan as keyof typeof OFFRES]?.maxDossiers ?? 5,
      dateDebut: new Date(),
      dateFin: new Date(Date.now() + 365 * 86_400_000),
    },
  })

  res.json({ message: `Plan ${plan} activé pour ${req.params.id}` })
})

// ─── Espace commercial ─────────────────────────────────────────────────────────


// Santé de la chaîne des délais (workers, synchronisation, alertes, avocats à appeler)
router.get('/sante', async (_req: AuthRequest, res: Response): Promise<void> => {
  const [controle, brut] = await Promise.all([controleSecurite(false), redisConnection.get('sauvegarde:derniere').catch(() => null)])
  // Écrite par deploy/sauvegarde.sh ; null = jamais faite sur ce serveur
  let sauvegarde: { date: string; horsServeur: boolean; enRetard: boolean } | null = null
  try {
    const v = brut ? JSON.parse(brut) as { date: string; distante: string } : null
    if (v) sauvegarde = { date: v.date, horsServeur: v.distante === 'oui', enRetard: Date.now() - Date.parse(v.date) > 36 * 3_600_000 }
  } catch { /* valeur illisible : traitée comme absente */ }
  res.json({ ...controle, sauvegarde })
})

const SELECT_COMPTE = {
  id: true, email: true, nom: true, prenom: true, telephone: true, barreau: true, role: true, whatsappNumero: true, whatsappVerifie: true, createdAt: true, cabinetId: true,
  statut: true, demande: true, activeAt: true, desactiveAt: true, motifDesactivation: true, doitChangerMdp: true,
  cabinet: { select: { nom: true } },
  parrain: { select: { prenom: true, nom: true } },
  commercial: { select: { id: true, prenom: true, nom: true } },
  abonnements: { where: { statut: 'ACTIF' }, orderBy: { dateDebut: 'desc' }, take: 1 },
  sessions: { orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true } },
  _count: { select: { dossiers: { where: { estActif: true } } } },
} satisfies Prisma.UserSelect
type LigneCompte = Prisma.UserGetPayload<{ select: typeof SELECT_COMPTE }>

/** Mise en forme d'un compte pour l'admin (abonnement et état calculés). parCabinet : dossiers suivis par cabinet. */
function formaterCompte({ abonnements, sessions, _count, cabinetId, ...u }: LigneCompte, parCabinet: Map<string, number>) {
  const a = abonnements[0]
  return {
    ...u,
    whatsappActif: !!numeroAlertes(u), // reçoit les alertes (numéro confirmé ou téléphone d'inscription)
    dossiers: _count.dossiers, // dossiers suivis par CET avocat
    dossiersCabinet: cabinetId ? parCabinet.get(cabinetId) ?? 0 : null, // total du cabinet (la limite s'y applique)
    derniereConnexion: sessions[0]?.createdAt ?? null,
    abonnement: a ? {
      id: a.id, plan: a.plan, estFondateur: a.estFondateur, prixMensuel: a.prixMensuel, note: a.note,
      maxDossiers: a.maxDossiers >= 0 ? a.maxDossiers : null,
      essaiJusquAu: a.essaiJusquAu, payeJusquAu: a.payeJusquAu, ...etatAbonnement(a),
    } : null,
  }
}
async function dossiersParCabinet(cabinetIds: (string | null)[]) {
  const ids = [...new Set(cabinetIds.filter((x): x is string => !!x))]
  const l = ids.length ? await prisma.dossier.groupBy({ by: ['userId'], where: { estActif: true, user: { cabinetId: { in: ids } } }, _count: true }) : []
  const membres = ids.length ? await prisma.user.findMany({ where: { cabinetId: { in: ids } }, select: { id: true, cabinetId: true } }) : []
  const cab = new Map(membres.map((m) => [m.id, m.cabinetId!]))
  const parCabinet = new Map<string, number>()
  for (const r of l) { const c = cab.get(r.userId); if (c) parCabinet.set(c, (parCabinet.get(c) ?? 0) + r._count) }
  return parCabinet
}

/**
 * Comptes des avocats.
 * - ?vue=demandes : demandes d'inscription (EN_ATTENTE), sans pagination (peu nombreuses).
 * - sinon : comptes ouverts, paginés côté serveur ; ?page= (1…), ?taille= (≤ 100), ?q= (nom, e-mail, téléphone, barreau), ?filtre=actifs|desactives|bloques.
 */
router.get('/comptes', async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.query.vue === 'demandes') {
    const users = await prisma.user.findMany({ where: { role: HORS_EQUIPE, statut: 'EN_ATTENTE' }, select: SELECT_COMPTE, orderBy: { createdAt: 'desc' }, take: 500 })
    // Commercial nommé par l'avocat, et commercial qui suit déjà ce numéro : proposés à l'activation, l'admin décide
    const suivis = await suiviParTelephone(users.map((u) => u.telephone))
    const nomme = (u: LigneCompte) => (u.demande as { commercialId?: string } | null)?.commercialId ?? ''
    const nommes = new Map((await prisma.user.findMany({ where: { role: 'COMMERCIAL', id: { in: users.map(nomme).filter(Boolean) } }, select: { id: true, prenom: true, nom: true } })).map((c) => [c.id, c]))
    res.json(users.map((u) => ({ ...formaterCompte(u, new Map()), commercialDeclare: nommes.get(nomme(u)) ?? null, commercialSuggere: suivis.get(telephoneNormalise(u.telephone) ?? '') ?? null })))
    return
  }
  const page = Math.max(1, Number(req.query.page) || 1)
  const taille = Math.min(100, Math.max(5, Number(req.query.taille) || 25))
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : ''
  const filtre = req.query.filtre
  const where: Prisma.UserWhereInput = {
    role: HORS_EQUIPE,
    statut: filtre === 'actifs' ? 'ACTIF' : filtre === 'desactives' ? 'DESACTIVE' : { not: 'EN_ATTENTE' },
    ...(filtre === 'bloques' ? { statut: 'ACTIF' as const, abonnements: { some: ABONNEMENT_BLOQUE() } } : {}),
    ...(q ? { OR: ['prenom', 'nom', 'email', 'telephone', 'barreau'].map((k) => ({ [k]: { contains: q, mode: 'insensitive' } })) } : {}),
  }
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, select: SELECT_COMPTE, orderBy: { createdAt: 'desc' }, skip: (page - 1) * taille, take: taille }),
  ])
  const parCabinet = await dossiersParCabinet(users.map((u) => u.cabinetId))
  res.json({ comptes: users.map((u) => formaterCompte(u, parCabinet)), total, page, taille })
})

/** Chiffres de l'onglet الحسابات (calculés sur tous les comptes, la liste étant paginée). */
router.get('/comptes/stats', async (_req: AuthRequest, res: Response): Promise<void> => {
  const users = await prisma.user.findMany({
    where: { role: HORS_EQUIPE, statut: { not: 'EN_ATTENTE' } },
    select: { statut: true, abonnements: { where: { statut: 'ACTIF' }, orderBy: { dateDebut: 'desc' }, take: 1 } },
  })
  const ab = users.filter((u) => u.statut === 'ACTIF').map((u) => u.abonnements[0]).filter(Boolean).map((a) => ({ ...a, ...etatAbonnement(a) }))
  res.json({
    total: users.length,
    desactives: users.filter((u) => u.statut === 'DESACTIVE').length,
    fondateurs: ab.filter((a) => a.estFondateur).length,
    gratuits: ab.filter((a) => a.etat === 'GRATUIT').length,
    essai: ab.filter((a) => a.etat === 'ESSAI').length,
    payes: ab.filter((a) => a.etat === 'PAYE').length,
    bloques: ab.filter((a) => a.etat === 'BLOQUE').length,
    aRelancer: ab.filter((a) => ['ATTENTE_PAIEMENT', 'A_RENOUVELER', 'GRACE', 'EXPIRE', 'BLOQUE'].includes(a.etat)).length,
    mensuel: ab.filter((a) => a.etat === 'PAYE' || a.etat === 'A_RENOUVELER')
      .reduce((s, a) => s + (prixDe(a) ?? 0), 0),
  })
})

/** Fiche complète d'un avocat : identité, demande d'inscription, cabinet, abonnement, paiements, activité. */
router.get('/comptes/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const u = await prisma.user.findFirst({
    where: { id: req.params.id, role: HORS_EQUIPE },
    select: {
      ...SELECT_COMPTE,
      deuxFacteurs: true, langue: true, suppressionDemandeeAt: true, motDePasseChangeAt: true, droitsRetires: true,
      cabinet: { select: { nom: true, membres: { select: { id: true, prenom: true, nom: true, email: true, role: true, statut: true } } } },
      sessions: { orderBy: { createdAt: 'desc' }, take: 5, select: { createdAt: true, userAgent: true } },
      _count: { select: { dossiers: true, documents: true, conversations: true } },
    },
  })
  if (!u) { res.status(404).json({ error: 'Compte introuvable' }); return }
  const [actifs, paiements] = await Promise.all([
    prisma.dossier.count({ where: { userId: u.id, estActif: true } }),
    prisma.paiement.findMany({ where: { abonnement: { userId: u.id } }, orderBy: { createdAt: 'desc' }, take: 20 }),
  ])
  const { _count, sessions, abonnements, ...reste } = u
  const a = abonnements[0]
  res.json({
    ...reste,
    whatsappActif: !!numeroAlertes(u),
    sessions,
    totaux: { dossiers: _count.dossiers, dossiersActifs: actifs, documents: _count.documents, conversations: _count.conversations },
    abonnement: a ? { ...a, ...etatAbonnement(a) } : null,
    paiements,
  })
})

/** Dossiers d'un avocat (paginés) : numéro, tribunal, objet, état. */
router.get('/comptes/:id/dossiers', async (req: AuthRequest, res: Response): Promise<void> => {
  const page = Math.max(1, Number(req.query.page) || 1)
  const taille = 20
  const where = { userId: req.params.id }
  const [total, dossiers] = await Promise.all([
    prisma.dossier.count({ where }),
    prisma.dossier.findMany({
      where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * taille, take: taille,
      select: { id: true, numeroDossier: true, tribunal: true, titreAffaire: true, typeProcedure: true, estActif: true, createdAt: true, derniereVerif: true },
    }),
  ])
  res.json({ dossiers, total, page, taille })
})

/** Suppression DÉFINITIVE d'un compte et de toutes ses données. Confirmation écrite exigée (« supprimer » ou « حذف »). */
router.delete('/comptes/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const confirmation = String(req.body?.confirmation ?? '').trim().toLowerCase()
  if (confirmation !== 'supprimer' && confirmation !== 'حذف') { res.status(400).json({ error: 'Confirmation manquante : écrivez « supprimer »' }); return }
  const u = await prisma.user.findFirst({ where: { id: req.params.id, role: HORS_EQUIPE }, select: { id: true, cabinetId: true, role: true } })
  if (!u) { res.status(404).json({ error: 'Compte introuvable' }); return }
  await supprimerCompteDefinitivement(u)
  logger.info(`Compte ${u.id} supprimé par l'administrateur ${req.userId}`)
  res.json({ ok: true })
})

/** Limite de dossiers choisie par l'administrateur : absent = celle de l'offre, null = illimité (-1 en base). */
const champLimite = z.number().int().min(1).max(1_000_000).nullable().optional()
const versLimite = (v: number | null | undefined) => (v === null ? -1 : v)

const CompteSchema = z.object({
  prenom: champNom, nom: champNom, email: z.string().trim().toLowerCase().email(),
  telephone: champTelephone, barreau: z.string().trim().max(120).optional(),
  plan: z.enum(PLANS), estFondateur: z.boolean().default(false),
  prixMensuel: z.number().min(0).nullable().optional(),
  essaiJours: z.number().int().min(0).max(365).default(0), // geste commercial : jours offerts d'une offre payante
  note: z.string().max(1000).optional(),
  maxDossiers: champLimite,
  commercialId: z.string().max(40).nullable().optional(),
})

// Création d'un compte par le commercial → lien d'activation à envoyer à l'avocat (WhatsApp, e-mail…)
router.post('/comptes', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = CompteSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const d = parse.data
  if (!emailAutorise(d.email)) { res.status(400).json({ error: 'Adresse e-mail non acceptée' }); return }
  if (await prisma.user.findUnique({ where: { email: d.email } })) { res.status(409).json({ error: 'Email déjà utilisé' }); return }
  if (!(await commercialValide(d.commercialId))) { res.status(400).json({ error: 'Commercial invalide' }); return }
  const provisoire = motDePasseProvisoire()
  const user = await prisma.user.create({
    data: {
      prenom: d.prenom, nom: d.nom, email: d.email, telephone: d.telephone, barreau: d.barreau,
      ...(d.commercialId ? { commercial: { connect: { id: d.commercialId } } } : {}),
      role: estOffreCabinet(d.plan) ? 'ASSOCIE_GERANT' : 'AVOCAT', statut: 'ACTIF', activeAt: new Date(),
      // Mot de passe provisoire (à changer à la 1re connexion) ; le lien d'activation reste une alternative
      passwordHash: await bcrypt.hash(provisoire, 12), doitChangerMdp: true,
      ...(estOffreCabinet(d.plan) ? { cabinet: { create: { nom: `مكتب ذ. ${d.prenom} ${d.nom}` } } } : {}),
    },
  })
  await prisma.abonnement.create({
    data: {
      userId: user.id, ...ouverture(d.plan, d.essaiJours, versLimite(d.maxDossiers)),
      estFondateur: d.estFondateur, prixMensuel: d.prixMensuel ?? null, note: d.note,
    },
  })
  await majProspect(user.id)
  res.status(201).json({ id: user.id, lienActivation: await lienActivation(user.id), motDePasseProvisoire: provisoire })
})

router.post('/comptes/:id/lien-activation', async (req: AuthRequest, res: Response): Promise<void> => {
  const u = await prisma.user.findUnique({ where: { id: req.params.id }, select: { id: true } })
  if (!u) { res.status(404).json({ error: 'Compte introuvable' }); return }
  res.json({ lienActivation: await lienActivation(u.id) })
})

const OffreSchema = z.object({
  plan: z.enum(PLANS).optional(), estFondateur: z.boolean().optional(),
  prixMensuel: z.number().min(0).nullable().optional(),
  essaiJusquAu: z.string().datetime().nullable().optional(), payeJusquAu: z.string().datetime().nullable().optional(),
  note: z.string().max(1000).nullable().optional(),
  maxDossiers: champLimite,
})

router.patch('/comptes/:id/abonnement', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = OffreSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const d = parse.data
  const a = await prisma.abonnement.findFirst({ where: { userId: req.params.id, statut: 'ACTIF' }, orderBy: { dateDebut: 'desc' } })
  const change = !!d.plan && d.plan !== a?.plan
  const data = {
    // Nouvelle offre sans limite précisée : limite de cette offre. Même offre : la limite réglée à la main est gardée.
    ...(d.plan ? { plan: d.plan } : {}),
    ...(d.maxDossiers !== undefined ? { maxDossiers: versLimite(d.maxDossiers) } : change ? { maxDossiers: OFFRES[d.plan!].maxDossiers } : {}),
    ...(d.estFondateur !== undefined ? { estFondateur: d.estFondateur } : {}),
    ...(d.prixMensuel !== undefined ? { prixMensuel: d.prixMensuel } : {}),
    ...(d.essaiJusquAu !== undefined ? { essaiJusquAu: d.essaiJusquAu ? new Date(d.essaiJusquAu) : null } : {}),
    ...(d.payeJusquAu !== undefined ? { payeJusquAu: d.payeJusquAu ? new Date(d.payeJusquAu) : null } : {}),
    ...(d.note !== undefined ? { note: d.note } : {}),
    // Offre ou jours changés par l'admin : ce n'est plus le mois de parrainage d'un compte gratuit
    ...(change || (d.essaiJusquAu !== undefined && d.essaiJusquAu?.slice(0, 10) !== a?.essaiJusquAu?.toISOString().slice(0, 10)) ? { retourGratuit: false } : {}),
  }
  const r = a
    ? await prisma.abonnement.update({ where: { id: a.id }, data })
    : await prisma.abonnement.create({ data: { userId: req.params.id, ...ouverture(d.plan ?? 'GRATUIT'), ...data } })
  // L'offre gratuite n'a pas de fin ; une offre payante sans période offerte ni payée attend son premier paiement
  await prisma.abonnement.update({
    where: { id: r.id },
    data: r.plan === 'GRATUIT' ? { essaiJusquAu: null, payeJusquAu: null, dateFin: null }
      : { dateFin: finCouverture({ ...r, dateFin: null }) ?? (change || !r.dateFin ? new Date() : r.dateFin) },
  })
  if (a && estBloque(a) && !estBloque(await prisma.abonnement.findUnique({ where: { id: a.id } }))) await reprendreSuivi()
  res.json({ ok: true })
})

const PaiementSchema = z.object({
  montant: z.number().positive(), mois: z.number().int().min(1).max(36),
  methode: z.enum(['VIREMENT', 'CHEQUE', 'ESPECES']), reference: z.string().max(120).optional(),
})

// Paiement reçu (virement, chèque…) : enregistré et la couverture est prolongée
router.post('/comptes/:id/paiements', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = PaiementSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const a = await prisma.abonnement.findFirst({ where: { userId: req.params.id, statut: 'ACTIF' }, orderBy: { dateDebut: 'desc' } })
  if (!a) { res.status(404).json({ error: 'Aucun abonnement actif' }); return }
  if (a.plan === 'GRATUIT') { res.status(409).json({ error: 'Choisissez d’abord une offre payante' }); return }
  const payeJusquAu = prolonger(a.payeJusquAu, parse.data.mois)
  const { montant, mois, methode, reference } = parse.data
  await prisma.$transaction(async (tx) => {
    const p = await tx.paiement.create({ data: { abonnementId: a.id, montant, mois, methode, referenceExterne: reference, statut: 'REUSSI' } })
    await tx.abonnement.update({ where: { id: a.id }, data: { payeJusquAu, dateFin: finCouverture({ ...a, payeJusquAu }) } })
    await enregistrerCommission(tx, { id: p.id, montant, mois, clientId: req.params.id, plan: a.plan })
  })
  if (estBloque(a)) await reprendreSuivi()
  await majProspect(req.params.id)
  await recompenserParrain(req.params.id) // essai ouvert sans validation : le parrain est récompensé au premier paiement
  res.json({ ok: true, payeJusquAu })
})

const DeblocageSchema = z.object({ jours: z.number().int().min(1).max(365) })

// Compte bloqué (essai ou abonnement terminé) : l'admin le rouvre pour quelques jours, le temps que le paiement arrive.
// Un paiement enregistré ou le passage à l'offre gratuite débloquent aussi.
router.post('/comptes/:id/debloquer', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = DeblocageSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const a = await prisma.abonnement.findFirst({ where: { userId: req.params.id, statut: 'ACTIF' }, orderBy: { dateDebut: 'desc' } })
  if (!a || !estBloque(a)) { res.status(409).json({ error: 'Ce compte n’est pas bloqué' }); return }
  const fin = finOfferte(parse.data.jours)
  await prisma.abonnement.update({ where: { id: a.id }, data: { essaiJusquAu: fin, dateFin: fin } })
  await reprendreSuivi()
  res.json({ ok: true, jusquAu: fin })
})

router.get('/comptes/:id/paiements', async (req: AuthRequest, res: Response): Promise<void> => {
  const paiements = await prisma.paiement.findMany({ where: { abonnement: { userId: req.params.id } }, orderBy: { createdAt: 'desc' }, take: 50 })
  res.json(paiements)
})

// ─── Demandes d'inscription et état des comptes ───────────────────────────────

const ActivationSchema = z.object({
  plan: z.enum(PLANS), estFondateur: z.boolean().default(false),
  prixMensuel: z.number().min(0).nullable().optional(),
  essaiJours: z.number().int().min(0).max(365).default(0), // geste commercial : jours offerts d'une offre payante
  note: z.string().max(1000).optional(),
  maxDossiers: champLimite,
  commercialId: z.string().max(40).nullable().optional(), // absent : inchangé
})

// Demande traitée (après l'appel) : le compte s'ouvre avec l'offre choisie ; l'avocat se connecte avec son mot de passe
router.post('/comptes/:id/activer', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = ActivationSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const d = parse.data
  const u = await prisma.user.findUnique({ where: { id: req.params.id }, select: { id: true, statut: true, prenom: true, nom: true, cabinetId: true, role: true } })
  if (!u || u.role === 'ADMIN') { res.status(404).json({ error: 'Compte introuvable' }); return }
  if (u.statut !== 'EN_ATTENTE') { res.status(409).json({ error: 'Compte déjà traité' }); return }
  if (!(await commercialValide(d.commercialId))) { res.status(400).json({ error: 'Commercial invalide' }); return }
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: u.id },
      data: {
        statut: 'ACTIF', activeAt: new Date(),
        ...(d.commercialId === undefined ? {} : { commercial: d.commercialId ? { connect: { id: d.commercialId } } : { disconnect: true } }),
        ...(estOffreCabinet(d.plan) && !u.cabinetId ? { role: 'ASSOCIE_GERANT', cabinet: { create: { nom: `مكتب ذ. ${u.prenom} ${u.nom}` } } } : {}),
      },
    })
    await tx.abonnement.updateMany({ where: { userId: u.id, statut: 'ACTIF' }, data: { statut: 'ANNULE' } })
    await tx.abonnement.create({
      data: {
        userId: u.id, ...ouverture(d.plan, d.essaiJours, versLimite(d.maxDossiers)),
        estFondateur: d.estFondateur, prixMensuel: d.prixMensuel ?? null, note: d.note,
      },
    })
  })
  await creerFicheDepuisDemande(u.id).catch((e) => logger.error(`Fiche d'annuaire non créée (${u.id}): ${(e as Error).message}`))
  await majProspect(u.id)
  const parrainRecompense = await recompenserParrain(u.id)
  res.json({ ok: true, parrainRecompense })
})

// Demande refusée (doublon, pas avocat…) : supprimée, on ne garde pas de données inutiles
router.delete('/demandes/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const where = { id: req.params.id, statut: 'EN_ATTENTE' as const, dossiers: { none: {} } }
  if (await prisma.user.count({ where })) await delierProspect(req.params.id)
  const r = await prisma.user.deleteMany({ where })
  if (!r.count) { res.status(404).json({ error: 'Demande introuvable' }); return }
  res.json({ ok: true })
})

const DesactivationSchema = z.object({ motif: z.string().trim().max(300).optional() })

// Accès coupé immédiatement (sessions fermées) ; plus de synchronisation ni d'alertes. Les données sont gardées.
router.post('/comptes/:id/desactiver', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = DesactivationSchema.safeParse(req.body ?? {})
  if (!parse.success) { res.status(400).json({ error: 'Motif invalide' }); return }
  const r = await prisma.user.updateMany({
    where: { id: req.params.id, role: { not: 'ADMIN' }, statut: 'ACTIF' },
    data: { statut: 'DESACTIVE', desactiveAt: new Date(), motifDesactivation: parse.data.motif ?? null },
  })
  if (!r.count) { res.status(404).json({ error: 'Compte introuvable' }); return }
  await prisma.session.deleteMany({ where: { userId: req.params.id } })
  // Commercial qui s'arrête : les avocats pas encore clients redeviennent libres pour les autres
  await prisma.prospect.updateMany({ where: { commercialId: req.params.id, etat: { notIn: ETATS_FINIS } }, data: { commercialId: null, rappelAt: null } })
  res.json({ ok: true })
})

// Numéro erroné (le destinataire a répondu « stop ») : retiré, plus aucun message WhatsApp. Un numéro confirmé appartient
// bien à l'avocat, qui règle lui-même ses alertes : il n'est pas touché.
router.delete('/comptes/:id/telephone', async (req: AuthRequest, res: Response): Promise<void> => {
  const r = await prisma.user.updateMany({ where: { id: req.params.id, role: { not: 'ADMIN' }, whatsappVerifie: false }, data: { telephone: null } })
  if (!r.count) { res.status(404).json({ error: 'Compte introuvable' }); return }
  res.json({ ok: true })
})

router.post('/comptes/:id/reactiver', async (req: AuthRequest, res: Response): Promise<void> => {
  const r = await prisma.user.updateMany({
    where: { id: req.params.id, statut: 'DESACTIVE' },
    data: { statut: 'ACTIF', desactiveAt: null, motifDesactivation: null },
  })
  if (!r.count) { res.status(404).json({ error: 'Compte introuvable' }); return }
  res.json({ ok: true })
})

// ─── Comptabilité : recettes (paiements enregistrés) et dépenses du service ─────

const CATEGORIES = ['HEBERGEMENT', 'WHATSAPP', 'IA', 'DOMAINE', 'MARKETING', 'LOGICIEL', 'AUTRE'] as const
const DepenseSchema = z.object({
  // « 2026-02-31 » passait la regex puis devenait le 3 mars : on vérifie que la date existe vraiment
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v, 'Date invalide'),
  categorie: z.enum(CATEGORIES),
  libelle: z.string().trim().min(2).max(200),
  montant: z.number().positive().max(10_000_000),
  recurrente: z.boolean().default(false),
  note: z.string().trim().max(500).optional(),
})
const anneeDe = (q: unknown) => { const a = Number.parseInt(String(q ?? new Date().getFullYear()), 10); return a >= 2020 && a <= 2100 ? a : new Date().getFullYear() }

router.get('/depenses', async (req: AuthRequest, res: Response): Promise<void> => {
  const a = anneeDe(req.query.annee)
  res.json(await prisma.depense.findMany({ where: { date: { gte: new Date(Date.UTC(a, 0, 1)), lt: new Date(Date.UTC(a + 1, 0, 1)) } }, orderBy: { date: 'desc' } }))
})

router.post('/depenses', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = DepenseSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const d = parse.data
  res.status(201).json(await prisma.depense.create({ data: { ...d, date: new Date(`${d.date}T12:00:00Z`) } }))
})

router.delete('/depenses/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const r = await prisma.depense.deleteMany({ where: { id: req.params.id } })
  if (!r.count) { res.status(404).json({ error: 'Dépense introuvable' }); return }
  res.json({ ok: true })
})

// Synthèse annuelle mois par mois : recettes, dépenses (par catégorie), résultat
router.get('/compta', async (req: AuthRequest, res: Response): Promise<void> => {
  const a = anneeDe(req.query.annee)
  const periode = { gte: new Date(Date.UTC(a, 0, 1)), lt: new Date(Date.UTC(a + 1, 0, 1)) }
  const [paiements, depenses] = await Promise.all([
    prisma.paiement.findMany({
      where: { statut: 'REUSSI', createdAt: periode },
      select: { id: true, montant: true, methode: true, referenceExterne: true, createdAt: true, abonnement: { select: { plan: true, user: { select: { prenom: true, nom: true } } } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.depense.findMany({ where: { date: periode }, select: { montant: true, date: true, categorie: true } }),
  ])
  const mois = Array.from({ length: 12 }, (_, i) => ({ mois: i + 1, recettes: 0, depenses: 0, resultat: 0 }))
  const parCategorie: Record<string, number> = {}
  for (const p of paiements) mois[p.createdAt.getUTCMonth()].recettes += p.montant
  for (const d of depenses) {
    mois[d.date.getUTCMonth()].depenses += d.montant
    parCategorie[d.categorie] = (parCategorie[d.categorie] ?? 0) + d.montant
  }
  for (const m of mois) m.resultat = m.recettes - m.depenses
  const recettes = mois.reduce((s, m) => s + m.recettes, 0)
  const totalDepenses = mois.reduce((s, m) => s + m.depenses, 0)
  res.json({
    annee: a, mois, parCategorie,
    totaux: { recettes, depenses: totalDepenses, resultat: recettes - totalDepenses },
    paiements: paiements.slice(0, 30).map((p) => ({
      id: p.id, montant: p.montant, methode: p.methode, reference: p.referenceExterne, date: p.createdAt,
      avocat: p.abonnement.user ? `${p.abonnement.user.prenom} ${p.abonnement.user.nom}` : null, plan: p.abonnement.plan,
    })),
  })
})

// ─── Administrateurs (commerciaux) : pas de dossiers, pas d'abonnement ───────────

router.get('/admins', async (req: AuthRequest, res: Response): Promise<void> => {
  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    select: { id: true, prenom: true, nom: true, email: true, telephone: true, createdAt: true, doitChangerMdp: true, sessions: { orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true } } },
    orderBy: { createdAt: 'asc' },
  })
  res.json(admins.map(({ sessions, ...a }) => ({ ...a, moi: a.id === req.userId, derniereConnexion: sessions[0]?.createdAt ?? null })))
})

const AdminSchema = z.object({
  prenom: z.string().trim().min(2).max(80), nom: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(), telephone: z.string().trim().max(20).optional(),
})

// Nouvel administrateur : il choisit son mot de passe via le lien d'activation (7 jours, usage unique)
router.post('/admins', async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = AdminSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const d = parse.data
  if (await prisma.user.findUnique({ where: { email: d.email } })) { res.status(409).json({ error: 'Email déjà utilisé' }); return }
  const provisoire = motDePasseProvisoire()
  const u = await prisma.user.create({
    data: { ...d, role: 'ADMIN', statut: 'ACTIF', activeAt: new Date(), passwordHash: await bcrypt.hash(provisoire, 12), doitChangerMdp: true },
  })
  res.status(201).json({ id: u.id, lienActivation: await lienActivation(u.id), motDePasseProvisoire: provisoire })
})

// Retirer un administrateur (jamais soi-même ; il en reste toujours au moins un)
router.delete('/admins/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.params.id === req.userId) { res.status(400).json({ error: 'Impossible de retirer votre propre compte' }); return }
  const r = await prisma.$transaction(async (tx) => {
    const cible = await tx.user.findFirst({ where: { id: req.params.id, role: 'ADMIN' }, select: { id: true } })
    if (!cible) return 0
    await tx.session.deleteMany({ where: { userId: cible.id } })
    await tx.alerte.deleteMany({ where: { userId: cible.id } })
    await tx.user.delete({ where: { id: cible.id } })
    return 1
  })
  if (!r) { res.status(404).json({ error: 'Compte introuvable' }); return }
  res.json({ ok: true })
})

// Mot de passe oublié : l'avocat (ou un autre admin) appelle, l'admin donne un mot de passe provisoire.
// Sessions fermées, blocage anti-force brute levé ; changement obligatoire à la prochaine connexion.
router.post('/comptes/:id/reinitialiser-mdp', async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.params.id === req.userId) { res.status(400).json({ error: 'Changez votre propre mot de passe dans المشرفون' }); return }
  const u = await prisma.user.findUnique({ where: { id: req.params.id }, select: { id: true, email: true, statut: true } })
  if (!u || u.statut === 'EN_ATTENTE') { res.status(404).json({ error: 'Compte introuvable' }); return }
  const provisoire = motDePasseProvisoire()
  await prisma.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(provisoire, 12), doitChangerMdp: true } })
  await prisma.session.deleteMany({ where: { userId: u.id } })
  await redisConnection.del(`login-echec:${u.email.toLowerCase()}`)
  res.json({ motDePasseProvisoire: provisoire })
})

// ─── Annuaire public ──────────────────────────────────────────────────────────

router.get('/annuaire', async (_req: AuthRequest, res: Response): Promise<void> => {
  const l = await prisma.ficheAvocat.findMany({
    where: { publiee: true }, orderBy: [{ verifieeAt: { sort: 'asc', nulls: 'first' } }, { createdAt: 'desc' }], take: 500,
    select: { id: true, slug: true, nomAr: true, nomFr: true, barreau: true, ville: true, telephone: true, presentation: true, verifieeAt: true, masqueeAt: true, createdAt: true, user: { select: { id: true, email: true, statut: true } } },
  })
  res.json(l)
})

// Qualité d'avocat vérifiée (tableau de l'Ordre, appel) : la fiche devient publique ; ou retirée du site
router.post('/annuaire/:id/:action(verifier|masquer|reafficher)', async (req: AuthRequest, res: Response): Promise<void> => {
  const data = { verifier: { verifieeAt: new Date(), masqueeAt: null }, masquer: { masqueeAt: new Date() }, reafficher: { masqueeAt: null } }[req.params.action as 'verifier' | 'masquer' | 'reafficher']
  const r = await prisma.ficheAvocat.updateMany({ where: { id: req.params.id }, data })
  if (!r.count) { res.status(404).json({ error: 'Fiche introuvable' }); return }
  res.json({ ok: true })
})

export default router
