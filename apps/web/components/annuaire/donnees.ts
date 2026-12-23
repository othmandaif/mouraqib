// Lecture de l'annuaire par le serveur du site (l'API est jointe directement, sans passer par /api).
import type { FichePublique, FicheResume } from '@/lib/annuaire'

const API = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/v1/annuaire`
/** Une fiche retirée par l'avocat disparaît du site au plus tard après ce délai (secondes). */
const FRAICHEUR = 300

export interface Liste { total: number; page: number; pages: number; fiches: FicheResume[]; villes: { ville: string; n: number }[] }
export interface Recherche { ville?: string; specialite?: string; q?: string; page?: string }

async function lire<T>(chemin: string): Promise<T | null> {
  const r = await fetch(`${API}${chemin}`, { next: { revalidate: FRAICHEUR }, signal: AbortSignal.timeout(8000) })
  if (r.status === 404 || r.status === 400) return null
  // Autre échec : on lève l'erreur, Next garde la dernière version connue de la page
  if (!r.ok) throw new Error(`Annuaire indisponible (${r.status})`)
  return r.json() as Promise<T>
}

export function chercher(r: Recherche = {}) {
  const p = new URLSearchParams(Object.entries(r).filter((e): e is [string, string] => !!e[1]))
  return lire<Liste>(`${p.size ? `?${p}` : ''}`)
}
export const lireFiche = (slug: string) => (/^[a-z0-9-]{3,140}$/.test(slug) ? lire<FichePublique>(`/${slug}`) : Promise.resolve(null))
export const lirePlan = () => lire<{ slug: string; ville: string; updatedAt: string }[]>('/plan')
