// Bandeau de connexion et titre d'onglet traduit : utiles aux écrans de l'application (espace connecté, connexion,
// inscription, activation), pas aux pages publiques. Ils étaient dans le layout racine et tiraient sur chaque page publique
// tout le dictionnaire français de lib/langue (≈ 44 Ko compressés de JavaScript, exécutés pour rien).
import { EtatConnexion } from './EtatConnexion'
import { TitreTraduit } from './TitreTraduit'

export function OutilsApp() {
  return <><EtatConnexion /><TitreTraduit /></>
}
