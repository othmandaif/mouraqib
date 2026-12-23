// Page de confiance « confidentialite » (fr) : contenu dans components/pages/legal.ts
import { PageLegale } from '@/components/pages/PageLegale'
import { PAGES_LEGALES } from '@/components/pages/legal'
import { metaPagePublique } from '@/lib/pagesPubliques'

const p = PAGES_LEGALES['confidentialite'].fr
export const metadata = metaPagePublique('fr', { ar: '/confidentialite', fr: '/fr/confidentialite' }, `${p.titre} · MalafiPro — ملفاتي`, p.description)

export default function Page() {
  return <PageLegale id="confidentialite" lang="fr" />
}
