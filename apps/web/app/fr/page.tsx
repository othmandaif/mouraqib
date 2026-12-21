// Landing simple en français (version arabe : /) : components/site/Accueil.tsx.
import { Accueil, faqAccueil } from '@/components/site/Accueil'
import { FR } from '@/components/landing/contenu'
import { jsonLd, metaLanding, placesRestantes } from '@/components/landing/seo'

export const metadata = metaLanding('fr')

export default async function LandingPageFr() {
  const restants = await placesRestantes()
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(FR, faqAccueil('fr'))) }} />
      <Accueil lang="fr" restants={restants} />
    </>
  )
}
