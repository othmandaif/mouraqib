// Page « محاكم تتبع الملفات » (arabe), servie à l'adresse publique /محاكم-تتبع-الملفات (réécriture dans next.config.ts).
import { PageMahakim } from '@/components/juridictions/PageMahakim'
import { metaMahakim } from '@/components/juridictions/seo'

export const metadata = metaMahakim('ar')

export default function Page() {
  return <PageMahakim lang="ar" />
}
