'use client'
import { useEffect, useRef, useState } from 'react'
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Circle, GraduationCap, MessageCircle, Star, Target, Video } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { FORMATION, NIVEAUX, srcVideo, type EtatFormation, type LangueFormation, type Lecon } from './programme'
import { PageCommercial } from './commun'

// L'interface est en français ; les cours se lisent en français ou en arabe, avec les libellés de la même langue
const TXT = {
  fr: { objectif: 'Ce que vous saurez faire', video: 'Vidéo en préparation. La leçon ci-dessous suffit pour commencer.', autre: 'Vidéo disponible en arabe seulement pour l’instant.', mots: 'Les mots à connaître', dire: 'À dire à l’avocat', retenir: 'À retenir', quiz: 'Vérifiez vos connaissances', juste: 'Juste.', faux: 'Pas tout à fait.', score: 'Bonnes réponses', precedent: 'Précédent', suivant: 'Suivant', fait: 'Leçon terminée', faire: 'Terminer la leçon', niveau: 'Niveau', lecon: 'Leçon', min: 'min' },
  ar: { objectif: 'ما ستتعلمونه', video: 'الفيديو قيد التحضير. الدرس أسفله يكفي للبدء.', autre: 'الفيديو متوفر حالياً بالفرنسية فقط.', mots: 'كلمات يجب معرفتها', dire: 'ما تقولونه للمحامي', retenir: 'للتذكّر', quiz: 'اختبروا معلوماتكم', juste: 'صحيح.', faux: 'ليس تماماً.', score: 'الأجوبة الصحيحة', precedent: 'السابق', suivant: 'التالي', fait: 'الدرس منتهٍ', faire: 'إنهاء الدرس', niveau: 'المستوى', lecon: 'الدرس', min: 'د' },
}
const CLE_LANGUE = 'malafipro_formation_langue'

const CSS_FORMATION = `
.fo{display:grid;grid-template-columns:minmax(250px,320px) minmax(0,1fr);gap:18px;align-items:start}
.fo-liste{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;padding:8px;display:flex;flex-direction:column;gap:2px}
.fo-liste h2{margin:0;padding:14px 12px 6px;font-size:14px;font-weight:600;color:#0E5A4E;display:flex;justify-content:space-between;gap:8px}
.fo-liste button{display:flex;align-items:center;gap:10px;width:100%;min-height:46px;padding:6px 12px;border:0;border-radius:12px;background:transparent;font-size:15px;color:#15201E;text-align:start;cursor:pointer;line-height:1.5}
.fo-liste button:hover{background:#F5F3EE}
.fo-liste button[aria-current]{background:#E3F0EC;color:#0B4A40;font-weight:600}
.fo-choix{display:none}
.fo-lecon{font-size:17px;line-height:1.9;max-width:72ch}
.fo-lecon p{margin:0 0 14px}
.fo-bloc{border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:8px;font-size:16px;line-height:1.8}
.fo-bloc h3,.fo-h{margin:0;font-size:16px;font-weight:600;display:flex;align-items:center;gap:8px}
.fo-bloc p{margin:0}
.fo-mots{margin:0;display:grid;grid-template-columns:minmax(110px,auto) 1fr;gap:0 18px;font-size:15px;line-height:1.7}
.fo-mots dt,.fo-mots dd{padding:9px 0;border-top:1px solid #EEEAE1;margin:0}.fo-mots dt{font-weight:600}
.fo-rep{font-family:inherit;font-size:15px;text-align:start;line-height:1.6;min-height:46px;padding:8px 14px;border-radius:12px;border:1px solid #CFCAC0;background:#FFFFFF;color:#15201E;cursor:pointer;display:flex;gap:10px;align-items:center}
.fo-rep:disabled{cursor:default}
.fo-rep.juste{background:#E3F0EC;border-color:#0E5A4E;font-weight:600}.fo-rep.faux{background:#FBF1EF;border-color:#C0392B}
@media (max-width: 900px){.fo{grid-template-columns:minmax(0,1fr)}.fo-liste{display:none}.fo-choix{display:flex}}
@media (max-width: 520px){.fo-mots{grid-template-columns:1fr}.fo-mots dd{border:0;padding-top:0}}
`

export function FormationCommercial() {
  const { toast } = useToast()
  const { data, error, refetch } = useApi<EtatFormation>('/commercial/formation')
  const [l, setL] = useState<LangueFormation>('fr')
  const [i, setI] = useState<number | null>(null)
  const haut = useRef<HTMLDivElement>(null)
  useEffect(() => { try { if (localStorage.getItem(CLE_LANGUE) === 'ar') setL('ar') } catch {} }, [])
  const choisirLangue = (x: LangueFormation) => { setL(x); try { localStorage.setItem(CLE_LANGUE, x) } catch {} }
  const fait = (code: string) => !!data?.faits.includes(code)
  const faits = FORMATION.filter((m) => fait(m.code)).length
  // À l'ouverture : première leçon pas encore terminée
  const n = i ?? Math.max(0, FORMATION.findIndex((m) => !fait(m.code)))
  const m = FORMATION[n], c = m[l], t = TXT[l]
  const autre = l === 'ar' ? 'fr' : 'ar'
  const video = data && [`${m.code}-${l}`, `${m.code}-${autre}`].find((v) => data.videos[v])
  const aller = (x: number) => { setI(x); haut.current?.scrollIntoView({ block: 'start' }) }
  const marquer = async (ok: boolean) => {
    setI(n)
    try { await apiFetch(`/commercial/formation/${m.code}`, { method: 'PUT', body: JSON.stringify({ fait: ok }) }); await refetch() } catch (e: any) { toast(erreurAr(e?.message), 'error') }
  }
  return (
    <PageCommercial Icon={GraduationCap} titre="Formation" sous="Du débutant à l’expert : comprendre la justice, maîtriser MalafiPro, convaincre un avocat."
      action={<div className="ad-seg" role="group" aria-label="Langue des cours">{([['fr', 'Français'], ['ar', 'العربية']] as const).map(([x, nom]) => <button key={x} type="button" lang={x} aria-pressed={l === x} style={{ minHeight: 44 }} onClick={() => choisirLangue(x)}>{nom}</button>)}</div>}>
      <style>{CSS_FORMATION}</style>
      {error && !data ? <ErreurChargement quoi="La formation" onReessayer={refetch} /> : !data ? <SqueletteListe n={5} /> : <>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span role="progressbar" aria-valuemin={0} aria-valuemax={FORMATION.length} aria-valuenow={faits} aria-label="Votre progression" style={{ flex: 1, height: 10, borderRadius: 5, background: '#E4E0D6', overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', width: `${(faits / FORMATION.length) * 100}%`, background: '#0E5A4E', borderRadius: 5 }} /></span>
          <strong style={{ fontSize: 14, fontWeight: 600 }}><span className="num">{faits}</span> leçon{faits > 1 ? 's' : ''} sur <span className="num">{FORMATION.length}</span></strong>
        </div>
        <div ref={haut} className="fo" dir={l === 'ar' ? 'rtl' : 'ltr'} lang={l} style={{ scrollMarginTop: 16 }}>
          <nav className="fo-liste" aria-label="Leçons">
            {NIVEAUX.map((niv) => { const liste = FORMATION.filter((x) => x.niveau === niv.numero); return <div key={niv.numero}>
              <h2><span>{t.niveau} <span className="num">{niv.numero}</span> · {niv[l].titre}</span><span className="num" style={{ color: '#5E6B67' }}>{liste.filter((x) => fait(x.code)).length}/{liste.length}</span></h2>
              {liste.map((x) => { const k = FORMATION.indexOf(x); return <button key={x.code} type="button" aria-current={k === n ? 'true' : undefined} onClick={() => aller(k)}>
                {fait(x.code) ? <CheckCircle2 size={19} color="#0E5A4E" aria-label={t.fait} style={{ flex: 'none' }} /> : <Circle size={19} color="#8C877C" aria-hidden style={{ flex: 'none' }} />}<span>{x[l].titre}</span>
              </button> })}
            </div> })}
          </nav>
          <label className="fo-choix ad-l">{t.lecon} <select className="ad-in" value={n} onChange={(e) => aller(Number(e.target.value))}>{NIVEAUX.map((niv) => <optgroup key={niv.numero} label={`${niv.numero}. ${niv[l].titre}`}>{FORMATION.map((x, k) => x.niveau === niv.numero && <option key={x.code} value={k}>{fait(x.code) ? '✓ ' : ''}{x[l].titre}</option>)}</optgroup>)}</select></label>

          <article className="ad-card" style={{ gap: 20 }}>
            <header style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 13, color: '#5E6B67' }}>{t.niveau} <span className="num">{m.niveau}</span>{!!m.minutes && <> · <span className="num">{m.minutes}</span> {t.min}</>}</span>
              <h2 style={{ margin: 0, fontSize: 24, fontWeight: 600, lineHeight: 1.4 }}>{c.titre}</h2>
              <p style={{ margin: 0, display: 'flex', gap: 8, fontSize: 15, lineHeight: 1.7, color: '#3B4A47' }}><Target size={18} aria-label={t.objectif} style={{ flex: 'none', marginTop: 4 }} />{c.objectif}</p>
            </header>
            {video ? <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <video key={video} src={srcVideo(data, video)} controls playsInline preload="metadata" controlsList="nodownload" aria-label={c.titre} style={{ width: '100%', aspectRatio: '16 / 9', background: '#083B34', borderRadius: 14 }} />
              {!video.endsWith(`-${l}`) && <span style={{ fontSize: 13, color: '#5E6B67' }}>{t.autre}</span>}
            </div> : <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#F1EFEA', borderRadius: 14, padding: '14px 18px', fontSize: 15, color: '#4D5B57' }}><Video size={22} aria-hidden style={{ flex: 'none' }} />{t.video}</div>}
            <div className="fo-lecon">{c.lecon.map((p, k) => <p key={k}>{p}</p>)}</div>
            {!!c.mots?.length && <section><h3 className="fo-h" style={{ marginBottom: 8 }}><BookOpen size={18} aria-hidden />{t.mots}</h3><dl className="fo-mots">{c.mots.map((w) => <div key={w.mot} style={{ display: 'contents' }}><dt>{w.mot}</dt><dd>{w.sens}</dd></div>)}</dl></section>}
            {!!c.dire?.length && <section className="fo-bloc" style={{ background: '#083B34', color: '#FFFFFF' }}><h3 style={{ color: '#9FE0C6' }}><MessageCircle size={18} aria-hidden />{t.dire}</h3>{c.dire.map((p, k) => <p key={k}>« {p} »</p>)}</section>}
            {!!c.retenir?.length && <section className="fo-bloc" style={{ background: '#E3F0EC' }}><h3 style={{ color: '#0B4A40' }}><Star size={18} aria-hidden />{t.retenir}</h3><ul style={{ listStyle: 'disc', margin: 0, paddingInlineStart: 22 }}>{c.retenir.map((p, k) => <li key={k}>{p}</li>)}</ul></section>}
            {!!c.quiz?.length && <Quiz key={`${m.code}-${l}`} questions={c.quiz} t={t} onReussi={() => { if (!fait(m.code)) marquer(true) }} />}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', borderTop: '1px solid #EEEAE1', paddingTop: 16 }}>
              <button type="button" className="ad-btn" style={{ minHeight: 46 }} disabled={n === 0} onClick={() => aller(n - 1)}><ChevronRight size={16} aria-hidden style={l === 'ar' ? { transform: 'none' } : undefined} />{t.precedent}</button>
              {fait(m.code) ? <button type="button" className="ad-btn" style={{ minHeight: 46, color: '#0B4A40', background: '#E3F0EC', borderColor: '#CDE5DD' }} aria-pressed onClick={() => marquer(false)}><CheckCircle2 size={17} aria-hidden />{t.fait}</button>
                : <button type="button" className="ad-btn p mp-action" style={{ minHeight: 46 }} onClick={() => marquer(true)}>{t.faire}</button>}
              <button type="button" className="ad-btn" style={{ minHeight: 46, marginInlineStart: 'auto' }} disabled={n === FORMATION.length - 1} onClick={() => aller(n + 1)}>{t.suivant}<ChevronLeft size={16} aria-hidden style={l === 'ar' ? { transform: 'none' } : undefined} /></button>
            </div>
          </article>
        </div>
      </>}
    </PageCommercial>
  )
}

/** Questions corrigées une par une ; toutes justes : la leçon est terminée. */
function Quiz({ questions, t, onReussi }: { questions: NonNullable<Lecon['quiz']>; t: (typeof TXT)['fr']; onReussi: () => void }) {
  const [rep, setRep] = useState<Record<number, number>>({})
  const justes = questions.filter((q, k) => rep[k] === q.bonne).length
  const repondre = (k: number, x: number) => {
    const r = { ...rep, [k]: x }
    setRep(r)
    if (questions.every((q, j) => r[j] === q.bonne)) onReussi()
  }
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <h3 className="fo-h"><GraduationCap size={18} aria-hidden />{t.quiz}</h3>
      {questions.map((q, k) => { const r = rep[k], juste = r === q.bonne; return (
        <fieldset key={k} style={{ border: 0, margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
          <legend style={{ fontWeight: 600, fontSize: 16, lineHeight: 1.7, padding: 0, marginBottom: 8 }}><span className="num">{k + 1}</span>. {q.question}</legend>
          {/* Réponse fausse : on peut réessayer */}
          {q.choix.map((x, j) => <button key={j} type="button" className={`fo-rep${r === j ? (juste ? ' juste' : ' faux') : ''}`} disabled={juste} aria-pressed={r === j} onClick={() => repondre(k, j)}>{x}</button>)}
          {r !== undefined && <p role="status" style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: juste ? '#0B4A40' : '#9B2C20' }}><strong>{juste ? t.juste : t.faux}</strong>{juste && <> {q.explication}</>}</p>}
        </fieldset>) })}
      <span style={{ fontSize: 14, color: '#3B4A47' }}>{t.score} : <strong className="num">{justes}/{questions.length}</strong></span>
    </section>
  )
}
