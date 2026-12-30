import type { StatutSuivi, TypeSuivi } from '@prisma/client'

/**
 * Suivis tenus par l'avocat (mahakim n'est pas lu pour eux) : procès-verbal de la police judiciaire et exécution contre une
 * compagnie d'assurance. Étapes dans l'ordre habituel ; l'avocat peut en sauter ou revenir en arrière.
 */
export const ETAPES: Record<TypeSuivi, StatutSuivi[]> = {
  PV: ['PV_ENQUETE', 'PV_PARQUET', 'PV_DOSSIER', 'PV_CLASSE'],
  ASSURANCE: ['EXE_PREPARATION', 'EXE_DEPOSEE', 'EXE_NOTIFIEE', 'EXE_DIFFICULTE', 'EXE_CONSIGNEE', 'EXE_PAYEE', 'EXE_REMISE'],
}
/** Plus rien à relancer. « Payée » reste ouverte : il reste à remettre l'argent au client. */
export const STATUTS_FINIS: StatutSuivi[] = ['PV_DOSSIER', 'PV_CLASSE', 'EXE_REMISE']

export const NOM_STATUT: Record<StatutSuivi, [string, string]> = {
  PV_ENQUETE: ['البحث جارٍ لدى الضابطة القضائية', 'Enquête en cours'], PV_PARQUET: ['أُحيل على النيابة العامة', 'Transmis au parquet'],
  PV_DOSSIER: ['فُتح ملف بالمحكمة', 'Dossier ouvert au tribunal'], PV_CLASSE: ['حُفظ المحضر', 'Classé sans suite'],
  EXE_PREPARATION: ['تحضير طلب التنفيذ', 'Demande en préparation'], EXE_DEPOSEE: ['فُتح ملف التنفيذ', 'Dossier d’exécution ouvert'],
  EXE_NOTIFIEE: ['بُلّغت شركة التأمين', 'Compagnie notifiée'], EXE_DIFFICULTE: ['امتناع أو صعوبة في التنفيذ', 'Refus ou difficulté'],
  EXE_CONSIGNEE: ['وُضع المبلغ بصندوق المحكمة', 'Somme versée à la caisse du tribunal'], EXE_PAYEE: ['توصلنا بالمبلغ', 'Somme reçue'],
  EXE_REMISE: ['سُلّم المبلغ للموكل', 'Remise au client'],
}

export const prochainRappel = (jours: number, maintenant = new Date()): Date | null => (jours > 0 ? new Date(maintenant.getTime() + jours * 86_400_000) : null)

/** Après un paiement : tout est reçu → « Somme reçue » ; paiement partiel ou montant inconnu → l'étape ne change pas. */
export function statutApresPaiement(actuel: StatutSuivi, duCentimes: number | null, recuCentimes: number): StatutSuivi {
  return actuel !== 'EXE_REMISE' && duCentimes != null && recuCentimes >= duCentimes ? 'EXE_PAYEE' : actuel
}

/** Texte d'une alerte « nouvelle étape » : l'étape du moment y est écrite, le suivi peut avancer ensuite. */
export const SUIVI_MAJ = 'suivi:maj:'
export const etapeAnnoncee = (message: string): StatutSuivi | undefined => (message.startsWith(SUIVI_MAJ) ? (message.slice(SUIVI_MAJ.length) as StatutSuivi) : undefined)
