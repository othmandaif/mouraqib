'use client'
import Link from 'next/link'
import { Users } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { EtatVide } from '@/components/ui/Visuels'
import { BadgeEtat } from '@/components/admin/commun'
import { fmtDate } from '@/components/legal/DeadlineCard'
import type { EtatAbonnement } from '@/lib/abonnement'
import { nomOffre } from '@/lib/prix'
import { langueCourante, t as tr, tx } from '@/lib/langue'
import { Dh, Joindre, PageCommercial } from './commun'

type Client = {
  id: string; prenom: string; nom: string; telephone: string | null; statut: 'EN_ATTENTE' | 'ACTIF' | 'DESACTIVE'; ville: string | null; offreVoulue: string | null; createdAt: string; gagne: number
  abonnement: null | { plan: string; prix: number | null; etat: EtatAbonnement; fin: string | null }
}
/** Ce que le commercial peut faire pour ce client aujourd'hui. */
const CONSEIL: Partial<Record<EtatAbonnement, string>> = {
  GRATUIT: 'حساب مجاني: اقترحوا عليه عرضاً مدفوعاً.', ATTENTE_PAIEMENT: 'ينتظر الدفعة الأولى.', A_RENOUVELER: 'ينتهي اشتراكه قريباً: ذكّروه بالتجديد.',
  GRACE: 'انتهت الفترة المهداة: اقترحوا عليه الاشتراك.', EXPIRE: 'انتهت الفترة المهداة: اقترحوا عليه الاشتراك.', BLOQUE: 'حسابه موقوف: ينتظر التجديد.',
}

export function ClientsCommercial() {
  const { data, error, refetch } = useApi<Client[]>('/commercial/clients')
  const message = langueCourante() === 'fr' ? 'Bonjour Maître, je vous contacte au sujet de votre compte MalafiPro. Avez-vous besoin d’aide ?' : 'السلام عليكم أستاذ، أتواصل معكم بخصوص حسابكم على ملفاتي. هل تحتاجون إلى مساعدة؟'
  return (
    <PageCommercial Icon={Users} titre="زبنائي" sous="المحامون الذين سجّلوا بفضلكم، واشتراك كل واحد منهم. ملفاتهم سرية ولا تظهر هنا.">
      {error && !data ? <ErreurChargement quoi={tr('الزبناء')} onReessayer={refetch} /> : !data ? <SqueletteListe n={4} /> : data.length === 0
        ? <div className="ad-card"><EtatVide Icon={Users} texte={tr('لا زبناء بعد. أرسلوا رابطكم الشخصي إلى محامٍ مهتم.')} action={<Link className="ad-btn" href="/commercial">{tr('رابطي الشخصي')}</Link>} /></div>
        : <div className="ad-demandes">{data.map((c) => {
          const a = c.statut === 'ACTIF' ? c.abonnement : null
          const conseil = a && CONSEIL[a.etat]
          return (
            <article key={c.id} className="ad-card">
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <strong style={{ flex: 1, minWidth: 0, fontSize: 17, fontWeight: 600 }}>{tr('ذ.')} <bdi>{c.prenom} {c.nom}</bdi></strong>
                {a ? <BadgeEtat a={a} /> : <span style={{ fontSize: 12, fontWeight: 600, borderRadius: 999, padding: '3px 10px', background: c.statut === 'EN_ATTENTE' ? '#FDF1DC' : '#F1EFEA', color: c.statut === 'EN_ATTENTE' ? '#7A4E06' : '#4D5B57', whiteSpace: 'nowrap' }}>{c.statut === 'EN_ATTENTE' ? tr('في انتظار التفعيل') : tr('معطّل')}</span>}
              </div>
              <dl className="ad-dl">
                {c.ville && <><dt>{tr('المدينة')}</dt><dd>{c.ville}</dd></>}
                <dt>{tr('العرض')}</dt><dd>{a ? tr(nomOffre(a.plan)) : c.offreVoulue ? tr(nomOffre(c.offreVoulue)) : '—'}{!!a?.prix && <span style={{ fontWeight: 400, color: '#5E6B67' }}> · <span className="num">{a.prix}</span> {tr('درهم/شهر')}</span>}</dd>
                {a?.fin && <><dt>{tr('صالح إلى غاية')}</dt><dd><span className="num">{fmtDate(a.fin)}</span></dd></>}
                <dt>{tr('تاريخ التسجيل')}</dt><dd><span className="num">{fmtDate(c.createdAt)}</span></dd>
                <dt>{tr('مكافأتكم منه')}</dt><dd><Dh c={c.gagne} /></dd>
              </dl>
              {conseil && <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, background: '#F1F8F5', border: '1px solid #CDE5DD', borderRadius: 10, padding: '8px 12px' }}>{tr(conseil)}</p>}
              {c.telephone && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 'auto' }}><Joindre telephone={c.telephone} nom={c.nom} message={message} /></div>}
            </article>
          )
        })}</div>}
      {!!data?.length && <p style={{ margin: 0, fontSize: 14, color: '#5E6B67' }}>{tx('المجموع: {n}', { n: <span className="num">{data.length}</span> })}</p>}
    </PageCommercial>
  )
}
