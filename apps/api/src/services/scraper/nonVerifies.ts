import type { Prisma } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { etatMahakim } from './santeMahakim'
import { FREQUENCES } from './frequence'

const H = 3_600_000
/** Au-delà de 2 fois l'intervalle des dossiers dormants (24 h) : à 26 h, le moindre retard du robot alertait sans raison. */
export const HEURES_SANS_LECTURE = Number(process.env.SYNC_ALERTE_H ?? 48)
/** Dossier ajouté mais jamais lu : signalé après 6 h. */
export const HEURES_PREMIERE_LECTURE = 6

/**
 * Dossiers suivis dont mahakim n'a pas pu être lu : un jugement a pu y être publié sans que l'avocat le sache.
 * Dossier saisi à la main (pas encore publié sur mahakim) : l'avocat sait déjà qu'il n'est pas suivi automatiquement.
 */
export const whereNonVerifies = (maintenant = Date.now()): Prisma.DossierWhereInput => ({
  estActif: true, saisieManuelle: false,
  OR: [
    { derniereVerif: { lt: new Date(maintenant - HEURES_SANS_LECTURE * H) }, OR: [{ frequenceVerif: null }, { frequenceVerif: { lte: 24 } }] },
    // Lecture espacée voulue par l'avocat (3 ou 7 jours) : en retard seulement au-delà de SON rythme
    ...FREQUENCES.filter((f) => f > 24).map((f) => ({ frequenceVerif: f, derniereVerif: { lt: new Date(maintenant - (f + HEURES_SANS_LECTURE) * H) } })),
    // … sauf si un délai tombe dans la semaine : il doit alors être lu chaque jour
    { frequenceVerif: { gt: 24 }, derniereVerif: { lt: new Date(maintenant - HEURES_SANS_LECTURE * H) }, echeances: { some: { estComplete: false, estExpire: false, dateLimite: { lt: new Date(maintenant + 7 * 24 * H) } } } },
    { derniereVerif: null, createdAt: { lt: new Date(maintenant - HEURES_PREMIERE_LECTURE * H) } },
  ],
})

export interface NonVerifies { total: number; delaisProches: number; panneDepuis: string | null }

/** Bandeau du tableau de bord et des délais : combien de dossiers, et combien ont un délai ou un jugement à surveiller. */
export async function nonVerifies(equipe: string[]): Promise<NonVerifies> {
  const where: Prisma.DossierWhereInput = { AND: [whereNonVerifies(), { userId: { in: equipe } }] }
  const [total, delaisProches, mahakim] = await Promise.all([
    prisma.dossier.count({ where }),
    prisma.dossier.count({ where: { AND: [where, { echeances: { some: { estComplete: false, estExpire: false, dateLimite: { lte: new Date(Date.now() + 10 * 24 * H) } } } }] } }),
    etatMahakim(),
  ])
  return { total, delaisProches, panneDepuis: mahakim.panneDepuis }
}
