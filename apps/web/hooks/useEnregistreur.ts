'use client'
// Enregistrement au micro : le son complet est remis à la fin. Page quittée : micro coupé, rien n'est envoyé.
import { useEffect, useRef, useState } from 'react'
import { useToast } from '@/components/Toast'
import { t as tr } from '@/lib/langue'

export const DUREE_MAX = 180 // secondes

export const microDisponible = () => typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
export const messageMicroRefuse = () => tr('اسمحوا باستعمال الميكروفون في إعدادات المتصفح ثم أعيدوا المحاولة.')

export function useEnregistreur(onSon: (son: Blob) => Promise<void>) {
  const { toast } = useToast()
  const [etat, setEtat] = useState<'repos' | 'enregistre' | 'transcrit'>('repos')
  const [sec, setSec] = useState(0)
  const enreg = useRef<MediaRecorder | null>(null)
  const annule = useRef(false)
  const traiter = useRef(onSon)
  traiter.current = onSon

  useEffect(() => {
    if (etat !== 'enregistre') return
    const h = setInterval(() => setSec((s) => s + 1), 1000)
    return () => clearInterval(h)
  }, [etat])
  useEffect(() => { if (sec >= DUREE_MAX) enreg.current?.stop() }, [sec])
  useEffect(() => { annule.current = false; return () => { annule.current = true; if (enreg.current?.state === 'recording') enreg.current.stop() } }, [])

  const demarrer = async () => {
    if (!microDisponible()) { toast(tr('هذا المتصفح لا يدعم التسجيل الصوتي.'), 'error'); return }
    let flux: MediaStream
    try { flux = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { toast(messageMicroRefuse(), 'error'); return }
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find((m) => MediaRecorder.isTypeSupported(m))
    const r = new MediaRecorder(flux, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32_000 })
    const morceaux: Blob[] = []
    r.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data) }
    r.onstop = async () => {
      flux.getTracks().forEach((p) => p.stop())
      if (annule.current) return
      setEtat('transcrit')
      await traiter.current(new Blob(morceaux, { type: r.mimeType }))
      if (!annule.current) setEtat('repos')
    }
    enreg.current = r
    setSec(0); r.start(); setEtat('enregistre')
  }
  return { etat, sec, demarrer, arreter: () => enreg.current?.stop() }
}
