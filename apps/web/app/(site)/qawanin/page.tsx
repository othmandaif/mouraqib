// Lois marocaines (arabe). Adresse publique : /القوانين-المغربية (réécrite vers ce dossier, voir lib/lois.ts).
import { PageLois, metaLois } from '@/components/lois/PageLois'

export const metadata = metaLois('ar')

export default function Page() {
  return <PageLois lang="ar" />
}
