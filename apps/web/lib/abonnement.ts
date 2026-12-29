export type EtatAbonnement = 'GRATUIT' | 'ESSAI' | 'PAYE' | 'ATTENTE_PAIEMENT' | 'A_RENOUVELER' | 'GRACE' | 'EXPIRE' | 'BLOQUE'

/** Réponse de GET /abonnements/current. Limites : -1 = illimité. `droits` tient compte de l'expiration (limites de l'offre gratuite). */
export interface AbonnementCourant {
  abonnement: null | { plan: string; estFondateur: boolean; prixMensuel: number | null; etat: EtatAbonnement; fin: string | null; joursRestants: number | null; /** A déjà payé (sinon : essai) */ paye?: boolean; /** Le compte sera bloqué à la fin */ bloqueALaFin?: boolean }
  droits: { plan: string; nomAr: string; nomFr: string; maxDossiers: number; utilisateurs: number; stockageMo: number; ia: number; iaPremium: boolean; ocrAvance: boolean; clientsFactures: number }
  usage: { dossiers: number; clientsFactures: number; utilisateurs: number }
  dossierCount: number
  contact: { telephone: string | null; email: string }
}

/** Lien WhatsApp vers le commercial (numéro marocain en 06… ou +212…). */
export function lienWhatsapp(tel: string, texte: string) {
  const n = tel.replace(/[^\d]/g, '').replace(/^00/, '').replace(/^0/, '212')
  return `https://wa.me/${n}?text=${encodeURIComponent(texte)}`
}
