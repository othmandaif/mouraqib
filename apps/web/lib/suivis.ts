import { t as tr } from '@/lib/langue'
// Procès-verbaux de la police judiciaire et exécutions contre les assurances (API : services/suivis/etapes.ts, mêmes étapes).

export type TypeSuivi = 'PV' | 'ASSURANCE'
export type StatutSuivi = 'PV_ENQUETE' | 'PV_PARQUET' | 'PV_DOSSIER' | 'PV_CLASSE' | 'EXE_PREPARATION' | 'EXE_DEPOSEE' | 'EXE_NOTIFIEE' | 'EXE_DIFFICULTE' | 'EXE_CONSIGNEE' | 'EXE_PAYEE' | 'EXE_REMISE'
export interface EtapeSuivi { id: string; statut: StatutSuivi; date: string; note: string | null; montantCentimes: number | null; reference: string | null; auto: boolean }
export interface Suivi {
  id: string; type: TypeSuivi; statut: StatutSuivi; numero: string | null; service: string | null; datePv: string | null; compagnie: string | null; numeroInaba: string | null
  montantCentimes: number | null; courAppel: string | null; tribunal: string | null; typePolice: number | null; objet: string | null; rappelJours: number; rappelAt: string | null
  /** auto : mahakim est lu chaque jour pour ce suivi ; trouve : il l'a déjà montré ; luAt : dernière réponse */
  auto: boolean; trouve: boolean; luAt: string | null; createdAt: string
  fini: boolean; recuCentimes: number; etapes: EtapeSuivi[]
  client: { id: string; nom: string } | null; dossier: { id: string; numeroDossier: string; titreAffaire: string | null } | null
}

export const ETAPES: Record<TypeSuivi, StatutSuivi[]> = {
  PV: ['PV_ENQUETE', 'PV_PARQUET', 'PV_DOSSIER', 'PV_CLASSE'],
  ASSURANCE: ['EXE_PREPARATION', 'EXE_DEPOSEE', 'EXE_NOTIFIEE', 'EXE_DIFFICULTE', 'EXE_CONSIGNEE', 'EXE_PAYEE', 'EXE_REMISE'],
}
/** Chemin normal, montré en barre d'avancement ; « classé » et « difficulté » en sortent. */
export const CHEMIN: Record<TypeSuivi, StatutSuivi[]> = {
  PV: ['PV_ENQUETE', 'PV_PARQUET', 'PV_DOSSIER'],
  ASSURANCE: ['EXE_PREPARATION', 'EXE_DEPOSEE', 'EXE_NOTIFIEE', 'EXE_CONSIGNEE', 'EXE_PAYEE', 'EXE_REMISE'],
}
export const NOM_ETAPE: Record<StatutSuivi, string> = {
  PV_ENQUETE: tr('البحث جارٍ لدى الضابطة القضائية'), PV_PARQUET: tr('أُحيل على النيابة العامة'), PV_DOSSIER: tr('فُتح ملف بالمحكمة'), PV_CLASSE: tr('حُفظ المحضر'),
  EXE_PREPARATION: tr('تحضير طلب التنفيذ'), EXE_DEPOSEE: tr('فُتح ملف التنفيذ'), EXE_NOTIFIEE: tr('بُلّغت شركة التأمين'), EXE_DIFFICULTE: tr('امتناع أو صعوبة في التنفيذ'),
  EXE_CONSIGNEE: tr('وُضع المبلغ بصندوق المحكمة'), EXE_PAYEE: tr('توصلنا بالمبلغ'), EXE_REMISE: tr('سُلّم المبلغ للموكل'),
}
export const aujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
/** Types de service du menu de mahakim, par position (la position 6 répète « الدرك الملكي » : l'API lit les deux listes). */
export const TYPES_POLICE: [number, string][] = [[0, tr('الأمن الوطني')], [1, tr('الدرك الملكي')], [2, tr('الموظفون المكلفون بمهمة')], [3, tr('باقي محرري المحاضر')], [4, tr('الضباط السامون')], [5, tr('السلطة المحلية')], [7, tr('هيئة المحامين')], [8, tr('المستشفيات')]]
