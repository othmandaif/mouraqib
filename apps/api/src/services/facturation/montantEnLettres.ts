// Copie de apps/web/lib/montantEnLettres.ts (deux images Docker séparées) : un test vérifie qu’elles sont identiques.
// Montant en lettres, obligatoire en pratique sur les factures, notes d'honoraires et reçus au Maroc.
// Français (règles de 1990 sans traits d'union systématiques) et arabe (صيغة مبسّطة مستعملة في الوثائق التجارية).

const UNITES_FR = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf']
const DIZAINES_FR = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt']

function moinsDeCentFr(n: number): string {
  if (n < 20) return UNITES_FR[n]
  const d = Math.floor(n / 10), u = n % 10
  if (d === 7 || d === 9) {
    const reste = 10 + u
    return `${DIZAINES_FR[d]}${d === 7 && u === 1 ? ' et ' : '-'}${UNITES_FR[reste]}`
  }
  if (u === 0) return d === 8 ? 'quatre-vingts' : DIZAINES_FR[d]
  if (u === 1 && d !== 8) return `${DIZAINES_FR[d]} et un`
  return `${DIZAINES_FR[d]}-${UNITES_FR[u]}`
}

function moinsDeMilleFr(n: number): string {
  const c = Math.floor(n / 100), r = n % 100
  if (!c) return moinsDeCentFr(r)
  const cent = c === 1 ? 'cent' : `${UNITES_FR[c]} cent${r === 0 ? 's' : ''}`
  return r ? `${cent} ${moinsDeCentFr(r)}` : cent
}

export function nombreEnLettresFr(n: number): string {
  n = Math.floor(Math.abs(n))
  if (n === 0) return 'zéro'
  const parties: string[] = []
  const echelles: [number, string, string][] = [[1e9, 'milliard', 'milliards'], [1e6, 'million', 'millions']]
  for (const [v, s, p] of echelles) {
    const q = Math.floor(n / v)
    if (q) { parties.push(`${moinsDeMilleFr(q)} ${q > 1 ? p : s}`); n %= v }
  }
  const milliers = Math.floor(n / 1000)
  if (milliers) { parties.push(milliers === 1 ? 'mille' : `${moinsDeMilleFr(milliers).replace(/cents$/, 'cent').replace(/vingts$/, 'vingt')} mille`); n %= 1000 }
  if (n) parties.push(moinsDeMilleFr(n))
  return parties.join(' ')
}

const UNITES_AR = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر']
const DIZAINES_AR = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون']
const CENTAINES_AR = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة']

function moinsDeMilleAr(n: number): string {
  const c = Math.floor(n / 100), r = n % 100
  const morceaux: string[] = []
  if (c) morceaux.push(CENTAINES_AR[c])
  if (r) {
    if (r < 20) morceaux.push(UNITES_AR[r])
    else {
      const d = Math.floor(r / 10), u = r % 10
      morceaux.push(u ? `${UNITES_AR[u]} و${DIZAINES_AR[d]}` : DIZAINES_AR[d])
    }
  }
  return morceaux.join(' و')
}

function echelleAr(q: number, un: string, deux: string, pluriel: string): string {
  if (q === 1) return un
  if (q === 2) return deux
  if (q >= 3 && q <= 10) return `${moinsDeMilleAr(q)} ${pluriel}`
  return `${moinsDeMilleAr(q)} ${un}`
}

export function nombreEnLettresAr(n: number): string {
  n = Math.floor(Math.abs(n))
  if (n === 0) return 'صفر'
  const parties: string[] = []
  const echelles: [number, string, string, string][] = [[1e9, 'مليار', 'ملياران', 'ملايير'], [1e6, 'مليون', 'مليونان', 'ملايين'], [1e3, 'ألف', 'ألفان', 'آلاف']]
  for (const [v, un, deux, pl] of echelles) {
    const q = Math.floor(n / v)
    if (q) { parties.push(echelleAr(q, un, deux, pl)); n %= v }
  }
  if (n) parties.push(moinsDeMilleAr(n))
  return parties.join(' و')
}

/** « mille deux cent cinquante dirhams et cinquante centimes » */
export function montantEnLettresFr(centimes: number): string {
  const negatif = centimes < 0
  const c = Math.abs(Math.round(centimes))
  const dh = Math.floor(c / 100), cts = c % 100
  let s = `${nombreEnLettresFr(dh)}${dh >= 1e6 && dh % 1e6 === 0 ? ' de' : ''} dirham${dh > 1 ? 's' : ''}`
  if (cts) s += ` et ${nombreEnLettresFr(cts)} centime${cts > 1 ? 's' : ''}`
  return (negatif ? 'moins ' : '') + s
}

/** « ألف ومائتان وخمسون درهماً وخمسون سنتيماً » (forme simplifiée des documents commerciaux) */
export function montantEnLettresAr(centimes: number): string {
  const negatif = centimes < 0
  const c = Math.abs(Math.round(centimes))
  const dh = Math.floor(c / 100), cts = c % 100
  let s = `${nombreEnLettresAr(dh)} درهم`
  if (cts) s += ` و${nombreEnLettresAr(cts)} سنتيم`
  return (negatif ? 'ناقص ' : '') + s
}
