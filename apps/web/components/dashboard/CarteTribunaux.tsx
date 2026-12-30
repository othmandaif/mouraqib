'use client'
// Petite carte animée : où se trouvent les dossiers en cours. Une bulle par ville (sa taille suit le nombre de dossiers) ;
// la liste dessous donne le nombre exact pour chaque tribunal.
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, MapPinned, X } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useTribunaux } from '@/hooks/useTribunaux'
import { IconeRonde } from '@/components/ui/Visuels'
import { TRIBUNAL_AR } from '@/lib/labels'
import { analyser, ville } from '@/lib/juridictions/noms'
import { CONTOUR, HAUTEUR, LARGEUR, POSITIONS, projeter } from '@/lib/juridictions/carte'
import { motDossiers, useLangue } from '@/lib/langue'

interface Ligne { tribunal: string; total: number; enDelibere: number; audiences7j: number; urgents: number }
interface Bulle { cle: string; fr: string; ar: string; total: number; urgents: number; audiences: number; ox: number; oy: number; x: number; y: number; r: number }

const VISIBLES = 5
/** Ville d'un tribunal. Les anciennes sections de Casablanca (Anfa, Aïn Sebaâ…) sont la même ville sur la carte. */
function villeDe(libelle: string): { fr: string; ar: string } | null {
  try {
    const v = ville(analyser(libelle).lieu)
    return v.fr.startsWith('Casablanca ') ? { fr: 'Casablanca', ar: 'الدار البيضاء' } : v
  } catch { return null }
}

/** Écarte les bulles qui se chevauchent (Rabat, Salé, Casablanca…) en les gardant près de leur ville. */
function ecarter(l: Bulle[]): Bulle[] {
  const b = l.map((x) => ({ ...x }))
  for (let tour = 0; tour < 160; tour++) {
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const p = b[i], q = b[j], min = p.r + q.r + 2
      let dx = q.x - p.x, dy = q.y - p.y
      let d = Math.hypot(dx, dy)
      if (d >= min) continue
      if (d < 0.01) { dx = 0.7; dy = 0.7; d = 1 }
      const pas = (min - d) / 2
      p.x -= (dx / d) * pas; p.y -= (dy / d) * pas; q.x += (dx / d) * pas; q.y += (dy / d) * pas
    }
    for (const p of b) {
      if (tour < 120) { p.x += (p.ox - p.x) * 0.04; p.y += (p.oy - p.y) * 0.04 }
      p.x = Math.min(LARGEUR - p.r - 2, Math.max(p.r + 2, p.x)); p.y = Math.min(HAUTEUR - p.r - 2, Math.max(p.r + 2, p.y))
    }
  }
  return b
}

const CSS = `
.ct-svg{display:block;width:100%;height:auto;max-height:430px;overflow:visible}
.ct-pays{fill:#EAF3F0;stroke:#2E8B6E;stroke-width:1.4;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;fill-opacity:0;animation:ct-trace 1.6s cubic-bezier(.4,0,.2,1) forwards,ct-fond .8s 1s ease-out forwards}
.ct-b{cursor:pointer;outline:none}
.ct-b .pop{transform:scale(0);transform-box:fill-box;transform-origin:center;animation:ct-pop .55s cubic-bezier(.2,1.5,.4,1) forwards;animation-delay:var(--d)}
.ct-b .rond{fill:#0E5A4E;stroke:#FFFFFF;stroke-width:2;transition:fill .15s}
.ct-b:hover .rond,.ct-b.actif .rond{fill:#083B34}
.ct-b:focus-visible .rond{stroke:#F69320;stroke-width:3}
.ct-b .onde{fill:none;stroke:#2E8B6E;stroke-width:2;opacity:0;transform-box:fill-box;transform-origin:center;animation:ct-onde 3.4s ease-out infinite;animation-delay:calc(1.8s + var(--d))}
.ct-b text{fill:#FFFFFF;font-weight:700;text-anchor:middle;dominant-baseline:central;pointer-events:none;font-variant-numeric:tabular-nums}
.ct-fil{stroke:#5E6B67;stroke-width:1;opacity:.55}
.ct-carte.choix .ct-b:not(.actif) .rond{fill:#CDE5DD}
.ct-carte.choix .ct-b:not(.actif) text{fill:#0B4A40}
.ct-carte.choix .ct-b:not(.actif) .onde{stroke:none}
.ct-info{min-height:44px;display:flex;align-items:center;gap:10px;padding:0 18px 6px;font-size:14px;color:#3B4A47}
.ct-l{list-style:none;margin:0;padding:0 0 6px}
.ct-l a{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:2px 10px;align-items:center;padding:10px 18px;color:#15201E;text-decoration:none;border-top:1px solid #F1EFEA;min-height:44px;box-sizing:border-box}
.ct-l a:hover{background:#F3F9F7}
.ct-l b{font-size:17px;font-weight:600;color:#0E5A4E}
.ct-l .nom{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:start}
.ct-l .dt{grid-column:1/-1;font-size:12.5px;color:#5E6B67;display:flex;flex-wrap:wrap;gap:2px 10px}
.ct-l .bar{grid-column:1/-1;height:4px;border-radius:2px;background:#EEF3F1;overflow:hidden}
.ct-l .bar i{display:block;height:100%;border-radius:2px;background:#2E8B6E;transform-origin:0 50%;animation:ct-bar .9s .3s cubic-bezier(.2,.8,.2,1) backwards}
html[dir=rtl] .ct-l .bar i{transform-origin:100% 50%}
@keyframes ct-trace{to{stroke-dashoffset:0}}
@keyframes ct-fond{to{fill-opacity:1}}
@keyframes ct-pop{to{transform:scale(1)}}
@keyframes ct-onde{0%{transform:scale(.9);opacity:.55}60%,100%{transform:scale(1.7);opacity:0}}
@keyframes ct-bar{from{transform:scaleX(0)}}
@media (prefers-reduced-motion:reduce){.ct-pays{animation:none;stroke-dashoffset:0;fill-opacity:1}.ct-b .pop{animation:none;transform:none}.ct-b .onde,.ct-l .bar i{animation:none}}
`

export function CarteTribunaux() {
  const { t, tx, langue } = useLangue()
  const { tribunalAr, map } = useTribunaux()
  const { data, error, refetch } = useApi<{ total: number; tribunaux: Ligne[] }>('/dashboard/carte')
  const [choix, setChoix] = useState<string | null>(null)
  const [survol, setSurvol] = useState<string | null>(null)
  const [tout, setTout] = useState(false)

  const { bulles, lieux } = useMemo(() => {
    const lieux = new Map<string, string>() // tribunal → ville
    const parVille = new Map<string, Bulle>()
    for (const l of data?.tribunaux ?? []) {
      const v = villeDe(map[l.tribunal]?.nomAr ?? TRIBUNAL_AR[l.tribunal] ?? l.tribunal)
      const pos = v && POSITIONS[v.fr]
      if (!v || !pos) continue
      lieux.set(l.tribunal, v.fr)
      const [x, y] = projeter(pos)
      const b = parVille.get(v.fr) ?? { cle: v.fr, fr: v.fr, ar: v.ar, total: 0, urgents: 0, audiences: 0, ox: x, oy: y, x, y, r: 0 }
      b.total += l.total; b.urgents += l.urgents; b.audiences += l.audiences7j
      parVille.set(v.fr, b)
    }
    const liste = [...parVille.values()].sort((a, b) => b.total - a.total)
    const max = Math.max(1, ...liste.map((b) => b.total))
    for (const b of liste) b.r = 10 + 14 * Math.sqrt(b.total / max) // surface proportionnelle, jamais trop petite pour le chiffre
    return { bulles: ecarter(liste), lieux }
  }, [data, map])

  // La carte reste visible dans tous les cas : chargement, aucun dossier, serveur qui ne répond pas
  const nom = (b: Bulle) => (langue === 'fr' ? b.fr : b.ar)
  const vue = bulles.find((b) => b.cle === (survol ?? choix))
  const tribunaux = data?.tribunaux ?? []
  const filtres = tribunaux.filter((l) => !choix || lieux.get(l.tribunal) === choix)
  const affiches = tout || choix ? filtres : filtres.slice(0, VISIBLES)
  const max = Math.max(1, ...tribunaux.map((l) => l.total))
  const nd = (n: number) => <><span className="num" style={{ fontWeight: 700 }}>{n}</span> {motDossiers(n)}</>

  return (
    <section className="tb-carte" aria-labelledby="tb-carte-t">
      <style>{CSS}</style>
      <header><h2 id="tb-carte-t"><IconeRonde Icon={MapPinned} taille={34} />{t('ملفاتكم على الخريطة')}</h2><Link href="/dossiers">{t('كل الملفات')}</Link></header>
      <div className={`ct-carte${vue ? ' choix' : ''}`} style={{ padding: '14px 18px 4px' }}>
        <svg className="ct-svg" viewBox={`0 14 ${LARGEUR} ${HAUTEUR - 28}`} role="group" aria-label={t('خريطة المغرب: عدد الملفات الجارية في كل مدينة')} direction="ltr">
          <path className="ct-pays" d={CONTOUR} pathLength={1} />
          {bulles.map((b) => Math.hypot(b.x - b.ox, b.y - b.oy) > b.r && <line key={b.cle} className="ct-fil" x1={b.ox} y1={b.oy} x2={b.x} y2={b.y} />)}
          {bulles.map((b, i) => (
            <g key={b.cle} className={`ct-b${vue?.cle === b.cle ? ' actif' : ''}`} style={{ '--d': `${1.1 + i * 0.07}s` } as React.CSSProperties} role="button" tabIndex={0} aria-pressed={choix === b.cle}
              aria-label={`${nom(b)} : ${b.total} ${motDossiers(b.total)}`}
              onClick={() => setChoix((c) => (c === b.cle ? null : b.cle))} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setChoix((c) => (c === b.cle ? null : b.cle)) } }}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSurvol(b.cle) }} onPointerLeave={() => setSurvol(null)} onFocus={() => setSurvol(b.cle)} onBlur={() => setSurvol(null)}>
              {b.audiences > 0 && <circle className="onde" cx={b.x} cy={b.y} r={b.r} />}
              <g className="pop">
                <circle cx={b.x} cy={b.y} r={Math.max(b.r, 16)} fill="transparent" />
                <circle className="rond" cx={b.x} cy={b.y} r={b.r} />
                {b.urgents > 0 && <circle cx={b.x + b.r * 0.72} cy={b.y - b.r * 0.72} r={5} fill="#F2A93B" stroke="#FFFFFF" strokeWidth={1.5} />}
                <text x={b.x} y={b.y} fontSize={b.total > 99 ? 11 : Math.min(16, Math.max(11.5, b.r * 0.8))}>{b.total}</text>
              </g>
            </g>
          ))}
        </svg>
      </div>
      <div className="ct-info" aria-live="polite">
        {vue ? <><strong style={{ color: '#0B4A40' }}>{nom(vue)}</strong><span>{nd(vue.total)}{vue.audiences > 0 && <> · {tx('{n} بجلسة خلال 7 أيام', { n: <span className="num">{vue.audiences}</span> })}</>}</span>{choix && <button type="button" onClick={() => setChoix(null)} aria-label={t('عرض كل المحاكم')} style={{ marginInlineStart: 'auto', width: 44, height: 44, border: 0, background: 'transparent', color: '#5E6B67', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><X size={17} aria-hidden /></button>}</>
          : !data ? (error
            ? <><span role="alert">{t('تعذّر تحميل عدد الملفات.')}</span><button type="button" onClick={() => void refetch()} style={{ fontFamily: 'inherit', fontSize: 14, fontWeight: 600, color: '#0E5A4E', background: '#FFFFFF', border: '1px solid #8C877C', borderRadius: 999, minHeight: 44, padding: '0 16px', marginInlineStart: 'auto', cursor: 'pointer' }}>{t('إعادة المحاولة')}</button></>
            : <span>{t('جارٍ التحميل…')}</span>)
          : !data.total ? <><span>{t('لا ملفات جارية بعد. أضيفوا ملفاً ليظهر على الخريطة.')}</span><Link href="/dossiers?ajouter=1" style={{ marginInlineStart: 'auto', fontWeight: 600, minHeight: 44, display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap' }}>{t('إضافة ملف')}</Link></>
          : <span>{nd(data.total)} {t('في طور المتابعة')} · <span className="num">{tribunaux.length}</span> {tribunaux.length > 1 ? t('محاكم') : t('محكمة')}{bulles.some((b) => b.urgents) && <> · <span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: '#F2A93B', marginInlineEnd: 5 }} />{t('أجل قريب')}</>}</span>}
      </div>
      <ul className="ct-l">
        {affiches.map((l) => (
          <li key={l.tribunal}>
            <Link href={`/dossiers?tribunal=${encodeURIComponent(l.tribunal)}`}>
              <span className="nom" title={tribunalAr(l.tribunal)}>{tribunalAr(l.tribunal)}</span><b className="num">{l.total}</b><ChevronLeft size={15} color="#8C877C" className="chev" aria-hidden />
              <span className="bar" aria-hidden><i style={{ width: `${(l.total / max) * 100}%` }} /></span>
              {(l.audiences7j > 0 || l.enDelibere > 0 || l.urgents > 0) && <span className="dt">{l.urgents > 0 && <span style={{ color: '#7A4E06', fontWeight: 600 }}>{t('أجل قريب')} <span className="num">{l.urgents}</span></span>}{l.audiences7j > 0 && <span>{t('جلسة خلال 7 أيام')} <span className="num">{l.audiences7j}</span></span>}{l.enDelibere > 0 && <span>{t('في المداولة')} <span className="num">{l.enDelibere}</span></span>}</span>}
            </Link>
          </li>
        ))}
      </ul>
      {!choix && tribunaux.length > VISIBLES && <button type="button" onClick={() => setTout((v) => !v)} aria-expanded={tout} style={{ fontFamily: 'inherit', fontSize: 14, fontWeight: 600, color: '#0E5A4E', background: 'transparent', border: 0, borderTop: '1px solid #F1EFEA', width: '100%', minHeight: 48, cursor: 'pointer' }}>{tout ? t('عرض أقل') : t('كل المحاكم ({n})', { n: tribunaux.length })}</button>}
    </section>
  )
}
