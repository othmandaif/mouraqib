import { describe, expect, it } from 'vitest'
import { commissionDe, moisMaroc } from '../commissions'
import { filtreVue, telephoneNormalise } from '../prospects'

describe('commission du commercial', () => {
  it('paiement annuel : 30 % en une fois', () => {
    expect(commissionDe(149_000, 12, 0)).toBe(44_700)
    expect(commissionDe(349_000, 12, 0)).toBe(104_700)
    expect(commissionDe(849_000, 12, 0)).toBe(254_700)
  })
  it('paiement mensuel : 30 % jusqu’au 12e mois, 10 % ensuite', () => {
    expect(commissionDe(34_900, 1, 0)).toBe(10_470)
    expect(commissionDe(34_900, 1, 11)).toBe(10_470)
    expect(commissionDe(34_900, 1, 12)).toBe(3_490)
  })
  it('renouvellement annuel : 10 %', () => expect(commissionDe(349_000, 12, 12)).toBe(34_900))
  it('paiement à cheval sur la première année : partagé au prorata des mois', () => {
    expect(commissionDe(240_000, 24, 0)).toBe(48_000) // moitié à 30 %, moitié à 10 %
    expect(commissionDe(120_000, 12, 9)).toBe(18_000) // 3 mois à 30 %, 9 mois à 10 %
  })
  it('mois de l’encaissement', () => expect(moisMaroc(new Date('2026-12-31T23:30:00Z'))).toBe('2026-12'))
})

describe('prospects', () => {
  it('un seul format de numéro', () => {
    for (const v of ['0600000012', '06 00 00 00 12', '+212600000012', '00212600000012', '212600000012']) expect(telephoneNormalise(v)).toBe('+212600000012')
    for (const v of ['', null, '12345', '+33612345678', '0161767425']) expect(telephoneNormalise(v)).toBeNull()
  })
  it('jamais les prospects d’un autre commercial', () => {
    const d = new Date()
    expect(filtreVue('a_contacter', 'moi', d).commercialId).toBeNull()
    expect(filtreVue('miens', 'moi', d).commercialId).toBe('moi')
    expect(filtreVue('rappels', 'moi', d).commercialId).toBe('moi')
  })
})
