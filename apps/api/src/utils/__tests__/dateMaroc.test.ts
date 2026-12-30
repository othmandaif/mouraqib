import { readFileSync } from 'fs'
import { join } from 'path'
import { describe, it, expect } from 'vitest'
import { finDeDelai, joursCalendaires, dernierJourOuvrable, estJourNonOuvrable, jourFerie, finLegale, finDeJourMaroc, instantMaroc, decalageMaroc, fuseauMaroc } from '../dateMaroc'

describe('dateMaroc', () => {
  it("le délai court jusqu'à 23:59:59 heure du Maroc du dernier jour (UTC+1)", () => {
    const fin = finDeDelai(new Date('2024-01-15T00:00:00Z'), 30)
    expect(fin.toISOString()).toBe('2024-02-14T22:59:59.000Z')
  })

  it('pendant Ramadan (UTC+0) aussi', () => {
    const fin = finDeDelai(new Date('2024-03-10T09:00:00Z'), 10)
    expect(fin.toISOString()).toBe('2024-03-20T23:59:59.000Z')
  })

  it('un jugement publié tard le soir compte sur le jour marocain (avant le passage à GMT)', () => {
    // 23:30 UTC le 9 = 00:30 le 10 au Maroc (UTC+1) → départ le 10
    const fin = finDeDelai(new Date('2026-06-09T23:30:00Z'), 10)
    expect(fin.toISOString()).toBe('2026-06-20T22:59:59.000Z')
  })

  it('depuis le 20/09/2026, le Maroc est à GMT toute l’année', () => {
    // 23:30 UTC le 9 = 23:30 le 9 au Maroc → départ le 9, fin le 19 à 23:59:59 UTC
    const fin = finDeDelai(new Date('2026-10-09T23:30:00Z'), 10)
    expect(fin.toISOString()).toBe('2026-10-19T23:59:59.000Z')
    expect(decalageMaroc(new Date('2026-12-20T12:00:00Z'))).toBe(0)
    expect(fuseauMaroc(new Date('2026-06-01T00:00:00Z'))).toBe('Africa/Casablanca')
  })

  it("le dernier jour n'est pas « expiré » le matin même", () => {
    const limite = finDeJourMaroc(new Date('2026-10-20T10:00:00Z'))
    const matin = new Date('2026-10-20T07:00:00Z')
    expect(limite > matin).toBe(true)
    expect(joursCalendaires(limite, matin)).toBe(0)
    expect(joursCalendaires(limite, new Date('2026-10-18T21:00:00Z'))).toBe(2)
    expect(joursCalendaires(limite, new Date('2026-10-21T08:00:00Z'))).toBe(-1)
  })

  it('jours non ouvrables : week-end et fêtes fixes', () => {
    expect(estJourNonOuvrable(new Date('2026-10-24T10:00:00Z'))).toBe(true) // samedi
    expect(estJourNonOuvrable(new Date('2026-11-18T10:00:00Z'))).toBe(true) // fête de l'indépendance
    expect(estJourNonOuvrable(new Date('2026-10-22T10:00:00Z'))).toBe(false) // jeudi
  })

  it('rappel ramené au vendredi si le dernier jour est un dimanche', () => {
    const d = dernierJourOuvrable(new Date('2026-10-25T12:00:00Z')) // dimanche
    expect(joursCalendaires(d, new Date('2026-10-23T08:00:00Z'))).toBe(0) // vendredi 23
  })

  it("heure d'audience lue sur mahakim : 10:30 au Maroc = 09:30 UTC avant le passage à GMT", () => {
    expect(instantMaroc(2026, 6, 22, 10, 30).toISOString()).toBe('2026-06-22T09:30:00.000Z')
  })

  it("heure d'audience lue sur mahakim : 10:30 au Maroc = 10:30 UTC depuis le passage à GMT", () => {
    expect(instantMaroc(2026, 10, 22, 10, 30).toISOString()).toBe('2026-10-22T10:30:00.000Z')
  })

  it('fêtes religieuses et nouvelles fêtes nationales', () => {
    expect(jourFerie(new Date('2026-05-27T10:00:00Z'))?.fr).toContain('Adha')
    expect(jourFerie(new Date('2026-10-31T10:00:00Z'))?.fr).toContain('Unité')
    expect(jourFerie(new Date('2025-10-31T10:00:00Z'))).toBeNull() // fête créée en 2026
    expect(jourFerie(new Date('2027-03-10T10:00:00Z'))?.prevu).toBe(true)
  })

  it('dernier jour utile : reculé avant une fête, avec une marge si elle est seulement prévue', () => {
    // Vendredi 06/11/2026 : Marche verte → jeudi 5
    expect(dernierJourOuvrable(new Date('2026-11-06T12:00:00Z')).toISOString().slice(0, 10)).toBe('2026-11-05')
    // Fitr prévu les 10 et 11/03/2027 (± 1 jour) : limite le 11 → lundi 8
    expect(dernierJourOuvrable(new Date('2027-03-11T12:00:00Z')).toISOString().slice(0, 10)).toBe('2027-03-08')
  })

  it('fin légale : une fête prévue ne repousse pas la date', () => {
    expect(finLegale(new Date('2027-02-07T10:00:00Z'), 30).toISOString().slice(0, 10)).toBe('2027-03-10')
    // Arrêt 687/2 du 26/12/2013 : notification 19/12/2012, 30 jours → lundi 21/01/2013
    expect(finLegale(new Date('2012-12-19T10:00:00Z'), 30).toISOString().slice(0, 10)).toBe('2013-01-21')
  })

  it('la copie du site est identique', () => {
    const lire = (p: string) => readFileSync(join(__dirname, p), 'utf8')
    expect(lire('../../../../web/lib/feries.json')).toBe(lire('../feries.json'))
  })
})
