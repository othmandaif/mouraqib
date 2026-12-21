// Listes de l'inscription en deux étapes, partagées par le formulaire, la page de suivi et l'administration.
// Mêmes codes que apps/api/src/routes/auth.ts (SPECIALITES, JOURS_APPEL).
/** Clé du jeton de suivi de la demande (lu par la page /demande). */
export const CLE_DEMANDE = 'malafipro_demande'

export const SPECIALITES: [string, string][] = [
  ['CIVIL', 'المدني'], ['FAMILLE', 'الأسرة'], ['COMMERCIAL', 'التجاري'], ['PENAL', 'الجنائي'],
  ['SOCIAL', 'الشغل'], ['IMMOBILIER', 'العقاري'], ['ADMINISTRATIF', 'الإداري'], ['AFFAIRES', 'الشركات والأعمال'],
]
export const JOURS: [string, string][] = [['LUN', 'الإثنين'], ['MAR', 'الثلاثاء'], ['MER', 'الأربعاء'], ['JEU', 'الخميس'], ['VEN', 'الجمعة']]
export const MOMENTS: [string, string][] = [['MATIN', 'صباحاً'], ['APRES_MIDI', 'بعد الزوال']]
