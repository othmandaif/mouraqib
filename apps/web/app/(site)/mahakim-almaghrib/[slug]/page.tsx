// Page d'un type de juridiction ou d'une juridiction (arabe), servie à /محاكم-المغرب/<slug arabe> (réécriture dans next.config.ts).
// Le paramètre est l'identifiant latin (lib/juridictions) : type (ex. tribunaux-premiere-instance) ou juridiction.
import { notFound } from 'next/navigation'
import { PageCassation, PageJuridiction, PageType } from '@/components/juridictions/PagesJuridictions'
import { metaCassation, metaJur, metaType } from '@/components/juridictions/seo'
import { CASSATION, JURIDICTIONS, ORDRE_TYPES, TYPES, juridiction, typeParId } from '@/lib/juridictions'

export const dynamicParams = false
export const generateStaticParams = () => [{ slug: CASSATION.id }, ...ORDRE_TYPES.map((t) => ({ slug: TYPES[t].id })), ...JURIDICTIONS.map((j) => ({ slug: j.id }))]

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (slug === CASSATION.id) return metaCassation('ar')
  const t = typeParId(slug)
  if (t) return metaType(t, 'ar')
  const j = juridiction(slug)
  return j ? metaJur(j, 'ar') : {}
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (slug === CASSATION.id) return <PageCassation lang="ar" />
  const t = typeParId(slug)
  if (t) return <PageType type={t} lang="ar" />
  const j = juridiction(slug)
  if (!j) notFound()
  return <PageJuridiction j={j} lang="ar" />
}
