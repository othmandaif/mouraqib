import { randomBytes } from 'crypto'
import { mkdir, readFile, rm, statfs, writeFile } from 'fs/promises'
import path from 'path'
import { logger } from '../../utils/logger'

/**
 * Fichiers des pièces sur le disque du serveur (volume Docker en production, copié hors du VPS par deploy/sauvegarde.sh).
 * Le nom d'origine n'est jamais utilisé dans le chemin : nom au hasard, un dossier par dossier judiciaire.
 */
export const PIECES_DIR = path.resolve(process.env.PIECES_DIR || 'donnees/pieces')
export const TAILLE_MAX = 20 * 1024 * 1024
/** Place à garder libre sur le disque du serveur : base, sauvegardes et journaux y sont aussi. */
const RESERVE_OCTETS = 3 * 1024 ** 3

/** Le quota d'une offre est une promesse, pas de la place réservée : on refuse avant que le disque ne soit plein. */
export async function placeDisponible(octets: number): Promise<boolean> {
  try {
    await mkdir(PIECES_DIR, { recursive: true })
    const d = await statfs(PIECES_DIR)
    if (d.bavail * d.bsize - octets > RESERVE_OCTETS) return true
    logger.error('Disque du serveur presque plein : pièces refusées. Agrandir le disque ou déplacer PIECES_DIR.')
    return false
  } catch (e) {
    logger.warn('Espace disque illisible:', e)
    return true
  }
}

export const TYPES_PIECES = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
} as const
export type MimePiece = keyof typeof TYPES_PIECES

/** Type réel d'après les premiers octets : ni l'extension ni le type annoncé par le navigateur ne font foi. */
export function typeReel(b: Buffer): MimePiece | null {
  if (b.subarray(0, 1024).includes('%PDF-')) return 'application/pdf'
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png'
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp'
  // .docx = archive zip qui contient word/ (la table des matières est en fin de fichier)
  if (b.subarray(0, 4).toString('latin1') === 'PK\u0003\u0004' && b.includes('word/document.xml')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  return null
}

/** Chemin absolu d'une pièce ; refuse tout chemin qui sortirait du dossier des pièces. */
export function cheminAbsolu(relatif: string): string {
  const p = path.resolve(PIECES_DIR, relatif)
  if (!p.startsWith(PIECES_DIR + path.sep)) throw new Error('Chemin de pièce invalide')
  return p
}

export async function enregistrerFichier(dossierId: string, contenu: Buffer, mime: MimePiece): Promise<string> {
  const relatif = path.join(dossierId, `${randomBytes(16).toString('hex')}.${TYPES_PIECES[mime]}`)
  const abs = cheminAbsolu(relatif)
  await mkdir(path.dirname(abs), { recursive: true })
  await writeFile(abs, contenu, { mode: 0o600 })
  return relatif
}

export const lireFichier = (relatif: string) => readFile(cheminAbsolu(relatif))

/** Suppression après celle des lignes en base : un fichier manquant n'est pas une erreur. */
export async function supprimerFichiers(relatifs: string[]): Promise<void> {
  for (const r of relatifs) await rm(cheminAbsolu(r), { force: true }).catch((e) => logger.warn('Fichier de pièce non supprimé:', e))
}
