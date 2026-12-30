import { beforeAll, describe, expect, it } from 'vitest'
import { idDuJeton, jetonSuivi } from '../lienSuivi'

describe('Lien de suivi du client', () => {
  beforeAll(() => { process.env.JWT_SECRET ??= 'x'.repeat(40) })
  it('accepte son propre jeton et refuse toute modification', () => {
    const j = jetonSuivi('abc123')
    expect(idDuJeton(j)).toBe('abc123')
    expect(idDuJeton(j.replace('abc123', 'abc124'))).toBeNull()
    expect(idDuJeton('abc123')).toBeNull()
    expect(idDuJeton(`${j}.x`)).toBeNull()
    expect(idDuJeton('')).toBeNull()
  })
})
