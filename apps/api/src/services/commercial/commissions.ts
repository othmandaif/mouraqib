import type { Prisma } from '@prisma/client'
import { jourMaroc } from '../../utils/dateMaroc'

/** Commission du commercial : 30 % des 12 premiers mois payés par le client, puis 10 % à chaque renouvellement. */
export const TAUX_PREMIERE_ANNEE = 0.3
export const TAUX_RENOUVELLEMENT = 0.1
const MOIS_PREMIERE_ANNEE = 12

/** Mois marocain d'un instant, « 2026-12 ». */
export const moisMaroc = (d: Date) => jourMaroc(d).slice(0, 7)

/**
 * Commission d'un paiement, en centimes. `moisDejaPayes` : mois réglés avant celui-ci. Un paiement qui dépasse la première
 * année (ex. 24 mois d'un coup) est partagé entre les deux taux, au prorata des mois.
 */
export function commissionDe(baseCentimes: number, mois: number, moisDejaPayes: number): number {
  const premiers = Math.min(mois, Math.max(0, MOIS_PREMIERE_ANNEE - moisDejaPayes))
  return Math.round((baseCentimes * (premiers * TAUX_PREMIERE_ANNEE + (mois - premiers) * TAUX_RENOUVELLEMENT)) / mois)
}

/** À appeler dans la transaction qui enregistre le paiement : la commission est figée à ce moment. Client sans commercial : rien. */
export async function enregistrerCommission(tx: Prisma.TransactionClient, p: { id: string; montant: number; mois: number; clientId: string; plan: string }, maintenant = new Date()): Promise<void> {
  const client = await tx.user.findUnique({ where: { id: p.clientId }, select: { commercialId: true } })
  if (!client?.commercialId) return
  const avant = await tx.paiement.findMany({ where: { id: { not: p.id }, statut: 'REUSSI', abonnement: { userId: p.clientId } }, select: { mois: true } })
  const base = Math.round(p.montant * 100)
  await tx.commission.create({
    data: {
      commercialId: client.commercialId, paiementId: p.id, clientId: p.clientId, plan: p.plan, moisAnnee: moisMaroc(maintenant), baseCentimes: base,
      montantCentimes: commissionDe(base, p.mois, avant.reduce((s, x) => s + (x.mois ?? 1), 0)), // ancien paiement sans durée : compté un mois
    },
  })
}
