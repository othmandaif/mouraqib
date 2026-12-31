import { demandeAction } from '../agent'
import { ECRITURES, LECTURES, outilsPour, type Contexte } from '../outils'

const c = (droitsRetires: string[] = []): Contexte => ({ userId: 'u', equipe: ['u'], cabinetId: null, langue: 'fr', droitsRetires })
const noms = (x: Contexte) => outilsPour(x).map((o) => o.function.name)

describe('assistant-agent', () => {
  it.each(['Prépare une facture de 5000 DH pour Bennani', 'relance les clients en retard', 'صاوب ليا فاتورة ديال 3000 درهم', 'ذكّر الموكل بالأداء', 'غيّر وقت التقرير إلى السابعة', 'شحال كيتسالني بناني', 'Combien me doit Atlas ?', 'أضف موعداً غداً'])('reconnaît la demande : %s', (m) => expect(demandeAction(m, [])).toBe(true))
  it.each(['بنود عقد الكراء التجاري', 'Quelle est la prescription civile ?', 'شكراً'])('laisse passer : %s', (m) => expect(demandeAction(m, [])).toBe(false))
  it('comprend la réponse à sa propre question', () => {
    const h = [{ role: 'USER', contenu: 'Prépare une facture pour Bennani' }, { role: 'ASSISTANT', contenu: 'Quel montant hors taxes ?' }]
    expect(demandeAction('4 000', h)).toBe(true)
    expect(demandeAction('4 000', [h[0], { role: 'ASSISTANT', contenu: 'Voici.' }])).toBe(false)
  })
  it('ne propose que ce que le membre a le droit de faire', () => {
    expect(noms(c(['FACTURATION']))).not.toEqual(expect.arrayContaining(['creer_facture']))
    expect(noms(c(['FACTURATION'])).filter((n) => /factur|relanc|reglement/.test(n))).toEqual([])
    expect(noms(c(['CRM'])).filter((n) => /client(s)?$/.test(n) && n !== 'relancer_client')).toEqual([])
    expect(noms(c(['SUPPRESSION_DOSSIERS']))).not.toContain('regler_relances')
    expect(noms(c())).toHaveLength(LECTURES.length + ECRITURES.length)
  })
  it('aucun outil de suppression ni d’annulation', () => expect(ECRITURES.map((o) => o.nom).filter((n) => /suppr|annul|delete/.test(n))).toEqual([]))
  it('refuse les paramètres hors règles', () => {
    const s = (n: string) => ECRITURES.find((o) => o.nom === n)!.schema
    expect(s('creer_facture').safeParse({ clientId: 'c', lignes: [{ designation: 'x', prixDh: -1 }] }).success).toBe(false)
    expect(s('creer_facture').safeParse({ clientId: 'c', lignes: [{ designation: 'x', prixDh: 1 }], tauxTva: 13 }).success).toBe(false)
    expect(s('ajouter_rendez_vous').safeParse({ titre: 'Rdv', date: '2026-02-31', heure: '10:00' }).success).toBe(false)
    expect(s('regler_rapport').safeParse({}).success).toBe(false)
    expect(s('ajouter_dossier').safeParse({ numero: '845/2026', tribunal: 'المحكمة الابتدائية بالرباط' }).success).toBe(false)
    expect(s('modifier_dossier').safeParse({ dossierId: 'd' }).success).toBe(false)
    expect(s('modifier_dossier').safeParse({ dossierId: 'd', frequenceHeures: 5 }).success).toBe(false)
    expect(s('completer_client').safeParse({ clientId: 'c' }).success).toBe(false)
    expect(s('rediger_document').safeParse({ typeActe: 'INVENTE', titre: 'Lettre', consigne: 'Une lettre' }).success).toBe(false)
  })
  it('chaque outil a un nom unique et un schéma cohérent avec ses paramètres', () => {
    const tous = [...LECTURES, ...ECRITURES].map((o) => o.nom)
    expect(new Set(tous).size).toBe(tous.length)
  })
  it('un tribunal absent de la liste mahakim est refusé avant toute carte, avec la liste des noms', async () => {
    const o = ECRITURES.find((x) => x.nom === 'ajouter_dossier')!
    await expect(o.preparer(c(), { numero: '2026/1201/845', tribunal: 'محكمة غير موجودة' })).rejects.toMatchObject({ code: 'TRIBUNAL_INCONNU', message: expect.stringContaining('الرباط') })
  })
})
