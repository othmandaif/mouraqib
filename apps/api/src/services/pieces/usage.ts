import { prisma } from '../../utils/prisma'

/** Octets occupés par les pièces de l'équipe. SQL direct : la somme d'une colonne Int dépasse vite 2 Go. */
export async function stockageUtilise(equipe: string[]): Promise<number> {
  const [r] = await prisma.$queryRaw<{ total: number }[]>`
    SELECT COALESCE(SUM(p."taille"), 0)::float8 AS total FROM "PieceDossier" p JOIN "Dossier" d ON d."id" = p."dossierId" WHERE d."userId" = ANY(${equipe})`
  return r?.total ?? 0
}
