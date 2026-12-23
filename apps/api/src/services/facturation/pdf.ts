import { chromium, type Browser } from 'playwright'

/** PDF d'un document HTML (Chromium, déjà présent pour mahakim). Un seul navigateur, fermé après 60 s sans demande. */
let navigateur: Promise<Browser> | null = null
let enCours = 0
let fermeture: NodeJS.Timeout | null = null
const attente: (() => void)[] = []

async function ouvrir(): Promise<Browser> {
  if (fermeture) { clearTimeout(fermeture); fermeture = null }
  const existant = await navigateur?.catch(() => null)
  if (existant?.isConnected()) return existant
  navigateur = chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] })
  return navigateur
}

export async function htmlVersPdf(html: string): Promise<Buffer> {
  if (enCours >= 2) await new Promise<void>((r) => attente.push(r)) // deux PDF à la fois : la mémoire du serveur est comptée
  enCours++
  try {
    const page = await (await ouvrir()).newPage({ javaScriptEnabled: false })
    try {
      await page.route('**/*', (r) => (r.request().url().startsWith('data:') ? r.continue() : r.abort())) // aucun accès réseau
      await page.setContent(html, { waitUntil: 'load', timeout: 20_000 })
      return Buffer.from(await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true }))
    } finally { await page.close().catch(() => {}) }
  } finally {
    enCours--
    attente.shift()?.()
    if (!enCours) {
      fermeture = setTimeout(() => { const n = navigateur; navigateur = null; void n?.then((b) => b.close()).catch(() => {}) }, 60_000)
      fermeture.unref()
    }
  }
}
