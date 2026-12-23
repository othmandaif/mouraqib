// Page « Lois marocaines » : les textes que l'avocat utilise chaque jour, chacun relié aux articles du blog qui
// l'expliquent et à sa source officielle. Adresse arabe réécrite vers /qawanin (même principe que lib/blog.ts).
// Numéros et dates des textes : à faire relire avec docs/BLOG_VALIDATION.md (section « Lois »).
import type { ArticleId, CategorieId } from './blog'

export const HUB_LOIS = { ar: '/القوانين-المغربية', arRoute: '/qawanin', fr: '/fr/lois-marocaines', maj: '2026-12-21' }
export const cheminLois = (lang: 'ar' | 'fr') => (lang === 'ar' ? encodeURI(HUB_LOIS.ar) : HUB_LOIS.fr)

export type LoiId = 'cpc' | 'moudawana' | 'doc' | 'commerce' | 'travail' | 'bail-habitation' | 'bail-commercial' | 'penal' | 'cpp' | 'juridictions'

type Loi = { id: LoiId; cat: CategorieId; articles: ArticleId[] }

export const LOIS: Loi[] = [
  { id: 'cpc', cat: 'procedure', articles: ['cpc-58-25', 'notification-jugement', 'erreurs-calcul-delais'] },
  { id: 'moudawana', cat: 'famille', articles: ['divorce-chiqaq', 'pension-alimentaire', 'garde-enfants'] },
  { id: 'doc', cat: 'civil', articles: ['prescription-civile'] },
  { id: 'commerce', cat: 'affaires', articles: ['cheque-sans-provision'] },
  { id: 'travail', cat: 'travail', articles: ['licenciement-abusif'] },
  { id: 'bail-habitation', cat: 'immobilier', articles: ['bail-habitation'] },
  { id: 'bail-commercial', cat: 'immobilier', articles: ['bail-commercial'] },
  { id: 'penal', cat: 'procedure', articles: [] },
  { id: 'cpp', cat: 'procedure', articles: [] },
  { id: 'juridictions', cat: 'procedure', articles: ['suivre-dossier-mahakim', 'numero-dossier-mahakim', 'lire-actes-mahakim'] },
]
