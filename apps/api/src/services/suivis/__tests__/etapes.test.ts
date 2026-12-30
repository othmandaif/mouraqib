import { describe, it, expect } from 'vitest'
import { ETAPES, NOM_STATUT, prochainRappel, statutApresPaiement } from '../etapes'

describe('suivis', () => {
  it('chaque étape a un nom dans les deux langues', () => {
    for (const s of [...ETAPES.PV, ...ETAPES.ASSURANCE]) expect(NOM_STATUT[s].every(Boolean)).toBe(true)
    expect(Object.keys(NOM_STATUT)).toHaveLength(ETAPES.PV.length + ETAPES.ASSURANCE.length)
  })
  it('paiement : « reçue » seulement quand tout est là', () => {
    expect(statutApresPaiement('EXE_NOTIFIEE', 100_00, 60_00)).toBe('EXE_NOTIFIEE')
    expect(statutApresPaiement('EXE_NOTIFIEE', 100_00, 100_00)).toBe('EXE_PAYEE')
    expect(statutApresPaiement('EXE_NOTIFIEE', null, 100_00)).toBe('EXE_NOTIFIEE')
    expect(statutApresPaiement('EXE_REMISE', 100_00, 120_00)).toBe('EXE_REMISE')
  })
  it('rappel : 0 = jamais', () => {
    const d = new Date('2026-12-01T10:00:00Z')
    expect(prochainRappel(0, d)).toBeNull()
    expect(prochainRappel(15, d)?.toISOString()).toBe('2026-12-16T10:00:00.000Z')
  })
})
