'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { apiGet, lireCache } from '@/lib/api'

/** Partie d'un chemin d'API avant les filtres (« /alertes?vue=x » → « /alertes ») */
const base = (p: string) => p.split('?')[0]

/**
 * Lecture d'un endpoint GET.
 * - Les données déjà vues s'affichent tout de suite (cache), puis sont rafraîchies.
 * - Changement de filtre sur la même liste : la liste affichée reste en place jusqu'à l'arrivée de la nouvelle
 *   (pas de squelette qui clignote, l'écran ne « se recharge » pas).
 * - Une réponse arrivée après un changement de page/filtre n'écrase pas la plus récente.
 * - Du nouveau côté serveur (événement « mp:maj », voir AppShell) : relecture silencieuse, sans squelette.
 */
export function useApi<T>(path: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(() => (path ? lireCache<T>(path) ?? null : null))
  const [loading, setLoading] = useState(() => !!path && lireCache(path) === undefined)
  const [error, setError] = useState<string | null>(null)
  const dernier = useRef(0)
  const cheminAffiche = useRef<string | null>(path && lireCache(path) !== undefined ? path : null) // chemin des données à l'écran

  const charger = useCallback((p: string): Promise<void> => {
    const n = ++dernier.current
    const enCache = lireCache<T>(p)
    const garder = enCache === undefined && cheminAffiche.current !== null && base(cheminAffiche.current) === base(p)
    if (enCache !== undefined) { setData(enCache); cheminAffiche.current = p }
    setLoading(enCache === undefined && !garder)
    setError(null)
    return apiGet<T>(p)
      .then((d) => { if (n === dernier.current) { setData(d); cheminAffiche.current = p } })
      .catch((e) => {
        if (n !== dernier.current) return
        setError(e.message)
        // Les données d'un autre filtre ne restent pas affichées comme si c'étaient celles-ci
        if (cheminAffiche.current !== p) { setData(null); cheminAffiche.current = null }
      })
      .finally(() => { if (n === dernier.current) setLoading(false) })
  }, [])

  useEffect(() => {
    if (!path) { dernier.current++; setLoading(false); return }
    charger(path)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps])

  // Promesse résolue quand les données fraîches sont affichées (une action peut l'attendre avant de rendre la main)
  const refetch = useCallback((): Promise<void> => (path ? charger(path) : Promise.resolve()), [path, charger])

  // « إعادة المحاولة » du bandeau hors ligne, ou nouveauté signalée par le serveur : toutes les lectures de la page se relancent.
  // Données déjà à l'écran : mise à jour sur place, sans squelette ni message d'erreur (la version affichée reste valable).
  useEffect(() => {
    const relire = () => { refetch() }
    const maj = () => {
      if (!path || cheminAffiche.current !== path) return
      const n = ++dernier.current
      apiGet<T>(path)
        .then((d) => { if (n === dernier.current) setData(d) })
        .catch(() => { /* la version affichée reste */ })
        .finally(() => { if (n === dernier.current) setLoading(false) })
    }
    window.addEventListener('mp:reessayer', relire)
    window.addEventListener('mp:maj', maj)
    return () => { window.removeEventListener('mp:reessayer', relire); window.removeEventListener('mp:maj', maj) }
  }, [refetch, path])

  return { data, loading, error, refetch }
}
