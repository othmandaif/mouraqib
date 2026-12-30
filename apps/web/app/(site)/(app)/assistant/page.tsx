'use client'

import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { Sparkles, Plus, Lock, X, FolderOpen, ThumbsUp, ThumbsDown, Copy, ArrowUp, Trash2, Menu, FileText, MessageSquare, Clock, Bell, Scale, Gavel, Landmark, BookOpen, CalendarPlus, Receipt, type LucideIcon } from 'lucide-react'
import { IconeRonde, TONS, type Ton } from '@/components/ui/Visuels'
import { apiFetch, authHeaders } from '@/lib/api'
import { useToast, useActionAnnulable } from '@/components/Toast'
import { useApi } from '@/hooks/useApi'
import { Markdown } from './Markdown'
import { CarteAction, type Action } from '@/components/assistant/CarteAction'
import { Ecouter } from '@/components/assistant/Ecouter'
import { LienVerrou } from '@/components/ui/Verrou'
import { useOffre } from '@/hooks/useOffre'
import { Micro } from '@/components/assistant/Micro'
import { Indicateur } from '@/components/ui/Chargement'
import { t as tr } from '@/lib/langue'
import { libelleDossier } from '@/lib/mahakimFr'

interface Source { titre: string | null; article: string | null; url: string | null }
interface Msg { id?: string; role: 'user' | 'assistant'; contenu: string; sources?: Source[]; feedback?: number | null; erreur?: boolean; actions?: Action[] }
interface Conv { id: string; titre: string; dossierId: string | null; updatedAt: string; dossier?: { numeroDossier: string } | null }


const ETAPES: Record<string, string> = { thinking: tr('أفكّر…'), searching: tr('أبحث في القوانين…'), analyzing: tr('أحلّل المواد…'), writing: tr('أحرّر الجواب…'), checking: tr('أراجع الجواب قانونياً…'), reading: tr('أقرأ معطيات مكتبكم…'), preparing: tr('أحضّر ما طلبتموه…') }
// Suggestions de départ : une carte colorée par sujet (délai, actualité, procédure)
const SUGGESTIONS_DOSSIER: [string, LucideIcon, Ton][] = [[tr('هل يوقف الاستئناف التنفيذ؟'), Gavel, 'ambre'], [tr('لخّص آخر حكم في الملف'), FileText, 'menthe'], [tr('اجتهادات محكمة النقض المشابهة'), Landmark, 'bleu']]
// Ce que l'assistant sait faire dans l'application : il prépare, l'avocat approuve
const SUGGESTIONS_AGENT: [string, LucideIcon, Ton][] = [[tr('حضّر تذكيراً لكل موكل تأخر في الأداء'), Bell, 'violet'], [tr('أنشئ مذكرة أتعاب لموكل'), Receipt, 'violet'], [tr('أضف موعداً غداً على العاشرة صباحاً'), CalendarPlus, 'violet']]
const SUGGESTIONS: [string, LucideIcon, Ton][] = [[tr('ما أجل الطعن بالنقض؟'), Clock, 'ambre'], [tr('لخّص آخر المستجدات في ملفاتي'), Bell, 'menthe'], [tr('شروط قبول التعرّض'), Scale, 'bleu']]
// Couleur de l'intelligence artificielle (assistant, rédacteur)
const IA = TONS.violet
const JOUR = 86_400_000
const groupe = (d: string) => { const age = Date.now() - new Date(d).getTime(); return age < JOUR ? tr('اليوم') : age < 7 * JOUR ? tr('هذا الأسبوع') : tr('أقدم') }

const CSS = `
.as-hist a:hover,.as-hist button.conv:hover{background:#FFFFFF}
.as-sug{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;width:100%;margin-top:18px}
.as-sug button{display:flex;flex-direction:column;align-items:flex-start;gap:10px;text-align:start;font-family:inherit;font-size:14.5px;font-weight:600;line-height:1.5;color:#15201E;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;padding:14px;cursor:pointer;transition:border-color .15s,box-shadow .15s,transform .15s}
.as-sug button:hover{border-color:#C9BBE3;box-shadow:0 10px 24px -18px rgba(91,63,140,.5);transform:translateY(-1px)}
@media (max-width: 640px){.as-desc{display:none}.as-sug{grid-template-columns:minmax(0,1fr)}.as-sug button{flex-direction:row;align-items:center}}
.as-hist-btn{display:none !important}
@media (max-width: 900px){.as-hist-bureau{display:none !important}}
@media (max-width: 900px){.as-hist{display:none !important}.as-hist-btn{display:inline-flex !important}.as-pad{padding-left:16px !important;padding-right:16px !important}}
`
const BTN: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, background: '#FFFFFF', color: '#15201E', border: '1px solid #8C877C', borderRadius: 999, padding: '0 16px', minHeight: 44, cursor: 'pointer', textDecoration: 'none' }
const ROND: React.CSSProperties = { width: 44, height: 44, borderRadius: '50%', border: '1px solid #E4E0D6', background: '#FFFFFF', color: '#3B4A47', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flex: 'none' }

export default function AssistantPage() {
  const { toast } = useToast()
  const { masques, differer } = useActionAnnulable()
  // Historique replié par défaut (T-08) : la conversation occupe l'écran ; le choix est mémorisé
  const [histOuvert, setHistOuvert] = useState(() => { try { return localStorage.getItem('mp:assistant-hist') !== '0' } catch { return false } })
  const basculerHist = () => setHistOuvert((v) => { try { localStorage.setItem('mp:assistant-hist', v ? '0' : '1') } catch {} return !v })
  // Sélecteur de dossier (T-08) : la question porte sur un dossier précis → l'assistant lit ses actes et ses délais
  const offre = useOffre()
  const { data: mesDossiers } = useApi<{ id: string; numeroDossier: string; titreAffaire: string | null }[]>('/dossiers')
  const [convs, setConvs] = useState<Conv[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [dossier, setDossier] = useState<{ id: string; numeroDossier: string } | null>(null)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [etape, setEtape] = useState<string | null>(null)
  const [listOpen, setListOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  // Comme ChatGPT : la page ne défile pas ; l'historique et la conversation ont chacun leur propre défilement.
  // Hauteur = écran − barre du haut (− barre du bas sur téléphone), recalculée au redimensionnement.
  const wrapRef = useRef<HTMLDivElement>(null)
  const [hauteur, setHauteur] = useState<number | null>(null)
  useEffect(() => {
    const calculer = () => {
      const el = wrapRef.current
      if (!el) return
      const haut = el.getBoundingClientRect().top + window.scrollY
      const bas = (document.querySelector('.mp-bnav') as HTMLElement | null)?.offsetHeight ?? 0
      const basVisible = bas && getComputedStyle(document.querySelector('.mp-bnav')!).display !== 'none' ? bas : 0
      setHauteur(Math.max(360, window.innerHeight - haut - basVisible))
    }
    window.scrollTo(0, 0)
    calculer()
    window.addEventListener('resize', calculer)
    return () => window.removeEventListener('resize', calculer)
  }, [])
  // Historique : les 15 plus récentes d'abord, puis « عرض المزيد » (comme ChatGPT)
  const [nbVisibles, setNbVisibles] = useState(15)
  const zone = useRef<HTMLTextAreaElement>(null)

  const chargerConvs = useCallback(async () => {
    try { const r = await fetch('/api/assistant/conversations', { headers: authHeaders() }); if (r.ok) setConvs(await r.json()) } catch {}
  }, [])

  const ouvrirConv = useCallback(async (id: string, conv?: Conv) => {
    viderTampon(); setActiveId(id); setListOpen(false); setMessages([])
    if (conv?.dossierId) setDossier({ id: conv.dossierId, numeroDossier: conv.dossier?.numeroDossier ?? '' }); else setDossier(null)
    try {
      const r = await fetch(`/api/assistant/conversations/${id}/messages`, { headers: authHeaders() })
      if (r.ok) {
        const data: any[] = await r.json()
        setMessages(data.map((m) => ({ id: m.id, role: m.role === 'USER' ? 'user' : 'assistant', contenu: m.contenu, sources: m.sources ?? undefined, feedback: m.feedback ?? null, actions: m.actions })))
      }
    } catch {}
  }, [])

  // ?q=…  ?dossier=…  ?conversation=…
  useEffect(() => {
    chargerConvs()
    const p = new URLSearchParams(window.location.search)
    if (p.get('q')) setInput(p.get('q')!)
    const d = p.get('dossier')
    if (d) apiFetch<{ id: string; numeroDossier: string }>(`/dossiers/${d}`).then((x) => setDossier({ id: x.id, numeroDossier: x.numeroDossier })).catch(() => {})
    const c = p.get('conversation')
    if (c) ouvrirConv(c)
  }, [chargerConvs, ouvrirConv])

  useEffect(() => { if (messages.length) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }) }, [messages, streaming, etape])

  const nouvelleConv = () => { viderTampon(); setActiveId(null); setMessages([]); setInput(''); setListOpen(false); setDossier(null) }

  // Suppression annulable (M-13) : « تراجع » pendant 5 s avant l'effacement réel
  const supprimerConv = (id: string) => {
    if (activeId === id) nouvelleConv()
    differer([id], tr('حُذفت المحادثة.'), async () => {
      const r = await fetch(`/api/assistant/conversations/${id}`, { method: 'DELETE', headers: authHeaders() })
      if (!r.ok) throw new Error('suppression')
    }, () => setConvs((c) => c.filter((x) => x.id !== id)))
  }

  const majDernier = (fn: (m: Msg) => Msg) => setMessages((m) => { const c = [...m]; c[c.length - 1] = fn(c[c.length - 1]); return c })

  // Écriture « mot par mot » : le texte reçu attend dans un tampon et s'affiche à un rythme régulier,
  // même quand le réseau le livre par gros blocs. Plus le retard est grand, plus on écrit de mots par pas.
  const tampon = useRef('')
  const minuterie = useRef<ReturnType<typeof setInterval> | null>(null)
  const viderTampon = () => { if (minuterie.current) clearInterval(minuterie.current); minuterie.current = null; const reste = tampon.current; tampon.current = ''; return reste }
  const ecrire = () => {
    if (minuterie.current) return
    minuterie.current = setInterval(() => {
      if (!tampon.current) { clearInterval(minuterie.current!); minuterie.current = null; return }
      const mots = tampon.current.match(/\s*\S+/g) ?? [tampon.current]
      const morceau = mots.slice(0, Math.max(1, Math.ceil(mots.length / 25))).join('')
      tampon.current = tampon.current.slice(morceau.length)
      majDernier((m) => ({ ...m, contenu: m.contenu + morceau }))
    }, 35)
  }
  useEffect(() => () => { if (minuterie.current) clearInterval(minuterie.current) }, [])

  const envoyer = async (texteForce?: string) => {
    const texte = (texteForce ?? input).trim()
    if (!texte || streaming) return
    setInput('')
    setMessages((m) => [...m, { role: 'user', contenu: texte }, { role: 'assistant', contenu: '' }])
    setStreaming(true); setEtape('thinking')
    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ message: texte, conversationId: activeId, dossierId: dossier?.id }),
      })
      if (res.status === 403) {
        const j = await res.json().catch(() => null)
        const refus = j?.code === 'OFFRE_SANS_IA' ? tr('المساعد غير متاح في عرضكم الحالي. ملفاتكم وآجالكم ما زالت تحت المتابعة. غيّروا العرض من صفحة «اشتراكي».')
          : j?.code === 'QUOTA_IA' ? tr('بلغتم عدد طلبات المساعد لهذا الشهر. يعود في أول الشهر القادم، أو غيّروا العرض من صفحة «اشتراكي».') : null
        if (refus) { viderTampon(); majDernier((m) => ({ ...m, contenu: refus, erreur: true })); return }
      }
      if (!res.ok || !res.body) throw new Error('no stream')
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n'); buffer = lines.pop() ?? ''
        for (const line of lines) {
          const t = line.trim()
          if (!t.startsWith('data:')) continue
          try {
            const p = JSON.parse(t.slice(5).trim())
            if (p.conversationId && !activeId) setActiveId(p.conversationId)
            if (p.etape) setEtape(p.etape)
            if (p.sources) majDernier((m) => ({ ...m, sources: p.sources }))
            if (Array.isArray(p.actions)) majDernier((m) => ({ ...m, actions: p.actions }))
            if (p.delta) { setEtape(null); tampon.current += p.delta; ecrire() }
            // Sources réellement citées dans la réponse (envoyées à la fin) : remplacent la première liste
            if (p.sourcesCitees) majDernier((m) => ({ ...m, sources: p.sourcesCitees }))
            // Mémoire : ce que l'assistant vient de retenir, annulable tout de suite
            if (Array.isArray(p.memoire)) for (const s of p.memoire as { id: string; texte: string }[]) {
              toast(tr('سأتذكّر: {texte}', { texte: s.texte }), 'success', { label: tr('تراجع'), onClick: () => { apiFetch(`/assistant/memoire/${s.id}`, { method: 'DELETE' }).catch(() => {}) } })
            }
            // Garde-fou : la réponse relue et corrigée remplace la première version
            if (p.correction) { setEtape(null); viderTampon(); majDernier((m) => ({ ...m, contenu: p.correction })); toast(tr('راجعنا الجواب وصحّحنا نقطة قانونية.'), 'success') }
            if (p.error) { setEtape(null); const reste = viderTampon(); majDernier((m) => { const c = m.contenu + reste; return { ...m, contenu: c ? `${c}\n\n> ${p.error}` : p.error, erreur: !c } }) }
            if (p.done) { setEtape(null); if (p.messageId) majDernier((m) => ({ ...m, id: p.messageId })); chargerConvs() }
          } catch {}
        }
      }
    } catch {
      viderTampon()
      majDernier((m) => ({ ...m, contenu: tr('تعذّر الاتصال بالمساعد. حاولوا مجدداً.') }))
    } finally {
      // On attend la fin de l'écriture avant de rendre la main (le message suivant irait sinon dans la mauvaise bulle)
      await new Promise<void>((fin) => { const attendre = () => (tampon.current ? setTimeout(attendre, 50) : fin()); attendre() })
      setStreaming(false); setEtape(null)
    }
  }

  const majAction = (a: Action) => setMessages((l) => l.map((m) => (m.actions?.some((x) => x.id === a.id) ? { ...m, actions: m.actions.map((x) => (x.id === a.id ? a : x)) } : m)))
  // Dictée : le texte s'ajoute à ce qui est déjà écrit
  const avantDictee = useRef<string | null>(null)
  const [noteMicro, setNoteMicro] = useState<string | null>(null)
  const dicter = (texte: string, fini: boolean) => {
    avantDictee.current ??= input.trim()
    setInput(`${avantDictee.current} ${texte}`.trim())
    if (fini) { avantDictee.current = null; zone.current?.focus() }
  }

  const avis = async (m: Msg, valeur: 1 | -1) => {
    if (!m.id) return
    const nouvelle = m.feedback === valeur ? null : valeur
    setMessages((all) => all.map((x) => (x === m ? { ...x, feedback: nouvelle } : x)))
    await apiFetch(`/assistant/messages/${m.id}/feedback`, { method: 'POST', body: JSON.stringify({ valeur: nouvelle }) }).catch(() => {})
    if (nouvelle === -1) toast(tr('شكراً. سنراجع هذه الإجابة لتحسين المساعد.'), 'info')
  }
  const copier = async (texte: string) => { await navigator.clipboard?.writeText(texte).catch(() => {}); toast(tr('نُسخت الإجابة.'), 'success') }

  const convsVisibles = useMemo(() => convs.filter((c) => !masques.has(c.id)), [convs, masques])
  const groupes = useMemo(() => {
    const g = new Map<string, Conv[]>()
    for (const c of convsVisibles.slice(0, nbVisibles)) { const k = groupe(c.updatedAt); g.set(k, [...(g.get(k) ?? []), c]) }
    return Array.from(g.entries())
  }, [convsVisibles, nbVisibles])

  const historique = (dansTiroir: boolean) => (
    <section className={dansTiroir ? undefined : 'as-hist'} aria-label={tr('المحادثات السابقة')} style={{ flex: dansTiroir ? '1 1 auto' : '0 0 280px', height: '100%', overscrollBehavior: 'contain', borderInlineEnd: '1px solid #E4E0D6', background: '#FAF8F4', padding: '24px 16px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto' }}>
      <button className="mp-action" type="button" onClick={nouvelleConv} style={{ ...BTN, justifyContent: 'center', gap: 8, fontSize: 15, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, minHeight: 46 }}><Plus size={18} aria-hidden />{tr('سؤال جديد')}</button>
      {convs.length === 0 && <span style={{ fontSize: 13, color: '#5E6B67', padding: '8px' }}>{tr('لا محادثات بعد.')}</span>}
      {groupes.map(([titre, liste]) => (
        <div key={titre} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: IA.fg, padding: '8px 8px 0' }}>{titre}</span>
          {liste.map((c) => (
            <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 4, borderRadius: 12, ...(c.id === activeId ? { background: '#FFFFFF', border: '1px solid #C9BBE3', boxShadow: `inset 3px 0 0 ${IA.fg}` } : { border: '1px solid transparent' }) }}>
              <MessageSquare size={16} color={c.id === activeId ? IA.fg : '#8C877C'} style={{ flex: 'none', marginInlineStart: 10 }} aria-hidden />
              <button type="button" className="conv" aria-current={c.id === activeId ? 'true' : undefined} onClick={() => ouvrirConv(c.id, c)} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2, padding: '10px 12px', borderRadius: 12, background: 'transparent', border: 0, textAlign: 'start', fontFamily: 'inherit', color: '#15201E', cursor: 'pointer' }}>
                <span style={{ fontSize: 14, fontWeight: c.id === activeId ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tr(c.titre)}</span>
                <span style={{ fontSize: 12, color: '#5E6B67', display: 'inline-flex', alignItems: 'center', gap: 4 }}>{c.dossier?.numeroDossier ? <><FolderOpen size={12} color="#0E5A4E" aria-hidden /><span className="num" style={{ color: '#0E5A4E', fontWeight: 600 }}>{c.dossier.numeroDossier}</span></> : tr('بدون ملف')}</span>
              </button>
              <button type="button" onClick={() => supprimerConv(c.id)} aria-label={tr('حذف المحادثة')} style={{ width: 44, height: 44, border: 0, background: 'transparent', color: '#6B665C', borderRadius: 8, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Trash2 size={15} aria-hidden /></button>
            </div>
          ))}
        </div>
      ))}
      {convsVisibles.length > nbVisibles && (
        <button type="button" onClick={() => setNbVisibles((n) => n + 15)} style={{ ...BTN, justifyContent: 'center', minHeight: 40, fontSize: 14, color: '#0E5A4E' }}>{tr('عرض المزيد')}</button>
      )}
      <div style={{ marginTop: 'auto', display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, color: '#3B4A47', lineHeight: 1.6, background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 12, padding: 12 }}>
        <Lock size={18} color={IA.fg} style={{ flex: 'none', marginTop: 2 }} aria-hidden />
        <span>{tr('محادثاتكم خاصة بكم ولا تُستعمل لتدريب أي نموذج.')}</span>
      </div>
    </section>
  )

  const suggestions = dossier ? SUGGESTIONS_DOSSIER : SUGGESTIONS

  return (
    <div ref={wrapRef} style={{ display: 'flex', alignItems: 'stretch', margin: '-28px -32px -48px', height: hauteur ?? 'calc(100vh - 76px)', overflow: 'hidden', background: '#F5F3EE' }} className="as-wrap">
      <style>{CSS + '@media (max-width: 900px){.as-wrap{margin:-12px -16px -96px !important}}'}</style>
      {histOuvert && historique(false)}
      {listOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50 }} role="dialog" aria-modal="true" aria-label={tr('المحادثات السابقة')}>
          <div onClick={() => setListOpen(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(21,32,30,.45)' }} />
          <div style={{ position: 'absolute', top: 0, insetInlineStart: 0, height: '100%', width: 290, maxWidth: '85vw', display: 'flex' }}>{historique(true)}</div>
        </div>
      )}

      <section aria-label={tr('المحادثة')} style={{ flex: '1 1 0', minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '20px 32px', borderBottom: '1px solid #E4E0D6', background: '#F5F3EE' }} className="as-pad">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" className="as-hist-btn" onClick={() => setListOpen(true)} aria-label={tr('المحادثات السابقة')} style={ROND}><Menu size={18} aria-hidden /></button>
            <button type="button" className="as-hist-bureau" onClick={basculerHist} aria-expanded={histOuvert} aria-label={histOuvert ? tr('إخفاء المحادثات السابقة') : tr('المحادثات السابقة')} title={histOuvert ? tr('إخفاء المحادثات السابقة') : tr('المحادثات السابقة')} style={ROND}><Menu size={18} aria-hidden /></button>
            <IconeRonde Icon={Sparkles} ton="violet" taille={42} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>{tr('المساعد القانوني')}</h1>
              <span className="as-desc" style={{ fontSize: 14, color: '#3B4A47' }}>{tr('يجيب من النصوص المغربية، ويحضّر لكم الفواتير والتذكيرات والمواعيد.')}</span>
            </div>
          </div>
          {!dossier && !activeId && (mesDossiers?.length ?? 0) > 0 && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
              <FolderOpen size={16} color="#0E5A4E" aria-hidden />
              <span className="sr-only">{tr('ربط السؤال بملف')}</span>
              <select value="" onChange={(e) => { const d = mesDossiers!.find((x) => x.id === e.target.value); if (d) setDossier({ id: d.id, numeroDossier: d.numeroDossier }) }}
                style={{ fontFamily: 'inherit', fontSize: 14, minHeight: 44, borderRadius: 999, border: '1px solid #9FC9BE', background: '#F3F9F7', color: '#0B4A40', padding: '0 12px', maxWidth: 280 }}>
                <option value="">{tr('سؤال عام (بدون ملف)')}</option>
                {mesDossiers!.map((d) => <option key={d.id} value={d.id}>{libelleDossier(d)}</option>)}
              </select>
            </label>
          )}
          {dossier && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#E3F0EC', border: '1px solid #9FC9BE', color: '#0B4A40', fontWeight: 600, borderRadius: 999, padding: '0 6px 0 14px', minHeight: 40, fontSize: 14 }}>
              <FolderOpen size={16} color="#0E5A4E" style={{ marginInlineStart: 8 }} aria-hidden />{tr('السياق: ملف')}{' '}<span className="num">{dossier.numeroDossier}</span>
              {!activeId && <button type="button" onClick={() => setDossier(null)} aria-label={tr('إزالة سياق الملف')} style={{ width: 32, height: 32, borderRadius: '50%', border: 0, background: '#F1EFEA', color: '#3B4A47', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><X size={14} aria-hidden /></button>}
            </span>
          )}
        </header>

        <div ref={scrollRef} style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: '28px 32px' }} className="as-pad">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22, maxWidth: 860, margin: '0 auto' }}>
            {messages.length === 0 && (
              <div style={{ margin: '32px auto 0', textAlign: 'center', maxWidth: 680, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 64, height: 64, borderRadius: 20, background: 'linear-gradient(135deg, #EFEAF6, #E3F0EC)', color: IA.fg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 12px 28px -18px rgba(91,63,140,.6)' }}><Sparkles size={30} aria-hidden /></span>
                <strong style={{ fontSize: 22, fontWeight: 600 }}>{tr('كيف يمكنني مساعدتكم اليوم؟')}</strong>
                <span style={{ fontSize: 15, color: '#3B4A47', lineHeight: 1.8, maxWidth: 480 }}>{tr('اسألوا عن نص أو أجل أو ملف، أو اطلبوا عملاً: فاتورة، تذكير، موعد، إعداد. يحضّره المساعد وأنتم توافقون.')}</span>
                {offre.ia && !offre.iaPremium && <LienVerrou offre="PREMIUM">{tr('أذكى نموذج، يفكّر قبل الجواب')}</LienVerrou>}
                {!streaming && (
                  <div className="as-sug">
                    {[...(dossier ? [] : SUGGESTIONS_AGENT), ...suggestions].map(([q, Icon, ton]) => <button key={q} type="button" onClick={() => (q === tr('أنشئ مذكرة أتعاب لموكل') ? (setInput(`${q} `), zone.current?.focus()) : envoyer(q))}><IconeRonde Icon={Icon} ton={ton} taille={36} />{q}</button>)}
                  </div>
                )}
              </div>
            )}
            {messages.map((m, i) => m.role === 'user' ? (
              <div key={i} dir="auto" style={{ alignSelf: 'flex-start', maxWidth: '78%', background: '#0E5A4E', color: '#FFFFFF', borderStartStartRadius: 18, borderStartEndRadius: 18, borderEndStartRadius: 18, borderEndEndRadius: 4, padding: '14px 18px', fontSize: 16, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{m.contenu}</div>
            ) : (
              <article key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <span style={{ flex: 'none', width: 36, height: 36, borderRadius: 12, background: IA.bg, color: IA.fg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Sparkles size={18} aria-hidden /></span>
                <div dir={m.contenu ? 'auto' : undefined} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14, fontSize: 16, lineHeight: 1.85 }}>
                  {m.contenu ? <Markdown texte={m.contenu} /> : streaming && i === messages.length - 1 ? (
                    <span role="status" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#5E6B67' }}><Indicateur taille={16} />{etape ? ETAPES[etape] ?? tr('لحظة…') : tr('لحظة…')}</span>
                  ) : null}
                  {m.sources && m.sources.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {m.sources.map((s, k) => (
                        <a key={k} href={s.url ?? undefined} target={s.url ? '_blank' : undefined} rel="noopener noreferrer" style={{ display: 'flex', gap: 12, alignItems: 'center', background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 12, padding: '10px 14px', color: '#15201E', minHeight: 44, boxSizing: 'border-box', textDecoration: 'none' }}>
                          <span className="num" style={{ flex: 'none', width: 26, height: 26, borderRadius: 8, background: IA.bg, color: IA.fg, fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{k + 1}</span>
                          <BookOpen size={16} color="#0E5A4E" style={{ flex: 'none' }} aria-hidden />
                          <span style={{ flex: 1, fontSize: 14 }}><strong style={{ fontWeight: 600 }}>{s.titre ?? tr('نص قانوني')}</strong>{s.article ? <>{' '}{tr('· الفصل')}{' '}<span className="num">{s.article}</span></> : ''}</span>
                          {s.url && <span style={{ fontSize: 13, color: '#0E5A4E', fontWeight: 600 }}>{tr('فتح النص')}</span>}
                        </a>
                      ))}
                    </div>
                  )}
                  {m.actions?.map((a) => <CarteAction key={a.id} action={a} onChange={majAction} />)}
                  {/* Pas de réponse (service indisponible) : ni mention « إجابة استرشادية » ni actions, seulement réessayer */}
                  {m.erreur && !streaming && messages[i - 1]?.role === 'user' && (
                    <button type="button" onClick={() => envoyer(messages[i - 1].contenu)} style={{ ...BTN, alignSelf: 'flex-start' }}>{tr('إعادة المحاولة')}</button>
                  )}
                  {m.contenu && !m.erreur && !(streaming && i === messages.length - 1) && <>
                    {!m.actions?.length && <span style={{ fontSize: 13, color: '#5E6B67', lineHeight: 1.6 }}>{tr('إجابة استرشادية مبنية على النصوص المذكورة. تحققوا من الصيغة الرسمية المحيَّنة.')}</span>}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      {!m.actions?.length && <Link href={dossier ? `/documents?dossier=${dossier.id}` : '/documents'} style={{ ...BTN, background: IA.fg, color: '#FFFFFF', border: 0 }}><FileText size={16} aria-hidden />{tr('تحرير وثيقة')}</Link>}
                      <Ecouter texte={m.contenu} style={BTN} />
                      <button type="button" onClick={() => copier(m.contenu)} style={BTN}><Copy size={16} aria-hidden />{tr('نسخ')}</button>
                      <span style={{ flex: 1 }} />
                      <button type="button" aria-label={tr('إجابة مفيدة')} aria-pressed={m.feedback === 1} disabled={!m.id} onClick={() => avis(m, 1)} style={{ ...ROND, ...(m.feedback === 1 ? { background: '#E3F0EC', color: '#0B4A40', border: '1px solid #0E5A4E' } : {}) }}><ThumbsUp size={18} aria-hidden /></button>
                      <button type="button" aria-label={tr('إجابة غير دقيقة')} aria-pressed={m.feedback === -1} disabled={!m.id} onClick={() => avis(m, -1)} style={{ ...ROND, ...(m.feedback === -1 ? { background: '#FBEAE7', color: '#9B2C20', border: '1px solid #C0392B' } : {}) }}><ThumbsDown size={18} aria-hidden /></button>
                    </div>
                  </>}
                </div>
              </article>
            ))}
          </div>
        </div>

        <div style={{ position: 'sticky', bottom: 0, padding: '16px 32px 24px', background: 'linear-gradient(to top, #F5F3EE 70%, rgba(245,243,238,0))' }} className="as-pad">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 860, margin: '0 auto' }}>
            {/* Suggestions : cartes dans l'écran d'accueil, elles disparaissent dès la première question (T-08) */}
            {noteMicro && <span role="status" style={{ fontSize: 13, color: '#5B3F8C', lineHeight: 1.6 }}>{noteMicro}</span>}
            <form onSubmit={(e) => { e.preventDefault(); envoyer() }} style={{ display: 'flex', alignItems: 'flex-end', gap: 10, background: '#FFFFFF', border: '1px solid #8C877C', borderRadius: 20, padding: 8, boxShadow: '0 1px 0 rgba(8,59,52,.04), 0 14px 30px -18px rgba(8,59,52,.28)' }}>
              <label style={{ flex: 1, minWidth: 0, display: 'flex' }}>
                <span className="sr-only-ar">{tr('سؤالكم')}</span>
                <textarea ref={zone} rows={2} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyer() } }}
                  placeholder={tr('اسألوا، أو اطلبوا: حضّر فاتورة، ذكّر موكلاً…')} style={{ flex: 1, minWidth: 0, border: 0, outline: 0, resize: 'none', background: 'transparent', fontSize: 16, lineHeight: 1.6, padding: '10px 8px', color: '#15201E', boxShadow: 'none' }} />
              </label>
              <Micro onTexte={dicter} occupe={streaming} onEcoute={setNoteMicro} />
              <button type="submit" className="mp-action" aria-label={tr('إرسال')} disabled={streaming || !input.trim()} aria-busy={streaming} style={{ flex: 'none', width: 44, height: 44, borderRadius: '50%', border: 0, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: streaming || !input.trim() ? 'default' : 'pointer' }}>
                {streaming ? <Indicateur taille={20} courant /> : <ArrowUp size={20} aria-hidden />}
              </button>
            </form>
          </div>
        </div>
      </section>
      <style>{`@keyframes as-spin { from { transform: rotate(0) } to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
