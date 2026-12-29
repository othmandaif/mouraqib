'use client'
// Petits éléments animés partagés : chiffre qui monte, anneau de progression.
// Chaque animation se joue une fois ; « تقليل الحركة » (panneau d'aide) ou le réglage de l'appareil affiche directement l'état final.
import { useEffect, useRef, useState } from 'react'

export const sansAnimation = () =>
  typeof window === 'undefined' || document.documentElement.hasAttribute('data-calme') || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Chiffre qui monte (ou descend) jusqu'à sa valeur. Le lecteur d'écran ne lit que la valeur finale. */
export function Compteur({ v, duree = 900 }: { v: number; duree?: number }) {
  const [n, setN] = useState(() => (sansAnimation() ? v : 0))
  const affiche = useRef(n)
  useEffect(() => {
    const de = affiche.current
    if (de === v) return
    const poser = (x: number) => { affiche.current = x; setN(x) }
    if (sansAnimation() || document.hidden) { poser(v); return }
    const debut = performance.now()
    let image = 0
    const pas = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - debut) / duree))
      poser(Math.round(de + (v - de) * (1 - (1 - p) ** 3)))
      if (p < 1) image = requestAnimationFrame(pas)
    }
    image = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(image)
  }, [v, duree])
  return <><span aria-hidden>{n}</span><span className="sr-only">{v}</span></>
}

/** Anneau de progression (part de 0 à 1) avec un contenu au centre. */
export function Anneau({ part, taille = 132, epaisseur = 11, couleur, fond, children }: { part: number; taille?: number; epaisseur?: number; couleur: string; fond: string; children: React.ReactNode }) {
  const [p, setP] = useState(0)
  useEffect(() => { const i = requestAnimationFrame(() => setP(Math.min(1, Math.max(0, part)))); return () => cancelAnimationFrame(i) }, [part])
  const r = (taille - epaisseur) / 2
  const tour = 2 * Math.PI * r
  return (
    <span style={{ position: 'relative', flex: 'none', width: taille, height: taille, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={taille} height={taille} aria-hidden style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
        <circle cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke={fond} strokeWidth={epaisseur} />
        {part > 0 && <circle cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke={couleur} strokeWidth={epaisseur} strokeLinecap="round"
          strokeDasharray={tour} strokeDashoffset={tour * (1 - p)} style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1)' }} />}
      </svg>
      <span style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.2, textAlign: 'center' }}>{children}</span>
    </span>
  )
}
