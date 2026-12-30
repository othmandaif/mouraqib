'use client'
import { useEffect, useState } from 'react'
import { KeyRound, Receipt, UserRound } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useAuth } from '@/hooks/useAuth'
import { apiFetch } from '@/lib/api'
import { TitreCarte } from '@/components/ui/Visuels'
import { useEnvoi } from '@/components/admin/commun'
import { PageCommercial } from './commun'

const VIDE = { adresse: '', ice: '', identifiantFiscal: '', rib: '' }
const CHAMPS: [keyof typeof VIDE, string, number][] = [['adresse', 'Adresse', 200], ['ice', 'ICE', 20], ['identifiantFiscal', 'Identifiant fiscal (IF)', 20], ['rib', 'RIB', 34]]

export function CompteCommercial() {
  const { user } = useAuth()
  const { data } = useApi<{ coordonnees: Partial<typeof VIDE> | null }>('/commercial/factures')
  const mdp = useEnvoi(), coord = useEnvoi()
  const [f, setF] = useState({ actuel: '', nouveau: '' })
  const [c, setC] = useState(VIDE)
  const [touche, setTouche] = useState(false)
  useEffect(() => { if (data && !touche) setC({ ...VIDE, ...data.coordonnees }) }, [data, touche])
  return (
    <PageCommercial Icon={UserRound} titre="Mon compte" sous={`${user?.prenom ?? ''} ${user?.nom ?? ''} · ${user?.email ?? ''}`}>
      <form className="ad-card" onSubmit={(e) => { e.preventDefault(); coord.envoyer(async () => { await apiFetch('/commercial/coordonnees', { method: 'PUT', body: JSON.stringify(c) }) }, 'Coordonnées enregistrées.') }}>
        <TitreCarte Icon={Receipt}>Coordonnées sur mes factures</TitreCarte>
        <div className="ad-g">{CHAMPS.map(([k, l, max]) => <label key={k} className="ad-l">{l}<input className="ad-in" maxLength={max} value={c[k]} onChange={(e) => { setTouche(true); setC({ ...c, [k]: e.target.value }) }} /></label>)}</div>
        <button type="submit" className="ad-btn p mp-action" style={{ minHeight: 46, alignSelf: 'flex-start' }} disabled={!data || coord.enCours} aria-busy={coord.enCours}>Enregistrer</button>
      </form>
      <form className="ad-card" onSubmit={(e) => { e.preventDefault(); mdp.envoyer(async () => { await apiFetch('/auth/mot-de-passe', { method: 'POST', body: JSON.stringify(f) }); setF({ actuel: '', nouveau: '' }) }, 'Mot de passe changé. Les autres sessions sont fermées.') }}>
        <TitreCarte Icon={KeyRound}>Changer le mot de passe</TitreCarte>
        <div className="ad-g">
          <label className="ad-l">Mot de passe actuel<input className="ad-in" type="password" autoComplete="current-password" required value={f.actuel} onChange={(e) => setF({ ...f, actuel: e.target.value })} /></label>
          <label className="ad-l">Nouveau mot de passe (8 caractères au moins)<input className="ad-in" type="password" autoComplete="new-password" required minLength={8} value={f.nouveau} onChange={(e) => setF({ ...f, nouveau: e.target.value })} /></label>
        </div>
        <button type="submit" className="ad-btn" style={{ minHeight: 46, alignSelf: 'flex-start' }} disabled={mdp.enCours} aria-busy={mdp.enCours}>Changer le mot de passe</button>
      </form>
    </PageCommercial>
  )
}
