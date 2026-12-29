// Réglages de confort gardés sur cet appareil : taille du texte, animations réduites, accueil simple ou complet, visite déjà faite.
import { useSyncExternalStore } from 'react'

export type Reglage = 'malafipro_grand_texte' | 'malafipro_calme' | 'malafipro_accueil_complet' | 'malafipro_visite_faite' | 'malafipro_premiers_pas_masques'
const EVENEMENT = 'mp:confort'

export const lireReglage = (cle: Reglage) => { try { return localStorage.getItem(cle) === '1' } catch { return false } }
export function ecrireReglage(cle: Reglage, v: boolean) {
  try { if (v) localStorage.setItem(cle, '1'); else localStorage.removeItem(cle) } catch { /* navigation privée */ }
  window.dispatchEvent(new Event(EVENEMENT))
}
const abonner = (f: () => void) => {
  window.addEventListener(EVENEMENT, f); window.addEventListener('storage', f)
  return () => { window.removeEventListener(EVENEMENT, f); window.removeEventListener('storage', f) }
}
export const useReglage = (cle: Reglage) => useSyncExternalStore(abonner, () => lireReglage(cle), () => false)
