// Page de confiance « cgu » (fr) : contenu dans components/pages/legal.ts
import { PageLegale } from '@/components/pages/PageLegale'
import { PAGES_LEGALES } from '@/components/pages/legal'
import { metaPagePublique } from '@/lib/pagesPubliques'

const p = PAGES_LEGALES['cgu'].fr
export const metadata = metaPagePublique('fr', { ar: '/cgu', fr: '/fr/cgu' }, `${p.titre} · MalafiPro — ملفاتي`, p.description)

export default function Page() {
  return <PageLegale id="cgu" lang="fr" />
}
