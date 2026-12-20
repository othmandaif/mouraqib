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
export type TypeJur = 'tpi' | 'famille' | 'centre' | 'ca' | 'tc' | 'cac' | 'ta' | 'caa'
type Qualif = 'civil' | 'social' | 'penal'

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

/** Villes : nom arabe (sans la préposition ب / ل) → nom français usuel. Clés comparées sans hamza, espaces ni ta marbouta. */
const VILLES_FR: Record<string, string> = {
  'آزرو': 'Azrou', 'آسا الزاك': 'Assa-Zag', 'آسفي': 'Safi', 'أبي الجعد': 'Boujad', 'أزيلال': 'Azilal', 'أصيلة': 'Asilah', 'أكادير': 'Agadir',
  'أولاد تايمة': 'Ouled Teima', 'ابن جرير': 'Ben Guerir', 'الجديدة': 'El Jadida', 'الحاجب': 'El Hajeb', 'الحسيمة': 'Al Hoceïma',
  'الخميسات': 'Khémisset', 'الداخلة': 'Dakhla', 'الدار البيضاء': 'Casablanca', 'الدريوش': 'Driouch', 'الرباط': 'Rabat', 'الرشيدية': 'Errachidia',
  'الرماني': 'Rommani', 'السمارة': 'Smara', 'الصويرة': 'Essaouira', 'العرائش': 'Larache', 'العيون': 'Laâyoune', 'الفقيه بن صالح': 'Fquih Ben Salah',
  'القصر الكبير': 'Ksar El Kébir', 'القنيطرة': 'Kénitra', 'المحمدية': 'Mohammedia', 'الناضور': 'Nador', 'اليوسفية': 'Youssoufia',
  'امنتانوت': 'Imintanoute', 'انزكان': 'Inezgane', 'برشيد': 'Berrechid', 'بركان': 'Berkane', 'بن أحمد': 'Ben Ahmed', 'بنسليمان': 'Benslimane',
  'بني ملال': 'Béni Mellal', 'بوجدور': 'Boujdour', 'بيوكرى': 'Biougra', 'تارجيست': 'Targuist', 'تارودانت': 'Taroudant', 'تازة': 'Taza',
  'تاوريرت': 'Taourirt', 'تاونات': 'Taounate', 'تزنيت': 'Tiznit', 'تيزنيت': 'Tiznit', 'تطوان': 'Tétouan', 'تمارة': 'Témara', 'تنغير': 'Tinghir',
  'تيفلت': 'Tiflet', 'جرادة': 'Jerada', 'جرسيف': 'Guercif', 'خريبكة': 'Khouribga', 'خنيفرة': 'Khénifra', 'زاكورة': 'Zagora', 'سطات': 'Settat',
  'سلا': 'Salé', 'سوق الأريعاء': 'Souk El Arbaa', 'سوق الأربعاء': 'Souk El Arbaa', 'سوق السبت أولاد النمة': 'Souk Sebt Oulad Nemma',
  'سيدي بنور': 'Sidi Bennour', 'سيدي سليمان': 'Sidi Slimane', 'سيدي قاسم': 'Sidi Kacem', 'سيدي افني': 'Sidi Ifni', 'شفشاون': 'Chefchaouen',
  'صفرو': 'Sefrou', 'طاطا': 'Tata', 'طانطان': 'Tan-Tan', 'طنجة': 'Tanger', 'فاس': 'Fès', 'قصبة تادلة': 'Kasba Tadla',
  'قلعة السراغنة': 'El Kelâa des Sraghna', 'كلميم': 'Guelmim', 'مراكش': 'Marrakech', 'مشرع بلقصيري': 'Mechra Bel Ksiri', 'مكناس': 'Meknès',
  'ميدلت': 'Midelt', 'واد زم': 'Oued Zem', 'وجدة': 'Oujda', 'ورزازات': 'Ouarzazate', 'وزان': 'Ouezzane', 'بولمان بميسور': 'Boulemane (Missour)',
  'فجيج ببوعرفة': 'Figuig (Bouarfa)',
  // Centres judiciaires
  'أزمور': 'Azemmour', 'أفورار': 'Afourar', 'أكدز': 'Agdz', 'أمزميز': 'Amizmiz', 'أوطاط الحاج': 'Outat El Haj', 'أولاد برحيل': 'Oulad Berhil',
  'أولاد فرج': 'Ouled Frej', 'أيت اورير': 'Aït Ourir', 'ابزو': 'Bzou', 'ارفود': 'Erfoud', 'اغبالة': 'Aghbala', 'البروج': 'El Borouj',
  'الحنشان': 'El Hanchane', 'الريش': 'Rich', 'الريصاني': 'Rissani', 'الشماعية': 'Chemaïa', 'القباب': 'El Kbab', 'القصيبة': 'El Ksiba',
  'ايت اعتاب': 'Aït Attab', 'بئر كندوز': 'Bir Gandouz', 'بولمان': 'Boulemane', 'تافنكولت': 'Tafingoult', 'تاكزيرت': 'Tagzirt', 'تاكلفت': 'Tagleft',
  'تالوين': 'Taliouine', 'تاهلة': 'Tahla', 'تيسة': 'Tissa', 'تيلوكيت': 'Tilougguite', 'جمعة اسحيم': 'Jemâa Shaïm', 'دار ولد زيدوح': 'Dar Ould Zidouh',
  'دمنات': 'Demnate', 'زاوية الشيخ': 'Zaouiat Cheikh', 'سبت كزولة': 'Sebt Gzoula', 'سيدي رحال': 'Sidi Rahal', 'شيشاوة': 'Chichaoua',
  'طرفاية': 'Tarfaya', 'غفساي': 'Ghafsai', 'قرية با محمد': 'Karia Ba Mohamed', 'قلعة مكونة': 'Kelâat M’Gouna', 'كلميمة': 'Goulmima',
  'مريرت': 'Mrirt', 'واد امليل': 'Oued Amlil', 'واويزغت': 'Ouaouizeght',
}

/** Clé de comparaison : voyelles, hamza, ta marbouta, alif maqsoura et espaces ignorés (même règle que l'API). */
const cle = (s: string) => s.replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\s\-–—]+/g, '')
const VILLES = new Map(Object.entries(VILLES_FR).map(([ar, fr]) => [cle(ar), { ar, fr }]))

/** Ville d'un libellé : retire UNE préposition collée (ب / ل) si le reste est une ville connue (« بوجدة » → وجدة, « ببركان » → بركان). */
function ville(lieu: string): { ar: string; fr: string; avecPrep: string } {
  const brut = lieu.trim()
  const sans = /^[بل]/.test(brut) ? brut.slice(1) : brut
  const v = VILLES.get(cle(sans)) ?? VILLES.get(cle(brut))
  if (!v) throw new Error(`Ville inconnue dans mahakim.json : « ${brut} » (ajouter à VILLES_FR)`)
  return { ar: v.ar, fr: v.fr, avecPrep: /^[بل]/.test(brut) && VILLES.get(cle(sans)) ? brut : `ب${v.ar}` }
}

/** Analyse d'un libellé mahakim (fautes de frappe du portail comprises : « الإبتدائية », « المحكمةالابتدائية », « الابتدائي »). */
function analyser(libelle: string): { type: TypeJur; qualif?: Qualif; lieu: string } {
  const famille = /قسم\s*قضاء\s*الأسرة/.test(libelle)
  const l = libelle.replace(/\s*-\s*قسم\s*قضاء\s*الأسرة\s*$/, '').trim()
  let m: RegExpMatchArray | null
  if ((m = l.match(/^محكمة\s+ال[إا]ستئناف\s+التجارية\s+(.+)$/))) return { type: 'cac', lieu: m[1] }
  if ((m = l.match(/^محكمة\s+ال[إا]ستئناف\s+الإدارية\s+(.+)$/))) return { type: 'caa', lieu: m[1] }
  if ((m = l.match(/^محكمة\s+ال[إا]ستئناف\s+(.+)$/))) return { type: 'ca', lieu: m[1] }
  if ((m = l.match(/^المحكمة\s+التجارية\s+(.+)$/))) return { type: 'tc', lieu: m[1] }
  if ((m = l.match(/^المحكمة\s+الإدارية\s+(.+)$/))) return { type: 'ta', lieu: m[1] }
  if ((m = l.match(/^المركز\s+القضائي\s+(.+)$/))) return { type: 'centre', lieu: m[1] }
  if ((m = l.match(/^المحكمة\s*ال[إا]بتدائي(?:ة)?\s+(?:(المدنية|الاجتماعية|الزجرية)\s+)?(.+)$/))) {
    const qualif = ({ 'المدنية': 'civil', 'الاجتماعية': 'social', 'الزجرية': 'penal' } as const)[m[1] as 'المدنية'] as Qualif | undefined
    return { type: famille ? 'famille' : 'tpi', qualif, lieu: m[2] }
  }
  throw new Error(`Libellé mahakim non reconnu : « ${libelle} »`)
}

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

const QUALIF_AR: Record<Qualif, string> = { civil: 'المدنية', social: 'الاجتماعية', penal: 'الزجرية' }
const QUALIF_FR: Record<Qualif, string> = { civil: 'civil', social: 'social', penal: 'pénal' }
const de = (v: string) => (/^[AEIOUÉÂ]/i.test(v) ? `d’${v}` : `de ${v}`)
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’'()]/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function noms(type: TypeJur, v: { ar: string; fr: string; avecPrep: string }, qualif?: Qualif) {
  const q = qualif ? ` ${QUALIF_AR[qualif]}` : ''
  const ar: Record<TypeJur, string> = {
    tpi: `المحكمة الابتدائية${q} ${v.avecPrep}`, famille: `قسم قضاء الأسرة ${v.avecPrep}`, centre: `المركز القضائي ${v.avecPrep}`,
    ca: `محكمة الاستئناف ${v.avecPrep}`, tc: `المحكمة التجارية ${v.avecPrep}`, cac: `محكمة الاستئناف التجارية ${v.avecPrep}`,
    ta: `المحكمة الإدارية ${v.avecPrep}`, caa: `محكمة الاستئناف الإدارية ${v.avecPrep}`,
  }
  const qf = qualif ? ` ${QUALIF_FR[qualif]}` : ''
  const fr: Record<TypeJur, string> = {
    tpi: `Tribunal de première instance${qf} ${de(v.fr)}`, famille: `Section de la famille du tribunal de première instance ${de(v.fr)}`,
    centre: `Centre judiciaire ${de(v.fr)}`, ca: `Cour d’appel ${de(v.fr)}`, tc: `Tribunal de commerce ${de(v.fr)}`,
    cac: `Cour d’appel de commerce ${de(v.fr)}`, ta: `Tribunal administratif ${de(v.fr)}`, caa: `Cour d’appel administrative ${de(v.fr)}`,
  }
  const prefixe: Record<TypeJur, string> = {
    tpi: 'tribunal-premiere-instance', famille: 'section-famille', centre: 'centre-judiciaire', ca: 'cour-appel', tc: 'tribunal-commerce',
    cac: 'cour-appel-commerce', ta: 'tribunal-administratif', caa: 'cour-appel-administrative',
  }
  return { nomAr: ar[type], nomFr: fr[type], id: `${prefixe[type]}${qualif ? `-${slug(QUALIF_FR[qualif])}` : ''}-${slug(v.fr)}`, slugAr: ar[type].replace(/\s+/g, '-') }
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
export const routesArJuridictions = (): { ar: string; arRoute: string }[] => [
  HUB_JURIDICTIONS,
  ...ORDRE_TYPES.map((t) => ({ ar: `${HUB_JURIDICTIONS.ar}/${TYPES[t].slugAr}`, arRoute: `${HUB_JURIDICTIONS.arRoute}/${TYPES[t].id}` })),
  ...JURIDICTIONS.map((j) => ({ ar: `${HUB_JURIDICTIONS.ar}/${j.slugAr}`, arRoute: `${HUB_JURIDICTIONS.arRoute}/${j.id}` })),
]
