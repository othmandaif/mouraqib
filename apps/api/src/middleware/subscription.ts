import { Response, NextFunction } from 'express'
import { prisma } from '../utils/prisma'
import { AuthRequest } from './auth'
import { abonnementDe } from '../services/abonnements/rappelsAbonnement'
import { droitsDe, type Droits } from '../services/abonnements/offres'
import { consommerIA, raisonnementDisponible } from '../services/abonnements/quotaIA'

/** Limites du compte aujourd'hui (offre du cabinet pour un membre). */
export const droitsCompte = async (userId: string): Promise<Droits> => droitsDe(await abonnementDe(userId))

/** Nombre maximal de dossiers de l'offre atteint ? (-1 = illimité) */
export async function limiteAtteinte(req: Pick<AuthRequest, 'userId' | 'equipe'>): Promise<boolean> {
  const m = (await droitsCompte(req.userId!)).maxDossiers
  return m >= 0 && (await prisma.dossier.count({ where: { userId: { in: req.equipe! }, estActif: true } })) >= m
}

/**
 * Ajout d'un dossier : refusé seulement quand la limite de l'offre est atteinte. Les dossiers déjà suivis continuent
 * d'être surveillés et alertés dans tous les cas : un délai ne doit jamais être manqué pour une question de facture.
 */
export async function verifierAjoutDossier(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  // Le compte admin gère les avocats et les abonnements : il ne suit pas de dossiers
  if (req.userRole === 'ADMIN') { res.status(403).json({ error: 'Réservé aux avocats' }); return }
  if (await limiteAtteinte(req)) { res.status(403).json({ error: 'Limite de dossiers atteinte', code: 'LIMITE_DOSSIERS' }); return }
  next()
}

async function refuserSansIA(req: AuthRequest, res: Response): Promise<Droits | null> {
  const d = await droitsCompte(req.userId!)
  if (d.ia !== 0) return d
  res.status(403).json({ error: 'Assistant non compris dans votre offre', code: 'OFFRE_SANS_IA' })
  return null
}

/** Offre avec assistant, sans compter la demande (approuver une action déjà préparée). */
export async function exigerOffreIA(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  if (req.userRole === 'ADMIN' || await refuserSansIA(req, res)) next()
}

/**
 * Fonctions IA (assistant, rédaction, analyse, dictée, rapport) : comprises dans l'offre, et comptées dans le quota du
 * mois. La consultation (GET) reste toujours possible.
 */
export async function verifierAbonnementIA(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  if (req.method === 'GET' || req.userRole === 'ADMIN') { next(); return }
  const d = await refuserSansIA(req, res)
  if (!d) return
  if (!(await consommerIA(req.cabinetId ?? req.userId!, d.ia))) {
    res.status(403).json({ error: 'Quota mensuel de l’assistant atteint', code: 'QUOTA_IA' })
    return
  }
  req.iaPremium = d.iaPremium && await raisonnementDisponible(req.userId!)
  next()
}
