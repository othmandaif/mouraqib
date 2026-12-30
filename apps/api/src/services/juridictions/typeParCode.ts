import { TypeProcedure } from '@prisma/client'

/**
 * Type d'affaire PROPOSÉ d'après le code du dossier (2e partie de « année/code/numéro »).
 * M-02 : l'ancienne déduction rangeait tout code 2xxx en pénal (2606, civil, affiché « زجري »). Cette table ne fait
 * plus que proposer : le type est montré à l'avocat à l'ajout, il le confirme ou le corrige (il pilote les délais),
 * et il reste modifiable sur la fiche du dossier.
 * ⚠️ Table à faire valider par un avocat marocain (même mise en garde que delaiRules.ts). En cas de doute : CIVILE,
 * le type dont les délais sont les plus longs à surveiller, jamais un type qui raccourcirait ou supprimerait un délai.
 */
export const TABLE_CODES: { prefixe: string; type: TypeProcedure; libelle: string }[] = [
  { prefixe: '16', type: TypeProcedure.FAMILLE, libelle: 'أسرة' },
  { prefixe: '15', type: TypeProcedure.TRAVAIL, libelle: 'اجتماعي (نزاعات الشغل)' },
  { prefixe: '8', type: TypeProcedure.COMMERCIALE, libelle: 'تجاري' },
  { prefixe: '7', type: TypeProcedure.ADMINISTRATIVE, libelle: 'إداري' },
  // 21xx à 25xx : chambres correctionnelles et criminelles ; les autres codes en 2/3 sont laissés au choix de l'avocat
  { prefixe: '21', type: TypeProcedure.PENALE, libelle: 'زجري' },
  { prefixe: '22', type: TypeProcedure.PENALE, libelle: 'زجري' },
  { prefixe: '23', type: TypeProcedure.PENALE, libelle: 'زجري' },
  { prefixe: '24', type: TypeProcedure.PENALE, libelle: 'زجري' },
  { prefixe: '25', type: TypeProcedure.PENALE, libelle: 'زجري' },
]

export function procedureParCode(code: string): TypeProcedure {
  const c = (code || '').trim()
  return TABLE_CODES.find((l) => c.startsWith(l.prefixe))?.type ?? TypeProcedure.CIVILE
}
