import { Router, Request, Response } from 'express'
import { prisma } from '../utils/prisma'
import { limiter } from '../middleware/securite'
import { INCLURE, dateDue, resteDu } from '../services/facturation/factures'
import { htmlFacture, montant, titreFacture } from '../services/facturation/documentFacture'
import { idDuJetonFacture } from '../services/facturation/lienFacture'
import { pdfFacture } from '../services/facturation/envoi'
import { logger } from '../utils/logger'
import { enLangue } from '../services/facturation/langue'

/** Page PUBLIQUE d'une facture émise, ouverte par le lien reçu par le client. Lecture seule, une seule facture. */
const router = Router()
const limite = limiter('facture-client', 60, 600, (r) => r.params?.jeton)

async function factureDuJeton(req: Request) {
  const id = idDuJetonFacture(String(req.params.jeton ?? '').slice(0, 120))
  if (!id) return null
  const f = await prisma.facture.findFirst({ where: { id, statut: { not: 'BROUILLON' } }, include: INCLURE })
  const u = f && await prisma.user.findUnique({ where: { id: f.userId }, select: { statut: true, suppressionDemandeeAt: true } })
  return u?.statut === 'ACTIF' && !u.suppressionDemandeeAt ? f : null
}
router.use((_req, res, next) => { res.setHeader('Cache-Control', 'private, no-store'); res.setHeader('X-Robots-Tag', 'noindex, nofollow'); next() })

router.get('/:jeton', limite, async (req: Request, res: Response): Promise<void> => {
  const f = await factureDuJeton(req)
  if (!f) { res.status(404).json({ error: 'Facture non trouvée' }); return }
  const langue = enLangue(f.langue)
  const emetteur = (f.emetteur ?? {}) as Record<string, unknown>
  const reste = Math.max(0, resteDu(f))
  res.json({
    langue, titre: titreFacture(f, langue), html: htmlFacture(f, emetteur, (f.destinataire ?? { nom: f.client.nom }) as Record<string, unknown>),
    etat: f.statut === 'ANNULEE' ? 'ANNULEE' : f.type === 'AVOIR' ? 'AVOIR' : reste ? 'A_PAYER' : 'PAYEE', reste: montant(reste, langue), echeance: f.type === 'AVOIR' ? null : dateDue(f),
    cabinet: { nom: emetteur.nom ?? null, telephone: emetteur.telephone ?? null, email: emetteur.email ?? null },
  })
})

router.get('/:jeton/pdf', limite, async (req: Request, res: Response): Promise<void> => {
  const f = await factureDuJeton(req)
  if (!f) { res.status(404).json({ error: 'Facture non trouvée' }); return }
  try {
    const { nom, contenu } = await pdfFacture(f)
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="facture.pdf"; filename*=UTF-8''${encodeURIComponent(nom)}`)
    res.send(contenu)
  } catch (e) {
    logger.error(`PDF de facture impossible: ${(e as Error).message}`)
    res.status(503).json({ error: 'PDF indisponible' })
  }
})

export default router
