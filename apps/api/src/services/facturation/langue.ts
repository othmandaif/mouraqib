// Langue d'une facture : le document ENTIER est dans la langue choisie, jamais dans celle de l'interface.
export type Langue = 'ar' | 'fr'
export const enLangue = (v: unknown): Langue => (v === 'fr' ? 'fr' : 'ar')

const ARABE = /[\u0600-\u06ff\u0750-\u077f]/
const LATIN = /[A-Za-zÀ-ÿ]{3,}/
// Sigles et adresses qui s'écrivent en latin dans les deux langues
const NEUTRE = /\b(ICE|RIB|IBAN|SWIFT|TVA|SARL|S\.?A\.?|SA|TP|RC|IF|CIN|PDF|MalafiPro)\b|\S+@\S+|https?:\/\/\S+|www\.\S+/gi

/** Le texte contient-il des mots de l'AUTRE langue ? (facture française avec « أتعاب », facture arabe avec « Honoraires ») */
export function autreLangue(texte: string | null | undefined, langue: Langue): boolean {
  if (!texte) return false
  return langue === 'fr' ? ARABE.test(texte) : LATIN.test(texte.replace(NEUTRE, ''))
}

/** Champs d'une fiche (cabinet ou client) dans la langue demandée : la traduction saisie, sinon le champ d'origine. */
export function localiser<T extends object>(fiche: T, traductions: unknown, langue: Langue): T {
  const t = (traductions as Record<string, Record<string, unknown>> | null | undefined)?.[langue]
  if (!t) return fiche
  const pleins = Object.fromEntries(Object.entries(t).filter(([k, v]) => typeof v === 'string' && v.trim() && (fiche as Record<string, unknown>)[k] && autreLangue(String((fiche as Record<string, unknown>)[k]), langue)))
  return { ...fiche, ...pleins }
}

const COURANTS: [string, string][] = [
  ['أتعاب', 'Honoraires'], ['أتعاب المحاماة', "Honoraires d'avocat"], ['استشارة قانونية', 'Consultation juridique'],
  ['أتعاب المرحلة الابتدائية', 'Honoraires de première instance'], ['أتعاب المرحلة الاستئنافية', "Honoraires d'appel"], ['أتعاب مرحلة النقض', 'Honoraires de cassation'],
  ['صياغة عقد', "Rédaction d'un contrat"], ['تحرير مذكرة', 'Rédaction de conclusions'], ['مصاريف التنقل', 'Frais de déplacement'], ['مصاريف قضائية', 'Frais de justice'], ['الرسوم القضائية', 'Droits de justice'],
  ['تحويل بنكي', 'Virement bancaire'], ['شيك', 'Chèque'], ['تحويل بنكي / شيك', 'Virement bancaire / chèque'], ['نقداً', 'Espèces'],
  ['المغرب', 'Maroc'],
]
const VILLES: [string, string][] = [
  ['الدار البيضاء', 'Casablanca'], ['الرباط', 'Rabat'], ['سلا', 'Salé'], ['فاس', 'Fès'], ['مكناس', 'Meknès'], ['مراكش', 'Marrakech'], ['طنجة', 'Tanger'], ['تطوان', 'Tétouan'],
  ['أكادير', 'Agadir'], ['وجدة', 'Oujda'], ['القنيطرة', 'Kénitra'], ['الجديدة', 'El Jadida'], ['آسفي', 'Safi'], ['بني ملال', 'Béni Mellal'], ['خريبكة', 'Khouribga'], ['سطات', 'Settat'],
  ['الناظور', 'Nador'], ['الحسيمة', 'Al Hoceïma'], ['تازة', 'Taza'], ['المحمدية', 'Mohammédia'], ['العيون', 'Laâyoune'], ['الداخلة', 'Dakhla'], ['ورزازات', 'Ouarzazate'], ['الرشيدية', 'Errachidia'],
  ['تمارة', 'Témara'], ['برشيد', 'Berrechid'], ['الصويرة', 'Essaouira'], ['كلميم', 'Guelmim'], ['تارودانت', 'Taroudant'], ['العرائش', 'Larache'], ['بركان', 'Berkane'],
]
const nu = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').replace(/[’]/g, "'").replace(/\s+/g, ' ')
const VERS = { fr: new Map<string, string>(), ar: new Map<string, string>() }
for (const [ar, fr] of [...COURANTS, ...VILLES]) { VERS.fr.set(nu(ar), fr); VERS.ar.set(nu(fr), ar) }
for (const [ar, fr] of VILLES) { VERS.fr.set(nu(`هيئة المحامين ب${ar}`), `Barreau de ${fr}`); VERS.fr.set(nu(`هيئة ${ar}`), `Barreau de ${fr}`); VERS.ar.set(nu(`Barreau de ${fr}`), `هيئة المحامين ب${ar}`) }

/** Traduction sans IA des mentions courantes et des villes ; null si inconnue. */
export function traductionConnue(texte: string, langue: Langue): string | null {
  return VERS[langue].get(nu(texte)) ?? null
}
