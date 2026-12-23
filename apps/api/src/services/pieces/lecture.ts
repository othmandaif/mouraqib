import { execFile } from 'child_process'
import { mkdtemp, readdir, rm } from 'fs/promises'
import os from 'os'
import path from 'path'
import { promisify } from 'util'
import { extraireTexteDocx } from '../documents/modeleImport'
import { cheminAbsolu, lireFichier } from './stockage'

const executer = promisify(execFile)
const PAGES_MAX = 40 // au-delà, seul le début d'un gros scan est lu (serveur de 8 Go partagé avec la synchronisation)
const TEXTE_MAX = 400_000

/** Outil de lecture absent du serveur (ex. poste de développement) : la pièce reste consultable, sans recherche dans son texte. */
export class OutilAbsent extends Error {}

async function lancer(cmd: string, args: string[], timeout: number): Promise<string> {
  try {
    const { stdout } = await executer(cmd, args, { timeout, maxBuffer: 20 * 1024 * 1024, encoding: 'utf8' })
    return stdout
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') throw new OutilAbsent(cmd)
    throw e
  }
}

const lireImage = (fichier: string) => lancer('tesseract', [fichier, 'stdout', '-l', 'ara+fra'], 120_000)
const nettoyer = (t: string) => t.replace(/[\u0000\u200e\u200f\u202a-\u202e\f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim().slice(0, TEXTE_MAX)
const lettres = (t: string) => (t.match(/\p{L}/gu) ?? []).length

/** Texte d'une pièce : direct pour un PDF numérique ou un .docx, reconnaissance de caractères (arabe et français) pour un scan. */
export async function lireTexte(chemin: string, mime: string): Promise<string> {
  const fichier = cheminAbsolu(chemin)
  if (mime.startsWith('image/')) return nettoyer(await lireImage(fichier))
  if (mime !== 'application/pdf') return nettoyer(await extraireTexteDocx(await lireFichier(chemin)))

  const direct = nettoyer(await lancer('pdftotext', ['-enc', 'UTF-8', fichier, '-'], 60_000))
  if (lettres(direct) >= 40) return direct
  // PDF scanné : chaque page devient une image, lue une par une
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'piece-'))
  try {
    await lancer('pdftoppm', ['-r', '200', '-gray', '-jpeg', '-l', String(PAGES_MAX), fichier, path.join(tmp, 'p')], 180_000)
    const pages = (await readdir(tmp)).sort()
    const textes: string[] = []
    for (const p of pages) textes.push(await lireImage(path.join(tmp, p)))
    return nettoyer([direct, ...textes].join('\n'))
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
}
