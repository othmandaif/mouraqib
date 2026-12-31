import { describe, it, expect } from 'vitest'
import { FrequenceSchema, intervalleLecture } from '../frequence'
import { AddDossierSchema } from '../../dossiers/creation'

const H = 3_600_000

describe('fréquence de lecture sur mahakim', () => {
  it('sans choix : le rythme automatique', () => {
    expect(intervalleLecture(null, false, 6 * H)).toBe(6 * H)
    expect(intervalleLecture(null, true, 2 * H)).toBe(2 * H)
  })
  it('le choix de l’avocat passe avant, plus rapide ou plus lent', () => {
    expect(intervalleLecture(2, false, 24 * H)).toBe(2 * H)
    expect(intervalleLecture(168, false, 6 * H)).toBe(168 * H)
  })
  it('délai ou audience proche : au moins une lecture par jour', () => {
    expect(intervalleLecture(168, true, 2 * H)).toBe(24 * H)
    expect(intervalleLecture(12, true, 2 * H)).toBe(12 * H)
  })
  it('seules les valeurs proposées sont acceptées', () => {
    for (const v of [null, 2, 24, 168]) expect(FrequenceSchema.safeParse(v).success).toBe(true)
    for (const v of [0, 1, -24, 9999, '24']) expect(FrequenceSchema.safeParse(v).success).toBe(false)
    expect(AddDossierSchema.shape.frequenceVerif.safeParse(undefined).success).toBe(true)
  })
})
