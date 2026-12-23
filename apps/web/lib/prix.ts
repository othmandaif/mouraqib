// Prix et durée d'essai affichés sur le site : copie de apps/api/src/services/abonnements/offres.ts.
// Fichier à part pour que l'inscription et l'administration ne chargent pas les textes de l'accueil.
export const PRIX = {
  solo: { mois: 290, fondateur: 149 },
  cabinet: { mois: 790, fondateur: 349, utilisateurs: 5 },
  moisPayesParAn: 10, // paiement annuel : 10 mois payés pour 12
  essaiJours: 14, // la même durée pour tous, fondateurs compris ; à garder égale à ESSAI_JOURS (apps/api/src/services/abonnements/offres.ts)
  placesFondateurs: 50,
}
