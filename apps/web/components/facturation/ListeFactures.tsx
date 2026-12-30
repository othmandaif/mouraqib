'use client'
// Liste des factures : ce qui reste à encaisser d'abord, et chaque action (envoyer, relancer, encaisser) sans quitter la liste.
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertTriangle, BellRing, CheckCircle2, FileMinus, FileText, Hourglass, PenLine, Receipt, Search, Send, Wallet, type LucideIcon } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { EtatVide, IconeRonde, TONS, type Ton } from '@/components/ui/Visuels'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { BTN, fmtDate } from '@/components/legal/DeadlineCard'
import { FormulaireReglement } from '@/components/legal/FormulaireReglement'
import { EnvoiFacture } from '@/components/facturation/EnvoiFacture'
import { CARTE, TYPE_FACTURE, dh, etatFacture, type Facture } from '@/lib/facturation'
import { t as tr } from '@/lib/langue'

type Vue = '' | 'brouillons' | 'apayer' | 'retard' | 'payees' | 'annulees'
const VUES: [Vue, string, (f: Facture) => boolean][] = [
  ['', tr('الكل'), () => true],
  ['brouillons', tr('مسودات'), (f) => f.statut === 'BROUILLON'],
  ['apayer', tr('تنتظر الأداء'), (f) => aPayer(f)],
  ['retard', tr('متأخرة'), (f) => f.enRetard],
  ['payees', tr('مؤداة'), (f) => f.statut === 'EMISE' && f.type !== 'AVOIR' && f.resteDuCentimes <= 0],
  ['annulees', tr('ملغاة'), (f) => f.statut === 'ANNULEE' || f.type === 'AVOIR'],
]
const aPayer = (f: Facture) => f.statut === 'EMISE' && f.type !== 'AVOIR' && f.resteDuCentimes > 0
const dejaEnvoyee = (f: Facture) => f.relances.some((r) => r.statut === 'ENVOYEE')
const TYPE_STYLE: Record<string, { Icon: LucideIcon; ton: Ton }> = { FACTURE: { Icon: Receipt, ton: 'menthe' }, NOTE_HONORAIRES: { Icon: FileText, ton: 'bleu' }, AVOIR: { Icon: FileMinus, ton: 'rouge' } }

const CSS = `
.lf-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.lf-kpi{display:flex;align-items:center;gap:12px;text-align:start;font-family:inherit;color:#15201E;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;padding:14px 16px;cursor:pointer;min-width:0;transition:border-color .15s,box-shadow .15s,transform .15s}
.lf-kpi:hover{border-color:#CDE5DD;box-shadow:0 10px 24px -18px rgba(8,59,52,.45);transform:translateY(-1px)}
.lf-kpi span{font-size:13px;color:#3B4A47;display:block}
.lf-kpi strong{font-size:19px;font-weight:600;white-space:nowrap}
.lf-liste{list-style:none;margin:0;padding:0;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;overflow:hidden}
.lf-l{position:relative;display:grid;grid-template-columns:auto minmax(0,1.5fr) minmax(0,1fr) auto auto;gap:6px 16px;align-items:center;padding:14px 18px;border-bottom:1px solid #EEEAE1;transition:background .15s}
.lf-l:last-child{border-bottom:0}
.lf-l:hover{background:#FAF8F3}
.lf-l .ouvrir{color:#15201E;text-decoration:none;font-weight:600;font-size:15.5px;overflow:hidden;text-overflow:ellipsis;display:block}
.lf-l .ouvrir::after{content:'';position:absolute;inset:0}
.lf-l .ouvrir:focus-visible{outline:none}.lf-l:focus-within{background:#F3F9F7}
.lf-l small{font-size:13px;color:#5E6B67;display:flex;flex-wrap:wrap;gap:2px 8px;align-items:center}
.lf-m{text-align:end;min-width:130px}
.lf-m strong{font-size:16px;font-weight:600;white-space:nowrap}
.lf-b{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;font-weight:600;border-radius:999px;padding:3px 10px;white-space:nowrap}
.lf-act{position:relative;z-index:1;display:flex;gap:6px;justify-content:flex-end;min-width:250px}
@keyframes lf-neuf{0%,55%{background:#E3F0EC}100%{background:transparent}}
.lf-neuve{animation:lf-neuf 4s ease-out;box-shadow:inset 4px 0 0 #2E8B6E}
html[dir=rtl] .lf-neuve{box-shadow:inset -4px 0 0 #2E8B6E}
@media (max-width:1180px){.lf-l{grid-template-columns:auto minmax(0,1fr) auto}.lf-etat{grid-column:2}.lf-m{grid-column:3;grid-row:1}.lf-act{grid-column:1/-1;justify-content:flex-start;min-width:0}}
@media (max-width:760px){.lf-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.lf-kpi{padding:12px;gap:10px}.lf-kpi strong{font-size:16px}.lf-kpi .ic{display:none}.lf-l{padding:14px}.lf-l .ic{display:none}.lf-l{grid-template-columns:minmax(0,1fr) auto}.lf-etat{grid-column:1/-1}.lf-m{grid-column:2;min-width:0}.lf-act>*{flex:1;justify-content:center}}
@media (prefers-reduced-motion:reduce){.lf-neuve{animation:none}.lf-kpi{transition:none}}
`

export function ListeFactures() {
  const router = useRouter()
  const params = useSearchParams()
  const { data, error, refetch } = useApi<Facture[]>('/facturation/factures')
  const [vue, setVue] = useState<Vue>((params.get('vue') as Vue) || '')
  const [q, setQ] = useState('')
  const [envoi, setEnvoi] = useState<Facture | null>(null)
  const [reglement, setReglement] = useState<Facture | null>(null)
  // Retour après création : la facture enregistrée est mise en évidence (et sa fenêtre d'envoi s'ouvre si demandé)
  const [neuve] = useState(params.get('nouvelle'))
  const [aOuvrir, setAOuvrir] = useState(params.get('envoyer') ? params.get('nouvelle') : null)
  useEffect(() => { if (params.get('nouvelle')) router.replace('/facturation', { scroll: false }) }, [params, router])
  useEffect(() => { const f = aOuvrir && data?.find((x) => x.id === aOuvrir); if (f) { setEnvoi(f); setAOuvrir(null) } }, [aOuvrir, data])

  const liste = useMemo(() => {
    const mots = q.trim().toLowerCase()
    const garde = VUES.find(([v]) => v === vue)?.[2] ?? (() => true)
    return (data ?? []).filter((f) => garde(f) && (!mots || [f.numero, f.client.nom, f.dossier?.numeroDossier].some((x) => x?.toLowerCase().includes(mots))))
      .sort((a, b) => Number(b.id === neuve) - Number(a.id === neuve))
  }, [data, vue, q, neuve])

  if (error && !data) return <ErreurChargement quoi={tr('الفواتير')} onReessayer={refetch} />
  if (!data) return <section style={CARTE}><SqueletteListe n={6} label={tr('جارٍ تحميل الفواتير')} /></section>
  if (!data.length) return <section style={CARTE}><EtatVide Icon={Receipt} texte={tr('لا فواتير بعد.')} action={<Link href="/facturation/nouvelle" style={{ ...BTN, background: '#E3F0EC', border: '1px solid #CDE5DD', color: '#0E5A4E' }}>{tr('إنشاء فاتورة')}</Link>} /></section>

  const somme = (l: Facture[]) => l.reduce((s, f) => s + f.resteDuCentimes, 0)
  const ouvertes = data.filter(aPayer), retard = data.filter((f) => f.enRetard), brouillons = data.filter((f) => f.statut === 'BROUILLON')
  const annee = new Date().getFullYear()
  const encaisse = data.flatMap((f) => f.reglements).filter((r) => new Date(r.date).getFullYear() === annee).reduce((s, r) => s + r.montantCentimes, 0)
  const kpis: [Vue, string, string, LucideIcon, Ton, string][] = [
    ['apayer', tr('تنتظر الأداء'), dh(somme(ouvertes)), Hourglass, 'ambre', somme(ouvertes) ? '#7A4E06' : '#0B4A40'],
    ['retard', tr('متأخرة'), dh(somme(retard)), AlertTriangle, retard.length ? 'rouge' : 'menthe', retard.length ? '#9B2C20' : '#0B4A40'],
    ['payees', tr('مُحصّل سنة {a}', { a: annee }), dh(encaisse), CheckCircle2, 'menthe', '#0B4A40'],
    ['brouillons', tr('مسودات للإصدار'), String(brouillons.length), PenLine, 'ardoise', '#15201E'],
  ]
  const fait = () => { setEnvoi(null); setReglement(null); void refetch() }

  return (
    <>
      <style>{CSS}</style>
      <div className="lf-kpis">
        {kpis.map(([v, l, n, Icon, ton, c]) => (
          <button key={v} type="button" className="lf-kpi" onClick={() => setVue(v)}><span className="ic" style={{ flex: 'none' }}><IconeRonde Icon={Icon} ton={ton} taille={40} /></span><span style={{ minWidth: 0 }}><span>{l}</span><strong className="nb" style={{ color: c }}>{n}</strong></span></button>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <div role="group" aria-label={tr('تصفية الفواتير')} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flex: '1 1 auto' }}>
          {VUES.map(([v, l, garde]) => <button key={v} type="button" className="mp-choix" onClick={() => setVue(v)} aria-pressed={vue === v} style={{ ...BTN, gap: 6 }}>{l}<span className="num" style={{ fontWeight: 400, color: '#5E6B67' }}>{data.filter(garde).length}</span></button>)}
        </div>
        <label style={{ position: 'relative', flex: '1 1 220px', maxWidth: 340 }}>
          <span className="sr-only">{tr('بحث في الفواتير')}</span>
          <Search size={17} color="#5E6B67" aria-hidden style={{ position: 'absolute', insetInlineStart: 14, top: 14, pointerEvents: 'none' }} />
          <input type="search" className="mp-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('موكل، رقم فاتورة أو ملف…')} style={{ width: '100%', minHeight: 44, paddingInlineStart: 40, borderRadius: 999 }} />
        </label>
      </div>
      {!liste.length ? <section style={CARTE}><EtatVide Icon={Receipt} texte={tr('لا فاتورة في هذه القائمة.')} action={<button type="button" onClick={() => { setVue(''); setQ('') }} style={BTN}>{tr('عرض كل الفواتير')}</button>} /></section> : (
        <ul className="lf-liste">
          {liste.map((f) => {
            const e = f.enRetard ? { label: tr('متأخرة'), bg: TONS.rouge.bg, fg: TONS.rouge.fg } : f.type === 'AVOIR' ? { label: tr('فاتورة مضادة'), bg: '#F1EFEA', fg: '#3B4A47' } : etatFacture(f)
            const s = TYPE_STYLE[f.type] ?? TYPE_STYLE.FACTURE
            const du = aPayer(f), envoyee = dejaEnvoyee(f), dernier = f.relances[0]
            return (
              <li key={f.id} className={`lf-l${f.id === neuve ? ' lf-neuve' : ''}`}>
                <span className="ic"><IconeRonde Icon={s.Icon} ton={s.ton} taille={40} /></span>
                <span style={{ minWidth: 0 }}>
                  <Link className="ouvrir" href={`/facturation/${f.id}`}><bdi>{f.client.nom}</bdi></Link>
                  <small>{TYPE_FACTURE[f.type]} {f.numero && <span className="num">{f.numero}</span>}{f.dossier && <span className="num" style={{ color: '#0E5A4E' }}>{f.dossier.numeroDossier}</span>}</small>
                </span>
                <span className="lf-etat" style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                  <span className="lf-b" style={{ background: e.bg, color: e.fg }}>{e.label}</span>
                  <small>
                    {du && f.dateEcheance ? <>{tr('أجل الأداء')} <span className="num">{fmtDate(f.dateEcheance)}</span></> : <span className="num">{fmtDate(f.dateEmission ?? f.createdAt)}</span>}
                    {du && dernier && (dernier.statut === 'ECHEC' ? <span style={{ color: '#9B2C20', fontWeight: 600 }}>{tr('لم تصل آخر رسالة')}</span> : <span>{dernier.niveau ? tr('ذُكّر') : tr('أُرسلت')} <span className="num">{fmtDate(dernier.createdAt)}</span></span>)}
                  </small>
                </span>
                <span className="lf-m">
                  <strong className="nb" style={{ color: f.type === 'AVOIR' ? '#9B2C20' : '#0B4A40' }}>{dh(f.totalTtcCentimes)}</strong>
                  {du && f.resteDuCentimes < f.totalTtcCentimes && <small style={{ justifyContent: 'flex-end', color: '#7A4E06' }}>{tr('الباقي')} <span className="nb">{dh(f.resteDuCentimes, false)}</span></small>}
                </span>
                <span className="lf-act">
                  {f.statut === 'BROUILLON' && <Link href={`/facturation/${f.id}`} style={{ ...BTN, gap: 6 }}><PenLine size={16} aria-hidden />{tr('إكمال')}</Link>}
                  {du && <button type="button" onClick={() => setEnvoi(f)} style={{ ...BTN, gap: 6, ...(f.enRetard || !envoyee ? { color: '#0B4A40', borderColor: '#9FC9BE', background: '#F3F9F7' } : {}) }}>{envoyee || f.enRetard ? <><BellRing size={16} aria-hidden />{tr('تذكير')}</> : <><Send size={16} aria-hidden />{tr('إرسال')}</>}</button>}
                  {du && <button type="button" onClick={() => setReglement(f)} style={{ ...BTN, gap: 6 }}><Wallet size={16} aria-hidden />{tr('تحصيل')}</button>}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {envoi && <EnvoiFacture facture={envoi} relance={dejaEnvoyee(envoi) || envoi.enRetard} onFerme={() => setEnvoi(null)} onFait={fait} />}
      {reglement && <FormulaireReglement clientId={reglement.clientId} factureId={reglement.id} montantPropose={reglement.resteDuCentimes} factures={[{ id: reglement.id, numero: reglement.numero, resteCentimes: reglement.resteDuCentimes }]} onFerme={() => setReglement(null)} onFait={fait} />}
    </>
  )
}
