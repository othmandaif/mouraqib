import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { limiter } from '../middleware/securite'
import { DECISIONS, MATIERES, calculerPublic } from '../services/outils/calculateur'
import { jourMaroc } from '../utils/dateMaroc'

/** Outils gratuits du site public (sans compte). */
const router = Router()

const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v && v >= '2000-01-01' && v <= '2100-01-01', 'Date invalide')
const DelaisSchema = z.object({ matiere: z.enum(MATIERES), decision: z.enum(DECISIONS), dateDecision: jour, dateNotification: jour.optional() })
  .refine((d) => !d.dateNotification || d.dateNotification >= d.dateDecision, { message: 'Notification antérieure à la décision', path: ['dateNotification'] })
  .refine((d) => d.dateDecision <= jourMaroc(new Date()), { message: 'Décision future', path: ['dateDecision'] })

router.get('/delais', limiter('outil-delais', 120, 600), (req: Request, res: Response): void => {
  const parse = DelaisSchema.safeParse(req.query)
  if (!parse.success) { res.status(400).json({ error: parse.error.issues[0]?.message ?? 'Champs invalides' }); return }
  res.json(calculerPublic(parse.data))
})

export default router
