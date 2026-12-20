// Page « tarifs » (français) : contenu dans components/pages/contenu.ts, tableau des offres = composant Tarifs de la landing
import { PageSeo } from '@/components/pages/PageSeo'
import { metaPage } from '@/components/pages/seo'
import { placesRestantes } from '@/components/landing/seo'

export const metadata = metaPage('tarifs', 'fr')

export default async function Page() {
  return <PageSeo id="tarifs" lang="fr" restants={await placesRestantes()} />
}
