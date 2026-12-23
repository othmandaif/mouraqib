// Page de suivi du client (ar) : lien personnel envoyé par l'avocat, jamais indexée.
import type { Metadata } from 'next'
import { SuiviClient } from '@/components/outils/SuiviClient'

export const metadata: Metadata = { title: { absolute: 'متابعة ملفكم' }, robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default async function Page({ params }: { params: Promise<{ jeton: string }> }) {
  return <SuiviClient lang="ar" jeton={(await params).jeton} />
}
