import { randomBytes } from 'crypto'
import { redisConnection } from '../../jobs/queues'

/** Lien à usage unique pour choisir son mot de passe (compte créé par le commercial ou par le responsable du cabinet). */
export async function lienActivation(userId: string, jours = 7): Promise<string> {
  const jeton = randomBytes(24).toString('hex')
  await redisConnection.set(`activation:${jeton}`, userId, 'EX', jours * 86_400)
  return `${process.env.WEB_URL ?? ''}/activer?jeton=${jeton}`
}
