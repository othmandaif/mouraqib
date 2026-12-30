// Avocats d'une ville. Page gardée en cache et refaite toutes les 5 minutes au plus.
import { notFound } from 'next/navigation'
import { PageVille } from '@/components/annuaire/Annuaire'
import { chercher } from '@/components/annuaire/donnees'
import { metaVille } from '@/components/annuaire/seo'
import { villeParCode } from '@/lib/annuaire'

export const revalidate = 300
export const generateStaticParams = () => [] // créées à la première visite : l'API est arrêtée pendant la construction
type Props = { params: Promise<{ ville: string }> }

async function lire(params: Props['params']) {
  const v = villeParCode((await params).ville)
  const liste = v && await chercher({ ville: v.code })
  return v && liste ? { v, liste } : notFound()
}

export async function generateMetadata({ params }: Props) {
  const { v, liste } = await lire(params)
  return metaVille(v, liste.total, 'ar')
}

export default async function Page({ params }: Props) {
  return <PageVille lang="ar" {...await lire(params)} />
}
