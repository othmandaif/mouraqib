import { describe, expect, it } from 'vitest'
import { versIcs } from '../ics'

describe('Agenda .ics', () => {
  const ics = versIcs('ملفاتي', [
    { uid: 'a', titre: 'جلسة · شركة الأطلس للبناء والتجهيز ضد شركة النخيل للتوزيع والخدمات الفلاحية', lieu: 'Casa, salle 3; étage 2', debut: new Date('2026-12-24T09:30:00Z') },
    { uid: 'b', titre: 'Dernier jour', description: 'l1\nl2', debut: new Date('2026-12-31T23:59:59Z'), jour: '2026-12-31' },
  ], new Date('2026-12-23T10:00:00Z'))

  it('écrit les heures en UTC et les journées entières avec la fin exclue', () => {
    expect(ics).toContain('DTSTART:20261224T093000Z')
    expect(ics).toContain('DTEND:20261224T103000Z')
    expect(ics).toContain('DTSTART;VALUE=DATE:20261231')
    expect(ics).toContain('DTEND;VALUE=DATE:20270101')
  })
  it('échappe la ponctuation et les retours à la ligne', () => {
    expect(ics).toContain('LOCATION:Casa\\, salle 3\\; étage 2')
    expect(ics).toContain('DESCRIPTION:l1\\nl2')
  })
  it('plie les lignes à 75 octets sans abîmer l’arabe', () => {
    for (const l of ics.split('\r\n')) expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75)
    expect(ics.replace(/\r\n /g, '')).toContain('شركة النخيل للتوزيع والخدمات الفلاحية')
  })
})
