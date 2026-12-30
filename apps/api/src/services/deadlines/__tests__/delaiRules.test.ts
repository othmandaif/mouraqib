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
    const notif = new Date(Date.now() - 12 * 86_400_000)
    const opp = calculerDelais(TypeEvenement.JUGEMENT_RENDU, TypeProcedure.CIVILE, notif, null, { notification: notif }).find((d) => d.typeDelai === TypeDelai.OPPOSITION)
    expect(opp?.estCritique).toBe(true)
  })
})

describe('loi applicable selon la date de la DÉCISION (art. 643, loi 58.25)', () => {
  const duree = (type: TypeEvenement, proc: TypeProcedure, decision: string, delai: TypeDelai, o: object = {}) => {
    const d = calculerDelais(type, proc, new Date(decision), null, { notification: new Date('2026-10-01T10:00:00Z'), ...o }).find((x) => x.typeDelai === delai)
    return d && { jours: d.regle.dureeJours, article: d.regle.article }
  }
  const J = TypeEvenement.JUGEMENT_RENDU, O = TypeEvenement.ORDONNANCE_RENDUE
  const AVANT = '2026-08-20T10:00:00Z', APRES = '2026-09-10T10:00:00Z'

  it('famille : 15 jours avant, 30 jours après', () => {
    expect(duree(J, TypeProcedure.FAMILLE, AVANT, TypeDelai.APPEL)?.jours).toBe(15)
    expect(duree(J, TypeProcedure.FAMILLE, APRES, TypeDelai.APPEL)?.jours).toBe(30)
  })
  it('commerce : 15 jours avant, 30 après avec un rappel prudent', () => {
    expect(duree(J, TypeProcedure.COMMERCIALE, AVANT, TypeDelai.APPEL)?.jours).toBe(15)
    expect(duree(J, TypeProcedure.COMMERCIALE, APRES, TypeDelai.APPEL)?.jours).toBe(30)
    const d = calculerDelais(J, TypeProcedure.COMMERCIALE, new Date(APRES), null, { notification: new Date(APRES) })
    expect(d[0].regle.rappelApresJours).toBe(10)
  })
  it('opposition : 10 jours avant, 15 après', () => {
    expect(duree(J, TypeProcedure.CIVILE, AVANT, TypeDelai.OPPOSITION)).toEqual({ jours: 10, article: 'art. 130, CPC 1974' })
    expect(duree(J, TypeProcedure.CIVILE, APRES, TypeDelai.OPPOSITION)).toEqual({ jours: 15, article: 'art. 200, loi 58.25' })
  })
  it('décision ancienne notifiée après le 24/08/2026 : ancien code', () => {
    expect(duree(J, TypeProcedure.CIVILE, AVANT, TypeDelai.APPEL)?.article).toBe('art. 134, CPC 1974')
  })
  it('injonction de payer : opposition, pas d’appel', () => {
    expect(duree(O, TypeProcedure.CIVILE, APRES, TypeDelai.OPPOSITION, { texte: 'أمر بالأداء' })?.jours).toBe(15)
    expect(duree(O, TypeProcedure.CIVILE, APRES, TypeDelai.APPEL, { texte: 'أمر بالأداء' })).toBeUndefined()
  })
  it('refus d’une ordonnance sur requête : 7 jours du prononcé, sans attendre de notification', () => {
    const d = calculerDelais(O, TypeProcedure.CIVILE, new Date(APRES), null, { texte: 'رفض الأمر المبني على طلب' })
    expect(d).toHaveLength(1)
    expect(d[0].dateLimite.toISOString().slice(0, 10)).toBe('2026-09-17')
  })
  it('pénal : 10 jours du prononcé, signalé à confirmer', () => {
    const d = calculerDelais(J, TypeProcedure.PENALE, new Date(APRES), null, {})
    expect(d.map((x) => x.dateLimite.toISOString().slice(0, 10))).toEqual(['2026-09-20'])
    expect(d[0].description).toContain('à confirmer')
    expect(d[0].descriptionAr).toContain('10 أيام')
  })
  it('exemple de la fiche : notification 18/11/2026, 30 jours → 18/12 retenu, fin légale 21/12', () => {
    const d = calculerDelais(J, TypeProcedure.CIVILE, new Date('2026-11-01T10:00:00Z'), null, { notification: new Date('2026-11-18T10:00:00Z') })[0]
    expect(d.dateLimite.toISOString().slice(0, 10)).toBe('2026-12-18')
    expect(d.finLegale.toISOString().slice(0, 10)).toBe('2026-12-21')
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

describe('délais plus courts que le droit commun', () => {
  const rendu = new Date('2026-10-01'), avis = new Date('2026-10-20')
  const regles = (procedure: TypeProcedure, texte: string, o: { objet?: string; courAppel?: boolean; rendu?: Date } = {}) =>
    calculerDelais(TypeEvenement.JUGEMENT_RENDU, procedure, o.rendu ?? rendu, null, { notification: avis, texte, ...o }).map((d) => [d.typeDelai, d.regle.dureeJours, d.regle.article])

  it('jugement sur opposition à une injonction de payer : 15 jours (art. 242)', () => {
    expect(regles(TypeProcedure.CIVILE, 'برفض التعرض وتأييد الأمر بالأداء المتعرض عليه')).toEqual([['APPEL', 15, 'art. 242, loi 58.25']])
    expect(regles(TypeProcedure.COMMERCIALE, 'بقبول التعرض شكلا', { objet: 'التعرض على الأمر بالأداء' })[0][1]).toBe(15)
    expect(regles(TypeProcedure.CIVILE, 'وأمر بأداء المدعى عليه مبلغ 5000 درهم')[0][1]).toBe(30) // pas une injonction de payer
  })
  it('compétence matérielle seule : 10 jours (art. 27) ; avec le fond : 30 jours', () => {
    expect(regles(TypeProcedure.CIVILE, 'بعدم الاختصاص النوعي لهذه المحكمة')).toEqual([['APPEL', 10, 'art. 27, loi 58.25']])
    expect(regles(TypeProcedure.CIVILE, 'برد الدفع بعدم الاختصاص النوعي وفي الموضوع بأداء المدعى عليه')[0][1]).toBe(30)
    expect(regles(TypeProcedure.CIVILE, 'بعدم الاختصاص المكاني')[0][1]).toBe(30)
  })
  it("état civil : 15 jours (art. 279), pas une simple mention de l'officier d'état civil", () => {
    expect(regles(TypeProcedure.FAMILLE, 'بقبول الطلب', { objet: 'إصلاح خطأ في الحالة المدنية' })).toEqual([['APPEL', 15, 'art. 279, loi 58.25']])
    expect(regles(TypeProcedure.FAMILLE, 'بالتطليق وإرسال ملخص الحكم إلى ضابط الحالة المدنية')[0][1]).toBe(30)
  })
  it('difficultés des entreprises : appel et cassation en 10 jours, en matière commerciale seulement', () => {
    expect(regles(TypeProcedure.COMMERCIALE, 'بفتح مسطرة التصفية القضائية في مواجهة الشركة')).toEqual([['APPEL', 10, 'art. 764, code de commerce']])
    expect(regles(TypeProcedure.COMMERCIALE, 'بتأييد الحكم', { objet: 'صعوبات المقاولة', courAppel: true })).toEqual([['CASSATION', 10, 'art. 766, code de commerce']])
    expect(regles(TypeProcedure.COMMERCIALE, 'بأداء الشركة في شخص سنديك التصفية القضائية')[0][1]).toBe(30)
  })
})
