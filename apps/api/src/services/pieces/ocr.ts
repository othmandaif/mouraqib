import { readFile } from 'fs/promises'

/**
 * Lecture des scans par Surya OCR 2.5 (poids ouverts, hébergé sur le serveur : service « ocr » de docker-compose, voir
 * docs/OUTILS.md). llama.cpp expose une API compatible OpenAI. OCR_URL vide ou service arrêté : la lecture par tesseract reste.
 */
const config = () => ({ url: (process.env.OCR_URL ?? '').replace(/\/+$/, ''), cle: process.env.OCR_CLE ?? '' })
/** Le service répond, mais cette page n'a rien donné d'utilisable. */
export class LectureInutilisable extends Error {}
export const ocrActif = () => !!config().url

// Consigne exacte du modèle : toute autre formulation baisse la qualité
const CONSIGNE = 'OCR this image to HTML. Each block is a div with data-label and data-bbox (x0 y0 x1 y1, normalized 0-1000).'
/** Une page dense prend plusieurs minutes sans carte graphique. */
const DELAI_PAGE_MS = (Number(process.env.OCR_DELAI_PAGE_S) || 420) * 1000

const ENTITES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '’', nbsp: ' ' }

/** Texte lisible de la réponse du modèle : blocs dans l'ordre de lecture, sans balises ni description d'image. */
export function texteDepuisReponse(brut: string): string {
  return brut
    // Fin de réponse : le modèle Q8 écrit « <|im_end!> »
    .replace(/<\|im_end[|!]>[\s\S]*$/, '')
    // Forme compacte des modèles GGUF : <|Text|><|12|><|40|><|980|><|95|>html
    .replace(/<\|(?:Picture|Figure|Image)\|>(?:<\|\d+\|>)*[^<]*/gi, '\n')
    .replace(/<\|[^|<>]{1,40}\|>/g, '\n')
    .replace(/<img\b[^>]*>/gi, '')
    .replace(/<\/t[dh]>\s*(?=<t[dh]\b)/gi, ' | ')
    .replace(/<br\s*\/?>|<\/(?:p|div|tr|li|h[1-6]|table)>/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
    .replace(/&([a-z]+);/g, (m, n) => ENTITES[n] ?? m)
    .split('\n').map((l) => l.trim()).filter(Boolean).join('\n')
}

/** Le modèle s'est mis à répéter la même ligne (défaut connu sur une page vide ou très abîmée) : résultat à jeter. */
export function radote(texte: string): boolean {
  const lignes = texte.split('\n')
  if (lignes.length < 12) return false
  const n = new Map<string, number>()
  for (const l of lignes) n.set(l, (n.get(l) ?? 0) + 1)
  return Math.max(...n.values()) > lignes.length / 2
}

/** Lit une image (PNG ou JPEG). Lève une erreur si le service ne répond pas ou donne un résultat inutilisable. */
export async function lireAvecSurya(fichier: string): Promise<string> {
  const { url, cle } = config()
  const image = (await readFile(fichier)).toString('base64')
  const r = await fetch(`${url}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cle ? { Authorization: `Bearer ${cle}` } : {}) },
    body: JSON.stringify({
      messages: [{ role: 'user', content: [
        { type: 'image_url', image_url: { url: `data:image/${fichier.endsWith('.png') ? 'png' : 'jpeg'};base64,${image}` } },
        { type: 'text', text: CONSIGNE },
      ] }],
      temperature: 0, top_p: 0.1, max_tokens: 12_288,
    }),
    signal: AbortSignal.timeout(DELAI_PAGE_MS),
  })
  if (!r.ok) throw new Error(`OCR refusé (${r.status})`)
  const d = (await r.json()) as { choices?: { message?: { content?: string } }[] }
  const texte = texteDepuisReponse(d.choices?.[0]?.message?.content ?? '')
  if (!texte || radote(texte)) throw new LectureInutilisable('Page vide ou répétitive')
  return texte
}
