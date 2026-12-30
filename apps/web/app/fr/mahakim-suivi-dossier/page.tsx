// Page « Mahakim.ma : suivi de dossier » (français) : /fr/mahakim-suivi-dossier
import { PageMahakim } from '@/components/juridictions/PageMahakim'
import { metaMahakim } from '@/components/juridictions/seo'

export const metadata = metaMahakim('fr')

export default function Page() {
  return <PageMahakim lang="fr" />
}
