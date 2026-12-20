// Page « tarifs » (arabe) : contenu dans components/pages/contenu.ts, tableau des offres = composant Tarifs de la landing
import { PageSeo } from '@/components/pages/PageSeo'
import { metaPage } from '@/components/pages/seo'
import { placesRestantes } from '@/components/landing/seo'

export const metadata = metaPage('tarifs', 'ar')

export default async function Page() {
  return <PageSeo id="tarifs" lang="ar" restants={await placesRestantes()} />
}
