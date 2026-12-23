import { redisConnection } from '../../jobs/queues'
import { jourMaroc } from '../../utils/dateMaroc'
import { logger } from '../../utils/logger'

/**
 * Demandes à l'assistant du mois (heure du Maroc), pour tout l'espace : cabinet ou avocat seul. Compteur dans Redis.
 * Si Redis ne répond pas, la demande passe : une panne de cache ne doit pas bloquer un avocat.
 */
const cleMois = (espace: string, d = new Date()) => `ia-quota:${espace}:${jourMaroc(d).slice(0, 7)}`

export async function usageIA(espace: string): Promise<number> {
  try { return Number(await redisConnection.get(cleMois(espace))) || 0 } catch { return 0 }
}

/** Compte une demande ; false si le quota du mois est déjà atteint. */
export async function consommerIA(espace: string, quota: number): Promise<boolean> {
  const k = cleMois(espace)
  try {
    const n = await redisConnection.incr(k)
    if (n === 1) await redisConnection.expire(k, 40 * 86_400)
    if (quota < 0 || n <= quota) return true
    await redisConnection.decr(k)
    return false
  } catch (e) {
    logger.warn('Quota IA indisponible:', e)
    return true
  }
}

/**
 * Premium est illimité, mais le modèle avec raisonnement coûte environ dix fois plus cher : au-delà de ce nombre de
 * demandes par personne et par jour, l'assistant continue avec le modèle habituel (usage normal : jamais atteint).
 */
const PROFONDES_JOUR = Number(process.env.IA_PREMIUM_JOUR) || 100
export async function raisonnementDisponible(userId: string): Promise<boolean> {
  const k = `ia-profond:${userId}:${jourMaroc(new Date())}`
  try {
    const n = await redisConnection.incr(k)
    if (n === 1) await redisConnection.expire(k, 2 * 86_400)
    return n <= PROFONDES_JOUR
  } catch { return false }
}
