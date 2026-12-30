// Noms des juridictions : ville arabe → française, analyse d'un libellé mahakim, noms complets AR/FR.
// Séparé de index.ts (qui charge mahakim.json, 42 Ko) pour servir aussi dans l'application (formulaire d'ajout de dossier)
// sans embarquer l'annuaire.
export type TypeJur = 'tpi' | 'famille' | 'centre' | 'ca' | 'tc' | 'cac' | 'ta' | 'caa'
export type Qualif = 'civil' | 'social' | 'penal'

/** Villes : nom arabe (sans la préposition ب / ل) → nom français usuel. Clés comparées sans hamza, espaces ni ta marbouta. */
export const VILLES_FR: Record<string, string> = {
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
  'أحفير': 'Ahfir', 'أزمور': 'Azemmour', 'أفورار': 'Afourar', 'أكدز': 'Agdz', 'أمزميز': 'Amizmiz', 'أوطاط الحاج': 'Outat El Haj', 'أولاد برحيل': 'Oulad Berhil',
  'أولاد فرج': 'Ouled Frej', 'أيت اورير': 'Aït Ourir', 'ابزو': 'Bzou', 'ارفود': 'Erfoud', 'اغبالة': 'Aghbala', 'البروج': 'El Borouj',
  'الحنشان': 'El Hanchane', 'الريش': 'Rich', 'الريصاني': 'Rissani', 'الشماعية': 'Chemaïa', 'القباب': 'El Kbab', 'القصيبة': 'El Ksiba',
  'ايت اعتاب': 'Aït Attab', 'بئر كندوز': 'Bir Gandouz', 'بولمان': 'Boulemane', 'تافنكولت': 'Tafingoult', 'تاكزيرت': 'Tagzirt', 'تاكلفت': 'Tagleft',
  'تالوين': 'Taliouine', 'تاهلة': 'Tahla', 'تيسة': 'Tissa', 'تيلوكيت': 'Tilougguite', 'جمعة اسحيم': 'Jemâa Shaïm', 'دار ولد زيدوح': 'Dar Ould Zidouh',
  'دمنات': 'Demnate', 'زاوية الشيخ': 'Zaouiat Cheikh', 'سبت كزولة': 'Sebt Gzoula', 'سيدي رحال': 'Sidi Rahal', 'شيشاوة': 'Chichaoua',
  'طرفاية': 'Tarfaya', 'غفساي': 'Ghafsai', 'قرية با محمد': 'Karia Ba Mohamed', 'قلعة مكونة': 'Kelâat M’Gouna', 'كلميمة': 'Goulmima',
  // Référentiel interne (base) : anciennes juridictions de Casablanca et variantes d'orthographe
  'الدار البيضاء عنفا': 'Casablanca Anfa', 'الدار البيضاء الحي المحمدي': 'Casablanca Hay Mohammadi', 'الدار البيضاء عين السبع': 'Casablanca Aïn Sebaâ',
  'الدار البيضاء بن مسيك': 'Casablanca Ben M’Sick', 'الناظور': 'Nador', 'الراشيدية': 'Errachidia', 'إفران': 'Ifrane',
  'مريرت': 'Mrirt', 'واد امليل': 'Oued Amlil', 'واويزغت': 'Ouaouizeght',
}

/** Clé de comparaison : voyelles, hamza, ta marbouta, alif maqsoura et espaces ignorés (même règle que l'API). */
export const cle = (s: string) => s.replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\s\-–—]+/g, '')
const VILLES = new Map(Object.entries(VILLES_FR).map(([ar, fr]) => [cle(ar), { ar, fr }]))

/** Ville d'un libellé : retire UNE préposition collée (ب / ل) si le reste est une ville connue (« بوجدة » → وجدة, « ببركان » → بركان). */
export function ville(lieu: string): { ar: string; fr: string; avecPrep: string } {
  const brut = lieu.trim()
  const sans = /^[بل]/.test(brut) ? brut.slice(1) : brut
  const v = VILLES.get(cle(sans)) ?? VILLES.get(cle(brut))
  if (!v) throw new Error(`Ville inconnue dans mahakim.json : « ${brut} » (ajouter à VILLES_FR)`)
  return { ar: v.ar, fr: v.fr, avecPrep: /^[بل]/.test(brut) && VILLES.get(cle(sans)) ? brut : `ب${v.ar}` }
}

/** Analyse d'un libellé mahakim (fautes de frappe du portail comprises : « الإبتدائية », « المحكمةالابتدائية », « الابتدائي »). */
export function analyser(libelle: string): { type: TypeJur; qualif?: Qualif; lieu: string } {
  const famille = /قسم\s*قضاء\s*الأسرة/.test(libelle)
  const l = libelle.replace(/\s*-\s*(?:قسم\s*قضاء\s*الأسرة|القسم\s*المتخصص\s*في\s*القضاء\s*(?:التجاري|الإداري))\s*$/, '').trim() // section d'une juridiction ordinaire
  let m: RegExpMatchArray | null
  if ((m = l.match(/^محكمة\s+ال[إا]ستئناف\s+التجارية\s+(.+)$/))) return { type: 'cac', lieu: m[1] }
  if ((m = l.match(/^محكمة\s+ال[إا]ستئناف\s+الإدارية\s+(.+)$/))) return { type: 'caa', lieu: m[1] }
  if ((m = l.match(/^محكمة\s+ال[إا]ستئناف\s+(.+)$/))) return { type: 'ca', lieu: m[1] }
  if ((m = l.match(/^المحكمة\s+التجارية\s+(.+)$/))) return { type: 'tc', lieu: m[1] }
  if ((m = l.match(/^المحكمة\s+الإدارية\s+(.+)$/))) return { type: 'ta', lieu: m[1] }
  if ((m = l.match(/^(?:محكمة|قسم\s+قضاء)\s+الأسرة\s+(.+)$/))) return { type: 'famille', lieu: m[1] }
  if ((m = l.match(/^المركز\s+القضائي\s+(.+)$/))) return { type: 'centre', lieu: m[1] }
  if ((m = l.match(/^المحكمة\s*ال[إا]بتدائي(?:ة)?\s+(?:(المدنية|الاجتماعية|الزجرية)\s+)?(.+)$/))) {
    const qualif = ({ 'المدنية': 'civil', 'الاجتماعية': 'social', 'الزجرية': 'penal' } as const)[m[1] as 'المدنية'] as Qualif | undefined
    return { type: famille ? 'famille' : 'tpi', qualif, lieu: m[2] }
  }
  throw new Error(`Libellé mahakim non reconnu : « ${libelle} »`)
}

export const QUALIF_AR: Record<Qualif, string> = { civil: 'المدنية', social: 'الاجتماعية', penal: 'الزجرية' }
export const QUALIF_FR: Record<Qualif, string> = { civil: 'civil', social: 'social', penal: 'pénal' }
export const de = (v: string) => (/^[AEIOUÉÂ]/i.test(v) ? `d’${v}` : `de ${v}`)
export const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’'()]/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function noms(type: TypeJur, v: { ar: string; fr: string; avecPrep: string }, qualif?: Qualif) {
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

/** Nom français d'un libellé mahakim (« محكمة الاستئناف بالدار البيضاء » → « Cour d’appel de Casablanca »), ou null si inconnu. */
export function nomFrancais(libelle: string): string | null {
  try {
    const a = analyser(libelle)
    const n = noms(a.type, ville(a.lieu), a.qualif).nomFr
    const section = libelle.match(/القسم\s*المتخصص\s*في\s*القضاء\s*(التجاري|الإداري)/)?.[1]
    if (section) return `${n} (section ${section === 'التجاري' ? 'commerciale' : 'administrative'})`
    return /قسم\s*قضاء\s*الأسرة/.test(libelle) && a.type !== 'famille' ? `${n} (famille)` : n
  } catch { return null }
}

/** Ville française d'un libellé mahakim (« Casablanca »), ou null. Sert au tri et à la recherche en français. */
export function villeFrancaise(libelle: string): string | null {
  try { return ville(analyser(libelle).lieu).fr } catch { return null }
}
