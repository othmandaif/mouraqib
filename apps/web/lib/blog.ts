// Blog juridique : articles qui expliquent les lois marocaines, en arabe (racine) et en français (/fr/blog).
// Même principe que lib/guidesPublics.ts : `ar` = adresse publique en écriture arabe, `arRoute` = dossier interne latin
// (Next.js ne pré-génère pas un dossier au nom arabe) ; next.config.ts réécrit `ar` → `arRoute` et redirige `arRoute` → `ar`.
// Contenu : components/blog/articles.ar.ts et articles.fr.ts. Points de droit à faire valider : docs/BLOG_VALIDATION.md.
// `date` = première publication, `maj` = dernière modification réelle du texte (sitemap, JSON-LD).
import { encoder } from './pagesPubliques'

export type CategorieId = 'mahakim' | 'procedure' | 'famille' | 'affaires' | 'travail' | 'immobilier' | 'civil' | 'cabinet'
/** Série de décembre 2026 (suivi mahakim, procédure pratique, gestion du cabinet) : components/blog/articles2.*.ts */
export type ArticleIdSerie2 = 'numero-dossier-mahakim' | 'suivre-dossier-mahakim' | 'lire-actes-mahakim' | 'notification-jugement' | 'erreurs-calcul-delais' | 'choisir-logiciel-avocat'
export type ArticleId = ArticleIdBase | ArticleIdSerie2
export type ArticleIdBase =
  | 'cpc-58-25' | 'cheque-sans-provision' | 'divorce-chiqaq' | 'pension-alimentaire' | 'garde-enfants'
  | 'licenciement-abusif' | 'bail-habitation' | 'bail-commercial' | 'prescription-civile'

export const HUB_BLOG = { ar: '/المدونة', arRoute: '/mudawwana', fr: '/fr/blog', maj: '2026-12-21' }

export const CATEGORIES: Record<CategorieId, { ar: string; fr: string }> = {
  mahakim: { ar: 'تتبع الملفات على محاكم', fr: 'Suivi mahakim' },
  procedure: { ar: 'المسطرة والآجال', fr: 'Procédure et délais' },
  famille: { ar: 'قانون الأسرة', fr: 'Droit de la famille' },
  affaires: { ar: 'القانون التجاري', fr: 'Droit des affaires' },
  travail: { ar: 'قانون الشغل', fr: 'Droit du travail' },
  immobilier: { ar: 'الكراء والعقار', fr: 'Baux et immobilier' },
  civil: { ar: 'الالتزامات والعقود', fr: 'Obligations et contrats' },
  cabinet: { ar: 'تسيير المكتب', fr: 'Gestion du cabinet' },
}
export const ORDRE_CATEGORIES: CategorieId[] = ['mahakim', 'procedure', 'famille', 'affaires', 'travail', 'immobilier', 'civil', 'cabinet']

type Entree = { id: ArticleId; cat: CategorieId; slugAr: string; slugFr: string; date: string; maj: string }

// Ordre = ordre d'affichage (le plus récent ou le plus utile en premier)
export const ARTICLES: Entree[] = [
  { id: 'cpc-58-25', cat: 'procedure', slugAr: 'قانون-المسطرة-المدنية-الجديد-58-25', slugFr: 'nouveau-code-procedure-civile-loi-58-25', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'suivre-dossier-mahakim', cat: 'mahakim', slugAr: 'تتبع-ملف-قضائي-على-محاكم-خطوة-بخطوة', slugFr: 'suivre-dossier-mahakim-etape-par-etape', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'numero-dossier-mahakim', cat: 'mahakim', slugAr: 'رقم-الملف-في-محاكم-مكوناته-وأين-تجده', slugFr: 'numero-de-dossier-mahakim', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'lire-actes-mahakim', cat: 'mahakim', slugAr: 'معنى-الإجراءات-على-بوابة-محاكم', slugFr: 'comprendre-les-actes-mahakim', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'notification-jugement', cat: 'procedure', slugAr: 'تبليغ-الحكم-وانطلاق-آجال-الطعن', slugFr: 'notification-jugement-point-de-depart-des-delais', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'erreurs-calcul-delais', cat: 'procedure', slugAr: 'أخطاء-شائعة-في-احتساب-آجال-الطعن', slugFr: 'erreurs-frequentes-calcul-delais-recours', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'cheque-sans-provision', cat: 'affaires', slugAr: 'الشيك-بدون-رصيد-القانون-71-24', slugFr: 'cheque-sans-provision-loi-71-24', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'divorce-chiqaq', cat: 'famille', slugAr: 'الطلاق-للشقاق-في-مدونة-الأسرة', slugFr: 'divorce-pour-discorde-chiqaq-moudawana', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'pension-alimentaire', cat: 'famille', slugAr: 'النفقة-في-مدونة-الأسرة', slugFr: 'pension-alimentaire-nafaqa-maroc', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'garde-enfants', cat: 'famille', slugAr: 'الحضانة-في-مدونة-الأسرة', slugFr: 'garde-des-enfants-hadana-maroc', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'licenciement-abusif', cat: 'travail', slugAr: 'الطرد-التعسفي-في-مدونة-الشغل', slugFr: 'licenciement-abusif-code-du-travail-maroc', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'bail-habitation', cat: 'immobilier', slugAr: 'كراء-المحلات-السكنية-القانون-67-12', slugFr: 'bail-habitation-loi-67-12', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'bail-commercial', cat: 'immobilier', slugAr: 'الكراء-التجاري-القانون-49-16', slugFr: 'bail-commercial-loi-49-16', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'prescription-civile', cat: 'civil', slugAr: 'التقادم-في-قانون-الالتزامات-والعقود', slugFr: 'prescription-civile-doc-maroc', date: '2026-12-21', maj: '2026-12-21' },
  { id: 'choisir-logiciel-avocat', cat: 'cabinet', slugAr: 'كيف-تختار-برنامج-تسيير-مكتب-المحاماة', slugFr: 'choisir-logiciel-gestion-cabinet-avocat-maroc', date: '2026-12-21', maj: '2026-12-21' },
]

const parId = new Map(ARTICLES.map((a) => [a.id, a]))
export const entreeArticle = (id: ArticleId) => parId.get(id)!
export const articleParSlugFr = (slug: string) => ARTICLES.find((a) => a.slugFr === slug)

/** Adresse publique non encodée (pour next.config). */
export const adresseArticle = (a: Entree, lang: 'ar' | 'fr') => (lang === 'ar' ? `${HUB_BLOG.ar}/${a.slugAr}` : `${HUB_BLOG.fr}/${a.slugFr}`)
/** Chemin encodé (UTF-8) : liens, canonical, hreflang, sitemap, JSON-LD. */
export const cheminArticle = (id: ArticleId, lang: 'ar' | 'fr') => encoder(adresseArticle(entreeArticle(id), lang))
export const cheminBlog = (lang: 'ar' | 'fr') => encoder(HUB_BLOG[lang])
/** Ancre d'une catégorie sur l'index du blog. */
export const cheminCategorie = (c: CategorieId, lang: 'ar' | 'fr') => `${cheminBlog(lang)}#${c}`

/** Réécritures arabe → dossier interne (next.config.ts). */
export const routesArBlog = (): { ar: string; arRoute: string }[] => [
  { ar: HUB_BLOG.ar, arRoute: HUB_BLOG.arRoute },
  ...ARTICLES.map((a) => ({ ar: adresseArticle(a, 'ar'), arRoute: `${HUB_BLOG.arRoute}/${a.id}` })),
]
