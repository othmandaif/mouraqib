import { createHash } from 'crypto'
import { redisConnection } from '../../jobs/queues'

/**
 * Premier message à un numéro : c'est ce que WhatsApp surveille le plus sur un compte neuf. On limite donc le
 * nombre de NOUVEAUX destinataires par jour (WAHA_NOUVEAUX_PAR_JOUR, 20 par défaut) ; les autres attendent demain.
 */
const plafond = () => Number(process.env.WAHA_NOUVEAUX_PAR_JOUR || 20)
const cleContact = (numero: string) => `wa-contact:${createHash('sha256').update(numero).digest('hex')}` // jamais le numéro en clair
const cleJour = () => `wa-nouveaux:${new Date().toISOString().slice(0, 10)}`

/** Ce numéro a-t-il déjà reçu un message de nous ? */
export const dejaContacte = async (numero: string): Promise<boolean> => !!(await redisConnection.exists(cleContact(numero)))
export const quotaAtteint = async (): Promise<boolean> => Number(await redisConnection.get(cleJour())) >= plafond()

export async function noterContact(numero: string): Promise<void> {
  if (!(await redisConnection.set(cleContact(numero), '1', 'NX'))) return
  await redisConnection.incr(cleJour())
  await redisConnection.expire(cleJour(), 2 * 86_400)
}

/** Ajouté au tout premier message : qui écrit, enregistrer le numéro, comment arrêter. */
export const PIED_PREMIER_MESSAGE =
  '\n\nهذا رقم ملفاتي (MalafiPro) الرسمي: احفظوه في جهات الاتصال. لتغيير التنبيهات: التطبيق › الإعدادات. إن وصلتكم الرسالة بالخطأ، أجيبوا «توقف».'
