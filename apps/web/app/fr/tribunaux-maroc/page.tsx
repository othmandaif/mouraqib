// Annuaire des juridictions (français) : /fr/tribunaux-maroc
import { HubJuridictions } from '@/components/juridictions/PagesJuridictions'
import { metaHubJur } from '@/components/juridictions/seo'

export const metadata = metaHubJur('fr')

export default function Page() {
  return <HubJuridictions lang="fr" />
}
