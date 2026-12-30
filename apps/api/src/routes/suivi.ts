import { Router, Request, Response } from 'express'
import { StatutDossier, TypeEvenement } from '@prisma/client'
import { compteBloque } from '../services/abonnements/rappelsAbonnement'
import { prisma } from '../utils/prisma'
import { limiter } from '../middleware/securite'
import { idDuJeton } from '../services/partage/lienSuivi'
import { envoyerPiece } from '../services/pieces/envoi'

/**
 * Page de suivi PUBLIQUE d'un client (sans compte), ouverte par le lien que son avocat lui envoie.
 * Elle montre l'état du dossier, la prochaine audience, les dernières étapes et les pièces partagées une par une.
 * Jamais : délais et stratégie, notes, analyses, honoraires, coordonnées des parties.
 */
const router = Router()
const limite = limiter('suivi-client', 120, 600, (r) => r.params?.jeton)

type Etape = 'EN_COURS' | 'EN_DELIBERE' | 'JUGE' | 'CLOS'
const ETAPE: Partial<Record<TypeEvenement, string>> = {
  RENVOI_SIMPLE: 'RENVOI', RENVOI_EXPERT: 'EXPERTISE', RENVOI_NOTIFICATION: 'RENVOI', JUGEMENT_RENDU: 'JUGEMENT', ORDONNANCE_RENDUE: 'JUGEMENT',
  MISE_EN_DELIBERE: 'DELIBERE', NOTIFICATION_PARTIE: 'NOTIFICATION', SIGNIFICATION: 'NOTIFICATION', INSCRIPTION_ROLE: 'OUVERTURE',
  EXPERTISE_ORDONNEE: 'EXPERTISE', EXPERTISE_DEPOSEE: 'EXPERTISE', APPEL_INTERJET: 'APPEL', POURVOI_CASSATION: 'CASSATION', RADIATION: 'RADIATION',
}

async function partageValide(req: Request) {
  const id = idDuJeton(String(req.params.jeton ?? '').slice(0, 120))
  if (!id) return null
  const p = await prisma.partageDossier.findUnique({ where: { id }, include: { dossier: { select: { id: true, user: { select: { id: true, statut: true, suppressionDemandeeAt: true } } } } } })
  return p && p.expireAt > new Date() && p.dossier.user.statut === 'ACTIF' && !p.dossier.user.suppressionDemandeeAt
    && !(await compteBloque(p.dossier.user.id)) ? p : null // compte bloqué : dossier plus suivi, la page montrerait un état périmé
}

router.use((_req, res, next) => { res.setHeader('Cache-Control', 'private, no-store'); res.setHeader('X-Robots-Tag', 'noindex, nofollow'); next() })

router.get('/:jeton', limite, async (req: Request, res: Response): Promise<void> => {
  const p = await partageValide(req)
  if (!p) { res.status(404).json({ error: 'Lien expiré ou coupé' }); return }
  const maintenant = new Date()
  const d = await prisma.dossier.findUniqueOrThrow({
    where: { id: p.dossierId },
    select: {
      numeroDossier: true, tribunal: true, titreAffaire: true, statutIA: true, derniereVerif: true,
      user: { select: { nom: true, prenom: true, barreau: true, telephone: true, cabinet: { select: { nom: true } } } },
      evenements: { orderBy: { datePublicationGreffe: 'desc' }, take: 60, select: { typeEvenement: true, datePublicationGreffe: true, dateAudience: true } },
      pieces: { where: { partageClient: true }, orderBy: { createdAt: 'desc' }, take: 50, select: { id: true, nom: true, mime: true, createdAt: true } },
    },
  })
  const [trib] = await Promise.all([
    prisma.tribunal.findUnique({ where: { code: d.tribunal }, select: { nomAr: true } }),
    prisma.partageDossier.update({ where: { id: p.id }, data: { vues: { increment: 1 }, derniereVue: maintenant } }),
  ])
  const debutJour = new Date(maintenant.getTime() - 12 * 3_600_000) // l'audience du jour reste affichée jusqu'au soir
  const audience = d.evenements.map((e) => e.dateAudience).filter((x): x is Date => !!x && x >= debutJour).sort((a, b) => a.getTime() - b.getTime())[0] ?? null
  const dernierJuge = d.evenements.find((e) => e.typeEvenement === 'JUGEMENT_RENDU')
  const etat: Etape = d.statutIA === StatutDossier.CLOS ? 'CLOS' : audience ? 'EN_COURS' : dernierJuge ? 'JUGE' : d.evenements[0]?.typeEvenement === 'MISE_EN_DELIBERE' ? 'EN_DELIBERE' : 'EN_COURS'
  const etapes = d.evenements.flatMap((e) => (e.typeEvenement && ETAPE[e.typeEvenement] ? [{ type: ETAPE[e.typeEvenement]!, date: e.datePublicationGreffe }] : [])).slice(0, 8)
  res.json({
    numeroDossier: d.numeroDossier, tribunal: trib?.nomAr ?? d.tribunal, titre: d.titreAffaire, etat, prochaineAudience: audience, etapes,
    majLe: d.derniereVerif, message: p.message, pieces: d.pieces,
    avocat: { nom: `${d.user.prenom} ${d.user.nom}`, cabinet: d.user.cabinet?.nom ?? null, barreau: d.user.barreau, telephone: d.user.telephone },
  })
})

router.get('/:jeton/pieces/:pieceId', limite, async (req: Request, res: Response): Promise<void> => {
  const p = await partageValide(req)
  const piece = p && await prisma.pieceDossier.findFirst({ where: { id: req.params.pieceId, dossierId: p.dossierId, partageClient: true } })
  if (!piece) { res.status(404).json({ error: 'Pièce non trouvée' }); return }
  envoyerPiece(res, piece, req.query.telecharger === '1')
})

export default router
