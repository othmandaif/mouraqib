import type { Metadata } from 'next'
import { OutilsApp } from '@/components/layout/OutilsApp'


export const metadata: Metadata = { title: 'مرحباً', robots: { index: false, follow: false } }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}<OutilsApp /></>
}
