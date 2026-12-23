// Calculateur public de délais (ar) : components/outils/PageCalcul.tsx
import { PageCalcul, metaCalcul } from '@/components/outils/PageCalcul'

export const metadata = metaCalcul('ar')

export default function Page() {
  return <PageCalcul lang="ar" />
}
