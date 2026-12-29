import type { Prisma } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { finDeDelai } from '../../utils/dateMaroc'
import { scraperQueue } from '../../jobs/queues'
import { estBloque } from './offres'

/** Même règle que estBloque(), pour une recherche en base : essai ou abonnement payé, et toute couverture finie avant aujourd'hui (Maroc). */
export const ABONNEMENT_BLOQUE = () => {
  const jour = new Date(finDeDelai(new Date(), -1).getTime() + 1000) // aujourd'hui à minuit
  return { statut: 'ACTIF', plan: { not: 'GRATUIT' }, AND: [
    { OR: [{ payeJusquAu: null }, { payeJusquAu: { lt: jour } }] }, { OR: [{ essaiJusquAu: null }, { essaiJusquAu: { lt: jour } }] },
    { OR: [{ payeJusquAu: { not: null } }, { essaiJusquAu: { not: null }, retourGratuit: false }] },
  ] } satisfies Prisma.AbonnementWhereInput
}

/** Comptes bloqués (essai ou abonnement payé terminé), membres du cabinet compris : même résultat que compteBloque(), pour tous à la fois. */
export async function comptesBloques(): Promise<string[]> {
  const finis = await prisma.abonnement.findMany({ where: ABONNEMENT_BLOQUE(), select: { userId: true, cabinetId: true, user: { select: { cabinetId: true } } } })
  if (!finis.length) return []
  const ids = finis.flatMap((a) => a.userId ?? []), cabinets = finis.flatMap((a) => [a.cabinetId, a.user?.cabinetId].filter((x): x is string => !!x))
  const [users, abonnements] = await Promise.all([
    prisma.user.findMany({ where: { role: { not: 'ADMIN' }, OR: [{ id: { in: ids } }, { cabinetId: { in: cabinets } }] }, select: { id: true, cabinetId: true } }),
    prisma.abonnement.findMany({
      where: { statut: 'ACTIF', OR: [{ userId: { in: ids } }, { cabinetId: { in: cabinets } }, { user: { cabinetId: { in: cabinets } } }] },
      orderBy: { dateDebut: 'desc' }, include: { user: { select: { cabinetId: true } } },
    }),
  ])
  // L'abonnement qui compte est le plus récent, le sien ou celui du cabinet (abonnementActif)
  return users.filter((u) => estBloque(abonnements.find((a) => a.userId === u.id || (!!u.cabinetId && (a.cabinetId === u.cabinetId || a.user?.cabinetId === u.cabinetId))) ?? null)).map((u) => u.id)
}

/**
 * Comptes pour lesquels on travaille : ni désactivés, ni bloqués. À mettre dans toute tâche automatique (mahakim,
 * classement, délais, alertes). Le travail en attente n'est pas perdu : il est fait au premier passage après la réouverture.
 */
export const compteSuivi = async () => ({ statut: 'ACTIF', id: { notIn: await comptesBloques() } }) satisfies Prisma.UserWhereInput

/** Compte rouvert : ses dossiers repassent sur mahakim tout de suite, sans attendre la prochaine planification (30 min). */
export const reprendreSuivi = () => scraperQueue.add('planifier', {})
