// Article du blog (français) : /fr/blog/<slug>.
import { notFound } from 'next/navigation'
import { PageArticle } from '@/components/blog/PagesBlog'
import { metaArticle } from '@/components/blog/seo'
import { ARTICLES, articleParSlugFr } from '@/lib/blog'

export const dynamicParams = false
export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slugFr }))

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const a = articleParSlugFr((await params).slug)
  return a ? metaArticle(a.id, 'fr') : {}
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const a = articleParSlugFr((await params).slug)
  if (!a) notFound()
  return <PageArticle id={a.id} lang="fr" />
}
