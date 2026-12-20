// T-01 : test « ouvrir un dossier » à lancer après chaque déploiement.
// Usage : BASE_URL=https://malafipro.ma EMAIL=... MOT_DE_PASSE=... node deploy/test-fumee.mjs
// (compte de test avec au moins un dossier ; compte ADMIN pour vérifier aussi /admin/*).
// Échoue (code 1) si une page affiche « This page couldn't load », si un fichier JavaScript répond en erreur,
// ou si une erreur JavaScript survient. Nécessite Playwright (npx playwright install chromium la première fois).
import { chromium } from 'playwright'

const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const { EMAIL, MOT_DE_PASSE } = process.env
if (!EMAIL || !MOT_DE_PASSE) { console.error('EMAIL et MOT_DE_PASSE requis'); process.exit(2) }

const erreurs = []
const navigateur = await chromium.launch()
const page = await navigateur.newPage()
page.on('pageerror', (e) => erreurs.push(`JS : ${e.message}`))
page.on('response', (r) => { if (r.url().includes('/_next/static/') && r.status() >= 400) erreurs.push(`${r.status()} ${r.url()}`) })

async function verifier(chemin) {
  await page.goto(`${BASE}${chemin}`, { waitUntil: 'networkidle' })
  const texte = await page.textContent('body')
  if (/couldn.t load|Application error/i.test(texte ?? '')) erreurs.push(`${chemin} : page en erreur`)
  console.log(`✓ ${chemin}`)
}

await page.goto(`${BASE}/login`)
await page.fill('input[type=email]', EMAIL)
await page.fill('input[type=password]', MOT_DE_PASSE)
await Promise.all([page.waitForURL((u) => !u.pathname.endsWith('/login'), { timeout: 20_000 }), page.click('button[type=submit]')])

for (const c of ['/dashboard', '/dossiers', '/echeances', '/alertes', '/calendrier']) await verifier(c)
const lien = await page.evaluate(async () => {
  const r = await fetch('/api/dossiers/liste?taille=1', { credentials: 'same-origin' })
  const j = await r.json(); return j.items?.[0]?.id ?? null
})
if (lien) await verifier(`/dossiers/${lien}`)
else erreurs.push('aucun dossier sur le compte de test : la fiche dossier n’a pas été vérifiée')
const moi = await page.evaluate(async () => (await fetch('/api/auth/me', { credentials: 'same-origin' })).json())
if (moi?.role === 'ADMIN') for (const c of ['/admin', '/admin/comptes', '/admin/sante', '/admin/compta']) await verifier(c)

await navigateur.close()
if (erreurs.length) { console.error('✗ ÉCHEC\n' + erreurs.join('\n')); process.exit(1) }
console.log('Tout est en ordre.')
