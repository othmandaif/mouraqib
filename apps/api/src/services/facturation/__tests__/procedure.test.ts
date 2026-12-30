import { PROCEDURE_DEFAUT, ProcedureSchema, prochaineEtape, type Etape, type MessagePasse } from '../procedure'
import { choisirCanal } from '../envoi'
import { aEnvoyerMaintenant } from '../relancesAuto'
import { resteDu, type FactureComplete } from '../factures'
import { idDuJetonFacture, jetonFacture } from '../lienFacture'
import { expediteur } from '../../email/emailService'

const J = 86_400_000
const maintenant = new Date('2026-12-16T10:00:00Z')
const ilYA = (n: number) => new Date(maintenant.getTime() - n * J)
const etapes: Etape[] = [{ jours: -3, canal: 'EMAIL', ton: 1 }, { jours: 3, canal: 'EMAIL', ton: 1 }, { jours: 15, canal: 'WHATSAPP', ton: 2 }, { jours: 30, canal: 'EMAIL', ton: 3 }]
const passe = (etape: number | null, jours: number, o: Partial<MessagePasse> = {}): MessagePasse => ({ niveau: 1, etape, statut: 'ENVOYEE', createdAt: ilYA(jours), ...o })

describe('prochaine étape de relance', () => {
  it('avant l’échéance : le rappel préalable attend son jour', () => {
    expect(prochaineEtape(etapes, ilYA(-10), [], maintenant)).toEqual({ rang: 0, dansJours: 7 })
    expect(prochaineEtape(etapes, ilYA(-3), [], maintenant)).toEqual({ rang: 0, dansJours: 0 })
  })
  it('une vieille facture commence par la première relance, jamais par la dernière', () => expect(prochaineEtape(etapes, ilYA(200), [], maintenant)).toEqual({ rang: 1, dansJours: -197 }))
  it('garde l’écart prévu même si l’étape précédente est partie en retard', () => {
    expect(prochaineEtape(etapes, ilYA(200), [passe(1, 1)], maintenant)).toEqual({ rang: 2, dansJours: 11 })
    expect(prochaineEtape(etapes, ilYA(200), [passe(1, 12)], maintenant)).toEqual({ rang: 2, dansJours: 0 })
  })
  it('une relance à la main compte aussi, l’envoi de la facture non', () => {
    expect(prochaineEtape(etapes, ilYA(10), [passe(null, 0)], maintenant)!.dansJours).toBeGreaterThan(0)
    expect(prochaineEtape(etapes, ilYA(10), [passe(null, 0, { niveau: 0 })], maintenant)!.dansJours).toBeLessThanOrEqual(0)
  })
  it('un échec ne fait pas avancer ; après la dernière étape, plus rien', () => {
    expect(prochaineEtape(etapes, ilYA(10), [passe(1, 1, { statut: 'ECHEC' })], maintenant)!.rang).toBe(1)
    expect(prochaineEtape(etapes, ilYA(100), [passe(3, 5)], maintenant)).toBeNull()
  })
})

describe('procédure', () => {
  it('trie les étapes et refuse deux relances trop proches', () => {
    expect(ProcedureSchema.parse({ ...PROCEDURE_DEFAUT, etapes: [etapes[3], etapes[1]] }).etapes.map((e) => e.jours)).toEqual([3, 30])
    expect(ProcedureSchema.safeParse({ ...PROCEDURE_DEFAUT, etapes: [etapes[1], { ...etapes[1], jours: 4 }] }).success).toBe(false)
  })
  it('rien d’automatique par défaut', () => { expect(PROCEDURE_DEFAUT.relanceAuto).toBe(false); expect(PROCEDURE_DEFAUT.envoiAuto).toBe(false) })
})

const facture = (o: Partial<FactureComplete> & { tel?: string | null; mail?: string | null }) => ({ id: 'f', statut: 'EMISE', type: 'FACTURE', dateEmission: ilYA(60), dateEcheance: ilYA(20), relances: [], client: { telephone: o.tel ?? null, email: o.mail ?? null }, ...o }) as unknown as FactureComplete
const p = (whatsappMode: 'PERSONNEL' | 'SERVICE', e = etapes.slice(1)) => ({ ...PROCEDURE_DEFAUT, whatsappMode, etapes: e })
const tout = { email: true, service: true }

describe('envoi automatique', () => {
  it('jamais par le WhatsApp personnel de l’avocat ; l’autre canal prend le relais si le contact existe', () => {
    expect(choisirCanal(facture({ tel: '0612345678', mail: null }), p('PERSONNEL'), 'WHATSAPP', tout)).toBeNull()
    expect(choisirCanal(facture({ tel: '0612345678', mail: null }), p('SERVICE'), 'EMAIL', tout)).toBe('WHATSAPP')
    expect(choisirCanal(facture({ tel: '0612345678', mail: 'a@b.ma' }), p('SERVICE'), 'WHATSAPP', { email: true, service: false })).toBe('EMAIL')
  })
  it('étape WhatsApp personnelle non faite : la suivante part à sa date seulement', () => {
    const e: Etape[] = [{ jours: 3, canal: 'WHATSAPP', ton: 1 }, { jours: 30, canal: 'EMAIL', ton: 3 }]
    expect(aEnvoyerMaintenant(facture({ tel: '0612345678', mail: 'a@b.ma' }), p('PERSONNEL', e), maintenant, tout)).toBeNull()
    expect(aEnvoyerMaintenant(facture({ tel: '0612345678', mail: 'a@b.ma', dateEcheance: ilYA(31) }), p('PERSONNEL', e), maintenant, tout)).toMatchObject({ rang: 1, canal: 'EMAIL', ton: 3 })
  })
  it('trois échecs : l’étape est passée', () => {
    const relances = [{ niveau: 1, etape: 0, statut: 'ECHEC', essais: 3, createdAt: ilYA(20) }] as unknown as FactureComplete['relances']
    expect(aEnvoyerMaintenant(facture({ mail: 'a@b.ma', relances }), p('SERVICE'), maintenant, tout)).toMatchObject({ rang: 1 })
  })
})

it('la provision déduite n’est jamais réclamée deux fois', () => {
  const b = { totalTtcCentimes: 1000, provisionCentimes: 300, dateEmission: ilYA(10) }
  expect(resteDu({ ...b, reglements: [] })).toBe(700)
  expect(resteDu({ ...b, reglements: [{ montantCentimes: 300, date: ilYA(12) }, { montantCentimes: 200, date: ilYA(1) }] })).toBe(500)
})

it('le lien public est signé', () => {
  process.env.JWT_SECRET ??= 'x'.repeat(40)
  expect(idDuJetonFacture(jetonFacture('abc'))).toBe('abc')
  expect(idDuJetonFacture(jetonFacture('abc').replace('abc', 'abd'))).toBeNull()
  expect(idDuJetonFacture('abc')).toBeNull()
})

it('l’expéditeur ne laisse passer ni retour à la ligne ni adresse', () => {
  process.env.EMAIL_FROM = 'MalafiPro <noreply@malafipro.ma>'
  expect(expediteur('Cabinet "X"\r\nBcc: a@b.c <z@z.z>')).toBe('"Cabinet X Bcc: a@b.c z@z.z via MalafiPro" <noreply@malafipro.ma>')
  expect(expediteur()).toBe('MalafiPro <noreply@malafipro.ma>')
})
