import { Router, Response } from 'express'
import { z } from 'zod'
import { NatureLien } from '@prisma/client'
import { prisma } from '../utils/prisma'
import { requireAuth, AuthRequest } from '../middleware/auth'
import { verifierAjoutDossier } from '../middleware/subscription'
import { creerLie, relierAutomatiquement, relier } from '../services/dossiers/liens'

/** /dossiers/:id/lies : dossiers reliés entre eux, ceux que mahakim cite, et création rapide d'un dossier lié. */
const router = Router()
const NATURES = z.union([z.nativeEnum(NatureLien), z.literal('PREMIERE_INSTANCE')])

const RESUME = {
  id: true, numeroDossier: true, tribunal: true, titreAffaire: true, statutIA: true, estActif: true, estCourAppel: true, derniereVerif: true,
  evenements: { where: { dateAudience: { not: null } }, orderBy: { dateAudience: 'desc' }, take: 1, select: { dateAudience: true, premiereAudience: true } },
} as const
const trouver = (req: AuthRequest) => prisma.dossier.findFirst({ where: { id: req.params.id, userId: { in: req.equipe! } } })

router.get('/:id/lies', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const d = await trouver(req)
  if (!d) { res.status(404).json({ error: 'Dossier non trouvé' }); return }
  const detectes = await relierAutomatiquement(d, req.equipe!)
  const liens = await prisma.lienDossier.findMany({ where: { OR: [{ origineId: d.id }, { suiteId: d.id }] }, include: { origine: { select: RESUME }, suite: { select: RESUME } }, orderBy: { createdAt: 'asc' } })
  const lies = liens.map((l) => {
    const estOrigine = l.origineId !== d.id // l'autre dossier est l'origine de celui-ci
    const { evenements, ...dossier } = estOrigine ? l.origine : l.suite
    // Cité par mahakim : il serait relié de nouveau à la prochaine lecture, on ne propose donc pas de le délier
    return { id: l.id, nature: l.nature, estOrigine, cite: detectes.some((x) => x.dossierId === dossier.id), dossier: { ...dossier, audience: evenements[0] ?? null } }
  })
  res.json({ lies, detectes: detectes.filter((x) => !x.dossierId) })
})

// Relier deux dossiers déjà suivis
router.post('/:id/lies', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = z.object({ dossierId: z.string().max(40), nature: NATURES }).safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const d = await trouver(req)
  const autre = await prisma.dossier.findFirst({ where: { id: parse.data.dossierId, userId: { in: req.equipe! } }, select: { id: true } })
  if (!d || !autre) { res.status(404).json({ error: 'Dossier non trouvé' }); return }
  if (d.id === autre.id) { res.status(400).json({ error: 'Même dossier' }); return }
  await relier(d, autre.id, parse.data.nature)
  res.status(201).json({ ok: true })
})

// Créer un dossier lié avec son seul numéro (tribunal et client repris de celui-ci)
const Rapide = z.object({
  numero: z.string().trim().min(5).max(40), nature: NATURES, tribunalTexte: z.string().trim().max(160).optional(),
  courAppel: z.string().trim().max(120).optional(), tribunalPrimaire: z.string().trim().max(120).optional(),
})
router.post('/:id/lies/creer', requireAuth, verifierAjoutDossier, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = Rapide.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const d = await trouver(req)
  if (!d) { res.status(404).json({ error: 'Dossier non trouvé' }); return }
  const r = await creerLie(d, parse.data, req)
  res.status(r.statut).json(r.corps)
})

router.delete('/:id/lies/:lienId', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const d = await trouver(req)
  const r = d ? await prisma.lienDossier.deleteMany({ where: { id: req.params.lienId, OR: [{ origineId: d.id }, { suiteId: d.id }] } }) : { count: 0 }
  if (!r.count) { res.status(404).json({ error: 'Lien non trouvé' }); return }
  res.json({ ok: true })
})

export default router
