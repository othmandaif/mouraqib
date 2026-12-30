import { describe, expect, it } from 'vitest'
import { csv, nommerPieces, repartir } from '../archive'

describe('export des données', () => {
  it('tableau lisible par Excel : séparateur, guillemets, virgule décimale, dates', () => {
    expect(csv(['Nom', 'Montant'], [['Alami; "fils"', 1250.5], [new Date('2026-12-29T10:00:00Z'), null]])).toBe('\ufeffNom;Montant\r\n"Alami; ""fils""";1250,5\r\n29/12/2026;\r\n')
  })
  it('une cellule ne devient jamais une formule, un téléphone reste intact', () => {
    expect(csv(['x'], [['=HYPERLINK("a")'], ['+212 612345678'], ['-cmd']])).toBe('\ufeffx\r\n"\'=HYPERLINK(""a"")"\r\n+212 612345678\r\n\'-cmd\r\n')
  })
  it('pièces rangées par dossier, noms sûrs et uniques', () => {
    const p = (nom: string, mime = 'application/pdf') => ({ nom, mime, numero: '2026/1201/345' })
    expect(nommerPieces([p('حكم.pdf'), p('حكم'), p('../../etc/passwd'), p('صورة', 'image/jpeg')]).map((x) => x.entree)).toEqual([
      'pieces/2026-1201-345/حكم.pdf', 'pieces/2026-1201-345/حكم (2).pdf', 'pieces/2026-1201-345/etc passwd.pdf', 'pieces/2026-1201-345/صورة.jpg'])
  })
  it('gros volume réparti en parties, toujours au moins une', () => {
    expect(repartir([{ taille: 6 }, { taille: 5 }, { taille: 20 }, { taille: 1 }], 10).map((l) => l.map((x) => x.taille))).toEqual([[6], [5], [20], [1]])
    expect(repartir([], 10)).toEqual([[]])
  })
})
