import { z } from 'zod'

const H = 3_600_000
/** Rythmes proposés à l'avocat, en heures (mêmes valeurs dans apps/web/components/legal/Frequence.tsx). null = automatique. */
export const FREQUENCES = [2, 6, 12, 24, 72, 168] as const
export const FrequenceSchema = z.number().int().refine((v) => (FREQUENCES as readonly number[]).includes(v), 'Fréquence invalide').nullable()

/**
 * Temps entre deux lectures d'un dossier. Le choix de l'avocat passe avant le rythme automatique, sauf sécurité : un dossier
 * avec un délai ou une audience proche, ou un jugement récent, est lu au moins une fois par jour.
 */
export function intervalleLecture(choix: number | null, chaud: boolean, automatique: number): number {
  if (!choix) return automatique
  return chaud ? Math.min(choix * H, 24 * H) : choix * H
}
