// Prix et limites affichés sur le site (ni stockage ni quota de l'assistant : volontairement pas affichés) : copie de OFFRES (apps/api/src/services/abonnements/offres.ts, source de vérité).
// Fichier à part pour que l'inscription et l'administration ne chargent pas les textes de l'accueil.
export const PRIX = {
  gratuit: { mois: 0, dossiers: 5, clientsFactures: 5 },
  solo: { mois: 149, dossiers: 100, utilisateurs: 2 },
  cabinet: { mois: 349, utilisateurs: 10 },
  premium: { mois: 849, utilisateurs: 20 },
  moisPayesParAn: 10, // paiement annuel : 10 mois payés pour 12
  joursRemboursement: 30, // premier abonnement annuel d'un cabinet : remboursé sur demande dans ce délai (conditions : components/pages/legal.ts)
}

/** Codes des offres ; PRO est une ancienne offre, encore portée par quelques comptes. */
export type Plan = 'GRATUIT' | 'SOLO' | 'CABINET' | 'PREMIUM' | 'SUR_MESURE' | 'PRO'

/** Offres vendues : codes de l'API, dans l'ordre. Les noms arabes passent par t() (lib/i18n/fr.ts). */
export const PLANS: { code: Exclude<Plan, 'PRO'>; nom: string; prix: number | null; maxDossiers: number | null }[] = [
  { code: 'GRATUIT', nom: 'مجاني', prix: 0, maxDossiers: PRIX.gratuit.dossiers },
  { code: 'SOLO', nom: 'أساسي', prix: PRIX.solo.mois, maxDossiers: PRIX.solo.dossiers },
  { code: 'CABINET', nom: 'مكتب', prix: PRIX.cabinet.mois, maxDossiers: null },
  { code: 'PREMIUM', nom: 'بريميوم', prix: PRIX.premium.mois, maxDossiers: null },
  { code: 'SUR_MESURE', nom: 'عرض مخصص', prix: null, maxDossiers: null },
]
/** Nom arabe d'une offre, anciennes offres comprises. */
export const nomOffre = (plan: string) => PLANS.find((p) => p.code === plan)?.nom ?? 'احترافي'
