import { OutilsApp } from '@/components/layout/OutilsApp'

// Même outils que la connexion en arabe (app/(site)/(auth)/login/layout.tsx) : bandeau de connexion, titre traduit.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}<OutilsApp /></>
}
