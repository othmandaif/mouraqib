'use client'
// Visite guidée d'une minute : l'écran s'assombrit, un seul élément reste éclairé, une phrase l'explique.
// Les éléments portent data-visite="…" ; un élément absent (droit retiré, écran étroit) est simplement sauté.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLangue } from '@/lib/langue'
import { ecrireReglage } from './confort'
import { feter } from './confettis'

const ETAPES = [
  { cible: 'ajout', titre: 'ابدؤوا من هنا', texte: 'اكتبوا رقم الملف والمحكمة، ونجلب مساره من محاكم.' },
  { cible: 'ia', titre: 'اطلبوا، وهو يحضّر', texte: 'اكتبوا ما تريدون بكلماتكم: ملف، فاتورة، موعد، وثيقة. لا شيء يُنفَّذ دون موافقتكم.' },
  { cible: 'dossiers', titre: 'كل ملفاتكم', texte: 'اضغطوا على ملف لتروا إجراءاته وآجاله وموكله.' },
  { cible: 'echeances', titre: 'الآجال، محسوبة لكم', texte: 'عدد الأيام المتبقية لكل أجل. رقم أحمر هنا يعني أجلاً قريباً.' },
  { cible: 'recherche', titre: 'تبحثون عن شيء؟', texte: 'اكتبوا رقم ملف أو اسم موكل: نجده أينما كنتم.' },
  { cible: 'cloche', titre: 'ما الجديد؟', texte: 'كل جديد في ملفاتكم يظهر هنا، وعلى واتساب إن فعّلتموه.' },
  { cible: 'aide', titre: 'لستم وحدكم', texte: 'هذا الزر يشرح لكم كل صفحة، ويوصلكم بشخص من فريقنا.' },
]
const visible = (cible: string) => Array.from(document.querySelectorAll<HTMLElement>(`[data-visite="${cible}"]`)).find((e) => e.getClientRects().length > 0)

export function Visite({ onFin }: { onFin: () => void }) {
  const { t } = useLangue()
  const [etapes] = useState(() => ETAPES.filter((e) => visible(e.cible)))
  const [i, setI] = useState(0)
  const [r, setR] = useState<DOMRect | null>(null)
  const carte = useRef<HTMLDivElement>(null)
  const suite = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const e = etapes[i]

  const finir = useCallback((complete: boolean) => { ecrireReglage('malafipro_visite_faite', true); if (complete) feter(); onFin() }, [onFin])

  useLayoutEffect(() => {
    if (!e) { onFin(); return }
    const placer = () => {
      const el = visible(e.cible)
      if (!el) return
      el.scrollIntoView({ block: 'nearest' })
      const b = el.getBoundingClientRect()
      setR(b)
      const c = carte.current
      if (!c) return
      const L = window.innerWidth, H = window.innerHeight, w = c.offsetWidth, h = c.offsetHeight, m = 14
      // À côté si la place existe (barre latérale), sinon dessous, sinon dessus
      const droite = L - b.right - m >= w + 12, gauche = b.left - m >= w + 12, etroit = b.width < 320
      const left = etroit && droite && b.left < L / 2 ? b.right + m : etroit && gauche && b.right > L / 2 ? b.left - m - w : b.left + b.width / 2 - w / 2
      const aCote = left === b.right + m || left === b.left - m - w
      const top = aCote ? b.top : b.bottom + m + h < H ? b.bottom + m : b.top - m - h
      setPos({ left: Math.max(12, Math.min(L - w - 12, left)), top: Math.max(12, Math.min(H - h - 12, top)) })
    }
    placer()
    window.addEventListener('resize', placer)
    window.addEventListener('scroll', placer, true)
    return () => { window.removeEventListener('resize', placer); window.removeEventListener('scroll', placer, true) }
  }, [e, onFin])
  useEffect(() => { suite.current?.focus() }, [i])
  useEffect(() => {
    const touche = (k: KeyboardEvent) => {
      if (k.key === 'Escape') finir(false)
      if (k.key === 'Tab') { // le focus reste dans la bulle
        const b = Array.from(carte.current?.querySelectorAll('button') ?? [])
        const n = b.indexOf(document.activeElement as HTMLButtonElement)
        k.preventDefault(); b[(n + (k.shiftKey ? b.length - 1 : 1)) % b.length]?.focus()
      }
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [finir])
  if (!e) return null
  const dernier = i === etapes.length - 1
  const doux = 'cubic-bezier(.2,.8,.2,1)'

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="vi-t" aria-describedby="vi-p" style={{ position: 'fixed', inset: 0, zIndex: 80 }}>
      {r && <div aria-hidden style={{ position: 'fixed', left: r.left - 6, top: r.top - 6, width: r.width + 12, height: r.height + 12, borderRadius: 16, boxShadow: '0 0 0 3px #F69320, 0 0 0 200vmax rgba(8,30,27,.66)', transition: `left .35s ${doux},top .35s ${doux},width .35s ${doux},height .35s ${doux}` }} />}
      <div ref={carte} style={{ position: 'fixed', left: pos?.left ?? 12, top: pos?.top ?? 12, visibility: pos ? 'visible' : 'hidden', width: 'min(340px, calc(100vw - 24px))', boxSizing: 'border-box', background: '#FFFFFF', borderRadius: 18, padding: 20, display: 'flex', flexDirection: 'column', gap: 10, boxShadow: '0 30px 60px -20px rgba(0,0,0,.5)', transition: `left .35s ${doux},top .35s ${doux}` }}>
        <div aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <strong id="vi-t" style={{ fontSize: 19, fontWeight: 600 }}>{t(e.titre)}</strong>
          <span id="vi-p" style={{ fontSize: 16, lineHeight: 1.7, color: '#3B4A47' }}>{t(e.texte)}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
          <span aria-hidden style={{ display: 'flex', gap: 5, marginInlineEnd: 'auto' }}>
            {etapes.map((x, n) => <i key={x.cible} style={{ width: n === i ? 20 : 8, height: 8, borderRadius: 99, background: n <= i ? '#0E5A4E' : '#CDE5DD', transition: 'width .25s' }} />)}
          </span>
          {!dernier && <button type="button" onClick={() => finir(false)} style={{ fontFamily: 'inherit', fontSize: 15, background: 'none', border: 0, color: '#5E6B67', minHeight: 44, padding: '0 10px', cursor: 'pointer' }}>{t('تخطّي')}</button>}
          <button ref={suite} type="button" className="mp-action" onClick={() => (dernier ? finir(true) : setI(i + 1))} style={{ fontFamily: 'inherit', fontSize: 15, fontWeight: 600, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, borderRadius: 999, minHeight: 44, padding: '0 22px', cursor: 'pointer' }}>{dernier ? t('فهمت، شكراً') : t('التالي')}</button>
        </div>
      </div>
    </div>
  )
}
