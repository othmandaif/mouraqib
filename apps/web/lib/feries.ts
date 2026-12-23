// Jours fériés marocains côté écran : mêmes données que le calcul des délais (apps/api/src/utils/feries.json, copie identique
// vérifiée par un test). « prevu » = fête religieuse pas encore annoncée (± 1 jour).
import feries from './feries.json'

export interface JourFerie { fr: string; ar: string; prevu: boolean }

const RELIGIEUX = new Map((feries.religieux as { date: string; fr: string; ar: string; prevu?: boolean }[]).map((f) => [f.date, f]))
const FIXES = new Map((feries.fixes as { mmjj: string; fr: string; ar: string; depuis?: number }[]).map((f) => [f.mmjj, f]))

const p2 = (n: number) => String(n).padStart(2, '0')
const decaler = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

export function jourFerie(d: string | Date): JourFerie | null {
  const x = new Date(d)
  const mmjj = `${p2(x.getMonth() + 1)}-${p2(x.getDate())}`
  const r = RELIGIEUX.get(`${x.getFullYear()}-${mmjj}`)
  if (r) return { fr: r.fr, ar: r.ar, prevu: !!r.prevu }
  const f = FIXES.get(mmjj)
  return f && (!f.depuis || x.getFullYear() >= f.depuis) ? { fr: f.fr, ar: f.ar, prevu: false } : null
}

export const estWeekend = (d: string | Date) => { const j = new Date(d).getDay(); return j === 0 || j === 6 }
export const estChome = (d: string | Date) => estWeekend(d) || !!jourFerie(d)

/** Dernier jour utile pour déposer : recule avant le week-end, les fériés et (± 1 jour) les fêtes pas encore annoncées. */
export function jourDepot(limite: string | Date): Date {
  let x = new Date(limite)
  const incertain = (d: Date) => [-1, 0, 1].some((n) => jourFerie(decaler(d, n))?.prevu)
  for (let i = 0; i < 15 && (estChome(x) || incertain(x)); i++) { x = new Date(x); x.setDate(x.getDate() - 1) }
  return x
}
