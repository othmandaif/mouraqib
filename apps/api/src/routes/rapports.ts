import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../utils/prisma'
import { requireAuth, AuthRequest } from '../middleware/auth'
import { verifierAbonnementIA } from '../middleware/subscription'
import { limiter } from '../middleware/securite'
import { creerRapport, finBilan, type ContenuRapport } from '../services/rapport/rapport'

/** Rapports de l'assistant : chacun ne voit que les siens. */
const router = Router()

router.get('/', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  res.json(await prisma.rapportIA.findMany({ where: { userId: req.userId! }, select: { id: true, periode: true, debut: true, fin: true, luAt: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 60 }))
})

/** Dernier rapport, pour le tableau de bord : sans le marquer comme lu. */
router.get('/dernier', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const r = await prisma.rapportIA.findFirst({ where: { userId: req.userId! }, orderBy: { createdAt: 'desc' }, select: { id: true, periode: true, fin: true, luAt: true, langue: true, contenu: true } })
  if (!r) { res.json(null); return }
  const { contenu, ...reste } = r
  res.json({ ...reste, resume: (contenu as unknown as ContenuRapport).resume })
})

router.get('/:id', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const r = await prisma.rapportIA.findFirst({ where: { id: req.params.id, userId: req.userId! } })
  if (!r) { res.status(404).json({ error: 'Rapport non trouvé' }); return }
  if (!r.luAt) await prisma.rapportIA.update({ where: { id: r.id }, data: { luAt: new Date() } })
  res.json(r)
})

router.post('/', requireAuth, verifierAbonnementIA, limiter('rapport-ia', 12, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = z.object({ periode: z.enum(['JOUR', 'SEMAINE', 'MOIS']) }).safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  res.status(201).json(await creerRapport(req.userId!, parse.data.periode, undefined, parse.data.periode === 'MOIS' ? finBilan(new Date()) : undefined))
})

router.delete('/:id', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const r = await prisma.rapportIA.deleteMany({ where: { id: req.params.id, userId: req.userId! } })
  if (!r.count) { res.status(404).json({ error: 'Rapport non trouvé' }); return }
  res.json({ ok: true })
})

export default router
