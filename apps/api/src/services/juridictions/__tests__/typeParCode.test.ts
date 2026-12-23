import { describe, it, expect } from 'vitest'
import { procedureParCode } from '../typeParCode'

describe('procedureParCode (M-02)', () => {
  it('2606 n’est plus classé pénal', () => expect(procedureParCode('2606')).toBe('CIVILE'))
  it('codes commerce, administratif, famille', () => {
    expect(procedureParCode('8210')).toBe('COMMERCIALE')
    expect(procedureParCode('7101')).toBe('ADMINISTRATIVE')
    expect(procedureParCode('1626')).toBe('FAMILLE')
  })
  it('correctionnel reste pénal', () => expect(procedureParCode('2101')).toBe('PENALE'))
  it('code inconnu → civil', () => expect(procedureParCode('1201')).toBe('CIVILE'))
})
