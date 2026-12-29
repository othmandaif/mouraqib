import type { UserRole } from '@prisma/client'

/** « 0612… », « +212 6 12… », « 00212… » → 212612… (chiffres seulement). */
export const normaliserNumero = (t: string): string => t.replace(/[^0-9]/g, '').replace(/^00/, '').replace(/^0/, '212')

/** Les notifications WhatsApp sont pour les clients (avocats et leur cabinet), jamais pour les commerciaux ni les admins. */
export const ROLES_CLIENTS: UserRole[] = ['AVOCAT', 'SECRETAIRE', 'ASSOCIE_GERANT']

export interface AvecNumero { role: UserRole; whatsappNumero: string | null; whatsappVerifie: boolean; telephone: string | null }

/**
 * Numéro qui reçoit les alertes : le numéro WhatsApp confirmé, sinon le téléphone de l'inscription
 * (notifications actives d'office pour les clients). null = rien à envoyer (commercial ou admin, pas de téléphone, fixe 05…).
 * Les codes de connexion et de mot de passe restent réservés au numéro CONFIRMÉ.
 */
export function numeroAlertes(u: AvecNumero): string | null {
  if (!ROLES_CLIENTS.includes(u.role)) return null
  if (u.whatsappVerifie && u.whatsappNumero) return u.whatsappNumero
  if (!u.telephone) return null
  const n = normaliserNumero(u.telephone)
  if (n.startsWith('212')) return /^212[67]\d{8}$/.test(n) ? `+${n}` : null
  return /^\s*(\+|00)/.test(u.telephone) && /^\d{10,15}$/.test(n) ? `+${n}` : null
}
