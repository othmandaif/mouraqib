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

describe('dossiers non vérifiés sur mahakim', () => {
  it('seuls : le message le dit et mène à leur liste', () => {
    const b = composerBulletin({ langue: 'ar', nouvelles: [], nonVerifies: 3 })
    expect(b.texte).toContain('*3 ملفات دون مراجعة على محاكم منذ أكثر من يومين*')
    expect(b.legende).toMatch(/onglet=nonverifies$/)
    expect(composerBulletin({ langue: 'fr', nouvelles: [], nonVerifies: 1 }).texte).toContain('1 dossier non vérifié sur mahakim')
  })
  it('avec des nouvelles : une ligne de plus, après les délais', () => {
    const b = composerBulletin({ langue: 'fr', nouvelles: [jugement, delai(6)], nonVerifies: 2 })
    expect(b.legende).toContain('3 nouveautés')
    expect(b.texte.indexOf('2 dossiers non vérifiés')).toBeLessThan(b.texte.indexOf('Jugement rendu'))
    expect(b.legende).toMatch(/\/alertes$/)
  })
})

describe('nouvelles de la nuit', () => {
  const p = { ...PREFERENCES_DEFAUT, digestHeure: '09:00' } // Maroc = UTC depuis le 20/09/2026
  const a = (h: string, q = p) => nouvellesRetenues(q, new Date(`2026-12-29T${h}:00Z`))
  it("attendent l'heure du résumé, puis partent dans la journée", () => expect(['03:00', '08:55', '09:00', '15:00', '21:30'].map((h) => a(h))).toEqual([true, true, false, false, true]))
  it('sans résumé : dès la fin des heures calmes', () => expect(a('07:05', { ...p, digestActif: false })).toBe(false))
  it('première audience en appel et relance d’un suivi', () => {
    const appel: Nouvelle = { ...audience, evenement: { ...audience.evenement!, premiereAudience: true } }
    const pv: Nouvelle = { dossierId: 's', numero: '1234/2026', tribunal: '', suivi: { type: 'PV' } }
    expect(composerBulletin({ langue: 'ar', nouvelles: [appel] }).texte).toContain('أول جلسة استئنافية')
    const seul = composerBulletin({ langue: 'ar', nouvelles: [pv] })
    expect(seul.texte).toContain('محضر \u20661234/2026\u2069 يحتاج مراجعة')
    expect(seul.legende).toMatch(/\/suivis\?type=PV$/)
    expect(composerBulletin({ langue: 'fr', nouvelles: [{ ...pv, suivi: { type: 'PV', statut: 'PV_DOSSIER' } }] }).texte).toContain('Dossier ouvert au tribunal')
    expect(composerBulletin({ langue: 'fr', nouvelles: [pv, appel] }).legende).toMatch(/\/alertes$/)
  })
})
