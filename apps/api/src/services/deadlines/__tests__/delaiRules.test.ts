import { describe, it, expect } from 'vitest'
import { calculerDelais, campPour, deduireResultat, exigeNotification } from '../delaiRules'
import { TypeEvenement, TypeProcedure, TypeDelai } from '@prisma/client'

const dateJugement = new Date('2024-01-15')
const notification = new Date('2024-02-01')

describe('calculerDelais — CPC marocain', () => {
  describe('JUGEMENT_RENDU : jamais de délai sans notification (T-02)', () => {
    it('sans notification : aucun délai daté', () => {
      expect(calculerDelais(TypeEvenement.JUGEMENT_RENDU, TypeProcedure.CIVILE, dateJugement)).toHaveLength(0)
      expect(exigeNotification(TypeEvenement.JUGEMENT_RENDU)).toBe(true)
    })

    it('appel 30 jours à compter de la notification', () => {
      const delais = calculerDelais(TypeEvenement.JUGEMENT_RENDU, TypeProcedure.CIVILE, dateJugement, null, { notification })
      const appel = delais.find((d) => d.typeDelai === TypeDelai.APPEL)
      expect(appel!.dateDepart).toEqual(notification)
      expect(appel!.dateLimite.toISOString().startsWith('2024-03-02')).toBe(true)
    })

    it('opposition 10 jours à compter de la notification', () => {
      const delais = calculerDelais(TypeEvenement.JUGEMENT_RENDU, TypeProcedure.CIVILE, dateJugement, null, { notification })
      const opp = delais.find((d) => d.typeDelai === TypeDelai.OPPOSITION)
      expect(opp!.dateLimite.toISOString().startsWith('2024-02-11')).toBe(true)
    })
  })

  it('référé : appel 15 jours', () => {
    const delais = calculerDelais(TypeEvenement.JUGEMENT_RENDU, TypeProcedure.REFERE, dateJugement, null, { notification })
    expect(delais).toHaveLength(1)
    expect(delais[0].dateLimite.toISOString().startsWith('2024-02-16')).toBe(true)
  })

  it('tribunal de commerce : appel 15 jours (art. 18 loi 53-95)', () => {
    const delais = calculerDelais(TypeEvenement.JUGEMENT_RENDU, TypeProcedure.COMMERCIALE, dateJugement, null, { notification })
    const appel = delais.find((d) => d.typeDelai === TypeDelai.APPEL)
    expect(appel!.dateLimite.toISOString().startsWith('2024-02-16')).toBe(true)
  })

  it('cour d’appel : pourvoi en cassation 30 jours, pas d’appel', () => {
    const delais = calculerDelais(TypeEvenement.JUGEMENT_RENDU, TypeProcedure.CIVILE, dateJugement, null, { notification, courAppel: true })
    expect(delais.map((d) => d.typeDelai)).toEqual([TypeDelai.CASSATION])
  })

  it('NOTIFICATION_PARTIE et APPEL_INTERJET ne créent plus de délai à eux seuls', () => {
    expect(calculerDelais(TypeEvenement.NOTIFICATION_PARTIE, TypeProcedure.CIVILE, dateJugement)).toHaveLength(0)
    expect(calculerDelais(TypeEvenement.APPEL_INTERJET, TypeProcedure.CIVILE, dateJugement)).toHaveLength(0)
  })

  it('ordonnance : appel 15 jours de la notification', () => {
    expect(calculerDelais(TypeEvenement.ORDONNANCE_RENDUE, TypeProcedure.CIVILE, dateJugement)).toHaveLength(0)
    const appel = calculerDelais(TypeEvenement.ORDONNANCE_RENDUE, TypeProcedure.CIVILE, dateJugement, null, { notification })[0]
    expect(appel.dateLimite.toISOString().startsWith('2024-02-16')).toBe(true)
  })

  it('RENVOI_SIMPLE et AUTRE : aucun délai', () => {
    expect(calculerDelais(TypeEvenement.RENVOI_SIMPLE, TypeProcedure.CIVILE, dateJugement)).toHaveLength(0)
    expect(calculerDelais(TypeEvenement.AUTRE, TypeProcedure.CIVILE, dateJugement)).toHaveLength(0)
  })

  it('marque critique un délai proche', () => {
    const notif = new Date(Date.now() - 8 * 86_400_000)
    const opp = calculerDelais(TypeEvenement.JUGEMENT_RENDU, TypeProcedure.CIVILE, notif, null, { notification: notif }).find((d) => d.typeDelai === TypeDelai.OPPOSITION)
    expect(opp?.estCritique).toBe(true)
  })
})

describe('camp et résultat (M-11)', () => {
  it('opposition : réservée au défendeur défaillant', () => {
    expect(campPour(TypeDelai.OPPOSITION, 'DEMANDEUR', null)).toBe('SURVEILLER')
  })
  it('jugement favorable : on surveille le recours de l’adversaire', () => {
    expect(campPour(TypeDelai.APPEL, 'DEMANDEUR', 'FAVORABLE')).toBe('SURVEILLER')
  })
  it('jugement défavorable : c’est à nous d’agir', () => {
    expect(campPour(TypeDelai.APPEL, 'DEMANDEUR', 'DEFAVORABLE')).toBe('AGIR')
  })
  it('déduit un rejet de la demande du demandeur', () => {
    expect(deduireResultat('رفض الطلب', 'DEMANDEUR')).toBe('DEFAVORABLE')
  })
})
