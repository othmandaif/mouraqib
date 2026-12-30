import { describe, it, expect } from 'vitest'
import { fusionnerFiche, juridictionDe, juridictionProbable, lireNumero, natureDe, nouveautes } from '../liens'

const vide = { infosCarte: {}, parties: [], expertises: [], recours: [], dossiersLies: [], lus: { recours: true, dossiersLies: true } }
const lie = (type: string, numeroDossier: string, tribunal = '') => ({ type, numeroDossier, tribunal, dateInscription: '02/11/2026' })
const recours = (dateDepot: string, numero = '') => ({ type: 'استئناف', partie: 'المدعى عليه', dateDepot, numero, numeroEnvoi: '', dateEnvoi: '', tribunal: '' })

describe('dossiers liés', () => {
  it('numéro : ordre inversé et chiffres arabes acceptés', () => {
    const n = { anneeDossier: '2026', codeRole: '1201', numeroDossier: '845' }
    for (const v of ['2026/1201/845', '845/1201/2026', '٢٠٢٦/١٢٠١/٨٤٥', ' 2026 - 1201 - 845 ']) expect(lireNumero(v)).toEqual(n)
    for (const v of ['', '2026/1201', '2026/12/845', 'abc']) expect(lireNumero(v)).toBeNull()
  })
  it('nature : le type décide, la juridiction seulement à défaut', () => {
    expect(natureDe({ type: 'ملف استئنافي', tribunal: '' })).toBe('APPEL')
    expect(natureDe({ type: '', tribunal: 'محكمة الاستئناف بالرباط' })).toBe('APPEL')
    expect(natureDe({ type: 'ملف التنفيذ', tribunal: 'محكمة الاستئناف بالرباط' })).toBe('EXECUTION')
    expect(natureDe({ type: 'تبليغ', tribunal: 'المحكمة الابتدائية بسلا' })).toBe('NOTIFICATION')
    expect(natureDe({ type: 'ابتدائي', tribunal: '' })).toBe('PREMIERE_INSTANCE')
    expect(natureDe({ type: 'مدني', tribunal: '' })).toBe('CONNEXE')
  })
  it('appel : la cour dont dépend le tribunal ; première instance : à choisir', () => {
    const d = { id: 'x', tribunal: 'المحكمة الابتدائية بسلا', codeRole: '1201', estCourAppel: false }
    const cour = juridictionProbable(d, 'APPEL', '1201')
    expect(cour?.courAppel).toContain('الرباط')
    expect(cour?.tribunalPrimaire).toBeUndefined()
    expect(juridictionProbable(d, 'EXECUTION', '6201')?.tribunalPrimaire).toContain('سلا')
    expect(juridictionProbable(d, 'PREMIERE_INSTANCE', '1201')).toBeNull()
    expect(juridictionDe('1201', '')).toBeNull()
    expect(juridictionDe('1201', 'محكمة لا وجود لها')).toBeNull()
  })
  it('un tableau revenu vide n’efface rien', () => {
    const avant = { ...vide, recours: [recours('01/11/2026')], infosCarte: { a: 'b' } }
    expect(fusionnerFiche(avant, vide)).toEqual(avant)
    expect(fusionnerFiche(avant, { ...vide, recours: [recours('05/11/2026')] }).recours).toHaveLength(1)
  })
  it('nouveautés : rien à la première lecture, ensuite seulement ce qui apparaît', () => {
    const apres = { ...vide, recours: [recours('01/11/2026')], dossiersLies: [lie('استئناف', '2026/1201/9')] }
    expect(nouveautes(null, apres)).toEqual({ recours: [], lies: [] })
    expect(nouveautes({ ...vide, lus: undefined }, apres)).toEqual({ recours: [], lies: [] }) // onglets jamais ouverts jusqu'ici
    expect(nouveautes(vide, apres).lies).toHaveLength(1)
    expect(nouveautes(vide, apres).recours).toHaveLength(1)
    expect(nouveautes(apres, apres)).toEqual({ recours: [], lies: [] })
    expect(nouveautes(apres, { ...apres, dossiersLies: [lie('استئناف', '9/1201/2026')] }).lies).toEqual([]) // même numéro écrit à l'envers
  })
})
