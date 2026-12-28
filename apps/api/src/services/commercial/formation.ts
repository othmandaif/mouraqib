import { appendFile, mkdir, readdir, rename, rm, stat, open } from 'fs/promises'
import path from 'path'
import { PIECES_DIR } from '../pieces/stockage'

/**
 * Formation des commerciaux. Le programme (niveaux, modules, textes) est dans apps/web/components/commercial/programme.json : le
 * serveur ne connaît que les codes des vidéos présentes et des modules terminés, pour qu'un module s'ajoute sans toucher à l'API.
 */
const CODE = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const estModule = (c: string) => c.length <= 40 && CODE.test(c)
/** Nom d'une vidéo : « <code>-<langue> » (mahakim-ar, mahakim-fr). */
export const estVideo = (v: string) => /-(ar|fr)$/.test(v) && estModule(v.slice(0, -3))

/** Vidéos dans le volume des pièces (déjà sauvegardé hors du serveur) : « <code>-<langue>.mp4 ». Un ancien « <code>.mp4 » n'est plus lu. */
const DOSSIER = path.join(PIECES_DIR, '_formation')
export const cheminVideo = (m: string) => path.join(DOSSIER, `${m}.mp4`)
export const VIDEO_MAX = 200 * 1024 * 1024
/** L'envoi est découpé : le relais web refuse les corps de plus de 25 Mo. */
export const PARTIE_MAX = 8 * 1024 * 1024

/** Version = date du fichier : une vidéo remplacée n'est pas relue depuis le cache du navigateur. */
export const versionVideo = (m: string) => stat(cheminVideo(m)).then((s) => Math.round(s.mtimeMs), () => null)

/** Vidéos en ligne : { "mahakim-ar": version, … }. */
export async function videosEnLigne(): Promise<Record<string, number>> {
  const noms = (await readdir(DOSSIER).catch(() => [] as string[])).filter((f) => f.endsWith('.mp4')).map((f) => f.slice(0, -4)).filter(estVideo)
  return Object.fromEntries(await Promise.all(noms.map(async (n) => [n, await versionVideo(n)])))
}

/**
 * Ajoute une partie (dans l'ordre, `debut` = octets déjà reçus). La vidéo en ligne n'est remplacée qu'une fois complète.
 * `envoi` distingue deux envois simultanés.
 */
export async function recevoirPartie(m: string, envoi: string, debut: number, partie: Buffer, fin: boolean): Promise<'ok' | 'desordre' | 'trop-lourd' | 'pas-mp4'> {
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

export const supprimerVideo = (m: string) => rm(cheminVideo(m), { force: true })
