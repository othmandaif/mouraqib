// Page de confiance « mentions-legales » (ar) : contenu dans components/pages/legal.ts
import { PageLegale } from '@/components/pages/PageLegale'
import { PAGES_LEGALES } from '@/components/pages/legal'
import { metaPagePublique } from '@/lib/pagesPubliques'

const p = PAGES_LEGALES['mentions-legales'].ar
export const metadata = metaPagePublique('ar', { ar: '/mentions-legales', fr: '/fr/mentions-legales' }, `${p.titre} · MalafiPro — ملفاتي`, p.description)

export default function Page() {
  return <PageLegale id="mentions-legales" lang="ar" />
}
