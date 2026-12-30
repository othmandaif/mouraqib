// Fiche publique d'un avocat. Page gardée en cache et refaite toutes les 5 minutes au plus (une fiche retirée disparaît).
import { notFound } from 'next/navigation'
import { PageFiche } from '@/components/annuaire/Annuaire'
import { lireFiche } from '@/components/annuaire/donnees'
import { metaFiche } from '@/components/annuaire/seo'

export const revalidate = 300
export const generateStaticParams = () => [] // créées à la première visite : l'API est arrêtée pendant la construction
type Props = { params: Promise<{ slug: string }> }
const lire = async (params: Props['params']) => (await lireFiche((await params).slug)) ?? notFound()

export const generateMetadata = async ({ params }: Props) => metaFiche(await lire(params), 'ar')

export default async function Page({ params }: Props) {
  return <PageFiche lang="ar" f={await lire(params)} />
}
