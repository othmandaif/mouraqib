'use client'
// Lecture à voix haute d'une réponse, avec la voix de l'appareil (rien n'est envoyé par MalafiPro).
import { useEffect, useRef, useState } from 'react'
import { Square, Volume2 } from 'lucide-react'
import { useToast } from '@/components/Toast'
import { langueDuTexte, t as tr } from '@/lib/langue'

/** Texte lisible à voix haute : sans mise en forme ni liens. */
const enClair = (md: string) => md.replace(/```[\s\S]*?```/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, ' ').replace(/^\s*[-*>#|]+\s*/gm, '').replace(/[*_`|#]/g, '').replace(/\n{2,}/g, '. ')
/** Phrases courtes : certains navigateurs coupent une lecture au-delà de quinze secondes. */
const phrases = (s: string) => enClair(s).split(/(?<=[.!?؟؛;:\n])\s+/).flatMap((p) => p.match(/[\s\S]{1,180}(?:\s|$)|[\s\S]{1,180}/g) ?? []).map((p) => p.trim()).filter(Boolean)

export function Ecouter({ texte, style }: { texte: string; style: React.CSSProperties }) {
  const { toast } = useToast()
  const [parle, setParle] = useState(false)
  const [possible, setPossible] = useState(false)
  const actif = useRef(false)
  useEffect(() => { setPossible('speechSynthesis' in window); return () => { if (actif.current) window.speechSynthesis.cancel() } }, [])
  if (!possible) return null
  const arreter = () => { actif.current = false; setParle(false); window.speechSynthesis.cancel() }
  const lire = () => {
    const synthese = window.speechSynthesis, langue = langueDuTexte(texte), voix = synthese.getVoices()
    const choisie = voix.find((v) => v.lang.toLowerCase().startsWith(langue === 'ar' ? 'ar-ma' : 'fr-fr')) ?? voix.find((v) => v.lang.toLowerCase().startsWith(langue))
    if (voix.length && !choisie) { toast(tr('لا صوت عربي على هذا الجهاز. أضيفوه من إعدادات اللغة في الجهاز.'), 'info'); return }
    synthese.cancel(); actif.current = true; setParle(true)
    const l = phrases(texte)
    l.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p)
      u.lang = choisie?.lang ?? (langue === 'ar' ? 'ar-SA' : 'fr-FR')
      if (choisie) u.voice = choisie
      u.onerror = () => { if (actif.current) arreter() }
      if (i === l.length - 1) u.onend = () => { actif.current = false; setParle(false) }
      synthese.speak(u)
    })
  }
  return <button type="button" onClick={parle ? arreter : lire} aria-pressed={parle} style={style}>{parle ? <Square size={14} fill="currentColor" aria-hidden /> : <Volume2 size={17} aria-hidden />}{parle ? tr('إيقاف') : tr('استماع')}</button>
}
