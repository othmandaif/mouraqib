// Facture ouverte par le client (ar) : lien personnel envoyé par l'avocat, jamais indexée.
import type { Metadata } from 'next'
import { FactureClient } from '@/components/outils/FactureClient'

export const metadata: Metadata = { title: { absolute: 'فاتورتكم' }, robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default async function Page({ params }: { params: Promise<{ jeton: string }> }) {
  return <FactureClient lang="ar" jeton={(await params).jeton} />
}
