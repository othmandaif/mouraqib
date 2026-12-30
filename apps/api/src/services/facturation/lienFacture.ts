import { createHmac, timingSafeEqual } from 'crypto'

/** Adresse publique d'UNE facture émise, envoyée au client : identifiant + signature (même principe que lienSuivi.ts). */
const signature = (id: string) => createHmac('sha256', process.env.JWT_SECRET!).update(`facture-client:${id}`).digest('base64url').slice(0, 32)
export const jetonFacture = (id: string) => `${id}.${signature(id)}`
export const lienFacture = (id: string, langue: string) => `${process.env.WEB_URL ?? ''}${langue === 'fr' ? '/fr' : ''}/facture/${jetonFacture(id)}`

export function idDuJetonFacture(jeton: string): string | null {
  const [id, sig, ...reste] = jeton.split('.')
  if (!id || !sig || reste.length) return null
  const attendu = Buffer.from(signature(id)), recu = Buffer.from(sig)
  return attendu.length === recu.length && timingSafeEqual(attendu, recu) ? id : null
}
