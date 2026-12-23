import { createHmac, timingSafeEqual } from 'crypto'

/**
 * Lien de la page de suivi du client : identifiant du partage + signature. La signature permet de réafficher le lien à
 * l'avocat sans garder de secret en base, et rend un identifiant deviné inutile. Supprimer le partage coupe le lien.
 */
const signature = (id: string) => createHmac('sha256', process.env.JWT_SECRET!).update(`suivi-client:${id}`).digest('base64url').slice(0, 32)

export const jetonSuivi = (id: string) => `${id}.${signature(id)}`

export function idDuJeton(jeton: string): string | null {
  const [id, sig, ...reste] = jeton.split('.')
  if (!id || !sig || reste.length) return null
  const attendu = Buffer.from(signature(id)), recu = Buffer.from(sig)
  return attendu.length === recu.length && timingSafeEqual(attendu, recu) ? id : null
}
