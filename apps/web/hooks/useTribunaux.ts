'use client'

import { useState, useEffect, useCallback } from 'react'
import { apiFetch } from '@/lib/api'
import { TRIBUNAL_AR } from '@/lib/labels'
import { useLangue } from '@/lib/langue'
import { nomFrancais } from '@/lib/juridictions/noms'

interface TribunalInfo {
  nomAr: string
  ville: string
}

export function useTribunaux() {
  const [map, setMap] = useState<Record<string, TribunalInfo>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch<Record<string, TribunalInfo>>('/tribunaux/map')
      .then(setMap)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const { langue } = useLangue()
  const tribunalAr = useCallback(
    // Codes absents du référentiel (TPI_CASA_CIVIL…) : nom de la liste locale plutôt que le code brut.
    // Interface française : nom usuel (« Cour d’appel de Casablanca ») quand le libellé mahakim est reconnu.
    (code?: string | null) => {
      const ar = (code && (map[code]?.nomAr ?? TRIBUNAL_AR[code])) || code || '—'
      return langue === 'fr' ? nomFrancais(ar) ?? ar : ar
    },
    [map, langue],
  )

  return { tribunalAr, map, loading }
}
