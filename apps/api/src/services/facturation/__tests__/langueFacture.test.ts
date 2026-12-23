import { readFileSync } from 'fs'
import { join } from 'path'
import { corpsFacture, htmlFacture, montant, type FactureDocument } from '../documentFacture'
import { autreLangue, localiser, traductionConnue } from '../langue'
import { modeleMessage } from '../messages'

const f = (langue: string, designation: string, o: Partial<FactureDocument> = {}): FactureDocument => ({
  type: 'NOTE_HONORAIRES', statut: 'EMISE', numero: '2026-0007', langue, dateEmission: new Date('2026-12-01T12:00:00Z'), dateEcheance: new Date('2026-12-31T12:00:00Z'),
  lignes: [{ designation, quantite: 1.5, prixUnitaireCentimes: 1_000_000 }], tauxTva: 20, remiseCentimes: 50_000, provisionCentimes: 100_000, totalHtCentimes: 1_450_000, tvaCentimes: 290_000, totalTtcCentimes: 1_740_000,
  modePaiement: null, notes: null, dossier: { numeroDossier: '2026/1201/55' }, ...o,
})
const cabFr = { nom: 'Cabinet Alaoui', barreau: 'Barreau de Rabat', adresse: '12, avenue Fal Ould Oumeir', ville: 'Rabat', ice: '001234567000089', identifiantFiscal: '1', rib: '011 780 0000', banque: 'Banque', telephone: '0600000000', email: 'a@b.ma' }
const cabAr = { ...cabFr, nom: 'مكتب العلوي', barreau: 'هيئة المحامين بالرباط', adresse: 'شارع فال ولد عمير', ville: 'الرباط', banque: 'البنك' }
const texteSeul = (h: string) => h.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ')

describe('langue de la facture', () => {
  for (const type of ['FACTURE', 'NOTE_HONORAIRES', 'AVOIR']) for (const simple of [false, true]) {
    it(`${type} en français : aucun caractère arabe (${simple ? 'Word' : 'PDF'})`, () => {
      const t = texteSeul(corpsFacture(f('fr', 'Honoraires', { type, modePaiement: 'Virement', notes: 'Merci', factureOrigine: { numero: '2026-0001' } }), cabFr, { nom: 'Karim Bennani', cin: 'A1' }, simple))
      expect(t).not.toMatch(/[\u0600-\u06ff]/)
      expect(t).toContain('dix-sept mille quatre cents dirhams')
    })
    it(`${type} en arabe : aucun mot français (${simple ? 'Word' : 'PDF'})`, () => {
      const t = texteSeul(corpsFacture(f('ar', 'أتعاب', { type, modePaiement: 'شيك', factureOrigine: { numero: '2026-0001' } }), cabAr, { type: 'SOCIETE', nom: 'شركة الأطلس', ice: '1', rc: '2', representant: 'كريم' }, simple))
      expect(t.replace(/\b(ICE|RIB)\b|\S+@\S+/g, '')).not.toMatch(/[A-Za-z]{2,}/)
      expect(t).toContain('درهم')
    })
  }
  it('échappe le texte saisi', () => expect(htmlFacture(f('fr', '<img src=x onerror=alert(1)>'), cabFr, { nom: '<b>x' })).not.toMatch(/<img|<b>x/))
  it('détecte le texte de l’autre langue', () => {
    expect(autreLangue('أتعاب', 'fr')).toBe(true); expect(autreLangue('Honoraires', 'ar')).toBe(true)
    expect(autreLangue('ICE 001 RIB SARL a@b.ma', 'ar')).toBe(false); expect(autreLangue('2026/1201/55', 'ar')).toBe(false)
  })
  it('emploie l’écriture enregistrée seulement si l’original est dans l’autre langue', () => {
    expect(localiser({ nom: 'شركة الأطلس', ville: 'Rabat' }, { fr: { nom: 'Atlas SARL', ville: 'x' } }, 'fr')).toEqual({ nom: 'Atlas SARL', ville: 'Rabat' })
    expect(localiser({ nom: 'شركة' }, null, 'fr')).toEqual({ nom: 'شركة' })
  })
  it('traduit sans IA les mentions courantes et les villes', () => {
    expect(traductionConnue('أتعاب', 'fr')).toBe('Honoraires'); expect(traductionConnue('الدار البيضاء', 'fr')).toBe('Casablanca')
    expect(traductionConnue('هيئة المحامين بالرباط', 'fr')).toBe('Barreau de Rabat'); expect(traductionConnue('fes', 'ar')).toBe('فاس'); expect(traductionConnue('شيء آخر', 'fr')).toBeNull()
  })
  it('messages au client dans une seule langue', () => {
    for (const n of [0, 1, 2, 3]) for (const r of [true, false]) {
      expect(modeleMessage(n, 'fr', r)).not.toMatch(/[\u0600-\u06ff]/)
      expect(modeleMessage(n, 'ar', r).replace(/\{\w+\}/g, '')).not.toMatch(/[A-Za-z]/)
      for (const l of ['fr', 'ar'] as const) for (const c of ['{client}', '{facture}', '{reste}', '{echeance}', '{lien}']) expect(modeleMessage(n, l, r)).toContain(c)
    }
  })
  it('écrit les montants', () => { expect(montant(123456789, 'fr')).toBe('1\u00a0234\u00a0567,89 DH'); expect(montant(-5000)).toBe('−50,00') })
  it('les deux copies du montant en lettres sont identiques', () => {
    const api = readFileSync(join(__dirname, '../montantEnLettres.ts'), 'utf8').replace(/\r/g, '').split('\n').slice(1).join('\n')
    expect(api.trim()).toBe(readFileSync(join(__dirname, '../../../../../web/lib/montantEnLettres.ts'), 'utf8').replace(/\r/g, '').trim())
  })
})
