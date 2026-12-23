// Import d'un tableau de dossiers (Excel ou CSV) : reconnaissance des colonnes, des numéros et des tribunaux.
// Aucune donnée n'est devinée en silence : une ligne douteuse est montrée à l'avocat, qui choisit.
import { cle, nomFrancais, slug, villeFrancaise } from './juridictions/noms'

export type Champ = 'numero' | 'annee' | 'code' | 'tribunal' | 'demandeur' | 'defendeur' | 'objet' | 'role' | 'client' | 'telephone'
export type Colonnes = Partial<Record<Champ, number>>
export interface Cour { nom: string; tribunaux: string[] | null }
export interface Choix { cour: string; tribunal?: string }
export interface Ligne {
  n: number // numéro de ligne dans le fichier
  annee: string; code: string; numero: string; tribunalLu: string
  demandeur: string; defendeur: string; objet: string; role?: 'DEMANDEUR' | 'DEFENDEUR'; client: string; telephone: string
}

/** Clé de comparaison pour les deux langues : arabe sans voyelles ni hamza, français sans accents. */
const norme = (s: string) => cle(s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

// L'ordre compte : « numéro du dossier du tribunal » est un numéro, « tél. du client » un téléphone.
const ENTETES: [Champ, RegExp][] = [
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
  return i < 0 ? 0 : i
}

/** « 2024/1201/345 », « 345/1201/2024 », « 345-1201-24 » : trois morceaux, le code au milieu. */
export function lireNumero(brut: string, annee = '', code = ''): { annee: string; code: string; numero: string } {
  const p = brut.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).split(/[^\d]+/).filter(Boolean)
  const an = (s: string) => (/^(19|20)\d{2}$/.test(s) ? s : '')
  if (p.length === 3) {
    if (an(p[0])) return { annee: p[0], code: p[1], numero: p[2] }
    if (an(p[2])) return { annee: p[2], code: p[1], numero: p[0] }
    if (/^\d{2}$/.test(p[2])) return { annee: `20${p[2]}`, code: p[1], numero: p[0] }
  }
  return { annee: an(annee.trim()), code: code.replace(/\D/g, ''), numero: p.length === 1 ? p[0] : '' }
}

const role = (s: string): Ligne['role'] => {
  const k = norme(s)
  if (/defendeur|intime|عليه/.test(k)) return 'DEFENDEUR'
  return /demandeur|requerant|appelant|مدع|مستانف|طالب/.test(k) ? 'DEMANDEUR' : undefined
}
/** Excel retire le zéro du début : 661234567 → 0661234567. */
const telephone = (s: string) => { const c = s.replace(/[^\d+]/g, ''); return /^[5-7]\d{8}$/.test(c) ? `0${c}` : c.slice(0, 30) }

export function lireLignes(lignes: string[][], entete: number, c: Colonnes): Ligne[] {
  const v = (l: string[], k: Champ) => (c[k] === undefined ? '' : (l[c[k]!] ?? '').trim())
  return lignes.map((l, i) => ({ l, n: i + 1 })).slice(entete + 1).filter(({ l }) => v(l, 'numero')).map(({ l, n }) => ({
    n, ...lireNumero(v(l, 'numero'), v(l, 'annee'), v(l, 'code')), tribunalLu: v(l, 'tribunal'),
    demandeur: v(l, 'demandeur').slice(0, 200), defendeur: v(l, 'defendeur').slice(0, 200), objet: v(l, 'objet').slice(0, 300),
    role: role(v(l, 'role')), client: v(l, 'client').slice(0, 200), telephone: telephone(v(l, 'telephone')),
  }))
}

export const numeroValide = (l: Ligne) => /^\d{4}$/.test(l.annee) && /^\d{4}$/.test(l.code) && /^\d{1,10}$/.test(l.numero)
export const numeroComplet = (l: Ligne) => `${l.annee}/${l.code}/${l.numero}`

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
