// Page de confiance « a-propos » (fr) : contenu dans components/pages/legal.ts
import { PageLegale } from '@/components/pages/PageLegale'
import { PAGES_LEGALES } from '@/components/pages/legal'
import { metaPagePublique } from '@/lib/pagesPubliques'

const p = PAGES_LEGALES['a-propos'].fr
export const metadata = metaPagePublique('fr', { ar: '/a-propos', fr: '/fr/a-propos' }, `${p.titre} · MalafiPro — ملفاتي`, p.description)

export default function Page() {
  return <PageLegale id="a-propos" lang="fr" />
}
