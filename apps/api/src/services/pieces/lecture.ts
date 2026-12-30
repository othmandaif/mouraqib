import { execFile } from 'child_process'
import { mkdtemp, readdir, rm } from 'fs/promises'
import os from 'os'
import path from 'path'
import { promisify } from 'util'
import sharp from 'sharp'
import { extraireTexteDocx } from '../documents/modeleImport'
import { LectureInutilisable, lireAvecSurya } from './ocr'
import { cheminAbsolu, lireFichier } from './stockage'

const executer = promisify(execFile)
const PAGES_MAX = 40 // au-delà, seul le début d'un gros scan est lu (serveur de 8 Go partagé avec la synchronisation)
/** Sans carte graphique, une page prend plusieurs minutes : au-delà, tesseract lit la suite. */
const PAGES_SURYA = Number(process.env.OCR_PAGES_MAX) || 10
const COTE = 2340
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

const lireTesseract = (fichier: string) => lancer('tesseract', [fichier, 'stdout', '-l', 'ara+fra'], 120_000)
const nettoyer = (t: string) => t.replace(/[\u0000\u200e\u200f\u202a-\u202e\f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim().slice(0, TEXTE_MAX)
const lettres = (t: string) => (t.match(/\p{L}/gu) ?? []).length

/**
 * Texte d'une pièce : direct pour un PDF numérique ou un .docx, reconnaissance de caractères (arabe et français) pour un
 * scan. `scan` : une seconde lecture par le grand modèle peut faire mieux (relireScan).
 */
export async function lireTexte(chemin: string, mime: string): Promise<{ texte: string; scan: boolean }> {
  const fichier = cheminAbsolu(chemin)
  if (mime === 'application/pdf') {
    const direct = nettoyer(await lancer('pdftotext', ['-enc', 'UTF-8', fichier, '-'], 60_000))
    if (lettres(direct) >= 40) return { texte: direct, scan: false }
  } else if (!mime.startsWith('image/')) return { texte: nettoyer(await extraireTexteDocx(await lireFichier(chemin))), scan: false }
  return { texte: await lirePages(fichier, mime, PAGES_MAX, lireTesseract), scan: true }
}

/** Seconde lecture d'un scan par Surya : lente mais bien meilleure en arabe. Erreur si le service ne répond pas. */
export const relireScan = (chemin: string, mime: string): Promise<string> =>
  lirePages(cheminAbsolu(chemin), mime, PAGES_MAX, async (page, i) => {
    if (i >= PAGES_SURYA) return lireTesseract(page)
    try { return await lireAvecSurya(page) } catch (e) {
      if (e instanceof LectureInutilisable) return lireTesseract(page) // page vide ou trop abîmée pour le modèle
      throw e
    }
  })

/** Chaque page devient une image JPEG à la bonne taille (A4 à 200 points par pouce), lue une par une. */
async function lirePages(fichier: string, mime: string, max: number, lire: (page: string, i: number) => Promise<string>): Promise<string> {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'piece-'))
  try {
    if (mime === 'application/pdf') await lancer('pdftoppm', ['-scale-to', String(COTE), '-gray', '-jpeg', '-l', String(max), fichier, path.join(tmp, 'p')], 180_000)
    // Photo de téléphone : remise à l'endroit et réduite
    else await sharp(fichier).rotate().resize({ width: COTE, height: COTE, fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' }).jpeg({ quality: 88 }).toFile(path.join(tmp, 'p.jpg'))
    const textes: string[] = []
    for (const [i, p] of (await readdir(tmp)).sort().entries()) textes.push(await lire(path.join(tmp, p), i))
    return nettoyer(textes.join('\n'))
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
}
