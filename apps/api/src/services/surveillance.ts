// Surveillance des erreurs (serveur et navigateur) : compteur par heure, 50 dernières erreurs pour /admin/sante,
// et e-mail à l'administrateur (ADMIN_ALERT_EMAIL) quand les erreurs dépassent un seuil dans l'heure.
// Le client ne voit jamais le détail technique : il reçoit un message simple, l'équipe reçoit l'alerte.
import { redisConnection } from '../jobs/queues'
import { logger } from '../utils/logger'
import { emailConfigure, envoyerEmail, messageSimple } from './email/emailService'

const SEUIL_HEURE = Number(process.env.ERREURS_SEUIL_HEURE ?? 20)
const heure = () => new Date().toISOString().slice(0, 13) // 2026-12-20T21

export interface ErreurNotee { quand: string; source: 'serveur' | 'navigateur'; message: string; ou: string }

export async function noterErreur(source: ErreurNotee['source'], message: string, ou: string): Promise<void> {
  try {
    const e: ErreurNotee = { quand: new Date().toISOString(), source, message: message.slice(0, 300), ou: ou.slice(0, 200) }
    const cle = `erreurs:h:${heure()}`
    const [n] = await Promise.all([
      redisConnection.incr(cle),
      redisConnection.lpush('erreurs:recentes', JSON.stringify(e)).then(() => redisConnection.ltrim('erreurs:recentes', 0, 49)),
    ])
    if (n === 1) await redisConnection.expire(cle, 26 * 3600)
    if (n === SEUIL_HEURE) await prevenirAdmin(n, e)
  } catch (err) {
    logger.warn('Surveillance des erreurs indisponible:', err)
  }
}

async function prevenirAdmin(n: number, e: ErreurNotee) {
  const to = process.env.ADMIN_ALERT_EMAIL
  logger.error(`⚠️ ${n} erreurs dans l'heure (dernière : ${e.source} ${e.ou} — ${e.message})`)
  if (!to || !emailConfigure()) return
  await envoyerEmail({
    to,
    ...messageSimple({
      langue: 'fr', sujet: `MalafiPro : ${n} erreurs dans l'heure`, titre: `${n} erreurs depuis le début de l'heure`,
      lignes: [`Dernière erreur (${e.source}) sur ${e.ou} : ${e.message}`, 'Détail dans /admin/sante et dans les journaux du serveur.'],
      bouton: process.env.WEB_URL ? { texte: 'Ouvrir la santé du système', url: `${process.env.WEB_URL}/admin/sante` } : undefined,
      pied: 'Alerte automatique MalafiPro (une par heure au plus).',
    }),
  })
}

export async function lireErreurs(): Promise<{ derniere24h: number; recentes: ErreurNotee[] }> {
  try {
    const maintenant = Date.now()
    const cles = Array.from({ length: 24 }, (_, i) => `erreurs:h:${new Date(maintenant - i * 3_600_000).toISOString().slice(0, 13)}`)
    const [valeurs, recentes] = await Promise.all([redisConnection.mget(...cles), redisConnection.lrange('erreurs:recentes', 0, 49)])
    return { derniere24h: valeurs.reduce((s, v) => s + (Number(v) || 0), 0), recentes: recentes.map((r) => JSON.parse(r) as ErreurNotee) }
  } catch {
    return { derniere24h: 0, recentes: [] }
  }
}
