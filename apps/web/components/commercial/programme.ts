// Programme de formation des commerciaux : textes dans programme.json (arabe standard et français). Ajouter un module = l'ajouter au
// fichier ; ses vidéos « <code>-ar.mp4 » et « <code>-fr.mp4 » se déposent dans Administration › Commerciaux.
import programme from './programme.json'

export type LangueFormation = 'ar' | 'fr'
export type Lecon = {
  titre: string; objectif: string; lecon: string[]; mots?: { mot: string; sens: string }[]; dire?: string[]; retenir?: string[]
  quiz?: { question: string; choix: string[]; bonne: number; explication: string }[]
}
export type ModuleFormation = { code: string; niveau: number; minutes?: number } & Record<LangueFormation, Lecon>
export type Niveau = { numero: number } & Record<LangueFormation, { titre: string; resume: string }>

export const NIVEAUX = programme.niveaux as Niveau[]
/** Dans l'ordre du parcours : par niveau, puis dans l'ordre du fichier. */
export const FORMATION = NIVEAUX.flatMap((n) => (programme.modules as ModuleFormation[]).filter((m) => m.niveau === n.numero))

/** Réponse de l'API : modules terminés et vidéos en ligne ({ "mahakim-ar": version }). */
export type EtatFormation = { faits: string[]; videos: Record<string, number> }
export const srcVideo = (e: EtatFormation, nom: string) => `/api/commercial/formation/${nom}/video?v=${e.videos[nom]}`
