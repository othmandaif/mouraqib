// Connexion en français : même écran, langue fixée par l'adresse (/fr/…), <html lang="fr" dir="ltr"> dès le serveur.
import type { Metadata } from 'next'
export { default } from '../../(site)/(auth)/login/page'

export const metadata: Metadata = { title: 'Connexion', robots: { index: false, follow: true }, alternates: { canonical: '/fr/login' } }
