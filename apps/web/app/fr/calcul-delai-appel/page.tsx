// Calculateur public de délais (fr) : components/outils/PageCalcul.tsx
import { PageCalcul, metaCalcul } from '@/components/outils/PageCalcul'

export const metadata = metaCalcul('fr')

export default function Page() {
  return <PageCalcul lang="fr" />
}
