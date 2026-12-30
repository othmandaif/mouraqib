// Inscription en français : même écran, langue fixée par l'adresse (/fr/…).
import type { Metadata } from 'next'
export { default } from '../../(site)/(auth)/register/page'

export const metadata: Metadata = { title: 'Créer un compte', description: 'Créez le compte de votre cabinet sur MalafiPro : suivi mahakim, délais et alertes WhatsApp. Nous vous appelons pour activer votre accès.', alternates: { canonical: '/fr/register', languages: { 'ar-MA': '/register', 'fr-MA': '/fr/register' } } }
