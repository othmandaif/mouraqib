// Import Excel (code du site, testé ici : apps/web n'a pas de banc d'essai)
import { describe, expect, it } from 'vitest'
import donnees from '../../juridictions/mahakim.json'
import { choixPossibles, detecterColonnes, lireCsv, lireNumero, trouverTribunal, type Cour } from '../../../../../web/lib/importDossiers'
import { nomFrancais } from '../../../../../web/lib/juridictions/noms'

const D = donnees as unknown as Record<string, { cours: Cour[] }>
const T = (liste: string, lu: string) => { const r = trouverTribunal(lu, D[liste].cours); return r ? r.tribunal ?? r.cour : null }

describe('Import de dossiers', () => {
  it('chaque tribunal de mahakim se retrouve par son nom arabe et français', () => {
    const rates: string[] = []
    for (const l of Object.keys(D)) for (const c of choixPossibles(D[l].cours)) { const n = c.tribunal ?? c.cour; for (const x of [n, nomFrancais(n)!]) if (T(l, x) !== n) rates.push(x) }
    expect(rates).toEqual([])
  })
  it('écritures abrégées', () => {
    expect(T('ordinaire', 'TPI Rabat')).toBe('المحكمة الابتدائية بالرباط')
    expect(T('ordinaire', 'CA Casablanca')).toBe('محكمة الاستئناف بالدار البيضاء')
    expect(T('ordinaire', 'ابتدائية سلا')).toBe('المحكمة الابتدائية بسلا')
    expect(T('ordinaire', 'Tribunal civil Casablanca')).toBe('المحكمة الابتدائية المدنية بالدار البيضاء')
  })
  it('doute : jamais de choix au hasard', () => {
    expect(T('ordinaire', 'Casablanca')).toBeNull() // trois tribunaux
    expect(T('ordinaire', 'Tribunal de commerce de Rabat')).toBeNull() // code civil, tribunal de commerce
    expect(T('ordinaire', '')).toBeNull()
  })
  it('numéros, colonnes et CSV', () => {
    const n = { annee: '2024', code: '1201', numero: '345' }
    for (const x of ['2024/1201/345', '345/1201/2024', '345-1201-24', '٢٠٢٤/١٢٠١/٣٤٥']) expect(lireNumero(x)).toEqual(n)
    expect(lireNumero('12/2025').numero).toBe('')
    expect(detecterColonnes(['رقم الملف', 'المحكمة', 'المدعي', 'المدعى عليه', 'هاتف الموكل'])).toEqual({ numero: 0, tribunal: 1, demandeur: 2, defendeur: 3, telephone: 4 })
    expect(lireCsv('a;b\r\n"x;y";"dit ""oui"""\n')).toEqual([['a', 'b'], ['x;y', 'dit "oui"']])
  })
})
