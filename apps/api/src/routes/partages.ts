import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../utils/prisma'
import { requireAuth, AuthRequest } from '../middleware/auth'
import { jetonSuivi } from '../services/partage/lienSuivi'

/** Lien de suivi du client, côté avocat : créer, régler, couper. Un seul lien par dossier. */
const router = Router()

const PartageSchema = z.object({
  langue: z.enum(['ar', 'fr']),
  message: z.string().trim().max(600).nullable().optional(),
  mois: z.union([z.literal(1), z.literal(6), z.literal(12)]).default(12),
})

const presenter = (p: { id: string; langue: string; message: string | null; expireAt: Date; vues: number; derniereVue: Date | null } | null) =>
  p && { lien: `${process.env.WEB_URL ?? ''}/${p.langue === 'fr' ? 'fr/' : ''}suivi/${jetonSuivi(p.id)}`, langue: p.langue, message: p.message, expireAt: p.expireAt, expire: p.expireAt < new Date(), vues: p.vues, derniereVue: p.derniereVue }

const dossierVisible = (req: AuthRequest) => prisma.dossier.findFirst({ where: { id: req.params.dossierId, userId: { in: req.equipe! } }, select: { id: true } })

router.get('/:dossierId', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  if (!(await dossierVisible(req))) { res.status(404).json({ error: 'Dossier non trouvé' }); return }
  res.json({ partage: presenter(await prisma.partageDossier.findUnique({ where: { dossierId: req.params.dossierId } })) })
})

router.put('/:dossierId', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = PartageSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const d = await dossierVisible(req)
  if (!d) { res.status(404).json({ error: 'Dossier non trouvé' }); return }
  const expireAt = new Date()
  expireAt.setMonth(expireAt.getMonth() + parse.data.mois)
  const data = { langue: parse.data.langue, message: parse.data.message || null, expireAt }
  res.json({ partage: presenter(await prisma.partageDossier.upsert({ where: { dossierId: d.id }, create: { dossierId: d.id, ...data }, update: data })) })
})

// Lien coupé tout de suite ; un nouveau partage aura une autre adresse
router.delete('/:dossierId', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  await prisma.partageDossier.deleteMany({ where: { dossierId: req.params.dossierId, dossier: { userId: { in: req.equipe! } } } })
  res.json({ ok: true })
})

export default router
