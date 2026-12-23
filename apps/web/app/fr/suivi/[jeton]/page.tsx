// Page de suivi du client (fr) : lien personnel envoyé par l'avocat, jamais indexée.
import type { Metadata } from 'next'
import { SuiviClient } from '@/components/outils/SuiviClient'

export const metadata: Metadata = { title: { absolute: 'Suivi de votre dossier' }, robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default async function Page({ params }: { params: Promise<{ jeton: string }> }) {
  return <SuiviClient lang="fr" jeton={(await params).jeton} />
}
