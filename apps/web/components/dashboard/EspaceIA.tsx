'use client'
// Espace IA de l'accueil : un seul champ, l'avocat écrit ce qu'il veut (« أضف ملفاً », « relance Atlas »…). L'agent cherche dans
// le cabinet, prépare le travail, et la réponse arrive sur place avec des cartes à approuver. Rien ne change sans son accord.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUp, Bell, BookOpen, CalendarPlus, Check, FileText, FolderPlus, ListChecks, Maximize2, ShieldCheck, Sparkles, Square, UserPlus, X, type LucideIcon } from 'lucide-react'
import { CarteAction, type Action } from '@/components/assistant/CarteAction'
import { Micro } from '@/components/assistant/Micro'
import { Indicateur } from '@/components/ui/Chargement'
import { LienVerrou } from '@/components/ui/Verrou'
import { Markdown } from '@/app/(site)/(app)/assistant/Markdown'
import { useOffre } from '@/hooks/useOffre'
import { useLangue } from '@/lib/langue'
import { RefusIA, demanderAssistant, etapesDe, suitePrete, type Source } from '@/lib/assistant'

interface Tour { demande: string; contenu: string; etapes: string[]; actions?: Action[]; sources?: Source[]; suite?: string; erreur?: boolean }

export const CSS_IA = `
.ia{position:relative;border-radius:26px;padding:2px;background:linear-gradient(120deg,#7D5BB5,#3A6D9C 38%,#2E8B6E 70%,#7D5BB5);background-size:220% 100%;box-shadow:0 24px 46px -34px rgba(78,52,128,.65)}
.ia-in{background:#FFFFFF;border-radius:24px;padding:20px 22px 16px;display:flex;flex-direction:column;gap:14px}
.ia-tete{display:flex;align-items:center;gap:12px;min-height:44px}
.ia-tete h2{margin:0;flex:1;min-width:0;font-size:21px;font-weight:600;line-height:1.4;color:#15201E}
.ia-tete i{flex:none;width:40px;height:40px;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;color:#FFFFFF;background:linear-gradient(140deg,#7D5BB5,#4E3480)}
.ia-rond{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid #E4E0D6;background:#FFFFFF;color:#3B4A47;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.ia-rond:hover{border-color:#5B3F8C;color:#5B3F8C}
.ia-form{display:flex;align-items:flex-end;gap:8px;background:#FAF8F4;border:1px solid #CFCAC0;border-radius:30px;padding:7px;transition:border-color .15s,box-shadow .15s,background .15s}
.ia-form:focus-within{background:#FFFFFF;border-color:#5B3F8C;box-shadow:0 0 0 4px #EFEAF6}
.ia-form label{flex:1;min-width:0;display:flex}
.ia-form textarea{flex:1;min-width:0;border:0;outline:0;resize:none;background:transparent;box-shadow:none;font-family:inherit;font-size:17px;line-height:26px;padding:9px 12px;color:#15201E;max-height:148px}
.ia-form textarea:focus,.ia-form textarea:focus-visible{outline:0;box-shadow:none}
.ia-envoi{flex:none;width:44px;height:44px;border-radius:50%;border:0;background:#5B3F8C;color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.ia-envoi:disabled{background:#E4E0D6;color:#5E6B67;cursor:default}
.ia-puces{display:flex;flex-wrap:wrap;gap:8px}
.ia-puces button{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:6px 16px;border-radius:999px;border:1px solid #E4E0D6;background:#FFFFFF;color:#3B4A47;font-family:inherit;font-size:14.5px;line-height:1.4;text-align:start;cursor:pointer}
.ia-puces button:hover{border-color:#C9BBE3;background:#F8F5FC;color:#15201E}
.ia-puces svg{flex:none;color:#5B3F8C}
.ia-note{margin:0;display:flex;align-items:center;gap:7px;font-size:13px;line-height:1.6;color:#5E6B67}
.ia-fil{display:flex;flex-direction:column;gap:18px;max-height:min(62vh,640px);overflow-y:auto;overscroll-behavior:contain;padding:4px 2px}
.ia-tour{display:flex;flex-direction:column;gap:12px}
.ia-dem{align-self:flex-start;max-width:85%;background:#EFEAF6;color:#2F2052;border-radius:18px;border-end-start-radius:5px;padding:10px 16px;font-size:16px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
.ia-etapes{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:14.5px;color:#5E6B67}
.ia-etapes li{display:flex;align-items:center;gap:9px;min-height:24px}
.ia-rep{font-size:16px;line-height:1.8;color:#15201E;overflow-wrap:anywhere}
.ia-src{display:flex;flex-wrap:wrap;gap:8px}
.ia-src a,.ia-src span{display:inline-flex;align-items:center;gap:7px;min-height:34px;padding:4px 12px;border-radius:999px;border:1px solid #E4E0D6;font-size:13px;color:#3B4A47;text-decoration:none}
@media (prefers-reduced-motion:no-preference){.ia.actif{animation:ia-file 3s linear infinite}.ia-tour{animation:mp-monte .35s cubic-bezier(.2,.8,.2,1) backwards}}
@keyframes ia-file{from{background-position:0 0}to{background-position:220% 0}}
@media (max-width:640px){
.ia{order:-1;border-radius:22px}.ia-in{border-radius:20px;padding:14px 12px 12px;gap:12px}
.ia-tete h2{font-size:18px}
.ia-form textarea{font-size:16px;padding:9px 8px}
.ia-puces{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-inline:-12px;padding-inline:12px}
.ia-puces button{flex:none;white-space:nowrap}
.ia-dem{max-width:92%}
}
`

export function EspaceIA({ facturation, vide }: { facturation: boolean; vide: boolean }) {
  const { t } = useLangue()
  const { ia } = useOffre()
  const [tours, setTours] = useState<Tour[]>([])
  const [conv, setConv] = useState<string | null>(null)
  const [texte, setTexte] = useState('')
  const [occupe, setOccupe] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const zone = useRef<HTMLTextAreaElement>(null)
  const fil = useRef<HTMLDivElement>(null)
  const arret = useRef<AbortController | null>(null)
  const avantDictee = useRef<string | null>(null)
  useEffect(() => () => arret.current?.abort(), [])

  // Le champ grandit avec le texte, jusqu'à cinq lignes
  useEffect(() => { const z = zone.current; if (z) { z.style.height = 'auto'; z.style.height = `${z.scrollHeight}px` } }, [texte])
  // Nouvelle demande ou réponse : son début reste visible
  const nb = tours.length, dernier = tours[nb - 1]
  useEffect(() => { fil.current?.scrollTo({ top: fil.current.scrollHeight, behavior: 'smooth' }) }, [nb, dernier?.etapes.length, dernier?.contenu, dernier?.actions?.length])

  const envoyer = async (demande: string) => {
    const message = demande.trim()
    if (!message || occupe) return
    const maj = (fn: (x: Tour) => Tour) => { if (!moi.signal.aborted) setTours((l) => l.map((x, i) => (i === l.length - 1 ? fn(x) : x))) }
    const moi = arret.current = new AbortController()
    setTexte(''); setOccupe(true)
    setTours((l) => [...l, { demande: message, contenu: '', etapes: [] }])
    try {
      await demanderAssistant({ message, conversationId: conv, agent: true }, (p) => {
        if (moi.signal.aborted) return
        if (p.conversationId) setConv(p.conversationId)
        const faites = etapesDe(p)
        if (faites.length) maj((x) => ({ ...x, etapes: [...x.etapes, ...faites.filter((e) => !x.etapes.includes(e))] }))
        if (p.delta) maj((x) => ({ ...x, contenu: x.contenu + p.delta }))
        if (p.correction) maj((x) => ({ ...x, contenu: p.correction! }))
        if (p.sources || p.sourcesCitees) maj((x) => ({ ...x, sources: p.sourcesCitees ?? p.sources }))
        if (p.actions) maj((x) => ({ ...x, actions: p.actions }))
        if (p.suite) maj((x) => ({ ...x, suite: p.suite }))
        if (p.error) maj((x) => ({ ...x, contenu: x.contenu ? `${x.contenu}\n\n${p.error}` : p.error!, erreur: true }))
      }, moi.signal)
      maj((x) => (x.contenu ? x : { ...x, contenu: t('تعذّر الاتصال بالمساعد. حاولوا مجدداً.'), erreur: true }))
    } catch (e) {
      const refus = e instanceof RefusIA
      maj((x) => ({ ...x, contenu: refus ? (e as Error).message : [x.contenu, t('تعذّر الاتصال بالمساعد. حاولوا مجدداً.')].filter(Boolean).join('\n\n'), erreur: !refus }))
    } finally { if (arret.current === moi) setOccupe(false) }
  }

  const arreter = () => {
    arret.current?.abort(); setOccupe(false)
    setTours((l) => l.map((x, i) => (i === l.length - 1 && !x.contenu ? { ...x, contenu: t('أوقفتم الطلب. لم يتغيّر أي شيء.') } : x)))
    zone.current?.focus()
  }
  const fermer = () => { arret.current?.abort(); setOccupe(false); setTours([]); setConv(null); setTexte(''); zone.current?.focus() }

  const majAction = (n: number, a: Action) => {
    setTours((l) => l.map((x, i) => (i === n ? { ...x, actions: x.actions?.map((y) => (y.id === a.id ? a : y)) } : x)))
    if (a.statut === 'EXECUTEE') window.dispatchEvent(new Event('mp:maj')) // l'accueil montre le nouvel état
  }
  // Demande en plusieurs temps : la suite part dès que toutes les cartes sont décidées
  useEffect(() => {
    const x = occupe ? undefined : tours.find(suitePrete)
    if (!x) return
    setTours((l) => l.map((y) => (y === x ? { ...y, suite: undefined } : y)))
    void envoyer(x.suite!)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tours, occupe])
  const dicter = (dit: string, fini: boolean) => {
    avantDictee.current ??= texte.trim()
    setTexte(`${avantDictee.current} ${dit}`.trim())
    if (fini) { avantDictee.current = null; zone.current?.focus() }
  }
  const commencer = (debut: string) => { setTexte(`${debut} `); zone.current?.focus() }

  // `debut` : la phrase est à compléter, elle s'écrit dans le champ sans partir
  const puces: { texte: string; Icon: LucideIcon; debut?: string }[] = vide
    ? [{ texte: t('أضف ملفاً برقمه ومحكمته'), Icon: FolderPlus, debut: t('أضف الملف رقم') }, { texte: t('أضف موكلاً جديداً'), Icon: UserPlus, debut: t('أضف موكلاً جديداً اسمه') }, { texte: t('حرّر إنذاراً بالأداء'), Icon: FileText, debut: t('حرّر إنذاراً بالأداء ضد') }]
    : [{ texte: t('ماذا يجب أن أنجز اليوم؟'), Icon: ListChecks }, { texte: t('أضف ملفاً برقمه ومحكمته'), Icon: FolderPlus, debut: t('أضف الملف رقم') },
      ...(facturation ? [{ texte: t('ذكّر الموكلين المتأخرين في الأداء'), Icon: Bell }] : []),
      { texte: t('حرّر إنذاراً بالأداء'), Icon: FileText, debut: t('حرّر إنذاراً بالأداء ضد') }, { texte: t('أضف موعداً'), Icon: CalendarPlus, debut: t('أضف موعداً مع') }]

  return (
    <section className={`ia${occupe ? ' actif' : ''}`} aria-labelledby="ia-h" data-visite="ia">
      <div className="ia-in">
        <div className="ia-tete">
          <i aria-hidden><Sparkles size={21} /></i>
          <h2 id="ia-h">{t('ماذا تريدون أن أنجز لكم؟')}</h2>
          {nb > 0 && <>
            {conv && <Link href={`/assistant?conversation=${conv}`} className="ia-rond" aria-label={t('فتح المحادثة في صفحة المساعد')} title={t('فتح المحادثة في صفحة المساعد')}><Maximize2 size={17} aria-hidden /></Link>}
            <button type="button" className="ia-rond" onClick={fermer} aria-label={t('إغلاق والبدء من جديد')} title={t('إغلاق والبدء من جديد')}><X size={18} aria-hidden /></button>
          </>}
        </div>

        {nb > 0 && (
          <div className="ia-fil" ref={fil} tabIndex={0} role="log" aria-label={t('المحادثة')}>
            {tours.map((x, n) => {
              const enCours = occupe && n === nb - 1
              return (
                <div key={n} className="ia-tour">
                  <div className="ia-dem" dir="auto">{x.demande}</div>
                  {enCours && !x.contenu && (
                    <ul className="ia-etapes">
                      {(x.etapes.length ? x.etapes : [t('أفكّر…')]).map((e, i, l) => <li key={e}>{i < l.length - 1 ? <Check size={16} color="#0E5A4E" aria-hidden /> : <Indicateur taille={16} />}{e}</li>)}
                    </ul>
                  )}
                  {x.contenu && <div className="ia-rep" dir="auto"><Markdown texte={x.contenu} /></div>}
                  {!!x.sources?.length && x.contenu && (
                    <div className="ia-src">{x.sources.map((s, k) => {
                      const nom = <><BookOpen size={14} color="#0E5A4E" aria-hidden />{s.titre ?? t('نص قانوني')}{s.article && <> · <bdi className="num">{s.article}</bdi></>}</>
                      return s.url && /^https?:\/\//.test(s.url) ? <a key={k} href={s.url} target="_blank" rel="noopener noreferrer">{nom}</a> : <span key={k}>{nom}</span>
                    })}</div>
                  )}
                  {x.actions?.map((a) => <CarteAction key={a.id} action={a} onChange={(y) => majAction(n, y)} />)}
                  {x.erreur && !enCours && n === nb - 1 && <div className="ia-puces"><button type="button" onClick={() => envoyer(x.demande)}>{t('إعادة المحاولة')}</button></div>}
                </div>
              )
            })}
          </div>
        )}

        {!ia ? <LienVerrou style={{ alignSelf: 'flex-start' }}>{t('اكتبوا ما تريدون، والمساعد يحضّره لكم')}</LienVerrou> : <>
          {note && <span role="status" className="ia-note" style={{ color: '#5B3F8C' }}>{note}</span>}
          <form className="ia-form" onSubmit={(e) => { e.preventDefault(); void envoyer(texte) }}>
            <label>
              <span className="sr-only">{t('ماذا تريدون أن أنجز لكم؟')}</span>
              <textarea ref={zone} rows={1} maxLength={4000} dir={texte ? 'auto' : undefined} value={texte} onChange={(e) => setTexte(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void envoyer(texte) } }}
                placeholder={nb ? t('أضيفوا طلباً آخر…') : t('اكتبوا ما تريدون بكلماتكم…')} />
            </label>
            <Micro onTexte={dicter} occupe={occupe} onEcoute={setNote} />
            {occupe ? <button type="button" className="ia-envoi" onClick={arreter} aria-label={t('إيقاف')}><Square size={14} fill="currentColor" aria-hidden /></button>
              : <button type="submit" className="ia-envoi" disabled={!texte.trim()} aria-label={t('إرسال')}><ArrowUp size={21} aria-hidden /></button>}
          </form>
          {nb === 0 && <div className="ia-puces">{puces.map(({ texte: p, Icon, debut }) => <button key={p} type="button" onClick={() => (debut ? commencer(debut) : envoyer(p))}><Icon size={17} aria-hidden />{p}</button>)}</div>}
          <p className="ia-note"><ShieldCheck size={15} color="#0E5A4E" style={{ flex: 'none' }} aria-hidden />{t('يحضّر المساعد العمل، ولا يتغيّر أو يُرسل أي شيء قبل موافقتكم.')}</p>
        </>}
      </div>
    </section>
  )
}
