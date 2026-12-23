// Page de confiance « a-propos » (ar) : contenu dans components/pages/legal.ts
import { PageLegale } from '@/components/pages/PageLegale'
import { PAGES_LEGALES } from '@/components/pages/legal'
import { metaPagePublique } from '@/lib/pagesPubliques'

const p = PAGES_LEGALES['a-propos'].ar
export const metadata = metaPagePublique('ar', { ar: '/a-propos', fr: '/fr/a-propos' }, `${p.titre} · MalafiPro — ملفاتي`, p.description)

export default function Page() {
  return <PageLegale id="a-propos" lang="ar" />
}
