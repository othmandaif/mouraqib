import { describe, it, expect } from 'vitest'
import { aProlonger } from '../session'

const J = 86_400_000
const session = (jours: number) => ({ createdAt: new Date(0), expiresAt: new Date(jours * J) })

describe('prolongation de la session', () => {
  it('« Se souvenir de moi » : prolongée au plus une fois par jour', () => {
    expect(aProlonger(session(14), 0.5 * J)).toBe(false)
    expect(aProlonger(session(14), 2 * J)).toBe(true)
  })
  it('sessions courtes : jamais prolongées', () => {
    expect(aProlonger(session(0.5), 0.4 * J)).toBe(false)
    expect(aProlonger(session(1), 0.9 * J)).toBe(false)
  })
})
