import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../utils/prisma'
import { abonnementActif } from '../services/abonnements/rappelsAbonnement'
import { estBloque } from '../services/abonnements/offres'


export interface AuthRequest extends Request {
  userId?: string
  userRole?: string
  sessionId?: string
  /** Cabinet du compte (null = avocat seul). */
  cabinetId?: string | null
  /**
   * Comptes dont on partage les dossiers, délais et agenda : tout le cabinet, sinon soi-même.
   * À utiliser comme `userId: { in: req.equipe }` dans toute requête sur les dossiers.
   */
  equipe?: string[]
  /** Droits retirés par le responsable du cabinet (voir DROITS). */
  droitsRetires?: string[]
  /** Offre Premium : modèle le plus puissant pour cette demande (posé par verifierAbonnementIA). */
  iaPremium?: boolean
}

/** Droits qu'un responsable de cabinet peut retirer à un membre. */
export const DROITS = ['SUPPRESSION_DOSSIERS', 'CRM', 'FACTURATION', 'IA'] as const
export type Droit = (typeof DROITS)[number]

/**
 * M-16 : la session voyage dans un cookie HttpOnly (illisible par le JavaScript de la page, donc par une faille XSS).
 * L'en-tête « Authorization: Bearer » reste accepté (anciens onglets, outils). Cookie + écriture : l'en-tête
 * X-Requested-With est exigé (un autre site ne peut pas l'envoyer sans passer le contrôle CORS) : pas de CSRF.
 */
export const COOKIE_SESSION = 'malafipro_session'

export function lireCookie(req: Request, nom: string): string | undefined {
  const brut = req.headers.cookie
  if (!brut) return undefined
  for (const part of brut.split(';')) {
    const i = part.indexOf('=')
    if (i > 0 && part.slice(0, i).trim() === nom) return decodeURIComponent(part.slice(i + 1).trim())
  }
  return undefined
}

/** Jeton de la requête : en-tête Bearer d'abord, sinon cookie de session. */
export function jetonDe(req: Request): { token: string; viaCookie: boolean } | null {
  const header = req.headers.authorization
  if (header?.startsWith('Bearer ') && header.length > 20) return { token: header.slice(7), viaCookie: false }
  const c = lireCookie(req, COOKIE_SESSION)
  return c ? { token: c, viaCookie: true } : null
}

/** Ce qui reste ouvert à un compte bloqué : savoir qu'il l'est, voir qui contacter, emporter ses données, se déconnecter. */
const OUVERT_SI_BLOQUE = [/^GET \/api\/v1\/auth\/me(\?|$)/, /^POST \/api\/v1\/auth\/(logout|mot-de-passe|export)(\?|$)/, /^GET \/api\/v1\/abonnements\/current(\?|$)/]

/** Tout ce qu'un commercial (vendeur extérieur) peut appeler. Liste fermée : une nouvelle route lui est refusée d'office. */
const OUVERT_COMMERCIAL = [/^\w+ \/api\/v1\/commercial(\/|\?|$)/, /^(GET|PATCH) \/api\/v1\/auth\/me(\?|$)/, /^POST \/api\/v1\/auth\/(logout|mot-de-passe)(\?|$)/]

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  if (req.userId) { next(); return } // déjà authentifié par le routeur parent (contrôle des droits) : pas de 2e lecture
  const jeton = jetonDe(req)
  if (!jeton) {
    res.status(401).json({ error: 'Token manquant' })
    return
  }
  if (jeton.viaCookie && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers['x-requested-with'] !== 'malafipro') {
    res.status(403).json({ error: 'Requête refusée' })
    return
  }

  const token = jeton.token

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string; sessionId: string }

    const session = await prisma.session.findUnique({
      where: { id: payload.sessionId },
      select: { id: true, userId: true, expiresAt: true, user: { select: { role: true, statut: true, doitChangerMdp: true, cabinetId: true, droitsRetires: true } } },
    })

    if (!session || session.expiresAt < new Date() || session.userId !== payload.userId) {
      res.status(401).json({ error: 'Session invalide ou expirée' })
      return
    }

    // Compte désactivé par le commercial : accès coupé immédiatement, même avec une session encore valide
    if (session.user.statut !== 'ACTIF') {
      res.status(403).json({ error: 'Compte désactivé' })
      return
    }

    // Mot de passe provisoire : seules la lecture du compte, le changement de mot de passe et la déconnexion passent
    if (session.user.doitChangerMdp && !/^\/api\/v1\/auth\/(me|mot-de-passe|logout)(\?|$)/.test(req.originalUrl)) {
      res.status(403).json({ error: 'Mot de passe provisoire à changer' })
      return
    }

    // Essai ou abonnement payé terminé : plus aucune action, pour tout le cabinet, jusqu'au déblocage par l'admin
    const { role, cabinetId } = session.user
    if (role === 'COMMERCIAL' && !OUVERT_COMMERCIAL.some((r) => r.test(`${req.method} ${req.originalUrl}`))) {
      res.status(403).json({ error: 'Accès refusé' })
      return
    }
    if (role !== 'ADMIN' && !OUVERT_SI_BLOQUE.some((r) => r.test(`${req.method} ${req.originalUrl}`))
      && estBloque(await abonnementActif(payload.userId, cabinetId))) {
      res.status(403).json({ error: 'Compte bloqué : abonnement terminé', code: 'COMPTE_BLOQUE' })
      return
    }

    req.userId = payload.userId
    req.userRole = session.user.role
    req.sessionId = session.id
    req.cabinetId = session.user.cabinetId
    // Le responsable et l'avocat seul ont toujours tous les droits
    req.droitsRetires = session.user.cabinetId && session.user.role !== 'ASSOCIE_GERANT' ? session.user.droitsRetires : []
    // Membres actifs du cabinet : un membre désactivé garde ses dossiers visibles pour l'équipe
    req.equipe = session.user.cabinetId
      ? (await prisma.user.findMany({ where: { cabinetId: session.user.cabinetId }, select: { id: true } })).map((u) => u.id)
      : [payload.userId]
    next()
  } catch {
    res.status(401).json({ error: 'Token invalide' })
  }
}

/** Refuse l'accès si le responsable du cabinet a retiré ce droit au membre. */
export function exigerDroit(droit: Droit) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (req.droitsRetires?.includes(droit)) { res.status(403).json({ error: 'Droit non accordé par le responsable du cabinet' }); return }
    next()
  }
}

/** Actions qui retirent un dossier du suivi (suppression, archivage) : selon le droit du membre. */
export const sansSecretaire = exigerDroit('SUPPRESSION_DOSSIERS')

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.userRole || !roles.includes(req.userRole)) {
      res.status(403).json({ error: 'Accès refusé' })
      return
    }
    next()
  }
}
