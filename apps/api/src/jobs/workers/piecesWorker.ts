import { Worker } from 'bullmq'
import { prisma } from '../../utils/prisma'
import { logger } from '../../utils/logger'
import { normaliserRecherche } from '../../utils/texteArabe'
import { lireTexte, OutilAbsent } from '../../services/pieces/lecture'
import { piecesQueue, redisConnection } from '../queues'

// Une pièce à la fois : la lecture d'un scan occupe un cœur du serveur
export const piecesWorker = new Worker('pieces', async (job) => {
  const p = await prisma.pieceDossier.findUnique({ where: { id: job.data.pieceId }, select: { id: true, nom: true, chemin: true, mime: true } })
  if (!p) return // supprimée entre-temps
  let data
  try {
    const texte = await lireTexte(p.chemin, p.mime)
    data = texte ? { texte, recherche: normaliserRecherche(`${p.nom}\n${texte}`), statutTexte: 'PRET' as const } : { statutTexte: 'VIDE' as const }
  } catch (e) {
    if (!(e instanceof OutilAbsent)) logger.warn(`Lecture de la pièce ${p.id} échouée: ${(e as Error).message?.slice(0, 200)}`)
    data = { statutTexte: e instanceof OutilAbsent ? 'INDISPONIBLE' as const : 'ECHEC' as const }
  }
  await prisma.pieceDossier.updateMany({ where: { id: p.id }, data }) // updateMany : pas d'erreur si supprimée pendant la lecture
}, { connection: redisConnection, concurrency: 1, lockDuration: 10 * 60_000 })

piecesWorker.on('failed', (job, err) => logger.error(`Pièce ${job?.data?.pieceId} : lecture échouée`, err))

/** Au démarrage : reprend les pièces jamais lues (outil installé depuis, redémarrage pendant une lecture). */
void (async () => {
  const l = await prisma.pieceDossier.findMany({ where: { statutTexte: { in: ['EN_ATTENTE', 'INDISPONIBLE'] } }, select: { id: true }, take: 500 })
  for (const { id } of l) await piecesQueue.add('lire', { pieceId: id }, { jobId: `reprise-${id}-${Date.now()}` })
})().catch((e) => logger.warn('Reprise de la lecture des pièces:', e))
