// Annuaire public des avocats, servi à /دليل-المحامين (réécriture dans next.config.ts).
import { PageAnnuaire } from '@/components/annuaire/Annuaire'
import { chercher, type Recherche } from '@/components/annuaire/donnees'
import { metaHub } from '@/components/annuaire/seo'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }
const lire = async (p: Props['searchParams']): Promise<Recherche> => {
  const s = await p, un = (c: string) => (typeof s[c] === 'string' && s[c].trim() ? s[c].trim() : undefined)
  return { q: un('q'), ville: un('ville'), specialite: un('specialite'), page: un('page') }
}

export const generateMetadata = async ({ searchParams }: Props) => metaHub('ar', Object.values(await lire(searchParams)).some(Boolean))

export default async function Page({ searchParams }: Props) {
  const r = await lire(searchParams)
  return <PageAnnuaire lang="ar" r={r} liste={await chercher(r).catch(() => null)} />
}
