// Inscription en français : même écran, langue fixée par l'adresse (/fr/…).
import type { Metadata } from 'next'
export { default } from '../../(site)/(auth)/register/page'

export const metadata: Metadata = { title: 'Essai gratuit 14 jours', description: 'Créez votre compte MalafiPro en une minute : 14 jours gratuits, sans carte bancaire.', alternates: { canonical: '/fr/register', languages: { 'ar-MA': '/register', 'fr-MA': '/fr/register' } } }
