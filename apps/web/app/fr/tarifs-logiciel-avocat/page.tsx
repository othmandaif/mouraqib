// Page « tarifs » (français) : offres, comparatif et installation au cabinet : components/site/PageTarifs.tsx (textes : components/pages/contenu.ts)
import { PageTarifs } from '@/components/site/PageTarifs'
import { metaPage } from '@/components/pages/seo'

export const metadata = metaPage('tarifs', 'fr')

export default async function Page() {
  return <PageTarifs lang="fr" />
}
