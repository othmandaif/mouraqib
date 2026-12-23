import { resumeSimple } from '../rapport'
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
