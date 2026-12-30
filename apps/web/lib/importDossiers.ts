// Import d'un tableau de dossiers (Excel ou CSV) : reconnaissance des colonnes, des numéros et des tribunaux.
// Aucune donnée n'est devinée en silence : une ligne douteuse est montrée à l'avocat, qui choisit.
import { cle, nomFrancais, slug, villeFrancaise } from './juridictions/noms'

export type Champ = 'numero' | 'annee' | 'code' | 'tribunal' | 'parties' | 'demandeur' | 'defendeur' | 'objet' | 'role' | 'client' | 'telephone'
export type Colonnes = Partial<Record<Champ, number>>
export interface Cour { nom: string; tribunaux: string[] | null }
export interface Choix { cour: string; tribunal?: string }
export interface Ligne {
  n: number // numéro de ligne dans le fichier
  annee: string; code: string; numero: string; tribunalLu: string
  numeroLu: string; roleLu: string // cellules telles qu'écrites, pour montrer (et demander) les corrections
  demandeur: string; defendeur: string; objet: string; role?: 'DEMANDEUR' | 'DEFENDEUR'; client: string; telephone: string
}

/** Clé de comparaison pour les deux langues : arabe sans voyelles ni hamza, français sans accents. */
const norme = (s: string) => cle(s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

// L'ordre compte : « numéro du dossier du tribunal » est un numéro, « tél. du client » un téléphone.
const ENTETES: [Champ, RegExp][] = [
  ['parties', /^(les)?parties$|nom(du|de)?(dossier|laffaire|affaire)|intitule|الاطراف|^اطراف|اسم(ال)?(ملف|قضيه)/],
  ['telephone', /tel|gsm|whatsapp|portable|هاتف|واتساب/],
  ['annee', /^(annee|سنه|السنه|عام)/],
  ['code', /^(code|رمز|الرمز)/],
  ['numero', /num|^n(o|°)?(dossier)?$|reference|^ref|^dossier$|^رقم|رقمالملف|^الملف$|^ملف$/],
  ['role', /qualite|role|صفه|الصفه/],
  ['client', /client|موكل/],
  ['demandeur', /demandeur|requerant|appelant|plaignant|مدعي$|المدعي$|مستانف$|طالب/],
  ['defendeur', /defendeur|adverse|intime|adversaire|مدعيعليه|خصم|مستانفعليه|مطلوب/],
  ['tribunal', /tribunal|juridiction|cour|محكمه/],
  ['objet', /objet|matiere|affaire|nature|موضوع|نوع/],
]

export function detecterColonnes(entetes: string[]): Colonnes {
  const c: Colonnes = {}
  entetes.forEach((e, i) => {
    const k = norme(e)
    if (!k) return
    for (const [champ, r] of ENTETES) if (c[champ] === undefined && r.test(k)) { c[champ] = i; break }
  })
  return c
}

/** Ligne des titres : la première (sur 10) qui nomme au moins le numéro et une autre colonne connue. */
export function trouverEntete(lignes: string[][]): number {
  const i = lignes.slice(0, 10).findIndex((l) => { const c = detecterColonnes(l); return c.numero !== undefined && Object.keys(c).length >= 2 })
  if (i >= 0) return i
  // Titres non reconnus : la ligne juste avant le premier dossier
  return Math.max(0, lignes.slice(0, 20).findIndex((l) => l.some((v) => numeroValide(lireNumero(v)))) - 1)
}

/** Tableau sans ligne de titres (ou titres inconnus) : le numéro, le tribunal et les parties se reconnaissent à leur contenu. */
export function devinerColonnes(lignes: string[][], c: Colonnes): Colonnes {
  const ech = lignes.filter((l) => l.some((v) => v.trim())).slice(0, 30)
  const r = { ...c }
  const pris = () => Object.values(r)
  const chercher = (champ: Champ, test: (v: string) => boolean) => {
    if (r[champ] !== undefined) return
    for (let i = 0; i < Math.max(0, ...ech.map((l) => l.length)); i++) {
      const v = ech.map((l) => (l[i] ?? '').trim()).filter(Boolean)
      if (!pris().includes(i) && v.length && v.length >= ech.length / 2 && v.filter(test).length >= v.length * 0.6) { r[champ] = i; return }
    }
  }
  chercher('numero', (v) => numeroValide(lireNumero(v)))
  chercher('tribunal', (v) => /محكم|ابتدائي|استئناف|تجاري|tribunal|cour |\b(tpi|ca|tc)\b/i.test(v))
  if (r.demandeur === undefined) chercher('parties', (v) => SEPARATEUR.test(v))
  return r
}
const SEPARATEUR = /\s+(?:ضد|c\/|contre|vs?\.?)\s+/i

/** La ligne choisie comme titres est-elle déjà un dossier ? (tableau sans titres) */
export const sansTitres = (l: string[], c: Colonnes) => Object.keys(c).length < 2 && l.some((v) => numeroValide(lireNumero(v)))

/**
 * « 2024/1201/345 », « 345/1201/2024 », « 345-1201-24 », « 2024/345/1201 », « 20241201345 » : l'année et le code (toujours
 * quatre chiffres) donnent l'ordre. Un numéro incomplet ou ambigu n'est jamais complété.
 */
export function lireNumero(brut: string, annee = '', code = ''): { annee: string; code: string; numero: string } {
  const p = brut.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/(?<=\d)[oO]+(?=\d)/g, (o) => '0'.repeat(o.length)) // « 2O24 » : lettre O tapée pour un zéro
    .split(/[^\d]+/).filter(Boolean)
  const an = (s: string) => (/^(19|20)\d{2}$/.test(s) ? s : '')
  const c4 = (s: string) => /^\d{4}$/.test(s)
  if (p.length === 3) {
    const [a, b, c] = p
    if (an(a)) return !c4(b) && c4(c) ? { annee: a, code: c, numero: b } : { annee: a, code: b, numero: c }
    if (an(c)) return !c4(b) && c4(a) ? { annee: c, code: a, numero: b } : { annee: c, code: b, numero: a }
    if (an(b) && c4(a) !== c4(c)) return c4(a) ? { annee: b, code: a, numero: c } : { annee: b, code: c, numero: a }
    if (/^\d{2}$/.test(c) && c4(b)) return { annee: `20${c}`, code: b, numero: a }
  }
  const colle = p.length === 1 && !annee && !code ? p[0].match(/^(20\d{2})([12378]\d{3})(\d{1,6})$/) : null
  if (colle) return { annee: colle[1], code: colle[2], numero: colle[3] }
  return { annee: an(annee.trim()), code: code.replace(/\D/g, ''), numero: p.length === 1 ? p[0] : '' }
}

/** Numéro réécrit (chiffre O, morceaux dans le désordre, texte autour) : à montrer à l'avocat. Un simple « numéro/code/année » n'en est pas un. */
export function numeroReecrit(l: Ligne): boolean {
  const p = l.numeroLu.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\s/g, '').split(/[/\-.\\]+/)
  return p.length > 1 || p[0].length > 8 ? ![`${l.annee}/${l.code}/${l.numero}`, `${l.numero}/${l.code}/${l.annee}`, `${l.numero}/${l.code}/${l.annee.slice(2)}`].includes(p.join('/')) : false
}

const role = (s: string): Ligne['role'] => {
  const k = norme(s)
  if (/defendeur|intime|عليه/.test(k)) return 'DEFENDEUR'
  return /demandeur|requerant|appelant|مدع|مستانف|طالب/.test(k) ? 'DEMANDEUR' : undefined
}
/** Excel retire le zéro du début : 661234567 → 0661234567. */
const telephone = (s: string) => { const c = s.replace(/[^\d+]/g, ''); return /^[5-7]\d{8}$/.test(c) ? `0${c}` : c.slice(0, 30) }

/** Espaces doubles, tatweel et caractères invisibles d'Excel : retirés. L'orthographe d'un nom n'est jamais changée. */
const propre = (s: string, max: number) => s.normalize('NFC').replace(/[\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '').replace(/\s+/g, ' ').trim().slice(0, max).trim()
/** Ligne d'exemple des anciens modèles, oubliée dans le fichier. */
const estExemple = (demandeur: string) => /^(Exemple Demandeur|مثال مدع)/.test(demandeur)

/** Corrections proposées par l'IA, par texte lu. */
export interface Corrections { numeros: Record<string, string | null>; tribunaux: Record<string, string | null>; roles: Record<string, 'DEMANDEUR' | 'DEFENDEUR' | null> }
export const SANS_CORRECTION: Corrections = { numeros: {}, tribunaux: {}, roles: {} }

export function lireLignes(lignes: string[][], entete: number, c: Colonnes, ia: Corrections = SANS_CORRECTION): Ligne[] {
  const v = (l: string[], k: Champ) => (c[k] === undefined ? '' : (l[c[k]!] ?? '').trim())
  return lignes.map((l, i) => ({ l, n: i + 1 })).slice(entete + 1).filter(({ l }) => v(l, 'numero') && !estExemple(v(l, 'demandeur'))).map(({ l, n }) => {
    const numeroLu = v(l, 'numero'), roleLu = propre(v(l, 'role'), 40)
    let num = lireNumero(numeroLu, v(l, 'annee'), v(l, 'code'))
    const corrige = ia.numeros[numeroPourIA(numeroLu)]
    if (!numeroValide(num) && corrige) num = lireNumero(corrige)
    const [p1 = '', p2 = ''] = v(l, 'parties').split(SEPARATEUR)
    const demandeur = propre(v(l, 'demandeur') || p1, 140), defendeur = propre(v(l, 'defendeur') || p2, 140), client = propre(v(l, 'client'), 200)
    // Qualité non remplie : le client porte le nom d'une seule des deux parties
    const k = norme(client), estD = !!k && k === norme(demandeur), estF = !!k && k === norme(defendeur)
    return {
      n, ...num, numeroLu, roleLu, tribunalLu: propre(v(l, 'tribunal'), 120), demandeur, defendeur, objet: propre(v(l, 'objet'), 140),
      role: role(roleLu) ?? ia.roles[roleLu] ?? (estD !== estF ? (estD ? 'DEMANDEUR' as const : 'DEFENDEUR' as const) : undefined), client, telephone: telephone(v(l, 'telephone')),
    }
  })
}
/** Cellule du numéro telle qu'envoyée à l'IA : chiffres et séparateurs seulement, aucun nom. */
export const numeroPourIA = (s: string) => s.replace(/\p{L}{3,}/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 120)

export const numeroValide = (l: Pick<Ligne, 'annee' | 'code' | 'numero'>) => /^\d{4}$/.test(l.annee) && /^\d{4}$/.test(l.code) && /^\d{1,8}$/.test(l.numero)
export const numeroComplet = (l: Pick<Ligne, 'annee' | 'code' | 'numero'>) => `${l.annee}/${l.code}/${l.numero}`

/** Tous les choix que mahakim propose pour un code. */
export const choixPossibles = (cours: Cour[]): Choix[] => cours.flatMap((c) => [{ cour: c.nom }, ...(c.tribunaux ?? []).map((t) => ({ cour: c.nom, tribunal: t }))])

/** Tribunal écrit par l'avocat (arabe ou français, souvent abrégé) → choix de mahakim. null = plusieurs possibles ou aucun. */
export function trouverTribunal(lu: string, cours: Cour[]): Choix | null {
  const k = norme(lu)
  if (!k) return null
  const tous = choixPossibles(cours).map((c) => { const nom = c.tribunal ?? c.cour; const fr = nomFrancais(nom) ?? ''; return { ...c, nom, kAr: norme(nom), kFr: norme(fr), ville: villeFrancaise(nom) ?? '' } })
  const seul = <T,>(l: T[]) => (l.length === 1 ? l[0] : null)
  const rendre = (x: (typeof tous)[number] | null): Choix | null => (x ? { cour: x.cour, ...(x.tribunal ? { tribunal: x.tribunal } : {}) } : null)

  const exact = seul(tous.filter((x) => x.kAr === k || x.kFr === k))
  if (exact) return rendre(exact)

  // Sinon : la ville, puis le degré et la section nommés dans le texte
  const mots = ` ${slug(lu).replace(/-/g, ' ')} `
  const arabe = lu.split(/\s+/).map(norme)
  const villeLue = (x: (typeof tous)[number]) => {
    if (x.ville && mots.includes(` ${slug(x.ville).replace(/-/g, ' ')} `)) return true
    const v = norme(x.nom.replace(/\s*-\s*قسم.*$/, '')).replace(/^.*?(ابتداييه|ابتدائيه|استئناف|استيناف|التجاريه|الاداريه|المدنيه|الاجتماعيه|الزجريه|القضائي|الاسره)/, '')
    return v.length > 2 && (k.endsWith(v) || k.endsWith(v.slice(1)) || arabe.includes(v.slice(1)))
  }
  let l = tous.filter(villeLue)
  // « Tribunal de commerce » avec un code civil : contradiction, l'avocat tranche
  for (const [r, n] of [[/commerce|commercial|تجاري/, /التجارية/], [/admin|اداري/, /الإدارية|الادارية/]] as const) if (r.test(k) && !l.some((x) => n.test(x.nom))) return null
  const appel = /\b(cour|appel|ca|cac|caa)\b/.test(mots) || /استئناف|استيناف/.test(k)
  const famille = /\bfamille\b/.test(mots) || /اسره/.test(k)
  const estFamille = (n: string) => /الأسرة/.test(n)
  if (appel) return rendre(seul(l.filter((x) => !x.tribunal)))
  // Une ville sans tribunal détaillé par mahakim (commerce de Casablanca) : la cour est le seul choix du portail
  const tpi = l.filter((x) => x.tribunal)
  l = tpi.length ? tpi : l
  const f = l.filter((x) => estFamille(x.nom) === famille)
  if (f.length) l = f
  // Casablanca : trois tribunaux (civil, social, pénal)
  for (const [r, n] of [[/civil|مدني/, /المدنية/], [/social|travail|اجتماعي/, /الاجتماعية/], [/penal|زجري/, /الزجرية/]] as const) if (r.test(k)) { const q = l.filter((x) => n.test(x.nom)); if (q.length) l = q }
  return rendre(seul(l))
}

/** CSV : séparateur « ; », « , » ou tabulation, guillemets et retours à la ligne dans les cellules. */
export function lireCsv(texte: string): string[][] {
  const t = texte.replace(/^\ufeff/, '')
  const premiere = t.slice(0, t.search(/[\r\n]/) < 0 ? undefined : t.search(/[\r\n]/))
  const sep = [';', '\t', ','].map((s) => [s, premiere.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0]
  const lignes: string[][] = []
  let l: string[] = [], c = '', cite = false
  for (let i = 0; i < t.length; i++) {
    const x = t[i]
    if (cite) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++ } else cite = false } else c += x }
    else if (x === '"' && !c) cite = true
    else if (x === sep) { l.push(c); c = '' }
    else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; l.push(c); lignes.push(l); l = []; c = '' }
    else c += x
  }
  if (c || l.length) { l.push(c); lignes.push(l) }
  return lignes.filter((r) => r.some((v) => v.trim()))
}

/** Fichier de l'avocat → tableau de textes. Le lecteur Excel n'est chargé qu'ici (rien de plus sur les autres pages). */
export async function lireFichier(f: File): Promise<string[][]> {
  if (/\.(csv|txt)$/i.test(f.name)) {
    const o = await f.arrayBuffer()
    let t: string
    try { t = new TextDecoder('utf-8', { fatal: true }).decode(o) } catch { t = new TextDecoder(/[\xC0-\xFF]{3}/.test(new TextDecoder('latin1').decode(o)) ? 'windows-1256' : 'windows-1252').decode(o) } // CSV d'un ancien Excel arabe ou français
    return lireCsv(t)
  }
  const { readSheet } = await import('read-excel-file/universal-single-thread')
  const lignes = await readSheet(f)
  return lignes.map((l) => l.map((c) => (c === null || c === undefined ? '' : c instanceof Date ? c.toISOString().slice(0, 10) : String(c))))
}
