import { describe, it, expect } from 'vitest'
import { calculerTotaux, resteAPayer } from '../calculs'

describe('remise et provision (M-21)', () => {
  const lignes = [{ designation: 'Honoraires', quantite: 1, prixUnitaireCentimes: 1_000_000 }]
  it('la remise réduit le HT avant TVA', () => {
    expect(calculerTotaux(lignes, 20, 100_000)).toEqual({ totalHtCentimes: 900_000, tvaCentimes: 180_000, totalTtcCentimes: 1_080_000 })
  })
  it('la remise ne dépasse jamais le total', () => {
    expect(calculerTotaux(lignes, 0, 5_000_000).totalHtCentimes).toBe(0)
  })
  it('la provision se déduit du reste à payer', () => {
    expect(resteAPayer(1_080_000, 300_000)).toBe(780_000)
    expect(resteAPayer(100, 300)).toBe(0)
  })
})
