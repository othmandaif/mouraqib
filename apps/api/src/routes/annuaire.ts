import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../utils/prisma'
import { requireAuth, requireRole, AuthRequest } from '../middleware/auth'
import { limiter } from '../middleware/securite'
import { FicheSchema, SPECIALITES, VISIBLE, champVille, enregistrerFiche, proposerFiche } from '../services/annuaire/fiches'

/** Annuaire des avocats. Public (sans compte), sauf « ma-fiche ». */
const router = Router()
const PAR_PAGE = 24

// ─── Ma fiche (avocat connecté ; une secrétaire n'en a pas) ───
const avocat = requireRole('AVOCAT', 'ASSOCIE_GERANT')

router.get('/ma-fiche', requireAuth, avocat, async (req: AuthRequest, res: Response): Promise<void> => {
  const f = await prisma.ficheAvocat.findUnique({ where: { userId: req.userId! } })
  res.json(f ? { ...f, existe: true } : { ...(await proposerFiche(req.userId!)), existe: false })
})

router.put('/ma-fiche', requireAuth, avocat, limiter('ma-fiche', 40, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = FicheSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.issues[0]?.message ?? 'Champs invalides' }); return }
  res.json({ ...(await enregistrerFiche(req.userId!, parse.data)), existe: true })
})

router.delete('/ma-fiche', requireAuth, avocat, async (req: AuthRequest, res: Response): Promise<void> => {
  // Fiche masquée par l'administrateur : dépubliée, mais gardée (sinon la recréer la remettrait en ligne)
  await prisma.ficheAvocat.deleteMany({ where: { userId: req.userId!, masqueeAt: null } })
  await prisma.ficheAvocat.updateMany({ where: { userId: req.userId! }, data: { publiee: false } })
  res.json({ ok: true })
})

// ─── Public ───
const RESUME = { slug: true, nomAr: true, nomFr: true, barreau: true, ville: true, specialites: true, photo: true, updatedAt: true } as const
const ListeSchema = z.object({ ville: champVille.optional(), specialite: z.enum(SPECIALITES).optional(), q: z.string().trim().min(2).max(60).optional(), page: z.coerce.number().int().min(1).max(500).default(1) })
// Le site web lit ces adresses pour tous ses visiteurs (une seule adresse IP) et garde les réponses en cache
const debit = limiter('annuaire', 3000, 600)

router.get('/', debit, async (req: Request, res: Response): Promise<void> => {
  const parse = ListeSchema.safeParse(req.query)
  if (!parse.success) { res.status(400).json({ error: 'Recherche invalide' }); return }
  const { ville, specialite, q, page } = parse.data
  const where: Prisma.FicheAvocatWhereInput = {
    ...VISIBLE, ...(ville ? { ville } : {}), ...(specialite ? { specialites: { has: specialite } } : {}),
    ...(q ? { AND: q.split(/\s+/).slice(0, 4).map((m) => ({ OR: [{ nomAr: { contains: m } }, { nomFr: { contains: m, mode: 'insensitive' as const } }] })) } : {}),
  }
  const [total, fiches, villes] = await Promise.all([
    prisma.ficheAvocat.count({ where }),
    prisma.ficheAvocat.findMany({ where, select: RESUME, orderBy: [{ nomFr: { sort: 'asc', nulls: 'last' } }, { nomAr: 'asc' }, { id: 'asc' }], skip: (page - 1) * PAR_PAGE, take: PAR_PAGE }),
    prisma.ficheAvocat.groupBy({ by: ['ville'], where: VISIBLE, _count: true, orderBy: { _count: { ville: 'desc' } } }),
  ])
  res.json({ total, page, pages: Math.ceil(total / PAR_PAGE), fiches, villes: villes.map((v) => ({ ville: v.ville, n: v._count })) })
})

/** Adresses pour le plan du site. */
router.get('/plan', debit, async (_req: Request, res: Response): Promise<void> => {
  res.json(await prisma.ficheAvocat.findMany({ where: VISIBLE, select: { slug: true, ville: true, updatedAt: true }, take: 20_000 }))
})

router.get('/:slug', debit, async (req: Request, res: Response): Promise<void> => {
  const f = await prisma.ficheAvocat.findFirst({
    where: { ...VISIBLE, slug: req.params.slug },
    select: { ...RESUME, langues: true, anneeSerment: true, adresse: true, telephone: true, email: true, presentation: true },
  })
  if (!f) { res.status(404).json({ error: 'Fiche introuvable' }); return }
  res.json(f)
})

router.get('/:slug/photo', debit, async (req: Request, res: Response): Promise<void> => {
  const f = await prisma.ficheAvocat.findFirst({ where: { ...VISIBLE, slug: req.params.slug, photo: true }, select: { user: { select: { avatar: true } } } })
  const m = f?.user.avatar?.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/)
  if (!m) { res.status(404).end(); return }
  res.setHeader('Content-Type', m[1])
  res.setHeader('Cache-Control', 'public, max-age=3600')
  res.send(Buffer.from(m[2], 'base64'))
})

export default router
