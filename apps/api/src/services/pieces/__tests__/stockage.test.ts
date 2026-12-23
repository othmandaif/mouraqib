import { describe, expect, it } from 'vitest'
import { cheminAbsolu, typeReel } from '../stockage'
import { extraitAutour, normaliserRecherche } from '../../../utils/texteArabe'

describe('Pièces du dossier', () => {
  it('reconnaît le type par le contenu, pas par le nom', () => {
    expect(typeReel(Buffer.from('%PDF-1.7\n'))).toBe('application/pdf')
    expect(typeReel(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg')
    expect(typeReel(Buffer.from('<html><script>alert(1)</script>'))).toBeNull()
    expect(typeReel(Buffer.from('MZ'))).toBeNull()
    expect(typeReel(Buffer.from('PK\u0003\u0004 archive quelconque'))).toBeNull()
    expect(typeReel(Buffer.alloc(0))).toBeNull()
  })
  it('refuse un chemin qui sort du dossier des pièces', () => {
    expect(() => cheminAbsolu('../../etc/passwd')).toThrow()
    expect(() => cheminAbsolu('/etc/passwd')).toThrow()
  })
  it('cherche sans tenir compte des hamza, des voyelles et des accents', () => {
    expect(normaliserRecherche('المحكمةُ الإبتدائيّة')).toBe(normaliserRecherche('المحكمه الابتدائيه'))
    expect(normaliserRecherche('Requête Été ٢٠٢٦')).toBe('requete ete 2026')
    expect(extraitAutour('ligne une\nأصدرت المحكمة حكمها بأداء المبلغ', ['حكمها'])).toContain('حكمها')
    expect(extraitAutour('rien', ['حكم'])).toBeNull()
  })
})
