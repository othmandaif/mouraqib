import feries from './feries.json'

// Dates « au Maroc » : un délai court jusqu'à la FIN du dernier jour, heure de Casablanca.
// Jusqu'au 20/09/2026 : UTC+1 (UTC+0 pendant Ramadan). Depuis le 20/09/2026 03:00 : UTC+0 permanent
// (décret marocain, tzdata 2026c). Le serveur, lui, tourne en UTC.
const TZ = 'Africa/Casablanca'
const JOUR_MS = 86_400_000

/** Passage du Maroc à l'heure GMT permanente : 20/09/2026 à 03:00 heure locale (UTC+1) = 02:00 UTC. */
export const PASSAGE_GMT = Date.UTC(2026, 8, 20, 2, 0, 0)

const fmtCasa = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
const fmtUtc = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })

/**
 * Les images Node anciennes embarquent des données de fuseaux d'avant la décision (Casablanca encore à UTC+1 après
 * le 20/09/2026) : les heures d'audience et les fins de délai auraient une heure d'écart. On vérifie une fois.
 */
const icuAJour = (() => {
  const p = Object.fromEntries(fmtCasa.formatToParts(new Date(Date.UTC(2026, 9, 22, 10, 0, 0))).map((x) => [x.type, x.value]))
  return +p.hour === 10
})()

/** Fuseau à passer à Intl pour afficher l'heure marocaine d'un instant (UTC quand les données du runtime sont périmées). */
export function fuseauMaroc(d: Date = new Date()): string {
  return icuAJour || d.getTime() < PASSAGE_GMT ? TZ : 'UTC'
}

function parts(d: Date) {
  const f = icuAJour || d.getTime() < PASSAGE_GMT ? fmtCasa : fmtUtc
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]))
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second }
}

/** Décalage de Casablanca par rapport à UTC à cet instant, en ms (ex. +3 600 000). */
function decalage(d: Date): number {
  const p = parts(d)
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(d.getTime() / 1000) * 1000
}

/** Jour calendaire marocain d'un instant, sous forme de « numéro de jour » comparable. */
function numeroJour(d: Date): number {
  const p = parts(d)
  return Date.UTC(p.y, p.m - 1, p.d) / JOUR_MS
}

/** Jour calendaire marocain d'un instant, « AAAA-MM-JJ ». */
export const jourMaroc = (d: Date) => new Date(numeroJour(d) * JOUR_MS).toISOString().slice(0, 10)

/** 23:59:59 (heure du Maroc) du jour calendaire `numero`. */
function finDuJour(numero: number): Date {
  const approx = new Date(numero * JOUR_MS + (23 * 3600 + 59 * 60 + 59) * 1000)
  const premier = new Date(approx.getTime() - decalage(approx))
  return new Date(approx.getTime() - decalage(premier)) // 2e passe : juste même un jour de changement d'heure
}

/** Dernier jour d'un délai de `jours` jours partant de `depart`, à 23:59:59 heure du Maroc. */
export function finDeDelai(depart: Date, jours: number): Date {
  return finDuJour(numeroJour(depart) + jours)
}

/** Ramène un instant à 23:59:59 (heure du Maroc) de son jour calendaire. */
export function finDeJourMaroc(d: Date): Date {
  return finDuJour(numeroJour(d))
}

/** Jours calendaires restants (Maroc) : 0 = c'est aujourd'hui le dernier jour, négatif = dépassé. */
export function joursCalendaires(limite: Date, maintenant: Date = new Date()): number {
  return numeroJour(limite) - numeroJour(maintenant)
}

// Jours fériés légaux (décret 2.77.169 consolidé ; 31 octobre ajouté par le décret 2.25.1140) et fêtes religieuses.
// « prevu » : date lunaire pas encore annoncée par les Habous (± 1 jour). À mettre à jour chaque année, avec la copie
// identique du site (apps/web/lib/feries.json ; un test vérifie qu'elles sont égales).
const RELIGIEUX = new Map((feries.religieux as { date: string; fr: string; ar: string; prevu?: boolean }[]).map((f) => [f.date, f]))
const FIXES = new Map((feries.fixes as { mmjj: string; fr: string; ar: string; depuis?: number }[]).map((f) => [f.mmjj, f]))
const isoNumero = (n: number) => new Date(n * JOUR_MS).toISOString().slice(0, 10)

export interface JourFerie { fr: string; ar: string; prevu: boolean }

function ferieNumero(n: number): JourFerie | null {
  const iso = isoNumero(n)
  const r = RELIGIEUX.get(iso)
  if (r) return { fr: r.fr, ar: r.ar, prevu: !!r.prevu }
  const f = FIXES.get(iso.slice(5))
  return f && (!f.depuis || +iso.slice(0, 4) >= f.depuis) ? { fr: f.fr, ar: f.ar, prevu: false } : null
}
const weekend = (n: number) => { const j = new Date(n * JOUR_MS).getUTCDay(); return j === 0 || j === 6 }
const autourDUnePrevision = (n: number) => [n - 1, n, n + 1].some((x) => ferieNumero(x)?.prevu)

/** Jour férié marocain (null = jour ordinaire ; le week-end n'est pas un férié). */
export function jourFerie(d: Date): JourFerie | null {
  return ferieNumero(numeroJour(d))
}

export function estJourNonOuvrable(d: Date): boolean {
  const n = numeroJour(d)
  return weekend(n) || !!ferieNumero(n)
}

/**
 * Dernier jour OUVRABLE avant ou égal à la limite : dernier jour utile pour déposer, et base des rappels.
 * Prudence : autour d'une fête religieuse pas encore annoncée, la veille et le lendemain sont aussi évités.
 */
export function dernierJourOuvrable(limite: Date): Date {
  let n = numeroJour(limite)
  for (let i = 0; i < 15 && (weekend(n) || ferieNumero(n) || autourDUnePrevision(n)); i++) n--
  return finDuJour(n)
}

/**
 * Fin LÉGALE d'un délai « كامل » (ancien art. 512, art. 602 de la loi 58.25) : ni le jour de départ ni le dernier jour
 * ne comptent (J + durée + 1), report au premier jour ouvrable. Affichée pour information, jamais utilisée pour les
 * rappels. Une fête seulement prévue ne repousse pas la date.
 */
export function finLegale(depart: Date, jours: number): Date {
  let n = numeroJour(depart) + jours + 1
  for (let i = 0; i < 15; i++) {
    const f = ferieNumero(n)
    if (!weekend(n) && !(f && !f.prevu)) break
    n++
  }
  return finDuJour(n)
}

/** Instant UTC correspondant à une date et une heure lues au Maroc (ex. « 10:30 » sur mahakim). */
export function instantMaroc(an: number, mois: number, jour: number, heure: number, minute: number): Date {
  const approx = new Date(Date.UTC(an, mois - 1, jour, heure, minute))
  const premier = new Date(approx.getTime() - decalage(approx))
  return new Date(approx.getTime() - decalage(premier))
}

/** Décalage Maroc/UTC (ms) à un instant donné : 0 depuis le 20/09/2026 ; avant, +1 h la plupart de l'année et 0 pendant Ramadan. */
export function decalageMaroc(d: Date): number {
  return decalage(d)
}
