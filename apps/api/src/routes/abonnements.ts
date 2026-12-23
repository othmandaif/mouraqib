import { Router, Request, Response } from 'express'
import { prisma } from '../utils/prisma'
import { requireAuth, AuthRequest } from '../middleware/auth'
import { OFFRES, PLANS_VENDUS, droitsDe, etatAbonnement, prixDe } from '../services/abonnements/offres'
import { abonnementDe } from '../services/abonnements/rappelsAbonnement'
import { usageIA } from '../services/abonnements/quotaIA'
import { stockageUtilise } from '../services/pieces/usage'
import { espaceDe } from '../services/facturation/factures'

// Vente directe : les comptes et les paiements sont gérés par le commercial (routes /admin).
// Plus de paiement en ligne CMI.
const router = Router()

router.get('/current', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  // Membre d'un cabinet : l'abonnement est celui du cabinet (porté par le responsable)
  const abonnement = await abonnementDe(req.userId!)
  const droits = droitsDe(abonnement)
  const [dossierCount, clients, stockage, ia, utilisateurs] = await Promise.all([
    prisma.dossier.count({ where: { userId: { in: req.equipe! }, estActif: true } }),
    prisma.facture.findMany({ where: { espace: espaceDe(req) }, distinct: ['clientId'], select: { clientId: true } }),
    stockageUtilise(req.equipe!), usageIA(req.cabinetId ?? req.userId!),
    prisma.user.count({ where: { id: { in: req.equipe! }, statut: 'ACTIF', suppressionDemandeeAt: null } }),
  ])
  res.json({
    abonnement: abonnement && {
      plan: abonnement.plan,
      estFondateur: abonnement.estFondateur,
      prixMensuel: prixDe(abonnement),
      ...etatAbonnement(abonnement),
    },
    // Ce que le compte peut faire aujourd'hui (offre gratuite 15 jours après la fin) et ce qu'il utilise. -1 = illimité
    droits,
    usage: { dossiers: dossierCount, clientsFactures: clients.length, stockageMo: Math.ceil(stockage / 1024 / 1024), ia, utilisateurs },
    dossierCount,
    // Contact du commercial (variables d'environnement, facultatives)
    contact: { telephone: process.env.CONTACT_COMMERCIAL_TEL || '+212708829841', email: process.env.CONTACT_COMMERCIAL_EMAIL ?? 'contact@malafipro.ma' },
  })
})

router.get('/plans', (_req: Request, res: Response): void => {
  res.json(PLANS_VENDUS.map((plan) => ({ plan, ...OFFRES[plan] })))
})

export default router
