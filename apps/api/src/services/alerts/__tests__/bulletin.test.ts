import { describe, it, expect } from 'vitest'
import { composerBulletin, type Nouvelle } from '../bulletin'
import { nouvellesRetenues, PREFERENCES_DEFAUT } from '../preferences'
import { finDeDelai } from '../../../utils/dateMaroc'

const base = { numero: '2026/1801/77', tribunal: 'ابتدائية الرباط' }
const jugement: Nouvelle = { ...base, dossierId: 'a', evenement: { typeEvenement: 'JUGEMENT_RENDU', dateAudience: null, dateNotification: null } }
const audience: Nouvelle = { ...base, dossierId: 'b', evenement: { typeEvenement: 'RENVOI_SIMPLE', dateAudience: new Date('2027-01-07T09:30:00Z'), dateNotification: null } }
const delai = (jours: number, dossierId = 'a'): Nouvelle => ({ ...base, dossierId, echeance: { description: 'أجل الاستئناف', dateLimite: finDeDelai(new Date(), jours), camp: 'AGIR' } })

describe('message WhatsApp groupé', () => {
  it('plusieurs nouvelles : un titre, le compte par genre, un lien vers les alertes', () => {
    const b = composerBulletin({ langue: 'ar', nouvelles: [jugement, audience, delai(6, 'c')], audiencesDuJour: 2 })
    expect(b.legende).toContain('*3 مستجدات في ملفاتكم*')
    expect(b.legende).toContain('أجل واحد · حكم واحد · جلسة واحدة')
    expect(b.legende).toContain('اليوم: جلستان')
    expect(b.legende).toMatch(/\/alertes$/)
    expect(b.texte.indexOf('أجل الاستئناف')).toBeLessThan(b.texte.indexOf('صدر حكم'))
    expect(b.texte).toContain('على \u206609:30\u2069')
  })
  it('un seul dossier : le lien ouvre ce dossier, numéro abrégé', () => {
    const b = composerBulletin({ langue: 'fr', nouvelles: [jugement] })
    expect(b.legende).toContain('1 nouveauté dans vos dossiers')
    expect(b.legende).toMatch(/\/dossiers\/a$/)
    expect(b.texte + b.html).not.toContain('2026/1801/77')
    expect(b.texte).toContain('…/1801/77')
  })
  it('délai urgent : le temps restant dans le titre', () => {
    const b = composerBulletin({ langue: 'ar', nouvelles: [jugement, { ...delai(1), urgent: true }] })
    expect(b.legende).toMatch(/^🔴 \*آخر أجل غداً\*\nأجل الاستئناف\n.*\n\+ مستجد واحد/)
    expect(b.params).toHaveLength(4)
  })
  it('longue liste coupée, texte échappé dans la carte', () => {
    const b = composerBulletin({ langue: 'ar', nouvelles: Array.from({ length: 12 }, (_, i) => ({ ...jugement, dossierId: String(i), tribunal: '<b>x' })) })
    expect(b.texte).toContain('+4 في التطبيق')
    expect(b.html).toContain('+8 في التطبيق')
    expect(b.html).not.toContain('<b>x')
  })
})

describe('nouvelles de la nuit', () => {
  const p = { ...PREFERENCES_DEFAUT, digestHeure: '09:00' } // Maroc = UTC depuis le 20/09/2026
  const a = (h: string, q = p) => nouvellesRetenues(q, new Date(`2026-12-29T${h}:00Z`))
  it("attendent l'heure du résumé, puis partent dans la journée", () => expect(['03:00', '08:55', '09:00', '15:00', '21:30'].map((h) => a(h))).toEqual([true, true, false, false, true]))
  it('sans résumé : dès la fin des heures calmes', () => expect(a('07:05', { ...p, digestActif: false })).toBe(false))
})
