'use client'
// Dernier rapport de l'assistant sur le tableau de bord : le résumé, puis le lien vers le détail.
import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { IconeRonde } from '@/components/ui/Visuels'
import { BTN, fmtDate } from '@/components/legal/DeadlineCard'
import { t as tr, type Langue } from '@/lib/langue'

export function DernierRapport() {
  const { data } = useApi<{ id: string; periode: 'JOUR' | 'SEMAINE' | 'MOIS'; fin: string; luAt: string | null; langue: Langue; resume: string } | null>('/rapports/dernier')
  if (data === null) return null
  return (
    <section className="tb-carte" aria-labelledby="tb-rap">
      <header><h2 id="tb-rap" style={{ color: '#5B3F8C' }}><IconeRonde Icon={Sparkles} ton="violet" taille={34} />{data.periode === 'JOUR' ? tr('تقرير اليوم') : data.periode === 'MOIS' ? tr('حصيلة الشهر') : tr('تقرير الأسبوع')}</h2><span className="num" style={{ fontSize: 13, color: '#5E6B67' }}>{fmtDate(data.fin)}</span></header>
      <div style={{ padding: '14px 18px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p dir={data.langue === 'fr' ? 'ltr' : 'rtl'} lang={data.langue} style={{ margin: 0, fontSize: 14.5, lineHeight: 1.8, display: '-webkit-box', WebkitLineClamp: 5, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{data.resume}</p>
        <Link href={`/rapports?id=${data.id}`} style={{ ...BTN, alignSelf: 'flex-start' }}>{data.luAt ? tr('فتح التقرير') : tr('قراءة التقرير الجديد')}</Link>
      </div>
    </section>
  )
}
