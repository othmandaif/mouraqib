import { describe, expect, it, vi } from 'vitest'
vi.mock('../../../utils/prisma', () => ({ prisma: {} }))
import { FicheSchema, adresseFiche } from '../fiches'

const fiche = { nomAr: 'سعيد العلوي', nomFr: '', ville: 'casablanca', specialites: ['CIVIL'], langues: ['ar'], photo: false, publiee: true, accordOrdre: true }
describe('fiche', () => {
  it('valide, champs vides ramenés à null', () => expect(FicheSchema.parse(fiche)).toMatchObject({ nomFr: null, telephone: null }))
  it('publication refusée sans accord du bâtonnier', () => expect(FicheSchema.safeParse({ ...fiche, accordOrdre: false }).success).toBe(false))
  it('brouillon accepté sans accord', () => expect(FicheSchema.safeParse({ ...fiche, publiee: false, accordOrdre: false }).success).toBe(true))
  it('un nom est requis', () => expect(FicheSchema.safeParse({ ...fiche, nomAr: ' ' }).success).toBe(false))
  it('adresse lisible, sans accents, unique', () => {
    expect(adresseFiche('Me Saïd El Alaoui', 'fes')).toMatch(/^me-said-el-alaoui-fes-[0-9a-f]{6}$/)
    expect(adresseFiche(null, 'rabat')).toMatch(/^avocat-rabat-[0-9a-f]{6}$/)
  })
})
