'use client'
import { Calculator, CalendarRange, CheckCircle2, Wallet } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { EtatVide, TitreCarte } from '@/components/ui/Visuels'
import { Chiffre } from '@/components/admin/commun'
import { fmtDate } from '@/components/legal/DeadlineCard'
import { PLANS, PRIX, nomOffre } from '@/lib/prix'
import { t as tr, tx } from '@/lib/langue'
import { Dh, PageCommercial, libelleMois } from './commun'

export type Mois = { mois: string; total: number; reste: number; lignes: { id: string; client: string | null; plan: string; base: number; montant: number; date: string; verseeAt: string | null }[] }

/** Un mois de commissions : total, état du versement et détail par paiement. Aussi utilisé par l'administration. */
export function MoisCommissions({ m, action, ouvert }: { m: Mois; action?: React.ReactNode; ouvert?: boolean }) {
  return (
    <details className="ad-carte-c" open={ouvert} style={{ display: 'block' }}>
      <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <strong style={{ flex: 1, fontWeight: 600, fontSize: 16 }}>{libelleMois(m.mois)}</strong>
        <strong style={{ fontWeight: 600 }}><Dh c={m.total} /></strong>
        <span style={{ fontSize: 13, fontWeight: 600, borderRadius: 999, padding: '4px 12px', background: m.reste ? '#F1EFEA' : '#E3F0EC', color: m.reste ? '#4D5B57' : '#0B4A40', display: 'inline-flex', gap: 4, alignItems: 'center' }}>{m.reste ? tx('في الانتظار: {m}', { m: <Dh c={m.reste} /> }) : <><CheckCircle2 size={14} aria-hidden />{tr('تم الأداء')}</>}</span>
      </summary>
      <div className="ad-tblw" style={{ marginTop: 8 }}><table className="ad-tbl">
        <thead><tr><th>{tr('التاريخ')}</th><th>{tr('الزبون')}</th><th>{tr('العرض')}</th><th>{tr('أدّى')}</th><th>{tr('المكافأة')}</th></tr></thead>
        <tbody>{m.lignes.map((l) => <tr key={l.id}><td className="num">{fmtDate(l.date)}</td><td style={{ minWidth: 110 }}><bdi>{l.client ?? tr('حساب محذوف')}</bdi></td><td>{tr(nomOffre(l.plan))}</td><td style={{ whiteSpace: 'nowrap' }}><Dh c={l.base} /></td><td style={{ whiteSpace: 'nowrap', fontWeight: 600 }}><Dh c={l.montant} /> <span style={{ fontWeight: 400, color: '#5E6B67' }}>(<span className="num">{Math.round((l.montant / l.base) * 100)}%</span>)</span></td></tr>)}</tbody>
      </table></div>
      {action}
    </details>
  )
}

export function RecompenseCommercial() {
  const { data, error, refetch } = useApi<{ mois: string; parMois: Mois[] }>('/commercial/recompense')
  const { data: acc } = useApi<{ recompense: number; aRecevoir: number; totalGagne: number; taux: { premiereAnnee: number; renouvellement: number } }>('/commercial/accueil')
  const pc = (t: number) => `${Math.round(t * 100)}%`
  return (
    <PageCommercial Icon={Wallet} titre="مكافآتي" sous="تُحتسب المكافأة عندما يؤدي الزبون فعلاً.">
      {error && !data ? <ErreurChargement quoi={tr('المكافآت')} onReessayer={refetch} /> : !data || !acc ? <SqueletteListe n={4} /> : <>
        <div className="ad-g">
          <Chiffre t={tr('مكافأة هذا الشهر')} v={<Dh c={acc.recompense} />} />
          <Chiffre t={tr('في انتظار التوصل')} v={<Dh c={acc.aRecevoir} />} />
          <Chiffre t={tr('المجموع منذ البداية')} v={<Dh c={acc.totalGagne} />} />
        </div>
        <section className="ad-card">
          <TitreCarte Icon={CalendarRange}>{tr('شهراً بشهر')}</TitreCarte>
          {data.parMois.length === 0 ? <EtatVide Icon={Wallet} texte={tr('لا مكافآت بعد. تظهر هنا مع أول دفعة يؤديها أحد زبنائكم.')} />
            : data.parMois.map((m, i) => <MoisCommissions key={m.mois} m={m} ouvert={i === 0} />)}
        </section>
        <section className="ad-card">
          <TitreCarte Icon={Calculator}>{tr('كم تربحون عن كل زبون')}</TitreCarte>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.8, color: '#3B4A47' }}>{tx('{a} من كل ما يؤديه الزبون عن الأشهر الـ12 الأولى، ثم {b} عند كل تجديد.', { a: <strong className="num">{pc(acc.taux.premiereAnnee)}</strong>, b: <strong className="num">{pc(acc.taux.renouvellement)}</strong> })}</p>
          <div className="ad-tblw"><table className="ad-tbl">
            <thead><tr><th>{tr('العرض')}</th><th>{tr('الثمن الشهري')}</th><th>{tr('مكافأة كل شهر')}</th><th>{tr('الثمن السنوي')}</th><th>{tr('مكافأة الأداء السنوي')}</th></tr></thead>
            <tbody>{PLANS.filter((p) => p.prix).map((p) => { const mois = p.prix! * 100, an = mois * PRIX.moisPayesParAn; return <tr key={p.code}><td style={{ fontWeight: 600 }}>{tr(p.nom)}</td><td><Dh c={mois} /></td><td><Dh c={mois * acc.taux.premiereAnnee} /></td><td><Dh c={an} /></td><td style={{ fontWeight: 600 }}><Dh c={an * acc.taux.premiereAnnee} /></td></tr> })}</tbody>
          </table></div>
        </section>
      </>}
    </PageCommercial>
  )
}
