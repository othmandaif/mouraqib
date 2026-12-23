'use client'

import { useAuth } from '@/hooks/useAuth'
import { useApi } from '@/hooks/useApi'
import type { AbonnementCourant } from '@/lib/abonnement'

/** Ce que l'offre du compte ouvre. Tant qu'elle n'est pas connue, rien n'est verrouillé : l'API contrôle de toute façon. */
export function useOffre() {
  const { user } = useAuth()
  const { data } = useApi<AbonnementCourant>(user && user.role !== 'ADMIN' ? '/abonnements/current' : null)
  const d = data?.droits
  return { ia: !d || d.ia !== 0, iaPremium: !d || d.iaPremium, ocrAvance: !d || d.ocrAvance }
}
