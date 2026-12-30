import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { limiter } from '../middleware/securite'
import { logger } from '../utils/logger'
import { noterErreur } from '../services/surveillance'

// Erreurs du navigateur (écran d'erreur, code introuvable après un déploiement) : journalisées et comptées.
const router = Router()
const Schema = z.object({
  contexte: z.string().max(40), nom: z.string().max(80), message: z.string().max(500),
  digest: z.string().max(80).optional(), page: z.string().max(200), version: z.string().max(40).optional(),
})

router.post('/', limiter('erreurs-client', 30, 600), (req: Request, res: Response): void => {
  const p = Schema.safeParse(req.body)
  if (p.success) {
    const e = p.data
    logger.warn(`Erreur navigateur [${e.contexte}] ${e.page} v${e.version ?? '?'} : ${e.nom} ${e.message}${e.digest ? ` (${e.digest})` : ''}`)
    void noterErreur('navigateur', `${e.nom}: ${e.message}`, e.page)
  }
  res.status(204).end()
})

export default router
