// Annuaire public des juridictions marocaines (pages « تتبع ملفات … » / « Suivi de dossier : … »).
//
// Source : ./mahakim.json, copie de apps/api/src/services/juridictions/mahakim.json (listes EXACTES du portail mahakim.ma,
// collectées par apps/api/scripts/collecter-juridictions.ts). Après une nouvelle collecte, recopier le fichier ici.
// Rien n'est inventé : chaque page affiche les libellés tels que mahakim les propose, le type de liste (code) et la cour
// d'appel de rattachement. Les noms français sont des transcriptions usuelles des villes (VILLES_FR ci-dessous).
//
// Adresses : arabe /محاكم-المغرب/<slugAr> (servie par app/(site)/mahakim-almaghrib/[slug], réécriture dans next.config.ts),
// français /fr/tribunaux-maroc/<id>. L'`id` (latin) sert de paramètre interne aux deux langues.
import donnees from './mahakim.json'
import { encoder } from '../pagesPubliques'

export type Liste = 'ordinaire' | 'famille' | 'penal' | 'commerce' | 'administratif'
import { analyser, ville, noms, type TypeJur, type Qualif } from './noms'
export type { TypeJur }

/** Date réelle de la dernière modification du contenu de ces pages (lastmod du sitemap). */
export const MAJ_JURIDICTIONS = '2026-12-20'

export const HUB_JURIDICTIONS = { ar: '/محاكم-المغرب', arRoute: '/mahakim-almaghrib', fr: '/fr/tribunaux-maroc' }

/** Libellés des listes de mahakim (le code du dossier décide de la liste affichée). Codes : ceux utilisés pour la collecte. */
export const LISTES: Record<Liste, { code: string; ar: string; fr: string }> = {
  ordinaire: { code: '1201', ar: 'مدني', fr: 'civil' },
  famille: { code: '1626', ar: 'أسرة', fr: 'famille' },
  penal: { code: '2101', ar: 'زجري', fr: 'pénal' },
  commerce: { code: '8201', ar: 'تجاري', fr: 'commerce' },
  administratif: { code: '7101', ar: 'إداري', fr: 'administratif' },
}

export const TYPES: Record<TypeJur, { ar: string; fr: string; slugAr: string; id: string; un: { ar: string; fr: string } }> = {
  tpi: { ar: 'المحاكم الابتدائية', fr: 'Tribunaux de première instance', slugAr: 'المحاكم-الابتدائية', id: 'tribunaux-premiere-instance', un: { ar: 'محكمة ابتدائية', fr: 'tribunal de première instance' } },
  famille: { ar: 'أقسام قضاء الأسرة', fr: 'Sections de la famille', slugAr: 'أقسام-قضاء-الأسرة', id: 'sections-famille', un: { ar: 'قسم قضاء الأسرة', fr: 'section de la famille' } },
  centre: { ar: 'المراكز القضائية', fr: 'Centres judiciaires', slugAr: 'المراكز-القضائية', id: 'centres-judiciaires', un: { ar: 'مركز قضائي', fr: 'centre judiciaire' } },
  ca: { ar: 'محاكم الاستئناف', fr: 'Cours d’appel', slugAr: 'محاكم-الاستئناف', id: 'cours-appel', un: { ar: 'محكمة استئناف', fr: 'cour d’appel' } },
  tc: { ar: 'المحاكم التجارية', fr: 'Tribunaux de commerce', slugAr: 'المحاكم-التجارية', id: 'tribunaux-commerce', un: { ar: 'محكمة تجارية', fr: 'tribunal de commerce' } },
  cac: { ar: 'محاكم الاستئناف التجارية', fr: 'Cours d’appel de commerce', slugAr: 'محاكم-الاستئناف-التجارية', id: 'cours-appel-commerce', un: { ar: 'محكمة استئناف تجارية', fr: 'cour d’appel de commerce' } },
  ta: { ar: 'المحاكم الإدارية', fr: 'Tribunaux administratifs', slugAr: 'المحاكم-الإدارية', id: 'tribunaux-administratifs', un: { ar: 'محكمة إدارية', fr: 'tribunal administratif' } },
  caa: { ar: 'محاكم الاستئناف الإدارية', fr: 'Cours d’appel administratives', slugAr: 'محاكم-الاستئناف-الإدارية', id: 'cours-appel-administratives', un: { ar: 'محكمة استئناف إدارية', fr: 'cour d’appel administrative' } },
}
export const ORDRE_TYPES: TypeJur[] = ['tpi', 'famille', 'ca', 'tc', 'cac', 'ta', 'caa', 'centre']

export type Apparition = { liste: Liste; cour: string; libelle?: string }
export type Juridiction = {
  id: string // slug latin (adresse française + paramètre interne)
  slugAr: string // adresse arabe (non encodée)
  type: TypeJur
  qualif?: Qualif
  villeAr: string
  villeFr: string
  nomAr: string
  nomFr: string
  parent?: string // id de la cour d'appel de rattachement
  apparitions: Apparition[] // où et sous quel libellé exact la juridiction figure dans les listes de mahakim
}

function construire(): Juridiction[] {
  const parId = new Map<string, Juridiction>()
  const ajouter = (libelle: string, app: Apparition, parentLibelle?: string) => {
    const a = analyser(libelle)
    const v = ville(a.lieu)
    const n = noms(a.type, v, a.qualif)
    let j = parId.get(n.id)
    if (!j) {
      j = { id: n.id, slugAr: n.slugAr, type: a.type, qualif: a.qualif, villeAr: v.ar, villeFr: v.fr, nomAr: n.nomAr, nomFr: n.nomFr, apparitions: [] }
      parId.set(n.id, j)
    }
    if (parentLibelle && !j.parent) { const p = analyser(parentLibelle); j.parent = noms(p.type, ville(p.lieu)).id }
    if (!j.apparitions.some((x) => x.liste === app.liste && x.cour === app.cour && x.libelle === app.libelle)) j.apparitions.push(app)
  }
  for (const [liste, { cours }] of Object.entries(donnees) as [Liste, { cours: { nom: string; tribunaux: string[] | null }[] }][]) {
    for (const c of cours) {
      ajouter(c.nom, { liste, cour: c.nom })
      for (const t of c.tribunaux ?? []) ajouter(t, { liste, cour: c.nom, libelle: t }, c.nom)
    }
  }
  return [...parId.values()].sort((a, b) => a.villeFr.localeCompare(b.villeFr, 'fr') || a.id.localeCompare(b.id))
}

export const JURIDICTIONS: Juridiction[] = construire()
const PAR_ID = new Map(JURIDICTIONS.map((j) => [j.id, j]))

export const juridiction = (id: string) => PAR_ID.get(id)
export const typeParId = (id: string) => ORDRE_TYPES.find((t) => TYPES[t].id === id)
export const enfants = (id: string) => JURIDICTIONS.filter((j) => j.parent === id)
export const duType = (t: TypeJur) => JURIDICTIONS.filter((j) => j.type === t)
/** Juridictions de la même ville (autres types) : section famille d'un TPI, tribunal de commerce, etc. */
export const memeVille = (j: Juridiction) => JURIDICTIONS.filter((x) => x.villeFr === j.villeFr && x.id !== j.id)

/** Chemins encodés (liens, canonical, hreflang, sitemap, JSON-LD). */
export const cheminHubJur = (lang: 'ar' | 'fr') => encoder(HUB_JURIDICTIONS[lang])
export const cheminJur = (j: { id: string; slugAr: string }, lang: 'ar' | 'fr') =>
  lang === 'ar' ? encoder(`${HUB_JURIDICTIONS.ar}/${j.slugAr}`) : `${HUB_JURIDICTIONS.fr}/${j.id}`
export const cheminType = (t: TypeJur, lang: 'ar' | 'fr') => cheminJur({ id: TYPES[t].id, slugAr: TYPES[t].slugAr }, lang)

/** Réécritures arabes (adresse publique → dossier interne), pour next.config.ts : hub, pages de type et juridictions. */
/**
 * Cour de cassation (محكمة النقض, Rabat) : juridiction unique au sommet de l'ordre judiciaire. Elle ne figure dans AUCUNE liste
 * du service « suivi des dossiers » de mahakim (d'où son absence de mahakim.json) : page à part, sans libellé de portail.
 */
export const CASSATION = { id: 'cour-de-cassation', slugAr: 'محكمة-النقض', nomAr: 'محكمة النقض', nomFr: 'Cour de cassation', villeAr: 'الرباط', villeFr: 'Rabat' } as const

/** Page « محاكم تتبع الملفات » / « mahakim.ma suivi de dossier » : guide + assistant de recherche gratuit. */
export const PAGE_MAHAKIM = { ar: '/محاكم-تتبع-الملفات', arRoute: '/mahakim-tatabbu', fr: '/fr/mahakim-suivi-dossier', maj: '2026-12-23' }
export const cheminMahakim = (lang: 'ar' | 'fr') => encoder(PAGE_MAHAKIM[lang])

export const routesArJuridictions = (): { ar: string; arRoute: string }[] => [
  PAGE_MAHAKIM,
  HUB_JURIDICTIONS,
  { ar: `${HUB_JURIDICTIONS.ar}/${CASSATION.slugAr}`, arRoute: `${HUB_JURIDICTIONS.arRoute}/${CASSATION.id}` },
  ...ORDRE_TYPES.map((t) => ({ ar: `${HUB_JURIDICTIONS.ar}/${TYPES[t].slugAr}`, arRoute: `${HUB_JURIDICTIONS.arRoute}/${TYPES[t].id}` })),
  ...JURIDICTIONS.map((j) => ({ ar: `${HUB_JURIDICTIONS.ar}/${j.slugAr}`, arRoute: `${HUB_JURIDICTIONS.arRoute}/${j.id}` })),
]
