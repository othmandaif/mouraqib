import type { Metadata } from 'next'
import { OutilsApp } from '@/components/layout/OutilsApp'

// Suivi d'une demande d'inscription : page personnelle, jamais indexée.
export const metadata: Metadata = {
  title: 'طلبكم قيد المعالجة',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}<OutilsApp /></>
}
