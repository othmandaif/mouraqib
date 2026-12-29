import { Router, Response } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { prisma } from '../utils/prisma'
import { requireAuth, sansSecretaire, AuthRequest } from '../middleware/auth'
import { limiter } from '../middleware/securite'
import { piecesQueue } from '../jobs/queues'
import { TAILLE_MAX, enregistrerFichier, placeDisponible, supprimerFichiers, typeReel } from '../services/pieces/stockage'
import { stockageUtilise } from '../services/pieces/usage'
import { droitsCompte } from '../middleware/subscription'
import { envoyerPiece } from '../services/pieces/envoi'
import { departager, lireActe } from '../services/pieces/acteNotification'
import { jourMaroc } from '../utils/dateMaroc'
import { extraitAutour, normaliserRecherche } from '../utils/texteArabe'

/** Pièces du dossier (scans, PDF, photos). Accès : tout membre du cabinet qui voit le dossier. */
const router = Router()
const recevoir = multer({ storage: multer.memoryStorage(), limits: { fileSize: TAILLE_MAX, files: 1 } })

const CHAMPS = { id: true, dossierId: true, nom: true, mime: true, taille: true, statutTexte: true, partageClient: true, createdAt: true } as const
const champNom = z.string().trim().min(1).max(160)

const ListeSchema = z.union([
  z.object({ dossier: z.string().min(1).max(40) }),
  z.object({ q: z.string().trim().min(2).max(100) }),
])

/** ?dossier=ID : pièces du dossier. ?q=mots : recherche dans le nom et le texte de toutes les pièces du cabinet. */
router.get('/', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = ListeSchema.safeParse(req.query)
  if (!parse.success) { res.status(400).json({ error: 'Recherche invalide' }); return }
  const equipe = { userId: { in: req.equipe! } }
  if ('dossier' in parse.data) {
    res.json(await prisma.pieceDossier.findMany({ where: { dossierId: parse.data.dossier, dossier: equipe }, select: CHAMPS, orderBy: { createdAt: 'desc' }, take: 300 }))
    return
  }
  const mots = normaliserRecherche(parse.data.q).split(' ').filter(Boolean).slice(0, 6)
  // « recherche » = nom + texte normalisés ; tous les mots doivent y figurer. Lecture séquentielle : suffisant jusqu'à quelques
  // dizaines de milliers de pièces ; au-delà, index GIN pg_trgm sur "recherche".
  const l = await prisma.pieceDossier.findMany({
    where: { dossier: equipe, AND: mots.map((m) => ({ recherche: { contains: m } })) },
    select: { ...CHAMPS, texte: true, dossier: { select: { id: true, numeroDossier: true, titreAffaire: true } } },
    orderBy: { createdAt: 'desc' }, take: 30,
  })
  res.json(l.map(({ texte, ...p }) => ({ ...p, extrait: texte ? extraitAutour(texte, mots) : null })))
})

router.post('/', requireAuth, limiter('pieces', 200, 3600), recevoir.single('fichier'), async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = z.object({ dossierId: z.string().min(1).max(40), nom: champNom.optional() }).safeParse(req.body)
  if (!parse.success || !req.file) { res.status(400).json({ error: 'Fichier ou dossier manquant' }); return }
  const dossier = await prisma.dossier.findFirst({ where: { id: parse.data.dossierId, userId: { in: req.equipe! } }, select: { id: true } })
  if (!dossier) { res.status(404).json({ error: 'Dossier non trouvé' }); return }
  const mime = typeReel(req.file.buffer)
  if (!mime) { res.status(415).json({ error: 'Type de fichier non accepté' }); return }
  const [utilise, { stockageMo }] = await Promise.all([stockageUtilise(req.equipe!), droitsCompte(req.userId!)])
  if (stockageMo >= 0 && utilise + req.file.size > stockageMo * 1024 * 1024) { res.status(413).json({ error: 'Espace de stockage plein', code: 'LIMITE_STOCKAGE' }); return }
  if (!(await placeDisponible(req.file.size))) { res.status(507).json({ error: 'Stockage momentanément indisponible' }); return }

  // multer lit le nom en latin-1 : un nom arabe arrive déformé
  const nom = (parse.data.nom ?? Buffer.from(req.file.originalname, 'latin1').toString('utf8')).replace(/[\u0000-\u001f\\/]/g, ' ').trim().slice(0, 160) || 'piece'
  const chemin = await enregistrerFichier(dossier.id, req.file.buffer, mime)
  try {
    const p = await prisma.pieceDossier.create({ data: { dossierId: dossier.id, auteurId: req.userId!, nom, mime, taille: req.file.size, chemin, recherche: normaliserRecherche(nom) }, select: CHAMPS })
    await piecesQueue.add('lire', { pieceId: p.id })
    res.status(201).json(p)
  } catch (e) {
    await supprimerFichiers([chemin]) // dossier supprimé entre-temps : pas de fichier orphelin
    throw e
  }
})

const trouver = (req: AuthRequest) => prisma.pieceDossier.findFirst({ where: { id: req.params.id, dossier: { userId: { in: req.equipe! } } } })

router.get('/:id/fichier', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const p = await trouver(req)
  if (!p) { res.status(404).json({ error: 'Pièce non trouvée' }); return }
  envoyerPiece(res, p, req.query.telecharger === '1')
})

router.get('/:id/texte', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const p = await trouver(req)
  if (!p) { res.status(404).json({ error: 'Pièce non trouvée' }); return }
  res.json({ statutTexte: p.statutTexte, texte: p.texte })
})

/** Acte de notification : dates de remise possibles, à confirmer par l'avocat (rien n'est enregistré ici). */
router.get('/:id/notification', requireAuth, limiter('acte-notification', 600, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const p = await trouver(req)
  const ev = p && typeof req.query.evenement === 'string' ? await prisma.evenement.findFirst({ where: { id: req.query.evenement, dossierId: p.dossierId }, select: { datePublicationGreffe: true } }) : null
  if (!p || !ev) { res.status(404).json({ error: 'Pièce non trouvée' }); return }
  if (p.statutTexte !== 'PRET' || !p.texte) { res.json({ statutTexte: p.statutTexte, dates: [], refus: false }); return }
  const acte = lireActe(p.texte, { de: jourMaroc(ev.datePublicationGreffe), a: jourMaroc(new Date()) })
  res.json({ statutTexte: p.statutTexte, ...((await droitsCompte(req.userId!)).ia ? await departager(acte) : acte) })
})

router.patch('/:id', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = z.object({ nom: champNom.optional(), partageClient: z.boolean().optional() }).safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const p = await trouver(req)
  if (!p) { res.status(404).json({ error: 'Pièce non trouvée' }); return }
  res.json(await prisma.pieceDossier.update({ where: { id: p.id }, data: { ...parse.data, ...(parse.data.nom ? { recherche: normaliserRecherche(`${parse.data.nom}\n${p.texte ?? ''}`) } : {}) }, select: CHAMPS }))
})

router.delete('/:id', requireAuth, sansSecretaire, async (req: AuthRequest, res: Response): Promise<void> => {
  const p = await trouver(req)
  if (!p) { res.status(404).json({ error: 'Pièce non trouvée' }); return }
  await prisma.pieceDossier.delete({ where: { id: p.id } })
  await supprimerFichiers([p.chemin])
  res.json({ ok: true })
})

// Fichier trop lourd : réponse claire au lieu d'une erreur 500
router.use((err: unknown, _req: AuthRequest, res: Response, next: (e?: unknown) => void) => {
  if (err instanceof multer.MulterError) { res.status(413).json({ error: 'Fichier trop lourd' }); return }
  next(err)
})

export default router
