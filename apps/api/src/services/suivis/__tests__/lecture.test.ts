import { describe, it, expect } from 'vitest'
import { etapeExecution, etapePv, lireNumeroPv, lisible } from '../lecture'
import { completerPv, lireCarte, lireLignesPv } from '../../scraper/suivisMahakim'
import { lirePanneaux, parseDateMahakim } from '../../scraper/mahakimScraper'

const table = (...l: string[][]) => `<table><tbody>${l.map((c) => `<tr>${c.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`

describe('onglets du portail', () => {
  it('civil : 4 colonnes ; pénal : 3 ; « لا توجد » n’est pas une ligne', () => {
    expect(lirePanneaux({ dossiersLies: table(['استئنافي', '2026/1201/9', '02/11/2026', 'محكمة الاستئناف بالرباط']) }).dossiersLies[0]).toMatchObject({ type: 'استئنافي', numeroDossier: '2026/1201/9' })
    expect(lirePanneaux({ dossiersLies: table(['2026/2601/9', '02/11/2026', 'محكمة الاستئناف بالرباط']) }).dossiersLies[0]).toEqual({ type: '', numeroDossier: '2026/2601/9', dateInscription: '02/11/2026', tribunal: 'محكمة الاستئناف بالرباط' })
    const vide = lirePanneaux({ recours: table(['لا يوجد تعرض/إستئناف/عريضة نقض']) })
    expect(vide.recours).toEqual([])
    expect(vide.lus).toEqual({ recours: true, dossiersLies: false }) // onglet jamais reçu ≠ onglet vide
  })
  it('audience pénale : heure et salle après la date', () => {
    expect(parseDateMahakim('12/01/2027 على الساعة 09:30 بالقاعة 5')).toEqual(parseDateMahakim('12/01/2027 09:30'))
    expect(parseDateMahakim('12/01/2027 بالقاعة 5')?.toISOString()).toBe('2027-01-12T00:00:00.000Z')
    expect(parseDateMahakim('12/01/20271')).toBeNull()
    expect(parseDateMahakim('')).toBeNull()
  })
})

describe('procès-verbal', () => {
  const ligne = ['2026/3101/55', 'إحالة على الجلسة', 'عادي', 'سرقة', '2026/2101/845', 'بطاقة']
  it('tableau et fiche réunis, sans doublon', () => {
    const pv = lireLignesPv(table(ligne))!
    expect(pv.dossiers).toEqual([{ numero: '2026/2101/845', date: '', type: '' }])
    expect(completerPv(pv, table(['05/12/2026', 'إحالة على الجلسة', '']), table(['2026/2101/845', '06/12/2026', 'جنحي عادي']))).toMatchObject({ dateActe: '05/12/2026', dossiers: [{ numero: '2026/2101/845', date: '06/12/2026', type: 'جنحي عادي' }] })
    expect(completerPv(pv, null, null).dossiers).toHaveLength(1)
    expect(lireLignesPv(table(['لا توجد أية نتيجة للبحث']))).toBeNull()
  })
  it('étape : trouvé = au parquet, rien de neuf = rien', () => {
    const pv = lireLignesPv(table(ligne))!
    expect(etapePv({ type: 'PV', statut: 'PV_ENQUETE' }, null, pv)?.statut).toBe('PV_PARQUET')
    expect(etapePv({ type: 'PV', statut: 'PV_PARQUET' }, pv, pv)).toBeNull()
    expect(etapePv({ type: 'PV', statut: 'PV_PARQUET' }, pv, { ...pv, acte: 'حفظ' })?.note).toBe('حفظ')
  })
  it('numéro et champs nécessaires', () => {
    expect(lireNumeroPv('1234/2026')).toEqual({ numero: '1234', annee: '2026' })
    expect(lireNumeroPv('1234')).toBeNull()
    const s = { type: 'PV' as const, numero: '1/2026', courAppel: 'x', tribunal: null, service: 'y', typePolice: 0 }
    expect(lisible(s)).toBe(true)
    expect(lisible({ ...s, typePolice: null })).toBe(false)
    expect(lisible({ ...s, type: 'ASSURANCE', numero: '2026/6209/8' })).toBe(false) // tribunal manquant
  })
})

describe('exécution contre une assurance', () => {
  const champ = (l: string, v: string, vide = false) => `<div class="cm-child-dossier"><div class="cm-div-label"><label>${l}</label></div><div class="cm-div-value"><p class="${vide ? 'data-null' : ''}">${v}</p></div></div>`
  it('carte : valeurs vides écartées', () => {
    expect(lireCarte(champ('شركة التأمين', 'شركة س') + champ('رقم الحوالة', '-') + champ('مبلغ التنفيذ المباشر', 'درهم') + champ('ملاحظات', 'لا شيء', true))).toEqual({ 'شركة التأمين': 'شركة س' })
    expect(lireCarte('<div></div>')).toBeNull()
  })
  it('étapes : jamais en arrière, seulement ce qui change', () => {
    const s = { type: 'ASSURANCE' as const, statut: 'EXE_PREPARATION' as const }
    const a = { 'تاريخ التنفيذ': '01/12/2026' }, b = { ...a, 'تاريخ إيداع الحوالة بالخزينة': '10/12/2026' }
    expect(etapeExecution(s, null, a)?.statut).toBe('EXE_DEPOSEE')
    expect(etapeExecution(s, a, a)).toBeNull()
    expect(etapeExecution(s, a, b)).toEqual({ statut: 'EXE_CONSIGNEE', note: 'تاريخ إيداع الحوالة بالخزينة: 10/12/2026' })
    expect(etapeExecution({ ...s, statut: 'EXE_PAYEE' }, a, b)?.statut).toBe('EXE_PAYEE')
  })
})
