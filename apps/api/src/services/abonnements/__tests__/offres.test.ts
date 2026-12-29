import { describe, it, expect } from 'vitest'
import { droitsDe, estBloque, etatAbonnement, ouverture, prixDe, prolonger } from '../offres'

const J = 86_400_000
const now = new Date('2026-10-22T10:00:00Z')
const ab = (essai?: number, paye?: number) => ({
  plan: 'SOLO' as const, maxDossiers: 100, estFondateur: false,
  essaiJusquAu: essai === undefined ? null : new Date(now.getTime() + essai * J),
  payeJusquAu: paye === undefined ? null : new Date(now.getTime() + paye * J),
  dateFin: null,
})

describe('etatAbonnement', () => {
  it('essai en cours', () => expect(etatAbonnement(ab(40), now).etat).toBe('ESSAI'))
  it('payé', () => expect(etatAbonnement(ab(-10, 60), now).etat).toBe('PAYE'))
  it('à renouveler à 7 jours', () => expect(etatAbonnement(ab(5), now).etat).toBe('A_RENOUVELER'))
  it('essai terminé sans paiement : bloqué', () => expect(etatAbonnement(ab(-3), now).etat).toBe('BLOQUE'))
  it('mois de parrainage d’un compte gratuit : 15 jours de grâce, puis gratuit, jamais bloqué', () => {
    expect(etatAbonnement({ ...ab(-3), retourGratuit: true }, now).etat).toBe('GRACE')
    expect(etatAbonnement({ ...ab(-20), retourGratuit: true }, now).etat).toBe('EXPIRE')
    expect(etatAbonnement({ ...ab(-90, -20), retourGratuit: true }, now).etat).toBe('BLOQUE') // a payé depuis
  })
})

describe('prolonger', () => {
  it("part d'aujourd'hui si la couverture est passée", () => expect(prolonger(new Date('2026-01-01'), 1, now).toISOString().slice(0, 10)).toBe('2026-11-22'))
  it('31 janvier + 1 mois = 28 février (pas de débordement en mars)', () => expect(prolonger(new Date('2027-01-31T10:00:00Z'), 1, now).toISOString().slice(0, 10)).toBe('2027-02-28'))
  it('part de la fin actuelle si elle est future', () => expect(prolonger(new Date('2026-12-01T00:00:00Z'), 12, now).toISOString().slice(0, 10)).toBe('2027-12-01'))
})

describe('offre gratuite', () => {
  it("n'a pas de fin", () => expect(etatAbonnement({ ...ab(-400), plan: 'GRATUIT' }, now)).toEqual({ etat: 'GRATUIT', fin: null, joursRestants: null }))
  it('5 dossiers, 1 utilisateur, 5 clients facturés, pas d’assistant', () =>
    expect(droitsDe({ ...ab(), ...ouverture('GRATUIT') }, now)).toMatchObject({ plan: 'GRATUIT', maxDossiers: 5, utilisateurs: 1, clientsFactures: 5, ia: 0 }))
  it('sans abonnement : mêmes limites', () => expect(droitsDe(null)).toMatchObject({ plan: 'GRATUIT', maxDossiers: 5, ia: 0 }))
})

describe('ouverture et droits', () => {
  it('offre payante sans jours offerts : attend le paiement, tout est ouvert', () => {
    const a = { ...ab(), ...ouverture('SOLO', 0, undefined, now) }
    expect(etatAbonnement(a, new Date(now.getTime() + 3 * J)).etat).toBe('ATTENTE_PAIEMENT')
    expect(droitsDe(a, now)).toMatchObject({ plan: 'SOLO', maxDossiers: 100, utilisateurs: 2, ia: 100 })
  })
  it('payé puis terminé : bloqué dès le lendemain du dernier jour, heure du Maroc', () => {
    const a = ab(undefined, 0) // finit le 22/10 à 10:00
    expect(estBloque(a, new Date('2026-10-22T23:30:00Z'))).toBe(false)
    expect(estBloque(a, new Date('2026-10-23T00:30:00Z'))).toBe(true)
    expect(etatAbonnement(ab(-60, -1), now).etat).toBe('BLOQUE')
    expect(droitsDe(ab(-60, -1), now)).toMatchObject({ plan: 'GRATUIT', ia: 0 })
  })
  it('jamais bloqué : gratuit, sans abonnement, ou offre sans essai en attente du premier paiement', () => {
    expect(estBloque(null)).toBe(false)
    expect(estBloque({ ...ab(-400, -400), plan: 'GRATUIT' }, now)).toBe(false)
    expect(estBloque({ ...ab(), ...ouverture('SOLO', 0, undefined, new Date(now.getTime() - 40 * J)) }, now)).toBe(false)
  })
  it('débloqué par des jours accordés ou un paiement', () => {
    expect(etatAbonnement(ab(10, -30), now).etat).toBe('ESSAI')
    expect(etatAbonnement({ ...ab(undefined, -30), payeJusquAu: prolonger(ab(undefined, -30).payeJusquAu, 1, now) }, now).etat).toBe('PAYE')
  })
  it('jamais payée : offre gratuite après 15 jours', () => expect(droitsDe({ ...ab(), ...ouverture('CABINET', 0, undefined, now) }, new Date(now.getTime() + 17 * J)).plan).toBe('GRATUIT'))
  it('mois de parrainage dépassé : encore 15 jours, puis offre gratuite', () => {
    expect(droitsDe({ ...ab(-10), retourGratuit: true }, now).plan).toBe('SOLO')
    expect(droitsDe({ ...ab(-20), retourGratuit: true }, now)).toMatchObject({ plan: 'GRATUIT', maxDossiers: 5, ia: 0 })
  })
  it('limite réglée par compte gardée', () => expect(droitsDe({ ...ab(40), maxDossiers: -1 }, now).maxDossiers).toBe(-1))
  it('Premium : assistant illimité, meilleur modèle', () => expect(droitsDe({ ...ab(40), plan: 'PREMIUM' }, now)).toMatchObject({ ia: -1, iaPremium: true }))
  it('fondateur : prix bloqué et assistant large', () => {
    expect(prixDe({ plan: 'CABINET', prixMensuel: null, estFondateur: true })).toBe(349)
    expect(droitsDe({ ...ab(40), estFondateur: true }, now).ia).toBe(1000)
  })
})
