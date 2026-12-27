'use client'
import { useEffect, useState } from 'react'
import { CalendarClock, ChevronLeft, ChevronRight, Contact, MapPin, NotebookPen, Search } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useAuth } from '@/hooks/useAuth'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { ChampDate } from '@/components/ui/ChampDate'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { EtatVide } from '@/components/ui/Visuels'
import { Panneau, useEnvoi } from '@/components/admin/commun'
import { fmtDate } from '@/components/legal/DeadlineCard'
import { langueCourante, t as tr, tx } from '@/lib/langue'
import { BadgeProspect, CODES_ETAT, ETATS, Joindre, PageCommercial, type Etat } from './commun'

type Vue = 'a_contacter' | 'miens' | 'rappels'
type Prospect = { id: string; nom: string; telephone: string; telephone2: string | null; ville: string; priorite: string; etat: Etat; contacteAt: string | null; rappelAt: string | null; pris: boolean; compteOuvert: boolean; note: string | null }
type Page = { total: number; page: number; taille: number; prospects: Prospect[] }
const VUES: [Vue, string][] = [['a_contacter', 'للاتصال'], ['miens', 'متابعاتي'], ['rappels', 'إعادة الاتصال اليوم']]
const VIDE: Record<Vue, string> = { a_contacter: 'لا محامين بهذه المعايير.', miens: 'لا متابعات بعد. غيّروا حالة محامٍ فيظهر هنا.', rappels: 'لا أحد ينتظر اتصالكم اليوم.' }
const jourLocal = (j = 0) => { const d = new Date(Date.now() + j * 86_400_000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

export function AvocatsCommercial() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [vue, setVue] = useState<Vue>('a_contacter')
  const [q, setQ] = useState('')
  const [recherche, setRecherche] = useState('')
  const [ville, setVille] = useState('')
  const [etat, setEtat] = useState('')
  const [page, setPage] = useState(1)
  const [pret, setPret] = useState(false)
  const [ouvert, setOuvert] = useState<{ p: Prospect; etat: Etat } | null>(null)
  const [enCours, setEnCours] = useState<string | null>(null)
  useEffect(() => { // lien depuis l'accueil : ?vue=rappels
    const v = new URLSearchParams(window.location.search).get('vue') as Vue | null
    if (v && VUES.some(([k]) => k === v)) setVue(v)
    setPret(true)
  }, [])
  useEffect(() => { const m = setTimeout(() => { setRecherche(q.trim()); setPage(1) }, 300); return () => clearTimeout(m) }, [q])
  const params = new URLSearchParams({ vue, page: String(page), ...(recherche ? { q: recherche } : {}), ...(ville ? { ville } : {}), ...(etat ? { etat } : {}) })
  const { data, error, refetch } = useApi<Page>(pret ? `/commercial/prospects?${params}` : null)
  const { data: villes } = useApi<{ ville: string; n: number }[]>('/commercial/villes')
  const nbPages = Math.max(1, Math.ceil((data?.total ?? 0) / (data?.taille ?? 25)))
  const choisirVue = (v: Vue) => { setVue(v); setEtat(''); setPage(1) }

  const message = langueCourante() === 'fr'
    ? `Bonjour Maître, je suis ${user?.prenom ?? ''} de MalafiPro. Nous aidons les avocats à suivre leurs dossiers sur mahakim et leurs délais, avec des alertes sur WhatsApp. Puis-je vous le montrer en 10 minutes ?`
    : `السلام عليكم أستاذ، معكم ${user?.prenom ?? ''} من ملفاتي. نساعد المحامين على متابعة ملفاتهم على محاكم وآجالهم، مع تنبيهات على واتساب. هل يمكنني أن أعرضه عليكم في 10 دقائق؟`

  const changer = async (p: Prospect, e: Etat) => {
    if (e === p.etat) return
    if (e === 'A_RAPPELER' || e === 'RENDEZ_VOUS') { setOuvert({ p, etat: e }); return } // il faut une date
    setEnCours(p.id)
    try {
      await apiFetch(`/commercial/prospects/${p.id}`, { method: 'PATCH', body: JSON.stringify({ etat: e }) })
      toast(e === 'A_APPELER' ? tr('عاد {nom} إلى لائحة الاتصال.', { nom: p.nom }) : p.pris ? tr('حُفظت الحالة.') : tr('أصبح {nom} في متابعاتكم.', { nom: p.nom }), 'success')
      await refetch()
    } catch (err: any) { toast(erreurAr(err?.message), 'error'); refetch() } finally { setEnCours(null) }
  }

  return (
    <PageCommercial Icon={Contact} titre="محامون للاتصال" sous="اتصلوا، ثم غيّروا الحالة: ينتقل المحامي إلى متابعاتكم ولا يراه مندوب آخر.">
      <section className="ad-card">
        <div className="ad-seg" role="group" aria-label={tr('تصفية')} style={{ alignSelf: 'flex-start', flexWrap: 'wrap', borderRadius: 22 }}>
          {VUES.map(([k, l]) => <button key={k} type="button" aria-pressed={vue === k} style={{ minHeight: 44 }} onClick={() => choisirVue(k)}>{tr(l)}</button>)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <label style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #8C877C', borderRadius: 10, padding: '0 12px' }}>
            <Search size={18} color="#5E6B67" aria-hidden /><span className="sr-only-ar">{tr('بحث')}</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('اسم أو رقم هاتف')} style={{ flex: 1, minWidth: 0, border: 0, outline: 0, minHeight: 44, fontSize: 15, background: 'transparent', boxShadow: 'none' }} />
          </label>
          <select className="ad-in" style={{ flex: '1 1 170px', width: 'auto' }} aria-label={tr('المدينة')} value={ville} onChange={(e) => { setVille(e.target.value); setPage(1) }}>
            <option value="">{tr('كل المدن')}</option>
            {villes?.map((v) => <option key={v.ville} value={v.ville}>{v.ville} ({v.n})</option>)}
          </select>
          {vue === 'miens' && <select className="ad-in" style={{ flex: '1 1 150px', width: 'auto' }} aria-label={tr('الحالة')} value={etat} onChange={(e) => { setEtat(e.target.value); setPage(1) }}>
            <option value="">{tr('كل الحالات')}</option>
            {CODES_ETAT.filter((e) => e !== 'A_APPELER').map((e) => <option key={e} value={e}>{tr(ETATS[e].t)}</option>)}
          </select>}
        </div>

        {error && !data ? <ErreurChargement quoi={tr('اللائحة')} onReessayer={refetch} /> : !data ? <SqueletteListe n={6} /> : data.prospects.length === 0
          ? <EtatVide Icon={Contact} texte={tr(VIDE[vue])} action={vue !== 'a_contacter' && !recherche && !ville ? <button type="button" className="ad-btn" onClick={() => choisirVue('a_contacter')}>{tr('محامون للاتصال')}</button> : undefined} />
          : <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {data.prospects.map((p) => (
              <li key={p.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: '14px 0', borderTop: '1px solid #EEEAE1' }}>
                <div style={{ flex: '1 1 220px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <strong style={{ fontSize: 16, fontWeight: 600 }}><bdi>{p.nom}</bdi></strong>
                  <span style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', fontSize: 13, color: '#5E6B67' }}>
                    <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><MapPin size={14} aria-hidden /><bdi>{p.ville}</bdi></span>
                    {p.rappelAt && <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', color: '#7A4E06', fontWeight: 600 }}><CalendarClock size={14} aria-hidden /><span className="num">{fmtDate(p.rappelAt)}</span></span>}
                    {!p.rappelAt && p.pris && p.contacteAt && <span>{tx('آخر اتصال: {d}', { d: <span className="num">{fmtDate(p.contacteAt)}</span> })}</span>}
                  </span>
                  {p.note && <span dir="auto" style={{ fontSize: 14, color: '#3B4A47', lineHeight: 1.6 }}>{p.note}</span>}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                  <Joindre telephone={p.telephone} nom={p.nom} message={message} />
                  {p.compteOuvert ? <BadgeProspect etat="CLIENT" /> : (
                    <select aria-label={tr('حالة {nom}', { nom: p.nom })} value={p.etat} disabled={enCours === p.id} onChange={(e) => changer(p, e.target.value as Etat)}
                      style={{ minHeight: 44, borderRadius: 999, border: '1px solid #8C877C', padding: '0 14px', fontSize: 14, fontWeight: 600, background: ETATS[p.etat].bg, color: ETATS[p.etat].fg, cursor: 'pointer' }}>
                      {CODES_ETAT.map((e) => <option key={e} value={e} style={{ background: '#FFFFFF', color: '#15201E' }}>{tr(ETATS[e].t)}</option>)}
                    </select>)}
                  <button type="button" className="ad-btn" style={{ minHeight: 44 }} onClick={() => setOuvert({ p, etat: p.etat === 'A_APPELER' ? 'CONTACTE' : p.etat })}><NotebookPen size={16} aria-hidden />{tr('تفاصيل المتابعة')}</button>
                </div>
              </li>
            ))}
          </ul>}

        {data && data.total > 0 && <nav aria-label={tr('صفحات اللائحة')} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: 14, color: '#3B4A47' }}>
          <span>{tx('{n} محامٍ', { n: <span className="num">{data.total}</span> })}</span>
          <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button type="button" className="ad-btn" style={{ minHeight: 44 }} disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronRight size={16} aria-hidden />{tr('السابق')}</button>
            <span className="num">{page} / {nbPages}</span>
            <button type="button" className="ad-btn" style={{ minHeight: 44 }} disabled={page >= nbPages} onClick={() => setPage(page + 1)}>{tr('التالي')}<ChevronLeft size={16} aria-hidden /></button>
          </span>
        </nav>}
      </section>
      {ouvert && <Suivi {...ouvert} onFermer={() => setOuvert(null)} onOk={() => { setOuvert(null); refetch() }} />}
    </PageCommercial>
  )
}

/** Note, date de rappel et historique d'un avocat. */
function Suivi({ p, etat: initial, onFermer, onOk }: { p: Prospect; etat: Etat; onFermer: () => void; onOk: () => void }) {
  const { data: suivis } = useApi<{ id: string; etat: Etat; note: string | null; createdAt: string; moi: boolean }[]>(`/commercial/prospects/${p.id}/suivi`)
  const { enCours, envoyer } = useEnvoi()
  const [f, setF] = useState({ etat: initial, note: '', rappel: p.rappelAt?.slice(0, 10) ?? '' })
  const fini = ['CLIENT', 'REFUSE', 'NUMERO_FAUX', 'A_APPELER'].includes(f.etat)
  const dateRequise = f.etat === 'A_RAPPELER' || f.etat === 'RENDEZ_VOUS'
  const soumettre = (e: React.FormEvent) => {
    e.preventDefault()
    envoyer(async () => {
      await apiFetch(`/commercial/prospects/${p.id}`, { method: 'PATCH', body: JSON.stringify({ etat: f.etat, note: f.note || undefined, ...(fini ? {} : { rappelAt: f.rappel || null }) }) })
      onOk()
    }, tr('حُفظت المتابعة.'))
  }
  return (
    <Panneau titre={p.nom} onFermer={onFermer}>
      <span style={{ fontSize: 14, color: '#3B4A47' }}><bdi>{p.ville}</bdi> · <span className="num">{p.telephone}</span>{p.telephone2 && <> · <span className="num">{p.telephone2}</span></>}</span>
      {!p.compteOuvert && <form onSubmit={soumettre} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label className="ad-l">{tr('الحالة')}<select className="ad-in" value={f.etat} onChange={(e) => setF({ ...f, etat: e.target.value as Etat })}>{CODES_ETAT.map((e) => <option key={e} value={e}>{tr(ETATS[e].t)}</option>)}</select></label>
        {!fini && <div className="ad-l">{f.etat === 'RENDEZ_VOUS' ? tr('يوم الموعد') : tr('إعادة الاتصال يوم')}
          <ChampDate className="ad-in num" value={f.rappel} min={jourLocal()} required={dateRequise} onChange={(v) => setF({ ...f, rappel: v })} aria-label={tr('إعادة الاتصال يوم')} />
          <span style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{([[1, 'غداً'], [3, 'بعد 3 أيام'], [7, 'بعد أسبوع']] as const).map(([j, l]) => <button key={j} type="button" className="ad-btn" onClick={() => setF({ ...f, rappel: jourLocal(j) })}>{tr(l)}</button>)}</span>
        </div>}
        <label className="ad-l">{tr('ملاحظة')}<textarea className="ad-in" rows={3} maxLength={1000} style={{ padding: 10, minHeight: 80 }} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={tr('مثال: مهتم بتنبيهات واتساب، لديه 60 ملفاً')} /></label>
        <button type="submit" className="ad-btn p mp-action" style={{ minHeight: 48, justifyContent: 'center' }} disabled={enCours} aria-busy={enCours}>{tr('حفظ')}</button>
      </form>}
      {!!suivis?.length && <div style={{ borderTop: '1px solid #EEEAE1', paddingTop: 12 }}><strong style={{ fontSize: 15 }}>{tr('السجل')}</strong>
        <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {suivis.map((s) => <li key={s.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', fontSize: 14 }}><span className="num" style={{ color: '#5E6B67' }}>{fmtDate(s.createdAt)}</span><BadgeProspect etat={s.etat} />{!s.moi && <span style={{ color: '#5E6B67' }}>{tr('مندوب سابق')}</span>}{s.note && <span dir="auto" style={{ flexBasis: '100%', lineHeight: 1.6 }}>{s.note}</span>}</li>)}
        </ul></div>}
    </Panneau>
  )
}
