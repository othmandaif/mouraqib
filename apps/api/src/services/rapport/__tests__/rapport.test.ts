import { debutPeriode, finBilan, resumeSimple } from '../rapport'
import { lirePreferences, PreferencesSchema, PREFERENCES_DEFAUT } from '../../alerts/preferences'

const c = {
  chiffres: { actifs: 12, nouveaux: 1, actes: 3, jugements: 1, renvois: 2, audiencesAVenir: 1, delaisAVenir: 1, dormants: 0 }, jugements: [], audiences: [], renvois: [],
  delais: [{ dossierId: 'd', numero: '2026/1201/55', titre: null, tribunal: 't', date: '2026-12-28T23:59:59.000Z', detail: 'Appel' }], finances: { encaisse: 0, facture: 0, impaye: 5, enRetard: 2 },
}
describe('rapport sans IA', () => {
  it('français', () => {
    const r = resumeSimple(c, 'JOUR', 'fr')
    expect(r.resume).toContain('3 nouveaux actes sur 12 dossiers suivis, dont 1 décision et 2 renvois'); expect(r.resume).not.toMatch(/[\u0600-\u06ff]/)
    expect(r.priorites).toEqual(['Appel : dossier 2026/1201/55, dernier jour le 28/12.', '2 factures en retard de paiement à relancer.'])
  })
  it('arabe', () => expect(resumeSimple(c, 'SEMAINE', 'ar').resume).toMatch(/هذا الأسبوع: 3 إجراءات جديدة/))
})
it('préférences enregistrées avant le rapport : valeurs par défaut, autres choix gardés', () => {
  const { rapport: _r, ...anciennes } = { ...PREFERENCES_DEFAUT, digestHeure: '08:00' }
  expect(lirePreferences(anciennes)).toMatchObject({ digestHeure: '08:00', rapport: { frequence: 'SEMAINE', heure: '18:00' } })
  expect(PreferencesSchema.safeParse(anciennes).success).toBe(true)
  expect(lirePreferences({ rapport: { frequence: 'JOUR' } }).rapport).toMatchObject({ frequence: 'JOUR', jour: 5 })
})
describe('bilan du mois', () => {
  it('le mois écoulé pendant les cinq premiers jours, sinon le mois en cours', () => {
    const debutFin = (iso: string) => { const fin = finBilan(new Date(iso)); return [debutPeriode('MOIS', fin).toISOString(), fin.toISOString()] }
    expect(debutFin('2027-01-01T18:00:00Z')).toEqual(['2026-12-01T00:00:00.000Z', '2026-12-31T23:59:59.999Z'])
    expect(debutFin('2026-12-29T10:00:00Z')).toEqual(['2026-12-01T00:00:00.000Z', '2026-12-29T10:00:00.000Z'])
  })
  it('audiences, délais traités ou passés, sommes encaissées', () => {
    const m = { ...c, bilan: { audiences: 14, audiencesTrouvees: 6, delaisFaits: 5, delaisExpires: 1 }, finances: { encaisse: 1_250_000, facture: 0, impaye: 0, enRetard: 0 } }
    const fr = resumeSimple(m, 'MOIS', 'fr')
    expect(fr.resume).toMatch(/^Ce mois : 14 audiences, .*5 délais traités et 1 délai passé sans être coché\. Encaissé : 12.500,00/)
    expect(fr.priorites[0]).toContain('délais passés')
    const ar = resumeSimple(m, 'MOIS', 'ar').resume
    expect(ar).toContain('هذا الشهر: 14 جلسةً'); expect(ar).toContain('المبالغ المحصّلة')
  })
  it('envoi : oui par défaut, non pour qui a coupé les rapports', () => {
    expect(lirePreferences({}).rapport.mensuel).toBe(true)
    expect(lirePreferences({ rapport: { frequence: 'JAMAIS' } }).rapport.mensuel).toBe(false)
    expect(lirePreferences({ rapport: { frequence: 'JAMAIS', mensuel: true } }).rapport.mensuel).toBe(true)
  })
})
