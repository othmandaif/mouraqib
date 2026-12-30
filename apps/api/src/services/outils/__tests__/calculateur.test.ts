import { describe, expect, it } from 'vitest'
import { calculerPublic } from '../calculateur'

describe('Calculateur public', () => {
  it('jugement civil après la réforme : 30 jours, dépôt et fin légale', () => {
    const r = calculerPublic({ matiere: 'CIVILE', decision: 'JUGEMENT', dateDecision: '2026-10-01', dateNotification: '2026-11-18' })
    expect(r.regime).toBe('LOI_58_25')
    expect(r.delais).toHaveLength(1) // pas d'opposition hors jugement par défaut
    expect(r.delais[0]).toMatchObject({ type: 'APPEL', jours: 30, limite: '2026-12-18', depot: '2026-12-18', finLegale: '2026-12-21' })
  })
  it('famille avant la réforme : 15 jours même si la notification est postérieure', () => {
    const r = calculerPublic({ matiere: 'FAMILLE', decision: 'JUGEMENT', dateDecision: '2026-07-10', dateNotification: '2026-11-02' })
    expect(r.regime).toBe('CPC_1974')
    expect(r.delais[0]).toMatchObject({ jours: 15, limite: '2026-11-17' })
  })
  it('sans notification : aucun délai inventé, sauf au pénal (prononcé)', () => {
    expect(calculerPublic({ matiere: 'CIVILE', decision: 'JUGEMENT', dateDecision: '2026-10-01' }).delais).toHaveLength(0)
    const p = calculerPublic({ matiere: 'PENALE', decision: 'JUGEMENT', dateDecision: '2026-12-01' })
    expect(p.delais[0]).toMatchObject({ jours: 10, departDe: 'PRONONCE', certitude: 'A_CONFIRMER' })
  })
  it('jugement par défaut, arrêt, injonction de payer', () => {
    expect(calculerPublic({ matiere: 'CIVILE', decision: 'JUGEMENT_DEFAUT', dateDecision: '2026-10-01', dateNotification: '2026-11-02' }).delais.map((d) => d.type)).toEqual(['APPEL', 'OPPOSITION'])
    expect(calculerPublic({ matiere: 'COMMERCIALE', decision: 'ARRET', dateDecision: '2026-10-01', dateNotification: '2026-11-02' }).delais.map((d) => d.type)).toEqual(['CASSATION'])
    expect(calculerPublic({ matiere: 'CIVILE', decision: 'INJONCTION', dateDecision: '2026-10-01', dateNotification: '2026-11-02' }).delais[0]).toMatchObject({ type: 'OPPOSITION', jours: 15 })
  })
})
