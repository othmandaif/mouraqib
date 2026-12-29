import { describe, expect, it } from 'vitest'
import { lireActe } from '../acteNotification'

const entre = { de: '2026-10-01', a: '2026-12-29' }

describe("date de remise lue sur l'acte de notification", () => {
  it('certificat arabe : la remise, pas la date du jugement ni celle de la naissance', () => {
    const r = lireActe('شهادة التسليم. تبليغ الحكم الصادر بتاريخ 05/10/2026 في الملف 2026/1201/345. المزداد بتاريخ 12/03/1980. سلمت الوثيقة إلى المعني بالأمر شخصياً وتسلمها بتاريخ 18/11/2026 على الساعة 10:30', entre)
    expect(r.dates[0]).toMatchObject({ date: '2026-11-18', sure: true })
    expect(r.dates.map((d) => d.date)).toEqual(['2026-11-18', '2026-10-05'])
    expect(r.refus).toBe(false)
    expect(r.dates[0].extrait).toContain('الوثيقة إلى المعني بالأمر') // orthographe de l'acte gardée
  })
  it('chiffres arabes, mois écrit en lettres (usage marocain), français', () => {
    expect(lireActe('توصل به المبلغ إليه يوم ٣ دجنبر ٢٠٢٦', entre).dates[0].date).toBe('2026-12-03')
    expect(lireActe('Jugement rendu le 5 octobre 2026. Acte remis à la personne le 18 novembre 2026.', entre).dates[0]).toMatchObject({ date: '2026-11-18', sure: true })
    expect(lireActe('تاريخ التبليغ: 2026/11/18', entre).dates[0].date).toBe('2026-11-18')
  })
  it('refus de recevoir : signalé, avec la date du refus', () => {
    const r = lireActe('انتقلت إلى العنوان ورفض التسلم بتاريخ 20-11-2026', entre)
    expect(r).toMatchObject({ refus: true, dates: [{ date: '2026-11-20', sure: true }] })
  })
  it('dates impossibles, avant la décision ou dans le futur : ignorées ; doute : rien de sûr', () => {
    expect(lireActe('تسلم بتاريخ 31/11/2026 و 01/09/2026 و 05/02/2027', entre).dates).toHaveLength(0)
    expect(lireActe('10/11/2026 ... 12/11/2026', entre).dates).toEqual([expect.objectContaining({ date: '2026-11-10', sure: false }), expect.objectContaining({ date: '2026-11-12', sure: false })])
    expect(lireActe('نص بلا تاريخ', entre)).toEqual({ dates: [], refus: false })
  })
})
