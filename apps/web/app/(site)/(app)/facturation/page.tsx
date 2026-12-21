'use client'
// Facturation › الفوترة والأتعاب : factures, encaissements, synthèse annuelle et en-tête du cabinet.
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertTriangle, Plus, Receipt, Wallet } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { useToast, useActionAnnulable } from '@/components/Toast'
import { EtatVide } from '@/components/ui/Visuels'
import { ChampDate } from '@/components/ui/ChampDate'
import { Attente, ErreurChargement, SqueletteListe, useEnvoi } from '@/components/ui/Chargement'
import { BTN, fmtDate } from '@/components/legal/DeadlineCard'
import { CARTE, H2, INPUT, LABEL, MODE, TAUX_TVA, TYPE_FACTURE, dh, etatFacture, versCentimes, CATEGORIE_CHARGE, type Facture, type Profil, type Reglement } from '@/lib/facturation'
import { t as tr } from '@/lib/langue'

type Onglet = 'factures' | 'reglements' | 'charges' | 'synthese' | 'profil'
interface Synthese {
  annee: number; factureTtcCentimes: number; factureHtCentimes: number; tvaCentimes: number; encaisseCentimes: number
  provisionsNonImputeesCentimes: number; impayesCentimes: number; impayes: Facture[]; mois: { mois: number; factureCentimes: number; encaisseCentimes: number; chargesCentimes?: number }[]
  chargesCentimes?: number; beneficeCentimes?: number
}
const MOIS = [tr('يناير'), tr('فبراير'), tr('مارس'), tr('أبريل'), tr('ماي'), tr('يونيو'), tr('يوليوز'), tr('غشت'), tr('شتنبر'), tr('أكتوبر'), tr('نونبر'), tr('دجنبر')]
const CSS = `.fa-tbl th{font-size:13px;font-weight:600;color:#5E6B67;text-align:start;padding:12px 14px;border-bottom:1px solid #E4E0D6;white-space:nowrap}
.fa-tbl td{padding:12px 14px;border-bottom:1px solid #EEEAE1;font-size:14px;vertical-align:middle}
.fa-tbl tbody tr{cursor:pointer}.fa-tbl tbody tr:hover{background:#FAF8F3}`

export default function FacturationPage() {
  return <Suspense fallback={<SqueletteListe n={6} />}><Facturation /></Suspense>
}

function Facturation() {
  const params = useSearchParams()
  const router = useRouter()
  const [onglet, setOnglet] = useState<Onglet>((params.get('onglet') as Onglet) || 'factures')
  useEffect(() => { router.replace(`/facturation${onglet === 'factures' ? '' : `?onglet=${onglet}`}`, { scroll: false }) }, [onglet, router])
  const ONGLETS: [Onglet, string][] = [['factures', tr('الفواتير')], ['reglements', tr('الأداءات')], ['charges', tr('المصاريف')], ['synthese', tr('الحصيلة')], ['profil', tr('معلومات المكتب')]]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{CSS}</style>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 30, fontWeight: 600 }}>{tr('الفوترة والأتعاب')}</h1>
          <p style={{ margin: '6px 0 0', fontSize: 15, color: '#3B4A47' }}>{tr('فواتير ومذكرات أتعاب مرقّمة، أداءات وتسبيقات.')}</p>
        </div>
        <Link href="/facturation/nouvelle" className="mp-action" style={{ ...BTN, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, gap: 8, minHeight: 48, padding: '0 20px' }}><Plus size={18} aria-hidden />{tr('فاتورة جديدة')}</Link>
      </header>
      <div role="tablist" aria-label={tr('أقسام الفوترة')} style={{ display: 'flex', gap: 4, borderBottom: '1px solid #E4E0D6', overflowX: 'auto' }}>
        {ONGLETS.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={onglet === k} onClick={() => setOnglet(k)} style={{ fontFamily: 'inherit', fontSize: 15, fontWeight: onglet === k ? 600 : 400, background: 'transparent', color: onglet === k ? '#15201E' : '#3B4A47', border: 0, borderBottom: onglet === k ? '3px solid var(--mp-action)' : '3px solid transparent', padding: '12px 16px', minHeight: 44, cursor: 'pointer', whiteSpace: 'nowrap' }}>{l}</button>
        ))}
      </div>
      {onglet === 'factures' && <ListeFactures />}
      {onglet === 'reglements' && <ListeReglements />}
      {onglet === 'charges' && <ListeCharges />}
      {onglet === 'synthese' && <VueSynthese />}
      {onglet === 'profil' && <ProfilCabinet />}
    </div>
  )
}

function ListeFactures() {
  const router = useRouter()
  const [statut, setStatut] = useState('')
  const { data, loading, error, refetch } = useApi<Facture[]>(`/facturation/factures${statut ? `?statut=${statut}` : ''}`)
  if (loading && !data) return <section style={CARTE}><SqueletteListe n={6} label={tr('جارٍ تحميل الفواتير')} /></section>
  if (error && !data) return <ErreurChargement quoi={tr('الفواتير')} onReessayer={refetch} />
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[['', tr('الكل')], ['BROUILLON', tr('مسودات')], ['EMISE', tr('مصدرة')], ['ANNULEE', tr('ملغاة')]].map(([v, l]) => (
          <button key={v} type="button" onClick={() => setStatut(v)} aria-pressed={statut === v} style={{ ...BTN, minHeight: 40, ...(statut === v ? { background: '#15201E', color: '#FFFFFF', borderColor: '#15201E' } : {}) }}>{l}</button>
        ))}
      </div>
      {!data?.length ? <section style={CARTE}><EtatVide Icon={Receipt} texte={tr('لا فواتير بعد.')} action={<Link href="/facturation/nouvelle" style={{ ...BTN, background: '#E3F0EC', border: '1px solid #CDE5DD', color: '#0E5A4E' }}>{tr('إنشاء فاتورة')}</Link>} /></section> : (
        <div style={{ ...CARTE, padding: 0, overflowX: 'auto' }}>
          <table className="fa-tbl" style={{ width: '100%', minWidth: 760, borderCollapse: 'collapse' }}>
            <thead><tr><th>{tr('الرقم')}</th><th>{tr('النوع')}</th><th>{tr('الموكل')}</th><th>{tr('الملف')}</th><th>{tr('التاريخ')}</th><th>{tr('المبلغ')}</th><th>{tr('الباقي')}</th><th>{tr('الحالة')}</th></tr></thead>
            <tbody>{data.map((f) => {
              const e = etatFacture(f)
              return (
                <tr key={f.id} onClick={() => router.push(`/facturation/${f.id}`)}>
                  <td><Link href={`/facturation/${f.id}`} className="num" style={{ fontWeight: 600, color: '#15201E' }}>{f.numero ?? '—'}</Link></td>
                  <td>{TYPE_FACTURE[f.type]}</td>
                  <td>{f.client.nom}</td>
                  <td className="num" style={{ textAlign: 'start' }}>{f.dossier?.numeroDossier ?? '—'}</td>
                  <td className="num" style={{ textAlign: 'start' }}>{fmtDate(f.dateEmission ?? f.createdAt)}</td>
                  <td className="num" style={{ textAlign: 'start', fontWeight: 600 }}>{dh(f.totalTtcCentimes, false)}</td>
                  <td className="num" style={{ textAlign: 'start', color: f.statut === 'EMISE' && f.resteCentimes > 0 ? '#7A4E06' : '#5E6B67' }}>{f.statut === 'EMISE' && f.type !== 'AVOIR' ? dh(f.resteCentimes, false) : '—'}</td>
                  <td><span style={{ fontSize: 12, fontWeight: 600, borderRadius: 999, padding: '2px 10px', background: e.bg, color: e.fg, whiteSpace: 'nowrap' }}>{e.label}</span></td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
      )}
    </>
  )
}

function ListeReglements() {
  const [provisions, setProvisions] = useState(false)
  const { data, loading, error, refetch } = useApi<Reglement[]>(`/facturation/reglements${provisions ? '?provisions=1' : ''}`)
  const { masques, differer } = useActionAnnulable()
  if (loading && !data) return <section style={CARTE}><SqueletteListe n={6} label={tr('جارٍ تحميل الأداءات')} /></section>
  if (error && !data) return <ErreurChargement quoi={tr('الأداءات')} onReessayer={refetch} />
  // Suppression annulable (M-13) : la ligne disparaît, « تراجع » pendant 5 s, puis la requête part
  const supprimer = (id: string) => differer([id], tr('حُذف الأداء.'), () => apiFetch(`/facturation/reglements/${id}`, { method: 'DELETE' }), refetch)
  return (
    <>
      <div style={{ display: 'flex', gap: 8 }}>
        {[[false, tr('كل الأداءات')], [true, tr('تسبيقات غير مخصومة')]].map(([v, l]) => <button key={String(v)} type="button" aria-pressed={provisions === v} onClick={() => setProvisions(v as boolean)} style={{ ...BTN, minHeight: 40, ...(provisions === v ? { background: '#15201E', color: '#FFFFFF', borderColor: '#15201E' } : {}) }}>{l as string}</button>)}
      </div>
      {!data?.length ? <section style={CARTE}><EtatVide Icon={Wallet} texte={tr('لا أداءات. تُسجَّل من بطاقة الموكل أو من الفاتورة.')} /></section> : (
        <div style={{ ...CARTE, padding: 0, overflowX: 'auto' }}>
          <table className="fa-tbl" style={{ width: '100%', minWidth: 680, borderCollapse: 'collapse' }}>
            <thead><tr><th>{tr('التاريخ')}</th><th>{tr('الموكل')}</th><th>{tr('عن')}</th><th>{tr('الطريقة')}</th><th>{tr('المبلغ')}</th><th /></tr></thead>
            <tbody>{data.filter((r) => !masques.has(r.id)).map((r) => (
              <tr key={r.id} style={{ cursor: 'default' }}>
                <td className="num" style={{ textAlign: 'start' }}>{fmtDate(r.date)}</td>
                <td>{r.client ? <Link href={`/clients/${r.client.id}`} style={{ color: '#15201E', fontWeight: 600 }}>{r.client.nom}</Link> : '—'}</td>
                <td>{r.facture?.numero ? <Link href={`/facturation/${r.facture.id}`}>{tr('فاتورة')}{' '}<span className="num">{r.facture.numero}</span></Link> : <>{tr('تسبيق')}{r.dossier ? <> · <span className="num">{r.dossier.numeroDossier}</span></> : ''}</>}</td>
                <td>{MODE[r.mode]}{r.reference ? <> · <span className="num">{r.reference}</span></> : ''}</td>
                <td className="num" style={{ textAlign: 'start', fontWeight: 600 }}>{dh(r.montantCentimes, false)}</td>
                <td><button type="button" onClick={() => supprimer(r.id)} aria-label={tr('حذف أداء {m}', { m: dh(r.montantCentimes) })} style={{ ...BTN, minHeight: 44, fontSize: 13 }}>{tr('حذف')}</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </>
  )
}

interface Charge { id: string; date: string; categorie: string; libelle: string; montantCentimes: number }
const aujourdHui = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/** Charges du cabinet : loyer, salaires, frais de justice… (le bénéfice = encaissements − charges, onglet Synthèse). */
function ListeCharges() {
  const { toast } = useToast()
  const [annee, setAnnee] = useState(new Date().getFullYear())
  const { data, loading, error, refetch } = useApi<Charge[]>(`/facturation/charges?annee=${annee}`)
  const { masques, differer } = useActionAnnulable()
  const { cle, lancer } = useEnvoi()
  const [f, setF] = useState({ date: aujourdHui(), categorie: 'LOYER', libelle: '', montant: '' })
  const ajouter = (e: React.FormEvent) => {
    e.preventDefault()
    const montantCentimes = versCentimes(f.montant)
    if (!montantCentimes || montantCentimes <= 0) { toast(tr('أدخلوا مبلغاً صحيحاً.'), 'error'); return }
    lancer('ajout', async () => {
      try {
        await apiFetch('/facturation/charges', { method: 'POST', body: JSON.stringify({ date: new Date(`${f.date}T12:00:00`).toISOString(), categorie: f.categorie, libelle: f.libelle.trim(), montantCentimes }) })
        toast(tr('سُجّل المصروف.'), 'success'); setF((x) => ({ ...x, libelle: '', montant: '' })); refetch()
      } catch { toast(tr('تحقّقوا من الحقول.'), 'error') }
    })
  }
  const supprimer = (id: string) => differer([id], tr('حُذف المصروف.'), () => apiFetch(`/facturation/charges/${id}`, { method: 'DELETE' }), refetch)
  const liste = (data ?? []).filter((c) => !masques.has(c.id))
  const total = liste.reduce((s, c) => s + c.montantCentimes, 0)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <form onSubmit={ajouter} style={{ ...CARTE, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', alignItems: 'end', gap: 12 }}>
        <h2 style={{ ...H2, gridColumn: '1 / -1' }}>{tr('تسجيل مصروف')}</h2>
        <label style={LABEL}>{tr('التاريخ *')}<ChampDate required value={f.date} max={aujourdHui()} onChange={(v) => setF((x) => ({ ...x, date: v }))} style={INPUT} /></label>
        <label style={LABEL}>{tr('النوع')}<select value={f.categorie} onChange={(e) => setF((x) => ({ ...x, categorie: e.target.value }))} style={INPUT}>{Object.entries(CATEGORIE_CHARGE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label style={LABEL}>{tr('البيان *')}<input required minLength={2} maxLength={200} value={f.libelle} onChange={(e) => setF((x) => ({ ...x, libelle: e.target.value }))} placeholder={tr('مثال: كراء المكتب لشهر دجنبر')} style={INPUT} /></label>
        <label style={LABEL}>{tr('المبلغ (درهم) *')}<input required inputMode="decimal" className="num" value={f.montant} onChange={(e) => setF((x) => ({ ...x, montant: e.target.value }))} style={INPUT} /></label>
        <button type="submit" className="mp-action" disabled={cle === 'ajout'} style={{ ...BTN, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, minHeight: 46 }}><Attente actif={cle === 'ajout'} texte={tr('جارٍ الحفظ…')}>{tr('إضافة')}</Attente></button>
      </form>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <label style={{ ...LABEL, flexDirection: 'row', alignItems: 'center', gap: 10 }}>{tr('السنة')}
          <select value={annee} onChange={(e) => setAnnee(Number(e.target.value))} style={{ ...INPUT, width: 120 }}>{[0, 1, 2, 3].map((i) => new Date().getFullYear() - i).map((a) => <option key={a} value={a}>{a}</option>)}</select>
        </label>
        <span style={{ fontSize: 15 }}>{tr('مجموع المصاريف:')}{' '}<strong className="num">{dh(total)}</strong></span>
      </div>
      {loading && !data ? <section style={CARTE}><SqueletteListe n={4} /></section> : error && !data ? <ErreurChargement quoi={tr('المصاريف')} onReessayer={refetch} /> : !liste.length ? (
        <section style={CARTE}><EtatVide Icon={Wallet} texte={tr('لا مصاريف مسجلة لهذه السنة. سجّلوا الكراء والأجور ومصاريف المحكمة لمعرفة ربح المكتب.')} /></section>
      ) : (
        <div style={{ ...CARTE, padding: 0, overflowX: 'auto' }}>
          <table className="fa-tbl" style={{ width: '100%', minWidth: 560, borderCollapse: 'collapse' }}>
            <thead><tr><th>{tr('التاريخ')}</th><th>{tr('النوع')}</th><th>{tr('البيان')}</th><th>{tr('المبلغ')}</th><th><span className="sr-only">{tr('إجراءات')}</span></th></tr></thead>
            <tbody>{liste.map((c) => (
              <tr key={c.id} style={{ cursor: 'default' }}>
                <td className="num" style={{ textAlign: 'start' }}>{fmtDate(c.date)}</td>
                <td>{CATEGORIE_CHARGE[c.categorie] ?? c.categorie}</td>
                <td>{c.libelle}</td>
                <td className="num" style={{ textAlign: 'start', fontWeight: 600 }}>{dh(c.montantCentimes, false)}</td>
                <td><button type="button" onClick={() => supprimer(c.id)} aria-label={tr('حذف المصروف')} style={{ ...BTN, minHeight: 40, fontSize: 13 }}>{tr('حذف')}</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function VueSynthese() {
  const [annee, setAnnee] = useState(new Date().getFullYear())
  const { data: s, loading, error, refetch } = useApi<Synthese>(`/facturation/synthese?annee=${annee}`)
  if (loading && !s) return <section style={CARTE}><SqueletteListe n={4} /></section>
  if (!s) return error ? <ErreurChargement quoi={tr('الحصيلة')} onReessayer={refetch} /> : null
  const max = Math.max(1, ...s.mois.map((m) => Math.max(m.factureCentimes, m.encaisseCentimes, m.chargesCentimes ?? 0)))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <label style={{ ...LABEL, flexDirection: 'row', alignItems: 'center', gap: 10 }}>{tr('السنة')}
        <select value={annee} onChange={(e) => setAnnee(Number(e.target.value))} style={{ ...INPUT, width: 120 }}>{[0, 1, 2, 3].map((i) => new Date().getFullYear() - i).map((a) => <option key={a} value={a}>{a}</option>)}</select>
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        {[[tr('مفوتر (مع الرسوم)'), s.factureTtcCentimes], [tr('منها الرسم على القيمة المضافة'), s.tvaCentimes], [tr('مُحصّل'), s.encaisseCentimes], [tr('المصاريف'), s.chargesCentimes ?? 0], [tr('النتيجة (المحصّل ناقص المصاريف)'), s.beneficeCentimes ?? s.encaisseCentimes], [tr('غير مؤدى'), s.impayesCentimes], [tr('تسبيقات غير مخصومة'), s.provisionsNonImputeesCentimes]].map(([l, v]) => (
          <div key={l as string} style={{ ...CARTE, padding: 16, gap: 4 }}><span style={{ fontSize: 13, color: '#5E6B67' }}>{l as string}</span><strong className="num" style={{ fontSize: 21, textAlign: 'start' }}>{dh(v as number)}</strong></div>
        ))}
      </div>
      <section style={CARTE}>
        <h2 style={H2}>{tr('حسب الشهر')}</h2>
        <div style={{ display: 'flex', gap: 14, fontSize: 13, color: '#3B4A47' }}><span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: '#0E5A4E', marginInlineEnd: 6 }} />{tr('مفوتر')}</span><span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: '#9FC9BE', marginInlineEnd: 6 }} />{tr('مُحصّل')}</span><span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: '#C9A27A', marginInlineEnd: 6 }} />{tr('المصاريف')}</span></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gap: 6, alignItems: 'end', height: 180 }} role="img" aria-label={tr('المفوتر والمحصل حسب الشهر')}>
          {s.mois.map((m) => (
            <div key={m.mois} title={`${MOIS[m.mois - 1]}: ${dh(m.factureCentimes)} / ${dh(m.encaisseCentimes)} / ${dh(m.chargesCentimes ?? 0)}`} style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: '100%' }}>
              <span style={{ flex: 1, height: `${(m.factureCentimes / max) * 100}%`, minHeight: m.factureCentimes ? 2 : 0, background: '#0E5A4E', borderRadius: '4px 4px 0 0' }} />
              <span style={{ flex: 1, height: `${(m.encaisseCentimes / max) * 100}%`, minHeight: m.encaisseCentimes ? 2 : 0, background: '#9FC9BE', borderRadius: '4px 4px 0 0' }} />
              <span style={{ flex: 1, height: `${((m.chargesCentimes ?? 0) / max) * 100}%`, minHeight: m.chargesCentimes ? 2 : 0, background: '#C9A27A', borderRadius: '4px 4px 0 0' }} />
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gap: 6, fontSize: 11, color: '#5E6B67', textAlign: 'center' }}>{MOIS.map((m) => <span key={m}>{m.slice(0, 3)}</span>)}</div>
      </section>
      <section style={CARTE}>
        <h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 8 }}><AlertTriangle size={18} color="#7A4E06" aria-hidden />{tr('فواتير غير مؤداة')}</h2>
        {s.impayes.length === 0 ? <span style={{ fontSize: 14, color: '#5E6B67' }}>{tr('لا فواتير غير مؤداة.')}</span> : s.impayes.map((f) => (
          <Link key={f.id} href={`/facturation/${f.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, background: '#F5F3EE', color: '#15201E', textDecoration: 'none' }}>
            <span style={{ flex: 1 }}><strong className="num">{f.numero}</strong> · {f.client.nom}<br /><span style={{ fontSize: 12, color: '#5E6B67' }}>{tr('منذ')}{' '}<span className="num">{fmtDate(f.dateEmission!)}</span></span></span>
            <strong className="num" style={{ color: '#7A4E06' }}>{dh(f.resteCentimes)}</strong>
          </Link>
        ))}
      </section>
    </div>
  )
}

function ProfilCabinet() {
  const { toast } = useToast()
  const { data, loading, refetch } = useApi<Profil>('/facturation/profil')
  const [f, setF] = useState<Partial<Profil>>({})
  const { cle, lancer } = useEnvoi()
  useEffect(() => { if (data) setF(data) }, [data])
  if (loading && !data) return <section style={CARTE}><SqueletteListe n={4} /></section>
  const champ = (k: keyof Profil) => ({ value: (f[k] as string) ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value })) })
  const enregistrer = (e: React.FormEvent) => {
    e.preventDefault()
    lancer('ok', async () => {
      const { existe: _e, ...corps } = f as Profil & { espace?: string; id?: string; updatedAt?: string }
      delete (corps as Record<string, unknown>).espace; delete (corps as Record<string, unknown>).id; delete (corps as Record<string, unknown>).updatedAt
      try { await apiFetch('/facturation/profil', { method: 'PUT', body: JSON.stringify(corps) }); toast(tr('حُفظت معلومات المكتب.'), 'success'); refetch() }
      catch (err: any) { toast(/ICE/.test(err?.message ?? '') ? tr('ICE: 15 رقماً.') : tr('تحقّقوا من الحقول.'), 'error') }
    })
  }
  return (
    <form onSubmit={enregistrer} style={{ ...CARTE, gap: 16 }}>
      <div>
        <h2 style={H2}>{tr('رأسية الفواتير والوثائق')}</h2>
        <p style={{ margin: '6px 0 0', fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>{tr('تظهر على الفواتير ووثائق «ملف العمل». المعرّف الموحد للمقاولة (ICE) والتعريف الضريبي (IF) إلزاميان لإصدار فاتورة (المادة 145 من المدونة العامة للضرائب).')}</p>
      </div>
      {data && !data.existe && <span style={{ fontSize: 14, color: '#7A4E06', background: '#FDF1DC', borderRadius: 10, padding: '8px 12px' }}>{tr('قيم مقترحة من حسابكم: راجعوها ثم احفظوا.')}</span>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <label style={LABEL}>{tr('الاسم كما يظهر (الأستاذ… أو اسم المكتب) *')}<input required {...champ('nom')} style={INPUT} /></label>
        <label style={LABEL}>{tr('الهيئة')}<input {...champ('barreau')} placeholder={tr('هيئة المحامين بالدار البيضاء')} style={INPUT} /></label>
        <label style={LABEL}>{tr('الهاتف')}<input {...champ('telephone')} className="num" style={INPUT} /></label>
        <label style={LABEL}>{tr('البريد')}<input {...champ('email')} dir="ltr" style={INPUT} /></label>
        <label style={LABEL}>{tr('العنوان')}<input {...champ('adresse')} style={INPUT} /></label>
        <label style={LABEL}>{tr('المدينة')}<input {...champ('ville')} style={INPUT} /></label>
        <label style={LABEL}>{tr('ICE (15 رقماً) *')}<input {...champ('ice')} inputMode="numeric" className="num" style={INPUT} /></label>
        <label style={LABEL}>{tr('التعريف الضريبي IF *')}<input {...champ('identifiantFiscal')} className="num" style={INPUT} /></label>
        <label style={LABEL}>{tr('الضريبة المهنية TP')}<input {...champ('taxeProfessionnelle')} className="num" style={INPUT} /></label>
        <label style={LABEL}>RIB<input {...champ('rib')} className="num" style={INPUT} /></label>
        <label style={LABEL}>{tr('البنك')}<input {...champ('banque')} style={INPUT} /></label>
        <label style={LABEL}>{tr('سعر الرسم على القيمة المضافة المعتاد')}
          <select value={f.tauxTvaDefaut == null ? '' : String(f.tauxTvaDefaut)} onChange={(e) => setF((x) => ({ ...x, tauxTvaDefaut: e.target.value === '' ? null : Number(e.target.value) }))} style={INPUT}>
            <option value="">{tr('— يُختار في كل فاتورة —')}</option>
            {TAUX_TVA.map((x) => <option key={x} value={x}>{x} %</option>)}
          </select>
          <span style={{ fontWeight: 400, color: '#5E6B67' }}>{tr('يُملأ تلقائياً في كل فاتورة جديدة، ويمكن تغييره فيها.')}</span>
        </label>
      </div>
      <label style={LABEL}>{tr('تذييل الفاتورة (اختياري)')}<textarea {...champ('piedPage')} rows={2} style={{ ...INPUT, padding: 10, minHeight: 60 }} /></label>
      <button type="submit" className="mp-action" disabled={cle === 'ok'} style={{ ...BTN, alignSelf: 'flex-start', background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, minHeight: 48, padding: '0 22px' }}><Attente actif={cle === 'ok'} texte={tr('جارٍ الحفظ…')}>{tr('حفظ')}</Attente></button>
    </form>
  )
}
