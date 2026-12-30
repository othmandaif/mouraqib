import type { Metadata } from 'next'
import { OutilsApp } from '@/components/layout/OutilsApp'

export const metadata: Metadata = {
  title: 'Votre demande est en cours',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}<OutilsApp /></>
}
