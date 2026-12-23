// Facture ouverte par le client (fr) : lien personnel envoyé par l'avocat, jamais indexée.
import type { Metadata } from 'next'
import { FactureClient } from '@/components/outils/FactureClient'

export const metadata: Metadata = { title: { absolute: 'Votre facture' }, robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default async function Page({ params }: { params: Promise<{ jeton: string }> }) {
  return <FactureClient lang="fr" jeton={(await params).jeton} />
}
