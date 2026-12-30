/** « تذكّروني » : jours sans visite avant de redemander le mot de passe. */
export const JOURS_SOUVENIR = 14
const JOUR = 86_400_000

/** Session « تذكّروني » dont la dernière prolongation date de plus d'un jour. Les sessions courtes (12 h, 1 jour) ne sont pas prolongées. */
export function aProlonger(s: { createdAt: Date; expiresAt: Date }, maintenant = Date.now()): boolean {
  const souvenir = s.expiresAt.getTime() - s.createdAt.getTime() > 2 * JOUR
  return souvenir && s.expiresAt.getTime() - maintenant < (JOURS_SOUVENIR - 1) * JOUR
}
