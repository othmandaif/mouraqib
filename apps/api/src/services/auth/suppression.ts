import { prisma } from '../../utils/prisma'
import { logger } from '../../utils/logger'
import { supprimerFichiers } from '../pieces/stockage'

/**
 * Suppression définitive d'un compte et de ses données (irréversible).
 * Utilisée par la purge à 30 jours (Paramètres › حذف الحساب) et par l'administrateur (/admin › الحسابات).
 * Dans un cabinet, le CRM et la facturation restent au cabinet ; pour un avocat seul, ils sont supprimés.
 */
export async function supprimerCompteDefinitivement({ id, cabinetId }: { id: string; cabinetId: string | null }): Promise<void> {
  const crm = cabinetId ? [] : [
    prisma.reglement.deleteMany({ where: { userId: id, cabinetId: null } }),
    prisma.facture.deleteMany({ where: { espace: id, factureOrigineId: { not: null } } }), // avoirs d'abord (référence)
    prisma.facture.deleteMany({ where: { espace: id } }),
    prisma.client.deleteMany({ where: { userId: id, cabinetId: null } }), // journal : cascade
    prisma.profilFacturation.deleteMany({ where: { espace: id } }),
    prisma.sequenceFacture.deleteMany({ where: { espace: id } }),
  ]
  const pieces = await prisma.pieceDossier.findMany({ where: { dossier: { userId: id } }, select: { chemin: true } })
  await prisma.$transaction([
    ...crm,
    prisma.alerte.deleteMany({ where: { OR: [{ userId: id }, { dossier: { userId: id } }] } }),
    prisma.paiement.deleteMany({ where: { abonnement: { userId: id } } }),
    prisma.abonnement.deleteMany({ where: { userId: id } }),
    prisma.dossier.deleteMany({ where: { userId: id } }),
    prisma.user.delete({ where: { id } }),
  ])
  await supprimerFichiers(pieces.map((p) => p.chemin)) // après la base : une suppression refusée garde les fichiers
  logger.info(`Compte supprimé définitivement (${id})`)
}
