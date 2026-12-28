import type { EtatProspect, Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../../utils/prisma'

/** États où il n'y a plus rien à faire : pas de rappel, et l'avocat ne revient pas dans la liste « à contacter ». */
export const ETATS_FINIS: EtatProspect[] = ['CLIENT', 'REFUSE', 'NUMERO_FAUX']

/** Numéro marocain sous sa seule forme gardée en base : +212XXXXXXXXX ; null si ce n'en est pas un. */
export function telephoneNormalise(v: string | null | undefined): string | null {
  const m = (v ?? '').replace(/[^\d+]/g, '').match(/^(?:\+212|00212|212|0)([5-8]\d{8})$/)
  return m ? `+212${m[1]}` : null
}

export const VUES = ['tous', 'a_contacter', 'miens', 'rappels'] as const
export type Vue = (typeof VUES)[number]

/** La liste est commune : chaque commercial voit tous les avocats et leur état. Seul celui qui suit un avocat change son état (routes/commercial.ts). */
export function filtreVue(vue: Vue, commercialId: string, finDuJour: Date): Prisma.ProspectWhereInput {
  if (vue === 'tous') return {}
  if (vue === 'miens') return { commercialId }
  if (vue === 'rappels') return { commercialId, etat: { notIn: ETATS_FINIS }, rappelAt: { lte: finDuJour } }
  return { commercialId: null, compteId: null, etat: { notIn: ETATS_FINIS } }
}

export const ImportSchema = z.object({
  prospects: z.array(z.object({
    nom: z.string().trim().min(2).max(120),
    telephone: z.string().max(30), telephone2: z.string().max(30).optional(),
    ville: z.string().trim().min(2).max(80), priorite: z.enum(['A', 'B', 'C']).catch('B'), source: z.string().trim().max(120).optional(),
  })).min(1).max(1000),
})

/** Ajoute les nouveaux numéros ; un numéro déjà présent garde son suivi. Renvoie le nombre d'ajouts et de numéros refusés. */
export async function importerProspects(lignes: z.infer<typeof ImportSchema>['prospects']): Promise<{ ajoutes: number; dejaPresents: number; invalides: number }> {
  const data = lignes.flatMap((l) => {
    const telephone = telephoneNormalise(l.telephone)
    return telephone ? [{ ...l, telephone, telephone2: telephoneNormalise(l.telephone2), mobile: /^\+212[67]/.test(telephone), source: l.source || null }] : []
  })
  const { count } = await prisma.prospect.createMany({ data, skipDuplicates: true })
  return { ajoutes: count, dejaPresents: data.length - count, invalides: lignes.length - data.length }
}

/** Commercial qui suit déjà l'avocat qui a ce numéro (proposé à l'admin à l'activation : c'est lui qui décide). */
export async function suiviParTelephone(telephones: (string | null)[]): Promise<Map<string, { id: string; prenom: string; nom: string }>> {
  const nums = telephones.map(telephoneNormalise).filter((x): x is string => !!x)
  if (!nums.length) return new Map()
  const l = await prisma.prospect.findMany({ where: { telephone: { in: nums }, commercialId: { not: null } }, select: { telephone: true, commercial: { select: { id: true, prenom: true, nom: true } } } })
  return new Map(l.map((p) => [p.telephone, p.commercial!]))
}

/**
 * Met à jour la fiche de l'avocat qui a ce compte (même numéro) : « inscrit » dès l'inscription, « client » au premier paiement.
 * La liste étant commune, tous les commerciaux voient le nouvel état. À appeler après chaque inscription, activation, rattachement ou paiement.
 */
export async function majProspect(compteId: string): Promise<void> {
  const u = await prisma.user.findUnique({ where: { id: compteId }, select: { telephone: true, commercialId: true } })
  if (!u) return
  const telephone = telephoneNormalise(u.telephone)
  const p = await prisma.prospect.findUnique({ where: { compteId } })
    ?? (telephone ? await prisma.prospect.findFirst({ where: { telephone, compteId: null } }) : null)
  if (!p) return
  const paye = await prisma.paiement.count({ where: { statut: 'REUSSI', abonnement: { userId: compteId } } })
  const etat: EtatProspect = paye ? 'CLIENT' : 'INSCRIT'
  await prisma.$transaction([
    prisma.prospect.update({ where: { id: p.id }, data: { compteId, etat, ...(u.commercialId ? { commercialId: u.commercialId } : {}), ...(paye ? { rappelAt: null } : {}) } }),
    ...(etat !== p.etat ? [prisma.suiviProspect.create({ data: { prospectId: p.id, etat } })] : []), // sans auteur : changement automatique
  ])
}

/** Demande refusée : l'avocat redevient un contact à suivre. */
export async function delierProspect(compteId: string): Promise<void> {
  await prisma.prospect.updateMany({ where: { compteId, commercialId: null }, data: { compteId: null, etat: 'A_APPELER' } })
  await prisma.prospect.updateMany({ where: { compteId }, data: { compteId: null, etat: 'INTERESSE' } })
}
