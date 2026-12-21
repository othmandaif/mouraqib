// Index du blog (arabe). Adresse publique : /المدونة (réécrite vers ce dossier, voir lib/blog.ts et next.config.ts).
import { IndexBlog } from '@/components/blog/PagesBlog'
import { metaBlog } from '@/components/blog/seo'

export const metadata = metaBlog('ar')

export default function Page() {
  return <IndexBlog lang="ar" />
}
