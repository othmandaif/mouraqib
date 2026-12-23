import { Worker } from 'bullmq'
import { prisma } from '../../utils/prisma'
import { logger } from '../../utils/logger'
import { normaliserRecherche } from '../../utils/texteArabe'
import { lireTexte, OutilAbsent, relireScan } from '../../services/pieces/lecture'
import { ocrActif } from '../../services/pieces/ocr'
import { droitsDe } from '../../services/abonnements/offres'
import { abonnementDe } from '../../services/abonnements/rappelsAbonnement'
import { ocrQueue, piecesQueue, redisConnection } from '../queues'

// Une pièce à la fois : la lecture d'un scan occupe un cœur du serveur
export const piecesWorker = new Worker('pieces', async (job) => {
  const p = await prisma.pieceDossier.findUnique({ where: { id: job.data.pieceId }, select: { id: true, nom: true, chemin: true, mime: true, dossier: { select: { userId: true } } } })
  if (!p) return // supprimée entre-temps
  let data, scan = p.mime === 'application/pdf' || p.mime.startsWith('image/') // première lecture ratée : la seconde peut réussir
  try {
    const lu = await lireTexte(p.chemin, p.mime), texte = lu.texte
    scan = lu.scan
    data = texte ? { texte, recherche: normaliserRecherche(`${p.nom}\n${texte}`), statutTexte: 'PRET' as const } : { statutTexte: 'VIDE' as const }
  } catch (e) {
    if (!(e instanceof OutilAbsent)) logger.warn(`Lecture de la pièce ${p.id} échouée: ${(e as Error).message?.slice(0, 200)}`)
    data = { statutTexte: e instanceof OutilAbsent ? 'INDISPONIBLE' as const : 'ECHEC' as const }
  }
  await prisma.pieceDossier.updateMany({ where: { id: p.id }, data }) // updateMany : pas d'erreur si supprimée pendant la lecture
  // Le texte est déjà utilisable ; la seconde lecture, lente, le remplace quand elle est prête
  if (scan && ocrActif() && droitsDe(await abonnementDe(p.dossier.userId)).ocrAvance) await ocrQueue.add('relire', { pieceId: p.id })
}, { connection: redisConnection, concurrency: 1, lockDuration: 10 * 60_000 })

/** Seconde lecture des scans par Surya, une à la fois, dans sa propre file : elle ne retarde jamais la première lecture. */
export const ocrWorker = new Worker('ocr', async (job) => {
  const p = await prisma.pieceDossier.findUnique({ where: { id: job.data.pieceId }, select: { id: true, chemin: true, mime: true } })
  if (!p || !ocrActif()) return
  const texte = await relireScan(p.chemin, p.mime)
  if (!texte) return
  const nom = (await prisma.pieceDossier.findUnique({ where: { id: p.id }, select: { nom: true } }))?.nom ?? '' // renommée pendant la lecture ?
  await prisma.pieceDossier.updateMany({ where: { id: p.id }, data: { texte, recherche: normaliserRecherche(`${nom}\n${texte}`), statutTexte: 'PRET' } })
}, { connection: redisConnection, concurrency: 1, lockDuration: 10 * 60_000 })

ocrWorker.on('failed', (job, err) => logger.warn(`Pièce ${job?.data?.pieceId} : seconde lecture échouée (${err.message.slice(0, 200)})`))

piecesWorker.on('failed', (job, err) => logger.error(`Pièce ${job?.data?.pieceId} : lecture échouée`, err))

/** Au démarrage : reprend les pièces jamais lues (outil installé depuis, redémarrage pendant une lecture). */
void (async () => {
  const l = await prisma.pieceDossier.findMany({ where: { statutTexte: { in: ['EN_ATTENTE', 'INDISPONIBLE'] } }, select: { id: true }, take: 500 })
  for (const { id } of l) await piecesQueue.add('lire', { pieceId: id }, { jobId: `reprise-${id}-${Date.now()}` })
})().catch((e) => logger.warn('Reprise de la lecture des pièces:', e))
