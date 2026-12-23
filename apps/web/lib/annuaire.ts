// Annuaire public des avocats : villes, langues, adresses. Les codes sont ceux de l'API (services/annuaire/fiches.ts).
import { VILLES_FR, cle, slug } from './juridictions/noms'
import { SPECIALITES } from './inscription'

export interface FicheResume { slug: string; nomAr: string | null; nomFr: string | null; barreau: string | null; ville: string; specialites: string[]; photo: boolean; updatedAt: string }
export interface FichePublique extends FicheResume { langues: string[]; anneeSerment: number | null; adresse: string | null; telephone: string | null; email: string | null; presentation: string | null }

// Dans la liste des tribunaux mais pas des villes : anciennes juridictions de Casablanca, second nom d'une même ville
const HORS_LISTE = new Set(['بولمان بميسور', 'فجيج ببوعرفة'])
const parCode = new Map<string, { code: string; ar: string; fr: string }>()
for (const [ar, fr] of Object.entries(VILLES_FR)) {
  const code = slug(fr)
  if (!parCode.has(code) && !HORS_LISTE.has(ar) && !code.startsWith('casablanca-')) parCode.set(code, { code, ar, fr })
}
for (const [code, ar, fr] of [['figuig', 'فجيج', 'Figuig'], ['bouarfa', 'بوعرفة', 'Bouarfa'], ['missour', 'ميسور', 'Missour']]) parCode.set(code, { code, ar, fr })

export type VilleAnnuaire = { code: string; ar: string; fr: string }
export const VILLES_ANNUAIRE: VilleAnnuaire[] = [...parCode.values()].sort((a, b) => a.fr.localeCompare(b.fr, 'fr'))
export const villeParCode = (code: string) => parCode.get(code)
/** Ville écrite par la personne, en arabe ou en français, accents et hamza ignorés. */
export const villeSaisie = (texte: string) => VILLES_ANNUAIRE.find((v) => slug(v.fr) === slug(texte) || cle(v.ar) === cle(texte.trim()))

/** Langues de travail : [code, arabe, français]. */
export const LANGUES: [string, string, string][] = [
  ['ar', 'العربية', 'Arabe'], ['fr', 'الفرنسية', 'Français'], ['ber', 'الأمازيغية', 'Amazighe'], ['en', 'الإنجليزية', 'Anglais'],
  ['es', 'الإسبانية', 'Espagnol'], ['de', 'الألمانية', 'Allemand'], ['nl', 'الهولندية', 'Néerlandais'], ['it', 'الإيطالية', 'Italien'],
]
/** Domaines d'activité, en toutes lettres (l'inscription n'en garde qu'un mot). */
export const DOMAINES: Record<string, { ar: string; fr: string }> = {
  CIVIL: { ar: 'القانون المدني', fr: 'Droit civil' }, FAMILLE: { ar: 'قانون الأسرة', fr: 'Droit de la famille' },
  COMMERCIAL: { ar: 'القانون التجاري', fr: 'Droit commercial' }, PENAL: { ar: 'القانون الجنائي', fr: 'Droit pénal' },
  SOCIAL: { ar: 'قانون الشغل', fr: 'Droit du travail' }, IMMOBILIER: { ar: 'القانون العقاري', fr: 'Droit immobilier' },
  ADMINISTRATIF: { ar: 'القانون الإداري', fr: 'Droit administratif' }, AFFAIRES: { ar: 'قانون الشركات والأعمال', fr: 'Droit des affaires' },
}
export const CODES_DOMAINES = SPECIALITES.map(([c]) => c)

export const RACINE_AR = '/دليل-المحامين'
export const RACINE_FR = '/fr/annuaire-avocats'
export const cheminAnnuaire = (lang: 'ar' | 'fr') => (lang === 'fr' ? RACINE_FR : RACINE_AR)
export const cheminVille = (lang: 'ar' | 'fr', code: string) => (lang === 'fr' ? `${RACINE_FR}/ville/${code}` : `${RACINE_AR}/مدينة/${code}`)
export const cheminFiche = (lang: 'ar' | 'fr', s: string) => `${cheminAnnuaire(lang)}/${s}`
