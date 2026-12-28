import { describe, expect, it } from 'vitest'
import { commissionDe, moisMaroc } from '../commissions'
import { htmlFacture, regrouper } from '../factures'
import { estVideo } from '../formation'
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
  it('liste commune, mes suivis à part, un avocat inscrit n’est plus à contacter', () => {
    const d = new Date()
    expect(filtreVue('tous', 'moi', d)).toEqual({})
    expect(filtreVue('a_contacter', 'moi', d)).toMatchObject({ commercialId: null, compteId: null })
    expect(filtreVue('miens', 'moi', d).commercialId).toBe('moi')
    expect(filtreVue('rappels', 'moi', d).commercialId).toBe('moi')
  })
})

describe('factures de commission', () => {
  const c = (id: string, moisAnnee: string, montantCentimes: number, verseeAt: Date | null) =>
    ({ id, moisAnnee, montantCentimes, verseeAt, commercialId: 'k', paiementId: null, clientId: 'x', plan: 'SOLO', baseCentimes: montantCentimes * 2, createdAt: new Date(`${moisAnnee}-10T10:00:00Z`) })
  const verse = new Date('2026-12-15T10:00:00Z')
  const noms = new Map([['x', 'Karim <b>Démo</b>']])
  it('une par mois ; un paiement après le versement ouvre une deuxième facture, la première ne change pas', () => {
    const avant = regrouper([c('1', '2026-12', 100, verse), c('2', '2026-12', 50, verse), c('3', '2026-11', 10, null)], noms, 'AB12C', '2026-12')
    expect(avant.map((f) => [f.ref, f.statut, f.total, f.enCours])).toEqual([['2026-12-1', 'PAYEE', 150, false], ['2026-11-1', 'NON_PAYEE', 10, false]])
    const apres = regrouper([c('4', '2026-12', 7, null), c('1', '2026-12', 100, verse), c('2', '2026-12', 50, verse)], noms, 'AB12C', '2026-12')
    expect(apres.map((f) => [f.numero, f.statut, f.total, f.enCours])).toEqual([['FC-202612-AB12C-2', 'NON_PAYEE', 7, true], ['FC-202612-AB12C-1', 'PAYEE', 150, false]])
  })
  it('noms échappés dans le document', () => {
    const [f] = regrouper([c('1', '2026-12', 100, null)], noms, 'A', '2026-12')
    const h = htmlFacture(f, { prenom: 'Y', nom: '<script>', email: 'a@b.c', telephone: null, coordonneesFacture: null })
    expect(h).not.toMatch(/<script>|<b>Démo/)
    expect(h).toContain('Non payée')
  })
})

describe('vidéos de formation', () => {
  it('une langue est obligatoire, aucun chemin accepté', () => {
    expect(estVideo('deux-minutes-ar')).toBe(true)
    for (const v of ['mahakim', 'mahakim-en', '-ar', '../x-ar', 'a/b-fr', 'A-ar']) expect(estVideo(v)).toBe(false)
  })
})
