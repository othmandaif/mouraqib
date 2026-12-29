import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { prisma } from '../utils/prisma'
import { WhatsAppService } from '../services/whatsapp/whatsappService'
import { requireAuth, AuthRequest, DROITS, COOKIE_SESSION, jetonDe } from '../middleware/auth'
import { limiter } from '../middleware/securite'
import { redisConnection } from '../jobs/queues'
import { randomBytes, randomInt } from 'crypto'
import { emailAutorise, champNom, champTelephone, motDePasseProvisoire } from '../services/auth/comptes'
import { abonnementDe } from '../services/abonnements/rappelsAbonnement'
import { PLANS_VENDUS, droitsDe, estBloque, ouverture, secretaireSeulement } from '../services/abonnements/offres'
import { emailConfigure, envoyerEmail, messageCodeReinitialisation, messageSimple } from '../services/email/emailService'
import { JOURS_SOUVENIR, aProlonger } from '../services/auth/session'
import { lienActivation } from '../services/auth/activation'
import { SPECIALITES, champVille } from '../services/annuaire/fiches'
import { majProspect } from '../services/commercial/prospects'
import { logger } from '../utils/logger'

const router = Router()
const whatsapp = new WhatsAppService()

/** Jours proposés pour l'appel de bienvenue. */
export const JOURS_APPEL = ['LUN', 'MAR', 'MER', 'JEU', 'VEN'] as const

const RegisterSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(128),
  nom: champNom,
  prenom: champNom,
  telephone: champTelephone,
  invitation: z.string().optional(), // jeton reçu par un membre invité (Paramètres › الفريق)
  // Demande d'accès (inscription depuis le site) : aide le commercial à préparer l'appel
  barreau: z.string().trim().max(120).optional(),
  ville: z.string().trim().max(80).optional(),
  structure: z.enum(['SEUL', 'CABINET']).optional(),
  nbDossiers: z.enum(['MOINS_50', '50_200', '200_500', 'PLUS_500']).optional(),
  message: z.string().trim().max(1000).optional(),
  // Inscription en deux étapes (site) : cabinet, spécialités, créneaux pour l'appel de bienvenue
  cabinet: z.string().trim().max(160).optional(),
  specialites: z.array(z.enum(SPECIALITES)).max(SPECIALITES.length).optional(),
  jours: z.array(z.enum(JOURS_APPEL)).max(JOURS_APPEL.length).optional(),
  moment: z.enum(['MATIN', 'APRES_MIDI']).optional(),
  // Langue dans laquelle l'avocat s'est inscrit (landing / ou /fr) : devient la langue du compte
  langue: z.enum(['ar', 'fr']).optional(),
  offre: z.enum(PLANS_VENDUS).optional(), // offre choisie sur la page des tarifs (indication pour le commercial)
  // Fiche dans l'annuaire public : créée à l'activation, seulement si l'avocat l'a demandée et déclare l'accord du bâtonnier
  annuaire: z.object({ ville: champVille }).optional(),
  parrain: z.string().trim().toUpperCase().max(20).optional(), // code de parrainage (lien d'un confrère)
  commercialId: z.string().max(40).optional(), // « Qui vous a accompagné ? » : réponse de l'avocat, validée ensuite par l'administrateur
})

const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().max(200),
  seSouvenir: z.boolean().optional(), // « تذكّروني على هذا الجهاز » : 30 j, sinon 12 h (absent = 7 j, comportement historique)
})

// Anti-force brute : 5 échecs par (e-mail, IP) → blocage 15 min pour CETTE adresse IP seulement. Avant : par e-mail
// seul, n'importe qui bloquait un avocat 15 minutes en tapant son adresse. Plafond large par e-mail (toutes IP)
// contre une attaque répartie.
const MAX_ECHECS = 5
const MAX_ECHECS_EMAIL = 50
const cleEchecs = (email: string, ip?: string) => `login-echec:${email.toLowerCase()}${ip ? `:${ip}` : ''}`
// Comparaison factice quand le compte n'existe pas : même temps de réponse (pas d'énumération des comptes)
const HASH_FACTICE = bcrypt.hashSync('mot-de-passe-factice-malafipro', 12)

// Inscription depuis le site (déc. 2026) : la demande est validée par l'équipe avant l'accès (page « demande en cours »,
// appel de bienvenue aux créneaux choisis). INSCRIPTION_ESSAI_IMMEDIAT=1 ouvre tout de suite le compte gratuit.
const validationManuelle = () => process.env.INSCRIPTION_ESSAI_IMMEDIAT !== '1'
/** Jeton de suivi de la demande : permet à la page « demande en cours » de connaître l'état du compte sans session. */
const jetonSuivi = (id: string) => jwt.sign({ sub: id, but: 'suivi-demande' }, process.env.JWT_SECRET!, { expiresIn: '90d' })

const PROD = process.env.NODE_ENV === 'production'
/** Cookie de session HttpOnly (M-16) : illisible par le JavaScript de la page. */
function poserCookie(res: Response, token: string, jours: number) {
  res.cookie(COOKIE_SESSION, token, { httpOnly: true, secure: PROD, sameSite: 'lax', path: '/', maxAge: Math.round(jours * 86_400_000) })
}
function effacerCookie(res: Response) {
  res.clearCookie(COOKIE_SESSION, { httpOnly: true, secure: PROD, sameSite: 'lax', path: '/' })
}

/** Ré-authentification (export des données, arrêt de la double vérification, suppression du compte). */
async function verifierMotDePasse(userId: string, motDePasse: unknown): Promise<boolean> {
  if (typeof motDePasse !== 'string' || !motDePasse) return false
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } })
  return !!u && bcrypt.compare(motDePasse, u.passwordHash)
}

router.post('/register', limiter('inscription-ip', 20, 3600), limiter('inscription', 5, 3600, (r) => r.body?.email), async (req: Request, res: Response): Promise<void> => {
  const parse = RegisterSchema.safeParse(req.body)
  if (!parse.success) {
    res.status(400).json({ error: parse.error.flatten() })
    return
  }

  const { email, password, nom, prenom, telephone, invitation, barreau, ville, structure, nbDossiers, message, langue, cabinet, specialites, jours, moment, parrain, offre, annuaire, commercialId } = parse.data
  // Seulement les fournisseurs d'e-mail courants (gmail, outlook…) : pas d'adresses jetables
  if (!emailAutorise(email)) { res.status(400).json({ error: 'Adresse e-mail non acceptée' }); return }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    // L'inscription ouvre une session tout de suite : elle ne peut pas répondre « créé » pour une adresse déjà prise.
    // Message neutre, temps de calcul identique (hachage), débit limité par adresse et par IP.
    await bcrypt.hash(password, 12)
    res.status(409).json({ error: 'Email déjà utilisé' })
    return
  }

  // Invitation valide → le nouveau compte rejoint le cabinet de l'invitant avec le rôle prévu.
  // Elle ne vaut que pour l'adresse invitée et pendant 14 jours (sinon : demande normale, validée par le commercial).
  const inv = invitation
    ? await prisma.invitation.findFirst({ where: { token: invitation, accepteeAt: null, createdAt: { gt: new Date(Date.now() - INVITATION_JOURS * 86_400_000) } }, include: { invitant: { select: { cabinetId: true } } } })
    : null
  if (inv && inv.email.toLowerCase() !== email) { res.status(400).json({ error: 'Invitation destinée à une autre adresse' }); return }
  if (inv && !inv.invitant.cabinetId) { res.status(400).json({ error: 'Invitation expirée' }); return }

  // Code inconnu : l'inscription continue sans parrain, une faute de frappe ne doit pas bloquer un avocat
  const parrainCompte = !inv && parrain ? await prisma.user.findFirst({ where: { codeParrainage: parrain, statut: 'ACTIF' }, select: { id: true, role: true } }) : null
  // Un commercial n'est jamais « parrain » : son client le nomme à l'inscription, l'administrateur valide (admin.ts, /activer)
  const parrainId = parrainCompte && parrainCompte.role !== 'COMMERCIAL' ? parrainCompte.id : undefined
  const declare = !inv && commercialId ? await prisma.user.findFirst({ where: { id: commercialId, role: 'COMMERCIAL', statut: 'ACTIF' }, select: { id: true } }) : null
  const demande = { ville, structure, nbDossiers, message, cabinet, specialites, jours, moment, offre, annuaire, commercialId: declare?.id }
  const passwordHash = await bcrypt.hash(password, 12)
  // Membre invité par un cabinet client : actif tout de suite, droits du rôle.
  // Inscription depuis le site : offre gratuite, ouverte après validation (ou tout de suite, voir validationManuelle).
  // La demande (ville, offre voulue, nombre de dossiers) est gardée pour l'appel du commercial, qui la voit dans /admin.
  const manuel = !inv && validationManuelle()
  const user = await prisma.$transaction(async (tx) => {
    const u = await tx.user.create({
      data: {
        email, passwordHash, nom, prenom, telephone, barreau, langue: langue ?? 'ar', parrainId,
        ...(inv
          ? { cabinetId: inv.invitant.cabinetId, role: inv.role, activeAt: new Date(), ...(inv.role === 'SECRETAIRE' ? { droitsRetires: [...DROITS_RETIRES_SECRETAIRE] } : {}) }
          : manuel
            ? { statut: 'EN_ATTENTE' as const, demande }
            : { statut: 'ACTIF' as const, activeAt: new Date(), demande: { ...demande, essaiImmediat: true } }),
      },
    })
    if (!inv && !manuel) {
      await tx.abonnement.create({ data: { userId: u.id, ...ouverture('GRATUIT'), note: 'Ouvert à l’inscription en ligne' } })
    }
    return u
  })
  if (inv) await prisma.invitation.update({ where: { id: inv.id }, data: { accepteeAt: new Date() } })
  if (!inv) await majProspect(user.id)
  if (manuel) { res.status(201).json({ message: 'Compte créé', enAttente: true, suivi: jetonSuivi(user.id) }); return }

  // Session ouverte tout de suite : l'avocat arrive sur le parcours de bienvenue
  res.status(201).json({ message: 'Compte créé', enAttente: false, ...(await ouvrirSession(user, req, res, true)) })
})

/** Commerciaux proposés à l'inscription (« Qui vous a accompagné ? ») : prénom et initiale seulement, la liste est publique. */
router.get('/commerciaux', limiter('commerciaux-publics', 60, 3600), async (_req: Request, res: Response): Promise<void> => {
  const l = await prisma.user.findMany({ where: { role: 'COMMERCIAL', statut: 'ACTIF' }, select: { id: true, prenom: true, nom: true }, orderBy: { prenom: 'asc' } })
  res.json(l.map((c) => ({ id: c.id, nom: `${c.prenom} ${c.nom.charAt(0).toUpperCase()}.` })))
})

/** État d'une demande d'inscription (page « demande en cours », sans session) : jeton de suivi reçu à l'inscription. */
router.get('/demande', limiter('suivi-demande', 120, 3600), async (req: Request, res: Response): Promise<void> => {
  const jeton = typeof req.query.jeton === 'string' ? req.query.jeton : ''
  let id = ''
  try {
    const p = jwt.verify(jeton, process.env.JWT_SECRET!) as { sub?: string; but?: string }
    if (p.but !== 'suivi-demande' || !p.sub) throw new Error()
    id = p.sub
  } catch { res.status(401).json({ error: 'Lien de suivi invalide' }); return }
  const u = await prisma.user.findUnique({ where: { id }, select: { prenom: true, nom: true, statut: true, demande: true, createdAt: true } })
  if (!u) { res.status(404).json({ error: 'Demande introuvable' }); return }
  const d = (u.demande ?? {}) as { cabinet?: string; jours?: string[]; moment?: string }
  res.json({ statut: u.statut, prenom: u.prenom, nom: u.nom, cabinet: d.cabinet ?? null, jours: d.jours ?? [], moment: d.moment ?? null, creeLe: u.createdAt })
})

router.post('/login', limiter('connexion-ip', 300, 900), limiter('connexion', 30, 900, (r) => r.body?.email), async (req: Request, res: Response): Promise<void> => {
  const parse = LoginSchema.safeParse(req.body)
  if (!parse.success) {
    res.status(400).json({ error: parse.error.flatten() })
    return
  }

  const { email, password, seSouvenir } = parse.data

  const ip = req.ip ?? 'ip'
  const [echecsIp, echecsEmail] = (await redisConnection.mget(cleEchecs(email, ip), cleEchecs(email))).map((v) => Number(v) || 0)
  if (echecsIp >= MAX_ECHECS || echecsEmail >= MAX_ECHECS_EMAIL) {
    res.status(429).json({ error: 'Trop de tentatives, réessayez dans 15 minutes' })
    return
  }

  const user = await prisma.user.findUnique({ where: { email } })
  // Toujours une comparaison bcrypt : même temps de réponse que le compte existe ou non
  const ok = await bcrypt.compare(password, user?.passwordHash ?? HASH_FACTICE)
  if (!user || !ok) {
    const [n] = await Promise.all([redisConnection.incr(cleEchecs(email, ip)), redisConnection.incr(cleEchecs(email))])
    if (n === 1) await redisConnection.expire(cleEchecs(email, ip), 900)
    await redisConnection.expire(cleEchecs(email), 900)
    res.status(401).json({ error: `Identifiants incorrects (${Math.max(0, MAX_ECHECS - n)} essais restants)` })
    return
  }
  await redisConnection.del(cleEchecs(email, ip), cleEchecs(email))
  // Vérifié APRÈS le mot de passe : on ne révèle pas l'état d'un compte à qui ne connaît pas le mot de passe
  if (user.statut === 'EN_ATTENTE') { res.status(403).json({ error: "Compte en attente d'activation", statut: user.statut }); return }
  if (user.statut === 'DESACTIVE') { res.status(403).json({ error: 'Compte désactivé', statut: user.statut }); return }

  // Vérification en deux étapes : code WhatsApp avant d'ouvrir la session
  if (user.deuxFacteurs && user.whatsappVerifie && user.whatsappNumero) {
    const ticket = randomBytes(24).toString('hex')
    const code = randomInt(100000, 1000000).toString()
    await redisConnection.set(`2fa:${ticket}`, JSON.stringify({ userId: user.id, code, essais: 0, seSouvenir }), 'EX', 600)
    const ok = await whatsapp.envoyerCodeVerification(user.whatsappNumero, code)
    if (!ok) { res.status(502).json({ error: "Échec d'envoi du code WhatsApp" }); return }
    res.json({ deuxFacteurs: true, ticket })
    return
  }

  res.json(await ouvrirSession(user, req, res, seSouvenir))
})

// M-14 : « renvoyer l'activation » depuis l'écran de connexion. Compte créé par le commercial ou le cabinet et
// jamais activé : un nouveau lien part par e-mail. Réponse identique dans tous les cas (pas d'énumération).
router.post('/activation/renvoyer', limiter('activation-renvoi', 3, 3600, (r) => r.body?.email), async (req: Request, res: Response): Promise<void> => {
  const parse = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: 'Email invalide' }); return }
  const u = await prisma.user.findUnique({ where: { email: parse.data.email }, select: { id: true, email: true, prenom: true, langue: true, statut: true, motDePasseChangeAt: true, doitChangerMdp: true } })
  if (u && u.statut === 'ACTIF' && (u.doitChangerMdp || !u.motDePasseChangeAt) && emailConfigure()) {
    const lien = await lienActivation(u.id)
    const fr = u.langue === 'fr'
    await envoyerEmail({
      to: u.email,
      ...messageSimple({
        langue: u.langue, sujet: fr ? 'Activez votre compte MalafiPro' : 'فعّلوا حسابكم على ملفاتي',
        titre: fr ? `Bonjour ${u.prenom},` : `مرحباً ${u.prenom}،`,
        lignes: [fr ? 'Choisissez votre mot de passe pour ouvrir votre compte. Le lien est valable 7 jours.' : 'اختاروا كلمة مروركم لفتح حسابكم. الرابط صالح لمدة 7 أيام.'],
        bouton: { texte: fr ? 'Activer mon compte' : 'تفعيل الحساب', url: lien },
      }),
    })
  }
  res.json({ ok: true })
})

const DeuxFacteursSchema = z.object({ ticket: z.string().min(10), code: z.string().regex(/^\d{6}$/) })

router.post('/login/2fa', limiter('2fa', 10, 600, (r) => r.body?.ticket), async (req: Request, res: Response): Promise<void> => {
  const parse = DeuxFacteursSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: 'Code invalide' }); return }
  const cle = `2fa:${parse.data.ticket}`
  const brut = await redisConnection.get(cle)
  if (!brut) { res.status(400).json({ error: 'Code expiré, reconnectez-vous' }); return }
  const t = JSON.parse(brut) as { userId: string; code: string; essais: number; seSouvenir?: boolean }
  if (t.code !== parse.data.code) {
    // 5 essais maximum par ticket
    if (t.essais + 1 >= 5) await redisConnection.del(cle)
    else await redisConnection.set(cle, JSON.stringify({ ...t, essais: t.essais + 1 }), 'KEEPTTL')
    res.status(400).json({ error: 'Code invalide' })
    return
  }
  await redisConnection.del(cle)
  const user = await prisma.user.findUnique({ where: { id: t.userId } })
  if (!user) { res.status(400).json({ error: 'Compte introuvable' }); return }
  res.json(await ouvrirSession(user, req, res, t.seSouvenir))
})

// « نسيتم كلمة المرور؟ » : code envoyé par e-mail (Resend) et, si le numéro est vérifié, sur WhatsApp.
// Réponse identique que le compte existe ou non, pour ne pas révéler les adresses inscrites.
router.post('/mot-de-passe/oublie', limiter('oubli-ip', 60, 900), limiter('oubli', 5, 900, (r) => r.body?.email), async (req: Request, res: Response): Promise<void> => {
  const parse = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: 'Email invalide' }); return }
  // Nouvelle demande dans la minute (retour arrière, double clic) : on rend le MÊME ticket, sinon le code déjà
  // reçu ne correspondrait plus. Clé par e-mail, existant ou non, pour ne pas révéler les comptes inscrits.
  const cleAttente = `reset-wait:${parse.data.email}`
  const enCours = await redisConnection.get(cleAttente)
  if (enCours) { res.json({ ticket: enCours }); return }
  const ticket = randomBytes(24).toString('hex')
  await redisConnection.set(cleAttente, ticket, 'EX', 60)
  const user = await prisma.user.findUnique({ where: { email: parse.data.email }, select: { id: true, email: true, prenom: true, statut: true, whatsappVerifie: true, whatsappNumero: true, langue: true } })
  const parWhatsapp = !!(user?.whatsappVerifie && user.whatsappNumero)
  // Demande d'inscription pas encore activée : pas de code (le compte ne peut pas encore se connecter)
  if (user && user.statut !== 'EN_ATTENTE' && (emailConfigure() || parWhatsapp)) {
    const code = randomInt(100000, 1000000).toString()
    await redisConnection.set(`reset:${ticket}`, JSON.stringify({ userId: user.id, code, essais: 0 }), 'EX', 600)
    await Promise.allSettled([
      emailConfigure() ? envoyerEmail({ to: user.email, ...messageCodeReinitialisation(user.prenom, code, user.langue) }) : null,
      parWhatsapp ? whatsapp.envoyerCodeVerification(user.whatsappNumero!, code) : null,
    ])
  }
  res.json({ ticket })
})

const ReinitSchema = z.object({ ticket: z.string().min(10), code: z.string().regex(/^\d{6}$/), nouveau: z.string().min(8) })

router.post('/mot-de-passe/reinitialiser', limiter('reinit', 10, 900, (r) => r.body?.ticket), async (req: Request, res: Response): Promise<void> => {
  const parse = ReinitSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères' }); return }
  const cle = `reset:${parse.data.ticket}`
  const brut = await redisConnection.get(cle)
  if (!brut) { res.status(400).json({ error: 'Code expiré' }); return }
  const t = JSON.parse(brut) as { userId: string; code: string; essais: number }
  if (t.code !== parse.data.code) {
    if (t.essais + 1 >= 5) await redisConnection.del(cle)
    else await redisConnection.set(cle, JSON.stringify({ ...t, essais: t.essais + 1 }), 'KEEPTTL')
    res.status(400).json({ error: 'Code invalide' })
    return
  }
  await redisConnection.del(cle)
  await prisma.user.update({ where: { id: t.userId }, data: { passwordHash: await bcrypt.hash(parse.data.nouveau, 12), motDePasseChangeAt: new Date(), doitChangerMdp: false } })
  await prisma.session.deleteMany({ where: { userId: t.userId } }) // toutes les sessions sont fermées
  const u = await prisma.user.findUnique({ where: { id: t.userId }, select: { email: true } })
  if (u) {
    const ips = await redisConnection.keys(`${cleEchecs(u.email)}:*`).catch(() => [] as string[])
    await redisConnection.del(cleEchecs(u.email), ...ips)
  }
  res.json({ ok: true })
})

// Compte créé par le commercial : l'avocat choisit lui-même son mot de passe (lien à usage unique, 7 jours)
const ActivationSchema = z.object({ jeton: z.string().min(20), motDePasse: z.string().min(8) })

router.get('/activer/:jeton', limiter('activation', 30, 900, (r) => r.params?.jeton), async (req: Request, res: Response): Promise<void> => {
  const userId = await redisConnection.get(`activation:${req.params.jeton}`)
  const user = userId ? await prisma.user.findUnique({ where: { id: userId }, select: { prenom: true, nom: true, email: true } }) : null
  if (!user) { res.status(404).json({ error: 'Lien expiré' }); return }
  res.json(user)
})

router.post('/activer', limiter('activation', 30, 900, (r) => r.body?.jeton), async (req: Request, res: Response): Promise<void> => {
  const parse = ActivationSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères' }); return }
  const cle = `activation:${parse.data.jeton}`
  const userId = await redisConnection.get(cle)
  if (!userId) { res.status(400).json({ error: 'Lien expiré' }); return }
  await redisConnection.del(cle)
  const user = await prisma.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(parse.data.motDePasse, 12), motDePasseChangeAt: new Date(), doitChangerMdp: false } })
  res.json(await ouvrirSession(user, req, res, true))
})

const jetonSession = (userId: string, sessionId: string, jours: number) =>
  jwt.sign({ userId, sessionId }, process.env.JWT_SECRET!, { expiresIn: Math.round(jours * 86_400) })

/**
 * Session « تذكّروني » prolongée à chaque visite (au plus une fois par jour) : un avocat qui revient régulièrement
 * n'est jamais déconnecté. Les sessions courtes (12 h, 1 jour) ne sont pas prolongées.
 */
async function prolongerSession(req: AuthRequest, res: Response): Promise<void> {
  if (!jetonDe(req)?.viaCookie) return
  const s = await prisma.session.findUnique({ where: { id: req.sessionId! }, select: { createdAt: true, expiresAt: true } })
  if (!s || !aProlonger(s)) return
  // updateMany : une déconnexion au même moment a pu supprimer la session, elle ne doit pas revenir
  const { count } = await prisma.session.updateMany({ where: { id: req.sessionId! }, data: { expiresAt: new Date(Date.now() + JOURS_SOUVENIR * 86_400_000) } })
  if (count) poserCookie(res, jetonSession(req.userId!, req.sessionId!, JOURS_SOUVENIR), JOURS_SOUVENIR)
}

/**
 * Ouvre une session : cookie HttpOnly (M-16). Le jeton n'est plus renvoyé au JavaScript de la page.
 * Durées raccourcies : 14 jours avec « تذكّروني », 12 h sans, 1 jour par défaut (avant : 30 j / 12 h / 7 j).
 */
async function ouvrirSession(user: { id: string; email: string; nom: string; prenom: string; role: string; doitChangerMdp?: boolean; langue?: string }, req: Request, res: Response, seSouvenir?: boolean) {
  const jours = seSouvenir === undefined ? 1 : seSouvenir ? JOURS_SOUVENIR : 0.5
  // Se reconnecter pendant les 30 jours annule une demande de suppression
  await prisma.user.updateMany({ where: { id: user.id, suppressionDemandeeAt: { not: null } }, data: { suppressionDemandeeAt: null } })
  const session = await prisma.session.create({
    data: {
      userId: user.id,
      token: crypto.randomUUID(),
      expiresAt: new Date(Date.now() + jours * 86_400_000),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    },
  })

  poserCookie(res, jetonSession(user.id, session.id, jours), jours)
  return {
    user: { id: user.id, email: user.email, nom: user.nom, prenom: user.prenom, role: user.role, doitChangerMdp: !!user.doitChangerMdp, langue: user.langue ?? 'ar' },
  }
}

// Ancien onglet qui garde le jeton dans localStorage : il l'échange une fois contre le cookie HttpOnly, puis l'oublie
router.post('/cookie', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const session = await prisma.session.findUnique({ where: { id: req.sessionId! }, select: { expiresAt: true } })
  const jeton = jetonDe(req)
  if (!session || !jeton) { res.status(401).json({ error: 'Session invalide ou expirée' }); return }
  poserCookie(res, jeton.token, Math.max(0.01, (session.expiresAt.getTime() - Date.now()) / 86_400_000))
  res.json({ ok: true })
})

router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  // Sans requireAuth : un cookie expiré doit pouvoir être effacé
  const jeton = jetonDe(req)
  if (jeton) {
    try {
      const payload = jwt.verify(jeton.token, process.env.JWT_SECRET!) as { sessionId: string }
      await prisma.session.delete({ where: { id: payload.sessionId } })
    } catch {}
  }
  effacerCookie(res)
  res.json({ message: 'Déconnecté' })
})

router.get('/me', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  await prolongerSession(req, res).catch((e) => logger.warn(`Session non prolongée : ${e}`)) // jamais bloquant
  const user = await prisma.user.findUnique({
    where: { id: req.userId! },
    select: {
      id: true, email: true, nom: true, prenom: true, telephone: true,
      whatsappNumero: true, whatsappVerifie: true, role: true,
      deuxFacteurs: true, motDePasseChangeAt: true, doitChangerMdp: true, suppressionDemandeeAt: true, createdAt: true, barreau: true, avatar: true, langue: true,
      cabinet: { select: { id: true, nom: true } },
      // Champs choisis : la note interne du commercial ne doit pas arriver chez l'avocat
      abonnements: {
        where: { statut: 'ACTIF' as const }, take: 1,
        select: { id: true, plan: true, statut: true, maxDossiers: true, dateDebut: true, dateFin: true, estFondateur: true, essaiJusquAu: true, payeJusquAu: true },
      },
    },
  })
  const a = await abonnementDe(req.userId!)
  const d = droitsDe(a)
  res.json(user && { ...user, bloque: user.role !== 'ADMIN' && estBloque(a), droits: DROITS.filter((x) => !req.droitsRetires!.includes(x)), offre: { plan: d.plan, ia: d.ia !== 0 || user.role === 'ADMIN' } })
})

const ProfilSchema = z.object({
  barreau: z.string().trim().max(120).optional(),
  nom: champNom.optional(),
  prenom: champNom.optional(),
  telephone: champTelephone.optional(),
  // Photo déjà réduite par le navigateur (192 px) ; null = retirer
  avatar: z.string().max(300_000).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/).nullable().optional(),
  langue: z.enum(['ar', 'fr']).optional(),
})

router.patch('/me', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = ProfilSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const u = await prisma.user.update({ where: { id: req.userId! }, data: parse.data, select: { id: true, nom: true, prenom: true, telephone: true, barreau: true, avatar: true, langue: true } })
  res.json(u)
})

const MotDePasseSchema = z.object({ actuel: z.string().min(1), nouveau: z.string().min(8) })

router.post('/mot-de-passe', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = MotDePasseSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères' }); return }
  const user = await prisma.user.findUnique({ where: { id: req.userId! } })
  if (!user || !(await bcrypt.compare(parse.data.actuel, user.passwordHash))) { res.status(400).json({ error: 'Mot de passe actuel incorrect' }); return }
  if (parse.data.nouveau === parse.data.actuel) { res.status(400).json({ error: user.doitChangerMdp ? 'Choisissez un mot de passe différent du mot de passe provisoire' : 'Choisissez un mot de passe différent de l\'actuel' }); return }
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(parse.data.nouveau, 12), motDePasseChangeAt: new Date(), doitChangerMdp: false } })
  // Les autres appareils sont déconnectés
  await prisma.session.deleteMany({ where: { userId: user.id, NOT: { id: req.sessionId } } })
  res.json({ ok: true })
})

router.get('/sessions', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const sessions = await prisma.session.findMany({
    where: { userId: req.userId!, expiresAt: { gt: new Date() } },
    select: { id: true, userAgent: true, createdAt: true, expiresAt: true, ipAddress: true },
    orderBy: { createdAt: 'desc' },
  })
  // IP masquée (dernier octet / derniers groupes) : assez pour reconnaître son réseau, sans exposer l'adresse complète
  const masquer = (ip: string | null) => !ip ? null : ip.includes(':') && !ip.startsWith('::ffff:') ? ip.split(':').slice(0, 3).join(':') + ':…' : ip.replace(/^::ffff:/, '').replace(/\.\d+$/, '.…')
  res.json(sessions.map(({ ipAddress, ...s }) => ({ ...s, ip: masquer(ipAddress), actuelle: s.id === req.sessionId })))
})

router.delete('/sessions/autres', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const r = await prisma.session.deleteMany({ where: { userId: req.userId!, NOT: { id: req.sessionId } } })
  res.json({ ok: true, fermees: r.count })
})

// Fermer UNE session (appareil perdu, ordinateur du tribunal) : jamais la session courante (c'est « Déconnexion »)
router.delete('/sessions/:id', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.params.id === req.sessionId) { res.status(400).json({ error: 'Session courante : utilisez la déconnexion' }); return }
  const r = await prisma.session.deleteMany({ where: { id: req.params.id, userId: req.userId! } })
  res.json({ ok: true, fermees: r.count })
})

router.patch('/deux-facteurs', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const actif = req.body?.actif === true
  // Arrêter la double vérification baisse la sécurité du compte : mot de passe redemandé
  if (!actif && !(await verifierMotDePasse(req.userId!, req.body?.motDePasse))) { res.status(400).json({ error: 'Mot de passe actuel incorrect' }); return }
  const user = await prisma.user.findUnique({ where: { id: req.userId! }, select: { whatsappVerifie: true } })
  if (actif && !user?.whatsappVerifie) { res.status(400).json({ error: "Confirmez d'abord votre numéro WhatsApp" }); return }
  await prisma.user.update({ where: { id: req.userId! }, data: { deuxFacteurs: actif } })
  res.json({ ok: true, deuxFacteurs: actif })
})

// Paramètres › تصدير بياناتي : tout ce que l'avocat a saisi ou que nous avons calculé.
// POST + mot de passe : une session volée ne suffit plus pour emporter toutes les données du cabinet.
router.post('/export', requireAuth, limiter('export', 5, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  if (!(await verifierMotDePasse(req.userId!, req.body?.motDePasse))) { res.status(400).json({ error: 'Mot de passe actuel incorrect' }); return }
  const [user, dossiers, documents, conversations, clients, factures, reglements, memoire, notes, pieces] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.userId! }, select: { email: true, nom: true, prenom: true, telephone: true, whatsappNumero: true, createdAt: true, preferences: true } }),
    prisma.dossier.findMany({ where: { userId: req.userId! }, include: { evenements: true, echeances: true } }),
    prisma.document.findMany({ where: { userId: req.userId! } }),
    prisma.conversation.findMany({ where: { userId: req.userId! }, include: { messages: { select: { role: true, contenu: true, createdAt: true } } } }),
    prisma.client.findMany({ where: { userId: req.userId! }, include: { interactions: true } }),
    prisma.facture.findMany({ where: { userId: req.userId! } }),
    prisma.reglement.findMany({ where: { userId: req.userId! } }),
    prisma.memoireAvocat.findMany({ where: { userId: req.userId! }, select: { type: true, texte: true, actif: true, createdAt: true } }), // mémoire de l'assistant
    prisma.noteDossier.findMany({ where: { userId: req.userId! } }),
    prisma.pieceDossier.findMany({ where: { dossier: { userId: req.userId! } }, select: { id: true, dossierId: true, nom: true, mime: true, taille: true, texte: true, createdAt: true } }), // fichiers : téléchargés un par un depuis le dossier
  ])
  res.setHeader('Content-Disposition', `attachment; filename="malafipro-export-${new Date().toISOString().slice(0, 10)}.json"`)
  res.json({ exporteLe: new Date(), compte: user, dossiers, documents, conversations, clients, factures, reglements, memoire, notes, pieces })
})

// Paramètres › حذف الحساب : suppression définitive 30 jours plus tard (purge dans le job des délais)
router.post('/suppression', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  if (!(await verifierMotDePasse(req.userId!, req.body?.motDePasse))) { res.status(400).json({ error: 'Mot de passe actuel incorrect' }); return }
  await prisma.user.update({ where: { id: req.userId! }, data: { suppressionDemandeeAt: new Date() } })
  await prisma.session.deleteMany({ where: { userId: req.userId! } })
  effacerCookie(res)
  res.json({ ok: true })
})

router.delete('/suppression', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  await prisma.user.update({ where: { id: req.userId! }, data: { suppressionDemandeeAt: null } })
  res.json({ ok: true })
})

/* ─── Équipe ─────────────────────────────────────────────────────────────── */

router.get('/equipe', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const me = await prisma.user.findUnique({ where: { id: req.userId! }, select: { cabinetId: true, role: true } })
  const membres = me?.cabinetId
    ? await prisma.user.findMany({ where: { cabinetId: me.cabinetId, suppressionDemandeeAt: null }, select: { id: true, nom: true, prenom: true, email: true, role: true, droitsRetires: true, doitChangerMdp: true }, orderBy: { createdAt: 'asc' } })
    : await prisma.user.findMany({ where: { id: req.userId! }, select: { id: true, nom: true, prenom: true, email: true, role: true } })
  const invitations = await prisma.invitation.findMany({
    where: { accepteeAt: null, createdAt: { gt: new Date(Date.now() - INVITATION_JOURS * 86_400_000) }, invitant: me?.cabinetId ? { cabinetId: me.cabinetId } : { id: req.userId! } },
    select: { id: true, email: true, role: true, token: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  })
  const places = await placesCabinet(req.userId!, me?.cabinetId ?? null)
  // Seul le responsable (ou l'avocat seul, avant la création du cabinet) gère les invitations
  const gestionnaire = !me?.cabinetId || me.role === 'ASSOCIE_GERANT'
  res.json({ membres, invitations: gestionnaire ? invitations : [], places, peutInviter: gestionnaire && !!places && (places.max < 0 || places.utilisees < places.max) })
})

const INVITATION_JOURS = 14

/** Places du cabinet : membres + invitations encore valables. `null` = l'offre ne permet pas d'inviter. */
async function placesCabinet(userId: string, cabinetId: string | null) {
  const { plan, utilisateurs: max } = droitsDe(await abonnementDe(userId))
  if (max === 1) return null
  const depuis = new Date(Date.now() - INVITATION_JOURS * 86_400_000)
  const [membres, enAttente] = cabinetId
    ? await Promise.all([
        prisma.user.count({ where: { cabinetId, suppressionDemandeeAt: null } }),
        prisma.invitation.count({ where: { accepteeAt: null, createdAt: { gt: depuis }, invitant: { cabinetId } } }),
      ])
    : [1, 0]
  return { max, utilisees: membres + enAttente, secretaireSeulement: secretaireSeulement(plan) }
}

const InvitationSchema = z.object({ email: z.string().trim().toLowerCase().email(), role: z.enum(['AVOCAT', 'SECRETAIRE']) })

router.post('/equipe/invitations', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = InvitationSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const me = await prisma.user.findUnique({ where: { id: req.userId! }, select: { id: true, nom: true, cabinetId: true, role: true } })
  if (!me) { res.status(404).json({ error: 'Compte introuvable' }); return }
  // Dans un cabinet, seul le responsable invite (une secrétaire ne doit pas pouvoir ajouter des membres)
  if (me.cabinetId && me.role !== 'ASSOCIE_GERANT') { res.status(403).json({ error: 'Réservé au responsable du cabinet' }); return }
  // Vente directe : inviter = utilisateurs supplémentaires, dans la limite de l'offre
  const places = await placesCabinet(me.id, me.cabinetId)
  if (!places) { res.status(403).json({ error: 'Offre payante requise pour inviter' }); return }
  if (places.secretaireSeulement && parse.data.role !== 'SECRETAIRE') { res.status(403).json({ error: 'Offre Essentiel : une secrétaire seulement' }); return }
  if (places.max >= 0 && places.utilisees >= places.max) { res.status(403).json({ error: "Limite d'utilisateurs atteinte" }); return }
  if (await prisma.user.findUnique({ where: { email: parse.data.email }, select: { id: true } })) { res.status(409).json({ error: 'Email déjà utilisé' }); return }
  // Première invitation : le cabinet est créé, l'invitant en devient le responsable.
  if (!me.cabinetId) {
    const cab = await prisma.cabinet.create({ data: { nom: `مكتب ذ. ${me.nom}` } })
    await prisma.user.update({ where: { id: me.id }, data: { cabinetId: cab.id, role: 'ASSOCIE_GERANT' } })
  }
  const inv = await prisma.invitation.create({
    data: { email: parse.data.email, role: parse.data.role, token: randomBytes(24).toString('hex'), invitantId: me.id },
    select: { id: true, email: true, role: true, token: true, createdAt: true },
  })
  // T-09 : l'invitation part elle-même par e-mail (le lien reste affiché pour un envoi WhatsApp)
  const lien = `${process.env.WEB_URL ?? ''}/register?invitation=${inv.token}`
  const envoye = emailConfigure() && await envoyerEmail({ to: inv.email, ...messageInvitation(me.nom, lien, req) })
  res.status(201).json({ ...inv, lien, emailEnvoye: !!envoye })
})

router.delete('/equipe/invitations/:id', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const r = await prisma.invitation.deleteMany({ where: { id: req.params.id, invitantId: req.userId!, accepteeAt: null } })
  res.json({ ok: true, supprimees: r.count })
})

const champDroits = z.array(z.enum(DROITS)).max(DROITS.length)
const MembreSchema = z.object({
  prenom: champNom, nom: champNom, email: z.string().trim().toLowerCase().email(),
  role: z.enum(['AVOCAT', 'SECRETAIRE']), droitsRetires: champDroits.optional(),
})
const ModifMembreSchema = z.object({ role: z.enum(['AVOCAT', 'SECRETAIRE']).optional(), droitsRetires: champDroits.optional() })

/** T-09 : droits par rôle. Une secrétaire ne reçoit ni la facturation, ni l'IA, ni la suppression de dossiers (modifiable). */
const DROITS_RETIRES_SECRETAIRE = ['FACTURATION', 'IA', 'SUPPRESSION_DOSSIERS'] as const

function messageInvitation(nomResponsable: string, lien: string, req: AuthRequest) {
  const fr = req.headers['accept-language']?.startsWith('fr')
  return messageSimple({
    langue: fr ? 'fr' : 'ar',
    sujet: fr ? `Invitation à rejoindre le cabinet de Me ${nomResponsable} sur MalafiPro` : `دعوة للانضمام إلى مكتب ذ. ${nomResponsable} على ملفاتي`,
    titre: fr ? 'Vous êtes invité(e) sur MalafiPro' : 'تمت دعوتكم إلى ملفاتي',
    lignes: [fr ? `Me ${nomResponsable} vous invite à suivre les dossiers du cabinet. Choisissez votre mot de passe avec le lien ci-dessous (valable 14 jours).` : `يدعوكم ذ. ${nomResponsable} لمتابعة ملفات المكتب. اختاروا كلمة مروركم من الرابط أدناه (صالح 14 يوماً).`],
    bouton: { texte: fr ? 'Rejoindre le cabinet' : 'الانضمام إلى المكتب', url: lien },
  })
}

/** Responsable du cabinet (ou avocat seul avec une offre cabinet, avant la création du cabinet). */
async function responsable(req: AuthRequest) {
  const me = await prisma.user.findUnique({ where: { id: req.userId! }, select: { id: true, nom: true, prenom: true, cabinetId: true, role: true, langue: true } })
  return me && (!me.cabinetId || me.role === 'ASSOCIE_GERANT') ? me : null
}
/** Membre du cabinet du responsable (jamais lui-même). */
async function membreDuCabinet(req: AuthRequest, id: string) {
  const me = await responsable(req)
  if (!me?.cabinetId || id === me.id) return null
  const m = await prisma.user.findFirst({ where: { id, cabinetId: me.cabinetId, suppressionDemandeeAt: null }, select: { id: true, email: true } })
  return m && { me, m }
}

// Le responsable crée directement le compte : mot de passe provisoire affiché, à changer à la 1re connexion
router.post('/equipe/membres', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = MembreSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const d = parse.data
  const me = await responsable(req)
  if (!me) { res.status(403).json({ error: 'Réservé au responsable du cabinet' }); return }
  const places = await placesCabinet(me.id, me.cabinetId)
  if (!places) { res.status(403).json({ error: 'Offre payante requise pour inviter' }); return }
  if (places.secretaireSeulement && parse.data.role !== 'SECRETAIRE') { res.status(403).json({ error: 'Offre Essentiel : une secrétaire seulement' }); return }
  if (places.max >= 0 && places.utilisees >= places.max) { res.status(403).json({ error: "Limite d'utilisateurs atteinte" }); return }
  if (!emailAutorise(d.email)) { res.status(400).json({ error: 'Adresse e-mail non acceptée' }); return }
  if (await prisma.user.findUnique({ where: { email: d.email }, select: { id: true } })) { res.status(409).json({ error: 'Email déjà utilisé' }); return }
  // Plus de mot de passe provisoire à transmettre (T-09) : le membre choisit le sien depuis le lien reçu par e-mail
  const inutilisable = motDePasseProvisoire() + randomBytes(16).toString('hex')
  const droitsRetires = d.droitsRetires ?? (d.role === 'SECRETAIRE' ? [...DROITS_RETIRES_SECRETAIRE] : [])
  const membre = await prisma.$transaction(async (tx) => {
    let cabinetId = me.cabinetId
    if (!cabinetId) { // premier membre : le cabinet est créé, l'avocat en devient le responsable
      cabinetId = (await tx.cabinet.create({ data: { nom: `مكتب ذ. ${me.nom}` } })).id
      await tx.user.update({ where: { id: me.id }, data: { cabinetId, role: 'ASSOCIE_GERANT' } })
    }
    return tx.user.create({
      data: {
        prenom: d.prenom, nom: d.nom, email: d.email, role: d.role, droitsRetires, cabinetId,
        statut: 'ACTIF', activeAt: new Date(), passwordHash: await bcrypt.hash(inutilisable, 12), doitChangerMdp: true,
        langue: me.langue, // même langue que le responsable (modifiable ensuite dans ses Paramètres)
      },
      select: { id: true },
    })
  })
  const lien = await lienActivation(membre.id, 14)
  const envoye = emailConfigure() && await envoyerEmail({ to: d.email, ...messageInvitation(me.nom, lien, req) })
  if (!envoye) logger.info(`Membre ${membre.id} créé : e-mail d'invitation non envoyé (service e-mail non configuré), lien à partager`)
  res.status(201).json({ id: membre.id, lienActivation: lien, emailEnvoye: !!envoye, droitsRetires })
})

router.patch('/equipe/membres/:id', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = ModifMembreSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: 'Rôle invalide' }); return }
  const ok = await membreDuCabinet(req, req.params.id)
  if (!ok) { res.status(403).json({ error: 'Réservé au responsable du cabinet' }); return }
  if (parse.data.role === 'AVOCAT' && (await placesCabinet(ok.me.id, ok.me.cabinetId))?.secretaireSeulement) { res.status(403).json({ error: 'Offre Essentiel : une secrétaire seulement' }); return }
  await prisma.user.update({ where: { id: ok.m.id }, data: parse.data })
  res.json({ ok: true, maj: 1 })
})

router.post('/equipe/membres/:id/reinitialiser-mdp', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const ok = await membreDuCabinet(req, req.params.id)
  if (!ok) { res.status(403).json({ error: 'Réservé au responsable du cabinet' }); return }
  // Nouveau lien pour choisir son mot de passe (aucun mot de passe en clair ne transite par le responsable)
  const inutilisable = motDePasseProvisoire() + randomBytes(16).toString('hex')
  await prisma.user.update({ where: { id: ok.m.id }, data: { passwordHash: await bcrypt.hash(inutilisable, 12), doitChangerMdp: true } })
  await prisma.session.deleteMany({ where: { userId: ok.m.id } })
  await redisConnection.del(`login-echec:${ok.m.email.toLowerCase()}`)
  const lien = await lienActivation(ok.m.id, 14)
  const envoye = emailConfigure() && await envoyerEmail({ to: ok.m.email, ...messageInvitation(ok.me.nom, lien, req) })
  res.json({ lienActivation: lien, emailEnvoye: !!envoye })
})

// Retrait d'un membre : ses dossiers et rendez-vous passent au responsable (le cabinet ne perd rien),
// accès coupé tout de suite, compte effacé par la purge à J+30 (Paramètres › حذف الحساب).
router.delete('/equipe/membres/:id', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const ok = await membreDuCabinet(req, req.params.id)
  if (!ok) { res.status(403).json({ error: 'Réservé au responsable du cabinet' }); return }
  const { me, m } = ok
  await prisma.$transaction([
    // Dossier déjà suivi aussi par le responsable : on garde le sien (contrainte d'unicité), l'autre part avec la purge
    prisma.$executeRaw`UPDATE "Dossier" d SET "userId" = ${me.id} WHERE d."userId" = ${m.id} AND NOT EXISTS (
      SELECT 1 FROM "Dossier" p WHERE p."userId" = ${me.id} AND p."anneeDossier" = d."anneeDossier" AND p."codeRole" = d."codeRole"
        AND p."numeroDossier" = d."numeroDossier" AND p.tribunal = d.tribunal)`,
    prisma.rendezVous.updateMany({ where: { userId: m.id }, data: { userId: me.id } }),
    prisma.user.update({ where: { id: m.id }, data: { statut: 'DESACTIVE', suppressionDemandeeAt: new Date() } }),
    prisma.session.deleteMany({ where: { userId: m.id } }),
  ])
  res.json({ ok: true })
})

const TelephoneSchema = z.object({ telephone: z.string().regex(/^\+?[\d\s]{9,16}$/) })

/** Cause lisible d'un refus Meta : la plupart ne viennent pas du numéro saisi mais de la configuration. */
function raisonEchecWhatsapp(code: number | null): string {
  switch (code) {
    case -1: return "Échec d'envoi WhatsApp : service non configuré"
    case -2: return "Échec d'envoi WhatsApp : service déconnecté"
    case -3: return "Échec d'envoi WhatsApp : ce numéro n'a pas WhatsApp"
    case 190: return "Échec d'envoi WhatsApp : jeton Meta expiré"
    case 131030: return "Échec d'envoi WhatsApp : numéro non autorisé (compte Meta en mode test)"
    case 131047: case 131026: return "Échec d'envoi WhatsApp : modèle de message requis"
    case 132001: return "Échec d'envoi WhatsApp : modèle introuvable"
    case 100: return "Échec d'envoi WhatsApp : paramètres refusés par Meta"
    default: return "Échec d'envoi WhatsApp"
  }
}

router.post('/whatsapp/envoyer-code', requireAuth, limiter('wa-code', 6, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = TelephoneSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: 'Numéro requis' }); return }
  const telephone = parse.data.telephone.replace(/\s/g, '')

  // Renvoi limité : un code par minute
  if (await redisConnection.get(`wa-otp-wait:${req.userId}`)) {
    res.status(429).json({ error: 'Patientez une minute avant de renvoyer le code' })
    return
  }
  const code = randomInt(100000, 1000000).toString()

  const ok = await whatsapp.envoyerCodeVerification(telephone, code)
  if (!ok) {
    res.status(502).json({ error: raisonEchecWhatsapp(whatsapp.derniereErreur), codeMeta: whatsapp.derniereErreur })
    return
  }

  // Le numéro reste EN ATTENTE avec le code : il ne remplace l'actuel qu'une fois confirmé.
  // (Avant : écrit tout de suite, alors que « vérifié » restait vrai → alertes vers un numéro non confirmé.)
  await redisConnection.set(`wa-otp:${req.userId}`, JSON.stringify({ code, essais: 0, numero: telephone }), 'EX', 600)
  await redisConnection.set(`wa-otp-wait:${req.userId}`, '1', 'EX', 60)

  res.json({ message: 'Code envoyé', renvoiDans: 60 })
})

router.post('/whatsapp/verifier-code', requireAuth, limiter('wa-verif', 15, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const code = String(req.body?.code ?? '')
  if (!/^\d{6}$/.test(code)) {
    res.status(400).json({ error: 'Code requis' })
    return
  }

  const cle = `wa-otp:${req.userId}`
  const brut = await redisConnection.get(cle)
  if (!brut) {
    res.status(400).json({ error: 'Code expiré' })
    return
  }
  const otp = JSON.parse(brut) as { code: string; essais: number; numero?: string }
  if (otp.code !== code) {
    if (otp.essais + 1 >= 5) await redisConnection.del(cle)
    else await redisConnection.set(cle, JSON.stringify({ ...otp, essais: otp.essais + 1 }), 'KEEPTTL')
    res.status(400).json({ error: 'Code invalide' })
    return
  }
  await redisConnection.del(cle)

  await prisma.user.update({
    where: { id: req.userId! },
    data: { whatsappVerifie: true, ...(otp.numero ? { whatsappNumero: otp.numero } : {}) },
  })

  res.json({ message: 'WhatsApp vérifié' })
})

export default router
