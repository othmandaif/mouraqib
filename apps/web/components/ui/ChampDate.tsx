'use client'

// M-34 : saisie de date toujours au format JJ/MM/AAAA, quelle que soit la langue du navigateur
// (le champ natif affichait mm/dd/yyyy sur un navigateur réglé en anglais). Le bouton calendrier ouvre
// le sélecteur natif ; la valeur échangée reste ISO (AAAA-MM-JJ), comme avec <input type="date">.
import { useEffect, useRef, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { t as tr } from '@/lib/langue'

const versTexte = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : '')
function versIso(texte: string): string | null {
  const m = texte.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!m) return null
  const [j, mo, a] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const d = new Date(Date.UTC(a, mo - 1, j))
  if (d.getUTCFullYear() !== a || d.getUTCMonth() !== mo - 1 || d.getUTCDate() !== j) return null
  return `${a}-${String(mo).padStart(2, '0')}-${String(j).padStart(2, '0')}`
}
// Barres ajoutées pendant la frappe : 15122026 → 15/12/2026
const masquer = (v: string) => {
  const c = v.replace(/[^\d/]/g, '')
  if (c.includes('/')) return c.slice(0, 10)
  const n = c.slice(0, 8)
  return n.length > 4 ? `${n.slice(0, 2)}/${n.slice(2, 4)}/${n.slice(4)}` : n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n
}

type Props = {
  value?: string; defaultValue?: string; onChange?: (iso: string) => void; name?: string
  min?: string; max?: string; required?: boolean; className?: string; style?: React.CSSProperties; 'aria-label'?: string
}

export function ChampDate({ value, defaultValue, onChange, name, min, max, required, className, style, ...aria }: Props) {
  const [iso, setIso] = useState(value ?? defaultValue ?? '')
  const [texte, setTexte] = useState(versTexte(value ?? defaultValue ?? ''))
  const natif = useRef<HTMLInputElement>(null)
  const champ = useRef<HTMLInputElement>(null)
  useEffect(() => { if (value !== undefined && value !== iso) { setIso(value); setTexte(versTexte(value)) } }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

  const valider = (txt: string) => {
    const el = champ.current
    const i = versIso(txt)
    let msg = ''
    if (txt && !i) msg = tr('اكتبوا التاريخ بصيغة ي/ش/س، مثلاً 15/12/2026.')
    else if (i && min && i < min) msg = tr('التاريخ قبل {d}.', { d: versTexte(min) })
    else if (i && max && i > max) msg = tr('التاريخ بعد {d}.', { d: versTexte(max) })
    el?.setCustomValidity(msg)
    return msg ? null : i
  }
  const changer = (txt: string) => {
    setTexte(txt)
    const i = valider(txt)
    if (i) { setIso(i); onChange?.(i) } else if (!txt) { setIso(''); onChange?.('') }
  }

  return (
    // dir="ltr" sur l'enveloppe aussi : le champ est en LTR, donc l'icône et la marge réservée tombent du même côté
    // (avant, en page arabe, l'icône se posait à gauche sur le texte alors que la marge était à droite).
    <span dir="ltr" style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
      <input ref={champ} className={className} style={{ ...style, width: '100%', paddingInlineEnd: 48 }} dir="ltr" inputMode="numeric" autoComplete="off"
        placeholder={tr('ي/ش/س')} value={texte} required={required} aria-label={aria['aria-label']}
        onChange={(e) => changer(masquer(e.target.value))} onBlur={() => valider(texte)} />
      <button type="button" aria-label={tr('فتح التقويم')} onClick={() => { try { natif.current?.showPicker() } catch { natif.current?.focus() } }}
        style={{ position: 'absolute', insetInlineEnd: 4, top: '50%', transform: 'translateY(-50%)', width: 40, height: 40, border: 0, borderRadius: 8, background: 'transparent', color: '#3B4A47', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
        <CalendarDays size={18} aria-hidden />
      </button>
      {/* Sélecteur natif (invisible) et valeur ISO envoyée avec le formulaire */}
      <input ref={natif} type="date" name={name} value={iso} min={min} max={max} tabIndex={-1} aria-hidden
        onChange={(e) => { setIso(e.target.value); setTexte(versTexte(e.target.value)); champ.current?.setCustomValidity(''); onChange?.(e.target.value) }}
        style={{ position: 'absolute', insetInlineEnd: 0, bottom: 0, width: 1, height: 1, opacity: 0, pointerEvents: 'none', border: 0, padding: 0 }} />
    </span>
  )
}
