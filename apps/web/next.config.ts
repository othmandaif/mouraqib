import type { NextConfig } from 'next'
import { PAGES_FONCTIONS } from './lib/pagesPubliques'
import { GUIDES, HUB_GUIDES } from './lib/guidesPublics'
import { routesArJuridictions } from './lib/juridictions'
import { routesArBlog } from './lib/blog'
import { HUB_LOIS } from './lib/lois'
import { PAGE_CALCUL } from './lib/outilsPublics'
import { RACINE_AR } from './lib/annuaire'

// Pages publiques à adresse arabe servies par un dossier interne latin (pages « fonction », guides, annuaire des juridictions, blog).
const ROUTES_AR = [...PAGES_FONCTIONS, HUB_GUIDES, ...GUIDES, ...routesArJuridictions(), ...routesArBlog(), HUB_LOIS, PAGE_CALCUL]

// Annuaire des avocats : villes et fiches changent chaque jour, une règle par forme d'adresse au lieu d'une par page
const ANNUAIRE_AR = [
  { ar: encodeURI(RACINE_AR), interne: '/dalil-almuhamin' },
  { ar: `${encodeURI(`${RACINE_AR}/مدينة`)}/:ville`, interne: '/dalil-almuhamin/ville/:ville' },
  { ar: `${encodeURI(RACINE_AR)}/:slug`, interne: '/dalil-almuhamin/:slug' },
]

// En-têtes de sécurité pour toutes les pages (pas de CSP stricte : les styles en ligne de l'UI l'interdiraient)
const SECURITE = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // microphone : dictée d'une note (components/legal/NotesDossier.tsx)
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(), payment=()' },
  // M-16 : CSP complète en production (scripts et connexions limités au site ; 'unsafe-inline' requis par les scripts
  // de langue et les styles en ligne). Cloudflare Web Analytics (beacon injecté par Cloudflare) autorisé : bloqué, il remplissait la
  // console d'erreurs CSP (Bonnes pratiques 92 au lieu de 100). En développement, React a besoin d'eval : on garde la version minimale.
  { key: 'Content-Security-Policy', value: process.env.NODE_ENV === 'production'
    ? "default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; frame-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'"
    : "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  ...(process.env.NODE_ENV === 'production' ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : []),
]

// Identifiant de la version déployée. Next l'ajoute aux fichiers JavaScript et le compare à chaque navigation :
// un onglet ouvert avant un déploiement se recharge au lieu de réclamer des fichiers qui n'existent plus
// (« This page couldn't load » sur /dossiers/[id] et /admin/[onglet] après le déploiement du 20/12).
const VERSION = process.env.NEXT_PUBLIC_VERSION || process.env.RAILWAY_DEPLOYMENT_ID || process.env.RAILWAY_GIT_COMMIT_SHA || process.env.SOURCE_COMMIT || undefined

const nextConfig: NextConfig = {
  output: 'standalone', // requis par le Dockerfile (image légère : node server.js)
  ...(VERSION ? { deploymentId: VERSION.slice(0, 32) } : {}),
  poweredByHeader: false,
  compress: true,
  // Le proxy /api coupait à 30 s : génération d'actes et synchronisation peuvent durer plus longtemps
  // proxyTimeout 5 min : réponses longues de l'assistant (relecture juridique comprise) en local.
  // globalNotFound : page 404 complète (app/global-not-found.tsx), nécessaire avec deux layouts racines (ar / fr).
  // inlineCss : la feuille de style est écrite dans le HTML au lieu d'un fichier /_next/static/css bloquant le premier rendu
  // (audit render-blocking, −90 ms mobile). Possible car le CSS est petit (Tailwind purgé, polices réduites à 4 @font-face).
  // proxyClientMaxBodySize : pièces jusqu'à 20 Mo (10 Mo par défaut : au-delà, l'envoi restait bloqué).
  experimental: { proxyTimeout: 300_000, proxyClientMaxBodySize: '25mb', globalNotFound: true, inlineCss: true },
  async headers() {
    return [
      { source: '/:path*', headers: SECURITE },
      // Images du site : un an (même règle dans deploy/Caddyfile). Pour remplacer une image, changer son nom.
      { source: '/:dossier(landing|brand)/:fichier*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ]
  },
  // Pages « fonction » : l'adresse publique arabe (ex. /متابعة-ملفات-محاكم) est servie par le dossier interne latin (arRoute) ;
  // l'adresse latine redirige vers l'arabe (une seule adresse par page : pas de contenu en double). Source : lib/pagesPubliques.ts
  async redirects() {
    // Application : adresses « naturelles » et préfixées /fr (l'app est à la racine, sa langue est celle du compte)
    const APP = ['dashboard', 'dossiers', 'echeances', 'calendrier', 'assistant', 'documents', 'alertes', 'clients', 'facturation', 'parametres', 'abonnement']
    const raccourcis: [string, string][] = [['dossiers/nouveau', '/dossiers?ajouter=1'], ['agenda', '/calendrier'], ['delais', '/echeances'], ['notifications', '/alertes'], ['redaction', '/documents'], ['tableau-de-bord', '/dashboard']]
    const alias = [
      ...raccourcis.flatMap(([a, d]) => [`/${a}`, `/fr/${a}`].map((source) => ({ source, destination: d, permanent: false }))),
      ...APP.map((a) => ({ source: `/fr/${a}/:rest*`, destination: `/${a}/:rest*`, permanent: false })),
      // comparatifs : une seule page (tarifs, tableau comparatif détaillé)
      ...['/fr/comparatif-logiciels-avocat', '/fr/vs-avocatpro', '/fr/comparatif'].map((source) => ({ source, destination: '/fr/tarifs-logiciel-avocat#t-cmp', permanent: true })),
    ]
    return [...alias, ...ANNUAIRE_AR.map((p) => ({ source: p.interne, destination: p.ar, permanent: true })), ...ROUTES_AR.map((p) => ({ source: p.arRoute, destination: encodeURI(p.ar), permanent: true }))]
  },
  async rewrites() { 
    return [
      // source encodée (%D9%85…) : c'est la forme que Next compare au chemin demandé
      ...ROUTES_AR.map((p) => ({ source: encodeURI(p.ar), destination: p.arRoute })),
      ...ANNUAIRE_AR.map((p) => ({ source: p.ar, destination: p.interne })),
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/v1/:path*`,
      },
    ]
  },
}

export default nextConfig
