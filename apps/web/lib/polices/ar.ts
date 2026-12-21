// Polices des pages arabes (app/(site)/layout.tsx : landing, connexion, espace connecté). Version française : ./fr.ts.
// Les deux modules déclarent les mêmes fichiers (même adresse une fois compilés) ; seul le préchargement change :
// ici l'arabe est préchargé (le texte du hero, élément LCP, est en arabe), le latin arrive à la demande.
// unicode-range : la police arabe ne couvre que l'arabe, chiffres et ponctuation viennent du latin (classe .num comprise).
// display 'optional' : la police préchargée est utilisée si elle arrive avant le premier rendu (≈ 100 ms), sinon la page garde
// la police de secours jusqu'au bout (aucun changement de police en cours de lecture). Avec 'swap', l'arrivée de la police
// changeait la hauteur du texte du hero et décalait l'image : CLS 0,175 mesuré par PageSpeed le 21/12.
// Fichiers et recette de réduction : ./README.md. Les options doivent rester écrites en toutes lettres (analyse statique de next/font).
import localFont from 'next/font/local'

const plexAr = localFont({
  src: [
    { path: './plex-arabic-400.woff2', weight: '400', style: 'normal' },
    { path: './plex-arabic-500.woff2', weight: '500', style: 'normal' },
    { path: './plex-arabic-600.woff2', weight: '600', style: 'normal' },
  ],
  display: 'optional',
  preload: true,
  variable: '--font-plex-ar',
  fallback: ['Tahoma', 'Arial', 'sans-serif'],
  adjustFontFallback: 'Arial',
  declarations: [{ prop: 'unicode-range', value: 'U+0600-06FF, U+0750-077F, U+200C-200F, U+FD3E-FD3F' }],
})

const plex = localFont({
  src: [{ path: './plex-sans-latin-400-600.woff2', weight: '400 600', style: 'normal' }],
  display: 'optional',
  preload: false,
  variable: '--font-plex',
  fallback: ['Arial', 'sans-serif'],
  adjustFontFallback: 'Arial',
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2190-2193, U+2212' }],
})

/** Classes à poser sur <html> pour définir --font-plex-ar et --font-plex. */
export const classesPolices = `${plexAr.variable} ${plex.variable}`
