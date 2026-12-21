// Landing simple en arabe (version française : /fr) : components/site/Accueil.tsx (textes partagés : components/landing/contenu.ts).
// Pas de faux témoignages ni de chiffres inventés : à ajouter seulement avec l'accord écrit d'avocats clients.
import { Accueil, faqAccueil } from '@/components/site/Accueil'
import { AR } from '@/components/landing/contenu'
import { jsonLd, metaLanding, placesRestantes } from '@/components/landing/seo'

export const metadata = metaLanding('ar')

export default async function LandingPage() {
  const restants = await placesRestantes()
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(AR, faqAccueil('ar'))) }} />
      <Accueil lang="ar" restants={restants} />
    </>
  )
}
