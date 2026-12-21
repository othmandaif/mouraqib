// Index du blog (français).
import { IndexBlog } from '@/components/blog/PagesBlog'
import { metaBlog } from '@/components/blog/seo'

export const metadata = metaBlog('fr')

export default function Page() {
  return <IndexBlog lang="fr" />
}
