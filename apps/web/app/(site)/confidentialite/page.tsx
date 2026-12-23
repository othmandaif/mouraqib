// Page de confiance « confidentialite » (ar) : contenu dans components/pages/legal.ts
import { PageLegale } from '@/components/pages/PageLegale'
import { PAGES_LEGALES } from '@/components/pages/legal'
import { metaPagePublique } from '@/lib/pagesPubliques'

const p = PAGES_LEGALES['confidentialite'].ar
export const metadata = metaPagePublique('ar', { ar: '/confidentialite', fr: '/fr/confidentialite' }, `${p.titre} · MalafiPro — ملفاتي`, p.description)

export default function Page() {
  return <PageLegale id="confidentialite" lang="ar" />
}
