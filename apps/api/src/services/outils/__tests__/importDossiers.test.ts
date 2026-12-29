// Import Excel (code du site, testé ici : apps/web n'a pas de banc d'essai)
import { describe, expect, it, vi } from 'vitest'
const ask = vi.fn()
vi.mock('../../ai/deepseek', () => ({ askDeepseek: (...a: unknown[]) => ask(...a) }))
import { corrigerImport, numeroFidele } from '../../ai/correctionImport'
import donnees from '../../juridictions/mahakim.json'
import { choixPossibles, detecterColonnes, devinerColonnes, lireCsv, lireLignes, lireNumero, numeroPourIA, numeroReecrit, sansTitres, SANS_CORRECTION, trouverEntete, trouverTribunal, type Cour } from '../../../../../web/lib/importDossiers'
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
  it('numéros mal écrits : remis dans l’ordre, jamais complétés', () => {
    const n = { annee: '2024', code: '1201', numero: '345' }
    for (const x of ['2O24/12O1/345', '2024/345/1201', '1201/345/2024', '1201/2024/345', '20241201345', 'ملف 345 / 1201 / 2024']) expect(lireNumero(x)).toEqual(n)
    expect(lireNumero('1201/345').numero).toBe('')
    expect(lireNumero('345', '2024', '1201')).toEqual(n)
    expect(lireNumero('2024/1201/2025')).toEqual({ annee: '2024', code: '1201', numero: '2025' })
  })
  it('colonnes : nom du dossier, tableau sans titres, titres inconnus', () => {
    expect(detecterColonnes(['Nom du dossier', 'N° dossier', 'Tribunal'])).toEqual({ parties: 0, numero: 1, tribunal: 2 })
    const t = [['Ahmed c/ Banque', '2024/1201/345', 'TPI Rabat'], ['Sara ضد شركة', '12/1201/2023', 'ابتدائية سلا']]
    expect(sansTitres(t[0], detecterColonnes(t[0]))).toBe(true)
    expect(devinerColonnes(t, {})).toEqual({ numero: 1, tribunal: 2, parties: 0 })
    expect(trouverEntete([['Cabinet X', '', ''], ['Dosier', 'Trib', 'Qui'], ['2024/1201/345', 'TPI Rabat', 'a']])).toBe(1)
  })
  it('lignes : parties séparées, qualité déduite, corrections de l’IA appliquées, exemple ignoré', () => {
    const c = { numero: 0, tribunal: 1, parties: 2, client: 3, role: 4 }
    const ia = { ...SANS_CORRECTION, numeros: { '345/1201/2024 12/03': '2024/1201/345' }, roles: { 'dmandeur': 'DEMANDEUR' as const } }
    const l = lireLignes([[], ['345/1201/2024 جلسة 12/03', 'TPI Rabat', 'Ahmed  Alami c/ Banque X', 'banque x', ''], ['2024/1201/9', '', 'A contre B', '', 'dmandeur']], 0, c, ia)
    expect(l[0]).toMatchObject({ annee: '2024', code: '1201', numero: '345', demandeur: 'Ahmed Alami', defendeur: 'Banque X', role: 'DEFENDEUR' })
    expect(l[1].role).toBe('DEMANDEUR')
    expect(numeroReecrit(l[0])).toBe(true)
    expect(numeroReecrit(l[1])).toBe(false)
    expect(lireLignes([[], ['2024/1201/345', 'Exemple Demandeur']], 0, { numero: 0, demandeur: 1 })).toEqual([])
  })
  it('correction IA : aucun nom envoyé avec le numéro, aucun chiffre inventé, réponse inattendue écartée', async () => {
    expect(numeroPourIA('محمد العلوي 345/1201/2024 Alami')).toBe('345/1201/2024')
    expect(numeroFidele('345/1201/2024 12/03', '2024/1201/345')).toBe('2024/1201/345')
    expect(numeroFidele('345/1201', '2024/1201/345')).toBeNull()
    ask.mockResolvedValueOnce({ colonnes: { 0: 'tribunal', 1: 'inconnu' }, tribunaux: { 0: 'Tribunal de première instance de Rabat', 1: null }, numeros: { 0: '2025/1201/345' }, roles: { 0: 'AVOCAT' } })
    const r = await corrigerImport({ colonnes: ['Tribunnal', 'x'], tribunaux: ['TPI Rabbat', '?'], numeros: ['345 1201 2024 1'], roles: ['?'] })
    expect(r).toEqual({ colonnes: ['tribunal', null], tribunaux: ['Tribunal de première instance de Rabat', null], numeros: [null], roles: [null] })
    ask.mockResolvedValueOnce({})
    expect((await corrigerImport({ colonnes: [], tribunaux: ['x'], numeros: [], roles: [] })).tribunaux).toEqual([null])
  })
})
