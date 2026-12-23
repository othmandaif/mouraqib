import { z } from 'zod'
import { prisma } from '../../utils/prisma'
import { joursCalendaires } from '../../utils/dateMaroc'

/** Procédure de relance, définie par l'avocat (une par cabinet). Rien n'est automatique tant qu'il ne l'active pas. */
export const CANAUX = ['WHATSAPP', 'EMAIL'] as const
export type Canal = (typeof CANAUX)[number]

const EtapeSchema = z.object({
  jours: z.number().int().min(-30).max(180), // par rapport à l'échéance : −3 = trois jours avant
  canal: z.enum(CANAUX),
  ton: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  message: z.object({ ar: z.string().trim().max(1500).optional(), fr: z.string().trim().max(1500).optional() }).optional(),
})
export type Etape = z.infer<typeof EtapeSchema>

export const ProcedureSchema = z.object({
  envoiAuto: z.boolean(),
  canalEnvoi: z.enum(CANAUX),
  relanceAuto: z.boolean(),
  whatsappMode: z.enum(['PERSONNEL', 'SERVICE']),
  etapes: z.array(EtapeSchema).min(1).max(6)
    .transform((l) => [...l].sort((a, b) => a.jours - b.jours))
    .refine((l) => l.every((e, i) => !i || e.jours - l[i - 1].jours >= ECART_MIN), 'Au moins 2 jours entre deux relances'),
})
export type Procedure = z.infer<typeof ProcedureSchema>
export const ECART_MIN = 2

export const PROCEDURE_DEFAUT: Procedure = {
  envoiAuto: false, canalEnvoi: 'EMAIL', relanceAuto: false, whatsappMode: 'PERSONNEL',
  etapes: [{ jours: 3, canal: 'WHATSAPP', ton: 1 }, { jours: 15, canal: 'WHATSAPP', ton: 2 }, { jours: 30, canal: 'EMAIL', ton: 3 }],
}

export async function lireProcedure(espace: string): Promise<Procedure & { reglee: boolean }> {
  const p = await prisma.procedureRelance.findUnique({ where: { espace } })
  const lue = p && ProcedureSchema.safeParse(p)
  return lue?.success ? { ...lue.data, reglee: true } : { ...PROCEDURE_DEFAUT, reglee: false }
}

export const ecrireProcedure = (espace: string, userId: string, p: Procedure) =>
  prisma.procedureRelance.upsert({ where: { espace }, create: { ...p, espace, userId }, update: { ...p, userId } })

export interface MessagePasse { niveau: number; etape: number | null; statut: string; createdAt: Date }

/**
 * Prochaine étape d'une facture non soldée : son rang et dans combien de jours (0 ou moins = maintenant).
 * - Une étape faite ne revient pas ; un rappel « avant échéance » n'a plus de sens après l'échéance.
 * - Jamais deux messages rapprochés : l'écart prévu entre deux étapes est gardé même si la première est partie en
 *   retard (week-end, activation tardive), et une relance faite à la main compte aussi.
 * - Une vieille facture commence par la première étape, jamais par le dernier rappel.
 */
export function prochaineEtape(etapes: Etape[], due: Date, passes: MessagePasse[], maintenant: Date): { rang: number; dansJours: number } | null {
  const retard = -joursCalendaires(due, maintenant)
  const envoyes = passes.filter((p) => p.statut === 'ENVOYEE' && p.niveau > 0)
  let rang = Math.max(-1, ...envoyes.map((p) => p.etape ?? -1)) + 1
  while (rang < etapes.length && etapes[rang].jours < 0 && retard > 0) rang++
  if (rang >= etapes.length) return null
  let dansJours = etapes[rang].jours - retard
  const dernier = envoyes.reduce<Date | null>((d, p) => (!d || p.createdAt > d ? p.createdAt : d), null)
  if (dernier) {
    const ecart = rang ? Math.max(ECART_MIN, etapes[rang].jours - etapes[rang - 1].jours) : ECART_MIN
    dansJours = Math.max(dansJours, ecart + joursCalendaires(dernier, maintenant))
  }
  return { rang, dansJours }
}
