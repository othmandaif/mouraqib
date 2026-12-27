'use client'
import Link from 'next/link'
import { BarChart3, BellRing, ChevronLeft, Copy, GraduationCap, Handshake, Home, MessageCircle, PhoneCall, Users, Wallet } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/components/Toast'
import { ErreurChargement, SqueletteKpis } from '@/components/ui/Chargement'
import { IconeRonde, TitreCarte, type Ton } from '@/components/ui/Visuels'
import { langueCourante, t as tr, tx } from '@/lib/langue'
import { BadgeProspect, CODES_ETAT, Dh, PageCommercial, libelleMois, type Etat } from './commun'

type Accueil = {
  mois: string; recompense: number; aRecevoir: number; totalGagne: number; lien: string; rappels: number
  contacts: { aujourdhui: number; mois: number }; parJour: { jour: string; n: number }[]; parEtat: Partial<Record<Etat, number>>
  clients: { total: number; enAttente: number; payants: number; aRelancer: number }
}

const CSS_ACCUEIL = `
.co-kpi{display:flex;align-items:flex-start;gap:12px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;padding:18px;color:#15201E;text-decoration:none;transition:box-shadow .2s,transform .2s}
.co-kpi:hover{box-shadow:0 10px 30px -24px rgba(8,59,52,.35);transform:translateY(-1px)}
.co-jours{display:flex;align-items:flex-end;gap:6px;height:130px}
.co-jours>span{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%;font-size:12px;color:#5E6B67}
.co-jours i{width:100%;max-width:26px;border-radius:5px 5px 0 0;background:#0E5A4E}
@media (prefers-reduced-motion: reduce){.co-kpi{transition:none}}
`

function Kpi({ href, Icon, ton, titre, v, note }: { href: string; Icon: typeof Users; ton?: Ton; titre: string; v: number; note: React.ReactNode }) {
  return (
    <Link href={href} className="co-kpi">
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 14, color: '#5E6B67' }}>{titre}</span>
        <strong className="num" style={{ fontSize: 30, fontWeight: 600, lineHeight: 1.2, textAlign: 'start' }}>{v}</strong>
        <span style={{ fontSize: 13, color: '#3B4A47' }}>{note}</span>
      </span>
      <IconeRonde Icon={Icon} ton={ton} taille={46} />
    </Link>
  )
}

export function AccueilCommercial() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: d, error, refetch } = useApi<Accueil>('/commercial/accueil')
  const copier = async () => { try { await navigator.clipboard.writeText(d!.lien); toast(tr('نُسخ الرابط.'), 'success') } catch { toast(tr('تعذّر النسخ.'), 'error') } }
  const message = d && (langueCourante() === 'fr'
    ? `Bonjour Maître, MalafiPro suit vos dossiers sur mahakim et vous prévient de vos délais sur WhatsApp. Demandez votre compte ici : ${d.lien}`
    : `السلام عليكم أستاذ، ملفاتي يتابع ملفاتكم على محاكم وينبّهكم إلى آجالكم على واتساب. اطلبوا حسابكم من هنا: ${d.lien}`)
  const suivis = d ? Object.values(d.parEtat).reduce((s, n) => s + n, 0) : 0
  const maxJour = Math.max(1, ...(d?.parJour ?? []).map((j) => j.n))
  const maxEtat = Math.max(1, ...Object.values(d?.parEtat ?? {}))
  return (
    <PageCommercial Icon={Home} titre="الرئيسية" sous="مكافأتكم، من يجب الاتصال به اليوم، ونتائجكم.">
      <style>{CSS_ACCUEIL}</style>
      {error && !d ? <ErreurChargement quoi={tr('الأرقام')} onReessayer={refetch} /> : !d ? <SqueletteKpis n={4} /> : <>
        <section aria-label={tr('مكافأة الشهر')} style={{ background: 'linear-gradient(135deg,#0E5A4E,#083B34)', color: '#E3F0EC', borderRadius: 20, padding: 24, display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'center' }}>
          <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 15 }}>{tr('مرحباً {prenom}، مكافأتكم عن {mois}', { prenom: user?.prenom ?? '', mois: libelleMois(d.mois) })}</span>
            <strong style={{ fontSize: 40, fontWeight: 600, color: '#FFFFFF', lineHeight: 1.2 }}><Dh c={d.recompense} /></strong>
            <span style={{ fontSize: 14 }}>{tx('في انتظار التوصل: {a} · المجموع منذ البداية: {b}', { a: <Dh c={d.aRecevoir} />, b: <Dh c={d.totalGagne} /> })}</span>
          </div>
          <Link href="/commercial/recompense" className="ad-btn" style={{ minHeight: 48, border: 0, color: '#083B34' }}><Wallet size={17} aria-hidden />{tr('تفاصيل المكافآت')}</Link>
        </section>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 14 }}>
          <Kpi href="/commercial/avocats?vue=rappels" Icon={BellRing} ton={d.rappels ? 'ambre' : 'ardoise'} titre={tr('إعادة الاتصال اليوم')} v={d.rappels} note={d.rappels ? tr('ابدؤوا بهؤلاء') : tr('لا أحد ينتظر')} />
          <Kpi href="/commercial/avocats?vue=miens" Icon={PhoneCall} titre={tr('محامون اتصلتم بهم هذا الشهر')} v={d.contacts.mois} note={tx('اليوم: {n}', { n: <span className="num">{d.contacts.aujourdhui}</span> })} />
          <Kpi href="/commercial/clients" Icon={Users} titre={tr('زبنائي')} v={d.clients.total} note={tx('يؤدون: {a} · في انتظار التفعيل: {b}', { a: <span className="num">{d.clients.payants}</span>, b: <span className="num">{d.clients.enAttente}</span> })} />
          <Kpi href="/commercial/clients" Icon={Handshake} ton={d.clients.aRelancer ? 'ambre' : 'ardoise'} titre={tr('اشتراكات للمتابعة')} v={d.clients.aRelancer} note={tr('دفعة أولى أو تجديد')} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 16, alignItems: 'start' }}>
          <section className="ad-card">
            <TitreCarte Icon={PhoneCall}>{tr('اتصالاتكم خلال 14 يوماً')}</TitreCarte>
            <div className="co-jours" role="img" aria-label={tr('عدد المحامين كل يوم: {liste}', { liste: d.parJour.map((j) => j.n).join(', ') })}>
              {d.parJour.map((j) => <span key={j.jour} title={j.jour}><b className="num" style={{ fontWeight: 600, color: '#15201E' }}>{j.n || ''}</b><i style={{ height: j.n ? `${(j.n / maxJour) * 75}%` : 3, background: j.n ? undefined : '#E4E0D6' }} /><span className="num">{Number(j.jour.slice(8))}</span></span>)}
            </div>
          </section>
          <section className="ad-card">
            <TitreCarte Icon={BarChart3}>{tr('أين وصل المحامون الذين تتابعونهم')}</TitreCarte>
            {suivis === 0 ? <p style={{ margin: 0, fontSize: 15, color: '#5E6B67', lineHeight: 1.7 }}>{tr('لم تتصلوا بأحد بعد. ابدؤوا من لائحة المحامين.')}</p>
              : <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: '10px 12px', alignItems: 'center' }}>
                {CODES_ETAT.filter((e) => d.parEtat[e]).map((e) => <div key={e} style={{ display: 'contents' }}>
                  <BadgeProspect etat={e} />
                  <span aria-hidden style={{ height: 10, borderRadius: 5, background: '#0E5A4E', width: `${(d.parEtat[e]! / maxEtat) * 100}%` }} />
                  <strong className="num" style={{ fontWeight: 600 }}>{d.parEtat[e]}</strong>
                </div>)}
              </div>}
            {suivis > 0 && !!d.parEtat.CLIENT && <p style={{ margin: 0, fontSize: 14, color: '#3B4A47' }}>{tx('من كل 100 محامٍ اتصلتم بهم، {n} أصبحوا زبناء.', { n: <strong className="num">{Math.round(((d.parEtat.CLIENT ?? 0) / suivis) * 100)}</strong> })}</p>}
            <Link href="/commercial/avocats" className="ad-btn p mp-action" style={{ minHeight: 46, alignSelf: 'flex-start' }}>{tr('محامون للاتصال')}<ChevronLeft size={16} aria-hidden /></Link>
          </section>
        </div>

        <section className="ad-card">
          <TitreCarte Icon={Copy}>{tr('رابطكم الشخصي')}</TitreCarte>
          <p style={{ margin: 0, fontSize: 15, color: '#3B4A47', lineHeight: 1.8 }}>{tr('أرسلوه إلى المحامي المهتم: كل من يسجّل منه يُحتسب زبوناً لكم.')}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <input className="ad-in" readOnly dir="ltr" aria-label={tr('رابطكم الشخصي')} value={d.lien} onFocus={(e) => e.target.select()} style={{ flex: '1 1 260px', width: 'auto' }} />
            <button type="button" className="ad-btn" style={{ minHeight: 46 }} onClick={copier}><Copy size={16} aria-hidden />{tr('نسخ')}</button>
            <a className="ad-btn" style={{ minHeight: 46 }} target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(message!)}`}><MessageCircle size={16} aria-hidden />{tr('إرسال عبر واتساب')}</a>
          </div>
        </section>

        <Link href="/commercial/formation" className="co-kpi" style={{ alignItems: 'center' }}>
          <IconeRonde Icon={GraduationCap} ton="bleu" taille={46} />
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}><strong style={{ fontSize: 17, fontWeight: 600 }}>{tr('التكوين')}</strong><span style={{ fontSize: 14, color: '#3B4A47' }}>{tr('مشاكل المحامي، حلولها في ملفاتي، وكيف تكلمونه في دقيقتين.')}</span></span>
          <ChevronLeft size={18} aria-hidden />
        </Link>
      </>}
    </PageCommercial>
  )
}
