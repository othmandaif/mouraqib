// Annuaire des juridictions (arabe), servi à l'adresse publique /محاكم-المغرب (réécriture dans next.config.ts).
import { HubJuridictions } from '@/components/juridictions/PagesJuridictions'
import { metaHubJur } from '@/components/juridictions/seo'

export const metadata = metaHubJur('ar')

export default function Page() {
  return <HubJuridictions lang="ar" />
}
