'use client'
// Micro de l'assistant : la question dictée s'écrit dans la zone de texte, l'avocat relit puis envoie.
// Transcription du serveur si elle est active ; sinon reconnaissance vocale du navigateur (Chrome, Edge, Safari).
import { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { messageMicroRefuse, microDisponible, useEnregistreur } from '@/hooks/useEnregistreur'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { Indicateur } from '@/components/ui/Chargement'
import { langueCourante, t as tr } from '@/lib/langue'

interface Reconnaissance {
  lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; abort(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null
}
type Constructeur = new () => Reconnaissance
const reconnaissance = (): Constructeur | undefined => {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as { SpeechRecognition?: Constructeur; webkitSpeechRecognition?: Constructeur }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

const ROND: React.CSSProperties = { flex: 'none', minWidth: 44, height: 44, borderRadius: 999, border: '1px solid #C9BBE3', background: '#EFEAF6', color: '#5B3F8C', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 600, padding: 0 }

/** `onTexte(texte, fini)` : texte partiel pendant la dictée, définitif quand `fini`. */
export function Micro({ onTexte, occupe, onEcoute }: { onTexte: (texte: string, fini: boolean) => void; occupe: boolean; onEcoute: (note: string | null) => void }) {
  const { toast } = useToast()
  const { data } = useApi<{ active: boolean }>('/notes/dictee')
  const [pret, setPret] = useState(false) // après l'affichage : le serveur ne connaît pas le navigateur
  useEffect(() => setPret(true), [])
  const e = useEnregistreur(async (son) => {
    try {
      const corps = new FormData()
      corps.append('son', son, 'question')
      onTexte((await apiFetch<{ brut: string }>('/notes/dictee?brut=1', { method: 'POST', body: corps })).brut, true)
    } catch (err) { toast(erreurAr((err as Error).message), 'error') }
  })
  const ecoute = useRef<Reconnaissance | null>(null)
  const [direct, setDirect] = useState(false)
  useEffect(() => () => ecoute.current?.abort(), [])

  if (!pret || !data) return null
  const serveur = data.active && microDisponible(), Reco = reconnaissance()
  if (!serveur && !Reco) return null

  const demarrer = () => {
    if (serveur) { void e.demarrer(); return }
    const r = new Reco!()
    r.lang = langueCourante() === 'fr' ? 'fr-FR' : 'ar-MA'
    r.interimResults = true; r.continuous = true
    let texte = ''
    r.onresult = (ev) => { texte = Array.from(ev.results, (x) => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim(); onTexte(texte, false) }
    r.onerror = (ev) => { if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') toast(messageMicroRefuse(), 'error'); else if (ev.error !== 'aborted') toast(tr('لم نسمع شيئاً. أعيدوا المحاولة.'), 'error') }
    r.onend = () => { ecoute.current = null; setDirect(false); onEcoute(null); if (texte) onTexte(texte, true) }
    ecoute.current = r
    try { r.start(); setDirect(true); onEcoute(tr('الصوت يحوّله متصفحكم إلى نص (خدمة Google أو Apple أو Microsoft). تجنّبوا ذكر أسرار الملف.')) } catch { ecoute.current = null }
  }
  const actif = direct || e.etat === 'enregistre'
  if (actif) return (
    <button type="button" onClick={() => (direct ? ecoute.current?.stop() : e.arreter())} style={{ ...ROND, background: '#C0392B', color: '#FFFFFF', border: 0, padding: '0 16px' }}>
      <Square size={13} fill="#FFFFFF" aria-hidden />{tr('إنهاء')}{!direct && <span className="num">{Math.floor(e.sec / 60)}:{String(e.sec % 60).padStart(2, '0')}</span>}
    </button>
  )
  return <button type="button" onClick={demarrer} disabled={occupe || e.etat === 'transcrit'} aria-busy={e.etat === 'transcrit'} aria-label={tr('طرح السؤال بالصوت')} title={tr('طرح السؤال بالصوت')} style={ROND}>{e.etat === 'transcrit' ? <Indicateur taille={18} courant /> : <Mic size={20} aria-hidden />}</button>
}
