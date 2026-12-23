import { Router, Response } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { prisma } from '../utils/prisma'
import { requireAuth, exigerDroit, AuthRequest } from '../middleware/auth'
import { verifierAbonnementIA } from '../middleware/subscription'
import { limiter } from '../middleware/securite'
import { dicteeActive, formatAudio, proposerNote, transcrire } from '../services/dictee/transcription'
import { jourMaroc } from '../utils/dateMaroc'
import { logger } from '../utils/logger'

/** Notes et tâches, écrites ou dictées, liées ou non à un dossier. Partagées par le cabinet, comme les dossiers. */
const router = Router()
const recevoirSon = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024, files: 1 } })

const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v, 'Date invalide')
const NoteSchema = z.object({
  texte: z.string().trim().min(1).max(4000),
  estTache: z.boolean().default(false),
  echeance: jour.nullable().optional(),
  dossierId: z.string().max(40).nullable().optional(),
  dictee: z.boolean().default(false),
})
const SELECT = {
  id: true, texte: true, estTache: true, echeance: true, faiteAt: true, dictee: true, createdAt: true,
  user: { select: { prenom: true, nom: true } }, dossier: { select: { id: true, numeroDossier: true, titreAffaire: true } },
} as const

router.get('/', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const dossierId = typeof req.query.dossier === 'string' ? req.query.dossier : undefined
  const taches = req.query.taches === '1'
  res.json({
    dictee: dicteeActive() && !req.droitsRetires?.includes('IA'),
    notes: await prisma.noteDossier.findMany({
      where: { userId: { in: req.equipe! }, ...(dossierId ? { dossierId } : {}), ...(taches ? { estTache: true, faiteAt: null } : {}) },
      select: SELECT, orderBy: taches ? [{ echeance: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }] : { createdAt: 'desc' }, take: 200,
    }),
  })
})

const dossierAutorise = async (req: AuthRequest, id?: string | null) => !id || !!(await prisma.dossier.findFirst({ where: { id, userId: { in: req.equipe! } }, select: { id: true } }))
const enDate = (v?: string | null) => (v ? new Date(`${v}T00:00:00Z`) : null)

router.post('/', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = NoteSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const { echeance, ...d } = parse.data
  if (!(await dossierAutorise(req, d.dossierId))) { res.status(404).json({ error: 'Dossier non trouvé' }); return }
  res.status(201).json(await prisma.noteDossier.create({ data: { ...d, userId: req.userId!, echeance: d.estTache ? enDate(echeance) : null }, select: SELECT }))
})

router.patch('/:id', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = NoteSchema.pick({ texte: true, echeance: true }).partial().extend({ estTache: z.boolean().optional(), faite: z.boolean().optional() }).safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const n = await prisma.noteDossier.findFirst({ where: { id: req.params.id, userId: { in: req.equipe! } }, select: { id: true } })
  if (!n) { res.status(404).json({ error: 'Note non trouvée' }); return }
  const { faite, echeance, ...d } = parse.data
  res.json(await prisma.noteDossier.update({ where: { id: n.id }, data: { ...d, ...(echeance !== undefined ? { echeance: enDate(echeance) } : {}), ...(faite !== undefined ? { faiteAt: faite ? new Date() : null } : {}) }, select: SELECT }))
})

router.delete('/:id', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const r = await prisma.noteDossier.deleteMany({ where: { id: req.params.id, userId: { in: req.equipe! } } })
  if (!r.count) { res.status(404).json({ error: 'Note non trouvée' }); return }
  res.json({ ok: true })
})

// Dictée : le son devient un texte PROPOSÉ, rien n'est enregistré ici
/** La dictée du serveur est-elle active ? (sinon le micro du navigateur prend le relais dans l'assistant) */
router.get('/dictee', requireAuth, (req: AuthRequest, res: Response): void => { res.json({ active: dicteeActive() && !req.droitsRetires?.includes('IA') }) })

router.post('/dictee', requireAuth, exigerDroit('IA'), verifierAbonnementIA, limiter('dictee', 60, 3600), recevoirSon.single('son'), async (req: AuthRequest, res: Response): Promise<void> => {
  if (!dicteeActive()) { res.status(503).json({ error: 'Dictée non configurée' }); return }
  if (!req.file || !formatAudio(req.file.mimetype)) { res.status(400).json({ error: 'Enregistrement illisible' }); return }
  let texte: string
  try { texte = await transcrire(req.file.buffer, req.file.mimetype) } catch (e) {
    logger.error('Transcription échouée:', (e as Error).message)
    res.status(502).json({ error: 'Transcription indisponible' }); return
  }
  if (!texte) { res.status(422).json({ error: 'Aucune parole reconnue' }); return }
  // Question à l'assistant : le texte tel quel, sans en faire une note
  if (req.query.brut === '1') { res.json({ brut: texte }); return }
  res.json({ brut: texte, ...(await proposerNote(texte, jourMaroc(new Date()))) })
})

router.use((err: unknown, _req: AuthRequest, res: Response, next: (e?: unknown) => void) => {
  if (err instanceof multer.MulterError) { res.status(413).json({ error: 'Fichier trop lourd' }); return }
  next(err)
})

export default router
