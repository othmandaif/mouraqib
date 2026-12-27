'use client'
import { useRef, useState } from 'react'
import { CheckCircle2, ChevronLeft, ChevronRight, Circle, GraduationCap, Lightbulb, MessageCircle, PlayCircle, AlertTriangle, Video } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { langueCourante, t as tr, tx } from '@/lib/langue'
import { FORMATION } from './modules'
import { PageCommercial } from './commun'

export type EtatModule = { code: string; video: number | null; fait: boolean }
export const srcVideo = (m: EtatModule) => `/api/commercial/formation/${m.code}/video?v=${m.video}`

const CSS_FORMATION = `
.fo{display:grid;grid-template-columns:minmax(250px,320px) minmax(0,1fr);gap:18px;align-items:start}
.fo-liste{list-style:none;margin:0;padding:8px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px}
.fo-liste button{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:6px 12px;border:0;border-radius:12px;background:transparent;font-size:15px;color:#15201E;text-align:start;cursor:pointer;line-height:1.5}
.fo-liste button:hover{background:#F5F3EE}
.fo-liste button[aria-current]{background:#E3F0EC;color:#0B4A40;font-weight:600}
.fo-choix{display:none}
.fo-bloc{border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:6px;font-size:16px;line-height:1.8}
.fo-bloc h3{margin:0;font-size:15px;font-weight:600;display:flex;align-items:center;gap:8px}
.fo-bloc p{margin:0}
@media (max-width: 900px){.fo{grid-template-columns:minmax(0,1fr)}.fo-liste{display:none}.fo-choix{display:flex}}
`

export function FormationCommercial() {
  const l = langueCourante()
  const { toast } = useToast()
  const { data, error, refetch } = useApi<EtatModule[]>('/commercial/formation')
  const [i, setI] = useState(0)
  const haut = useRef<HTMLDivElement>(null)
  const etat = (code: string) => data?.find((m) => m.code === code)
  const m = FORMATION[i]
  const e = etat(m.code)
  const faits = FORMATION.filter((x) => etat(x.code)?.fait).length
  const aller = (n: number) => { setI(n); haut.current?.scrollIntoView({ block: 'start' }) }
  const marquer = async (fait: boolean) => {
    try { await apiFetch(`/commercial/formation/${m.code}`, { method: 'PUT', body: JSON.stringify({ fait }) }); await refetch() } catch (err: any) { toast(erreurAr(err?.message), 'error') }
  }
  return (
    <PageCommercial Icon={GraduationCap} titre="التكوين" sous="لكل موضوع: مشكلة المحامي، حلها في ملفاتي، والجملة التي تقولونها.">
      <style>{CSS_FORMATION}</style>
      {error && !data ? <ErreurChargement quoi={tr('التكوين')} onReessayer={refetch} /> : !data ? <SqueletteListe n={5} /> : <>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span role="progressbar" aria-valuemin={0} aria-valuemax={FORMATION.length} aria-valuenow={faits} aria-label={tr('تقدمكم في التكوين')} style={{ flex: 1, height: 10, borderRadius: 5, background: '#E4E0D6', overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', width: `${(faits / FORMATION.length) * 100}%`, background: '#0E5A4E', borderRadius: 5 }} /></span>
          <strong style={{ fontSize: 14, fontWeight: 600 }}>{tx('{a} من {b}', { a: <span className="num">{faits}</span>, b: <span className="num">{FORMATION.length}</span> })}</strong>
        </div>
        <div className="fo" ref={haut} style={{ scrollMarginTop: 76 }}>
          <ol className="fo-liste" aria-label={tr('المواضيع')}>{FORMATION.map((x, n) => <li key={x.code}><button type="button" aria-current={n === i ? 'true' : undefined} onClick={() => aller(n)}>
            {etat(x.code)?.fait ? <CheckCircle2 size={19} color="#0E5A4E" aria-label={tr('تم')} style={{ flex: 'none' }} /> : <Circle size={19} color="#8C877C" aria-hidden style={{ flex: 'none' }} />}
            <span style={{ flex: 1 }}><span className="num">{n + 1}</span>. {x.titre[l]}</span>{etat(x.code)?.video && <PlayCircle size={17} color="#5E6B67" aria-label={tr('فيديو')} style={{ flex: 'none' }} />}
          </button></li>)}</ol>
          <label className="fo-choix ad-l">{tr('موضوع التكوين')}<select className="ad-in" value={i} onChange={(ev) => aller(Number(ev.target.value))}>{FORMATION.map((x, n) => <option key={x.code} value={n}>{etat(x.code)?.fait ? '✓ ' : ''}{n + 1}. {x.titre[l]}</option>)}</select></label>
          <article className="ad-card" style={{ gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>{m.titre[l]}</h2>
            {e?.video
              ? <video key={m.code} src={srcVideo(e)} controls playsInline preload="metadata" controlsList="nodownload" onEnded={() => !e.fait && marquer(true)} aria-label={m.titre[l]} style={{ width: '100%', aspectRatio: '16 / 9', background: '#083B34', borderRadius: 14 }} />
              : <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#F1EFEA', borderRadius: 14, padding: '14px 18px', fontSize: 15, color: '#4D5B57' }}><Video size={22} aria-hidden style={{ flex: 'none' }} />{tr('الفيديو قيد التحضير. النص أسفله يكفي للبدء.')}</div>}
            <section className="fo-bloc" style={{ background: '#F1EFEA' }}><h3 style={{ color: '#4D5B57' }}><AlertTriangle size={18} aria-hidden />{tr('المشكلة')}</h3><p>{m.probleme[l]}</p></section>
            <section className="fo-bloc" style={{ background: '#E3F0EC' }}><h3 style={{ color: '#0B4A40' }}><Lightbulb size={18} aria-hidden />{tr('الحل في ملفاتي')}</h3><p>{m.solution[l]}</p></section>
            <ul style={{ listStyle: 'disc', margin: 0, paddingInlineStart: 22, fontSize: 16, lineHeight: 1.9 }}>{m.points[l].map((p) => <li key={p}>{p}</li>)}</ul>
            <section className="fo-bloc" style={{ background: '#083B34', color: '#FFFFFF' }}><h3 style={{ color: '#9FE0C6' }}><MessageCircle size={18} aria-hidden />{tr('قولوا هكذا')}</h3><p dir="rtl" lang="ar" style={{ fontSize: 18 }}>«{m.dire}»</p></section>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <button type="button" className="ad-btn" style={{ minHeight: 46 }} disabled={i === 0} onClick={() => aller(i - 1)}><ChevronRight size={16} aria-hidden />{tr('السابق')}</button>
              {e?.fait ? <button type="button" className="ad-btn" style={{ minHeight: 46, color: '#0B4A40', background: '#E3F0EC', borderColor: '#CDE5DD' }} aria-pressed onClick={() => marquer(false)}><CheckCircle2 size={17} aria-hidden />{tr('تعلمته')}</button>
                : <button type="button" className="ad-btn p mp-action" style={{ minHeight: 46 }} onClick={() => marquer(true)}>{tr('تعلمت هذا الموضوع')}</button>}
              <button type="button" className="ad-btn" style={{ minHeight: 46, marginInlineStart: 'auto' }} disabled={i === FORMATION.length - 1} onClick={() => aller(i + 1)}>{tr('التالي')}<ChevronLeft size={16} aria-hidden /></button>
            </div>
          </article>
        </div>
      </>}
    </PageCommercial>
  )
}
