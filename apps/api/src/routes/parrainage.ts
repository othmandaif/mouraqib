import { Router, Response } from 'express'
import { prisma } from '../utils/prisma'
import { requireAuth, AuthRequest } from '../middleware/auth'
import { codeDe } from '../services/abonnements/parrainage'

const router = Router()

/** Mon lien et mes filleuls : prénom et initiale seulement, le reste ne regarde pas le parrain. */
router.get('/', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.userRole === 'ADMIN') { res.status(403).json({ error: 'Réservé aux avocats' }); return }
  const [code, moi, filleuls] = await Promise.all([
    codeDe(req.userId!),
    prisma.user.findUniqueOrThrow({ where: { id: req.userId! }, select: { langue: true } }),
    prisma.user.findMany({ where: { parrainId: req.userId! }, select: { prenom: true, nom: true, statut: true, createdAt: true, parrainRecompenseA: true }, orderBy: { createdAt: 'desc' }, take: 100 }),
  ])
  res.json({
    code, lien: `${process.env.WEB_URL ?? ''}${moi.langue === 'fr' ? '/fr' : ''}/register?parrain=${code}`,
    moisOfferts: filleuls.filter((f) => f.parrainRecompenseA).length,
    filleuls: filleuls.map((f) => ({ nom: `${f.prenom} ${f.nom.slice(0, 1)}.`, date: f.createdAt, moisOffert: !!f.parrainRecompenseA })),
  })
})

export default router
