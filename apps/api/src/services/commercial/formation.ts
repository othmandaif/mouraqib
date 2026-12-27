import { appendFile, mkdir, rename, rm, stat, open } from 'fs/promises'
import path from 'path'
import { PIECES_DIR } from '../pieces/stockage'

/** Modules de formation des commerciaux, dans l'ordre. Textes : apps/web/components/commercial/modules.ts (mêmes codes). */
export const MODULES = ['metier', 'mahakim', 'delais', 'whatsapp', 'agenda', 'assistant', 'documents', 'clients', 'secretaire', 'offres', 'deux-minutes', 'objections'] as const
export type Module = (typeof MODULES)[number]
export const estModule = (c: string): c is Module => (MODULES as readonly string[]).includes(c)

/** Vidéos dans le volume des pièces (déjà sauvegardé hors du serveur) : une par module, « <code>.mp4 ». */
const DOSSIER = path.join(PIECES_DIR, '_formation')
export const cheminVideo = (m: Module) => path.join(DOSSIER, `${m}.mp4`)
export const VIDEO_MAX = 200 * 1024 * 1024
/** L'envoi est découpé : le relais web refuse les corps de plus de 25 Mo. */
export const PARTIE_MAX = 8 * 1024 * 1024

/** Version = date du fichier : une vidéo remplacée n'est pas relue depuis le cache du navigateur. */
export const versionVideo = (m: Module) => stat(cheminVideo(m)).then((s) => Math.round(s.mtimeMs), () => null)

/**
 * Ajoute une partie (dans l'ordre, `debut` = octets déjà reçus). La vidéo en ligne n'est remplacée qu'une fois complète.
 * `envoi` distingue deux envois simultanés.
 */
export async function recevoirPartie(m: Module, envoi: string, debut: number, partie: Buffer, fin: boolean): Promise<'ok' | 'desordre' | 'trop-lourd' | 'pas-mp4'> {
  await mkdir(DOSSIER, { recursive: true })
  const tmp = path.join(DOSSIER, `${m}.${envoi}.tmp`)
  if (debut === 0) await rm(tmp, { force: true })
  const taille = await stat(tmp).then((s) => s.size, () => 0)
  if (taille !== debut) return 'desordre'
  if (taille + partie.length > VIDEO_MAX) { await rm(tmp, { force: true }); return 'trop-lourd' }
  await appendFile(tmp, partie, { mode: 0o600 })
  if (!fin) return 'ok'
  const f = await open(tmp)
  const { buffer } = await f.read(Buffer.alloc(12), 0, 12, 0)
  await f.close()
  if (buffer.toString('latin1', 4, 8) !== 'ftyp') { await rm(tmp, { force: true }); return 'pas-mp4' }
  await rename(tmp, cheminVideo(m))
  return 'ok'
}

export const supprimerVideo = (m: Module) => rm(cheminVideo(m), { force: true })
