// Polices servies par le site lui-même (next/font) : pas de feuille externe bloquante vers fonts.googleapis.com,
// fichiers mis en cache avec le reste du site. Les variables --font-plex-ar / --font-plex sont posées sur <html>
// et utilisées partout à la place des noms de police (globals.css, styles en ligne, tailwind.config.ts).
// preload: false : le texte s'affiche tout de suite avec la police de secours ajustée, puis la police arrive (display swap).
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from 'next/font/google'

const plexAr = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600', '700'], display: 'swap', preload: false, variable: '--font-plex-ar' })
const plex = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], display: 'swap', preload: false, variable: '--font-plex' })

/** Classes à poser sur <html> pour définir les deux variables de police. */
export const classesPolices = `${plexAr.variable} ${plex.variable}`
