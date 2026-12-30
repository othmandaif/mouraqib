'use client'

import { AuthSplit } from '@/components/auth/AuthSplit'
import { SuiviDemande } from '@/components/auth/SuiviDemande'

// Après l'inscription : état de la demande jusqu'à l'activation du compte par l'équipe.
export default function DemandePage() {
  return <AuthSplit large><SuiviDemande /></AuthSplit>
}
