// Article du blog (arabe). Adresse publique : /المدونة/<slug arabe> (réécrite vers /mudawwana/<id>, voir lib/blog.ts).
import { notFound } from 'next/navigation'
import { PageArticle } from '@/components/blog/PagesBlog'
import { metaArticle } from '@/components/blog/seo'
import { ARTICLES, type ArticleId } from '@/lib/blog'

export const dynamicParams = false
export const generateStaticParams = () => ARTICLES.map((a) => ({ id: a.id }))

const trouver = (id: string) => ARTICLES.find((a) => a.id === id)?.id as ArticleId | undefined

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = trouver((await params).id)
  return id ? metaArticle(id, 'ar') : {}
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = trouver((await params).id)
  if (!id) notFound()
  return <PageArticle id={id} lang="ar" />
}
