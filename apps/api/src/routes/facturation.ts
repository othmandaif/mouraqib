// Facturation de l'avocat : profil (en-tête), factures et notes d'honoraires, avoirs, envoi au client, relances, encaissements.
// Les règles sont dans services/facturation (partagées avec l'assistant).
import { Router, Response, NextFunction } from 'express'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../utils/prisma'
import { requireAuth, sansSecretaire, AuthRequest } from '../middleware/auth'
import { limiter } from '../middleware/securite'
import { TAUX_TVA, formaterNumero } from '../services/facturation/calculs'
import { lireProfil } from '../services/facturation/profil'
import {
  ErreurMetier, FactureSchema, INCLURE, ReglementSchema, SANS_ECHEANCE_JOURS, anneeMaroc, annulerFacture, creerFacture, dateDue, emettreFacture, enregistrerReglement,
  espaceDe, lireFacture, modifierFacture, partiesFacture, presenter, resteDu, texte, verifierImputation,
} from '../services/facturation/factures'
import { corpsFacture, htmlFacture } from '../services/facturation/documentFacture'
import { traduireTextes } from '../services/facturation/traduction'
import { autreLangue, enLangue } from '../services/facturation/langue'
import { CANAUX, ProcedureSchema, ecrireProcedure, lireProcedure } from '../services/facturation/procedure'
import { canauxDisponibles, envoiInitialAuto, envoyerALaDemande, etapeSuivante, numeroClient, pdfFacture } from '../services/facturation/envoi'
import { messageFacture, modeleMessage } from '../services/facturation/messages'
import { lienFacture } from '../services/facturation/lienFacture'
import { joursCalendaires } from '../utils/dateMaroc'

const router = Router()

const vide = (v: unknown) => (typeof v === 'string' && !v.trim() ? null : v)

/** Route dont les refus métier (ErreurMetier) deviennent une réponse claire. */
const route = (fn: (req: AuthRequest, res: Response) => Promise<unknown>) => async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try { await fn(req, res) } catch (e) {
    if (e instanceof ErreurMetier) { res.status(e.status).json({ error: e.code, message: e.message }); return }
    if (e instanceof z.ZodError) { res.status(400).json({ error: e.flatten() }); return }
    next(e)
  }
}

// ─── Profil (en-tête des factures) ───────────────────────────────────────────
const TraductionProfil = z.object({ nom: texte(200), barreau: texte(120), adresse: texte(400), ville: texte(80), banque: texte(80), piedPage: texte(1000) })
const ProfilSchema = z.object({
  nom: z.string().trim().min(2).max(200),
  barreau: texte(120), adresse: texte(400), ville: texte(80), telephone: texte(30),
  email: z.preprocess(vide, z.string().trim().email().max(200).nullable().optional()),
  ice: z.preprocess(vide, z.string().trim().regex(/^\d{15}$/, 'ICE : 15 رقماً').nullable().optional()),
  identifiantFiscal: texte(20), taxeProfessionnelle: texte(20), rib: texte(40), banque: texte(80), piedPage: texte(1000),
  tauxTvaDefaut: z.number().refine((t) => (TAUX_TVA as readonly number[]).includes(t), 'Taux de TVA non prévu').nullable().optional(),
  // Écriture dans l'autre langue, pour les factures entièrement en français ou en arabe
  traductions: z.object({ fr: TraductionProfil.optional(), ar: TraductionProfil.optional() }).nullable().optional(),
})

router.get('/profil', requireAuth, route(async (req, res) => { res.json(await lireProfil(espaceDe(req), req.userId!)) }))

router.put('/profil', requireAuth, sansSecretaire, route(async (req, res) => {
  const { traductions, ...d } = ProfilSchema.parse(req.body)
  const espace = espaceDe(req)
  const data = { ...d, ...(traductions !== undefined ? { traductions: (traductions ?? Prisma.JsonNull) as Prisma.InputJsonValue } : {}) }
  const p = await prisma.profilFacturation.upsert({ where: { espace }, create: { ...data, espace }, update: data })
  res.json({ ...p, existe: true })
}))

// ─── Factures ────────────────────────────────────────────────────────────────
router.get('/factures', requireAuth, route(async (req, res) => {
  const where: Prisma.FactureWhereInput = { userId: { in: req.equipe! } }
  const { statut, clientId, dossierId, annee } = req.query
  if (statut === 'BROUILLON' || statut === 'EMISE' || statut === 'ANNULEE') where.statut = statut
  if (typeof clientId === 'string') where.clientId = clientId
  if (typeof dossierId === 'string') where.dossierId = dossierId
  if (typeof annee === 'string' && /^\d{4}$/.test(annee)) {
    const a = Number(annee)
    where.OR = [{ dateEmission: { gte: new Date(Date.UTC(a, 0, 1)), lt: new Date(Date.UTC(a + 1, 0, 1)) } }, { statut: 'BROUILLON' }]
  }
  // Recherche globale (Ctrl K) : numéro de facture ou nom du client
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : ''
  if (q) where.AND = [{ OR: [{ numero: { contains: q, mode: 'insensitive' } }, { client: { nom: { contains: q, mode: 'insensitive' } } }] }]
  const factures = await prisma.facture.findMany({ where, include: INCLURE, orderBy: [{ statut: 'asc' }, { dateEmission: 'desc' }, { createdAt: 'desc' }], take: q ? 6 : 1000 })
  res.json(factures.map(presenter))
}))

router.post('/factures', requireAuth, route(async (req, res) => { res.status(201).json(presenter(await creerFacture(req, FactureSchema.parse(req.body)))) }))

/** Numéro que recevra la prochaine facture émise (aperçu : il n'est réservé qu'à l'émission). */
router.get('/prochain-numero', requireAuth, route(async (req, res) => {
  const annee = anneeMaroc(new Date())
  const seq = await prisma.sequenceFacture.findUnique({ where: { espace_annee: { espace: espaceDe(req), annee } } })
  res.json({ numero: formaterNumero(annee, (seq?.dernier ?? 0) + 1), annee })
}))

/**
 * Met une facture entièrement dans la langue choisie : traduit les textes saisis (renvoyés à l'écran, l'avocat relit) et
 * complète l'écriture du cabinet et du client dans cette langue (une fois pour toutes, modifiable dans leurs fiches).
 */
const TraduireSchema = z.object({ langue: z.enum(['ar', 'fr']), textes: z.array(z.string().max(2000)).max(60), clientId: z.string().max(40).nullable().optional() })
const CHAMPS_CLIENT = ['nom', 'adresse', 'ville', 'representant'] as const
const CHAMPS_CABINET = ['nom', 'barreau', 'adresse', 'ville', 'banque', 'piedPage'] as const
type Traductions = Record<string, Record<string, string> | undefined>
const aTraduire = (fiche: Record<string, unknown>, champs: readonly string[], langue: 'ar' | 'fr') => {
  const deja = ((fiche.traductions ?? {}) as Traductions)[langue] ?? {}
  return champs.filter((c) => typeof fiche[c] === 'string' && autreLangue(fiche[c] as string, langue) && !deja[c])
}
router.post('/traduire', requireAuth, limiter('facture-traduire', 60, 3600), route(async (req, res) => {
  const { langue, textes, clientId } = TraduireSchema.parse(req.body)
  const espace = espaceDe(req)
  const [client, profil] = await Promise.all([
    clientId ? prisma.client.findFirst({ where: { id: clientId, userId: { in: req.equipe! } } }) : null,
    prisma.profilFacturation.findUnique({ where: { espace } }),
  ])
  const cc = client ? aTraduire(client, CHAMPS_CLIENT, langue) : [], cp = profil ? aTraduire(profil, CHAMPS_CABINET, langue) : []
  const sources = [...textes, ...cc.map((c) => String(client![c as 'nom'])), ...cp.map((c) => String(profil![c as 'nom']))]
  const traduits = await traduireTextes(sources, langue)
  const fusion = (fiche: { traductions: unknown }, champs: string[], depuis: number) => {
    const t = (fiche.traductions ?? {}) as Traductions
    const neufs = Object.fromEntries(champs.map((c, i) => [c, traduits[depuis + i]]).filter(([, v]) => !autreLangue(v, langue)))
    return Object.keys(neufs).length ? ({ ...t, [langue]: { ...t[langue], ...neufs } } as Prisma.InputJsonValue) : null
  }
  const tc = client && fusion(client, cc, textes.length), tp = profil && fusion(profil, cp, textes.length + cc.length)
  if (tc) await prisma.client.update({ where: { id: client!.id }, data: { traductions: tc } })
  if (tp) await prisma.profilFacturation.update({ where: { espace }, data: { traductions: tp } })
  res.json({ textes: traduits.slice(0, textes.length), restants: traduits.filter((t) => autreLangue(t, langue)).length })
}))

/** Ce qui reste écrit dans l'autre langue sur ce document (avertissement avant l'émission). */
async function restesAutreLangue(req: AuthRequest, f: Awaited<ReturnType<typeof lireFacture>>) {
  if (f.statut !== 'BROUILLON') return []
  const langue = enLangue(f.langue)
  const { emetteur, destinataire } = await partiesFacture(f, await lireProfil(espaceDe(req), req.userId!))
  const lignes = (f.lignes as unknown as { designation: string }[]).map((l) => l.designation)
  return [...lignes, f.notes, f.modePaiement, ...CHAMPS_CABINET.map((c) => emetteur[c]), ...CHAMPS_CLIENT.map((c) => destinataire[c])].filter((v): v is string => typeof v === 'string' && autreLangue(v, langue))
}

router.get('/factures/:id', requireAuth, route(async (req, res) => {
  const f = await lireFacture(req, req.params.id)
  // Brouillon : l'aperçu montre l'en-tête et le client actuels ; émise : les copies figées
  const profil = f.statut === 'BROUILLON' ? await lireProfil(espaceDe(req), req.userId!) : null
  res.json({ ...presenter(f), ...(await partiesFacture(f, profil)), autreLangue: await restesAutreLangue(req, f), lien: f.statut === 'BROUILLON' ? null : lienFacture(f.id, f.langue) })
}))

// Document dans la langue de la facture : aperçu (complet) et Word (corps simple)
router.get('/factures/:id/document', requireAuth, route(async (req, res) => {
  const f = await lireFacture(req, req.params.id)
  const { emetteur, destinataire } = await partiesFacture(f, f.statut === 'BROUILLON' ? await lireProfil(espaceDe(req), req.userId!) : null)
  res.json({ html: htmlFacture(f, emetteur, destinataire), simple: corpsFacture(f, emetteur, destinataire, true), langue: enLangue(f.langue) })
}))

router.get('/factures/:id/pdf', requireAuth, limiter('facture-pdf', 120, 3600), route(async (req, res) => {
  const f = await lireFacture(req, req.params.id)
  const { nom, contenu } = await pdfFacture(f, f.statut === 'BROUILLON' ? await lireProfil(espaceDe(req), req.userId!) : null)
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="facture.pdf"; filename*=UTF-8''${encodeURIComponent(nom)}`)
  res.send(contenu)
}))

router.patch('/factures/:id', requireAuth, route(async (req, res) => { res.json(presenter(await modifierFacture(req, req.params.id, FactureSchema.partial().parse(req.body)))) }))

router.delete('/factures/:id', requireAuth, route(async (req, res) => {
  const n = await prisma.facture.deleteMany({ where: { id: req.params.id, userId: { in: req.equipe! }, statut: 'BROUILLON' } })
  if (!n.count) throw new ErreurMetier(409, 'Seul un brouillon peut être supprimé')
  res.json({ ok: true })
}))

const EmissionSchema = z.object({ dateEmission: z.string().datetime({ offset: true }).optional() })
router.post('/factures/:id/emettre', requireAuth, route(async (req, res) => {
  const f = await emettreFacture(req, req.params.id, EmissionSchema.parse(req.body ?? {}).dateEmission)
  const envoi = await envoiInitialAuto(req, f) // null si l'avocat n'a pas activé l'envoi automatique
  res.json({ ...presenter(envoi ? await lireFacture(req, f.id) : f), envoi })
}))

router.post('/factures/:id/annuler', requireAuth, sansSecretaire, route(async (req, res) => {
  res.json(presenter(await annulerFacture(req, req.params.id, typeof req.body?.motif === 'string' ? req.body.motif.trim().slice(0, 500) : '')))
}))

// ─── Envoi au client et relances ─────────────────────────────────────────────
router.get('/procedure', requireAuth, route(async (req, res) => {
  const p = await lireProcedure(espaceDe(req))
  const modeles = (l: 'ar' | 'fr') => [1, 2, 3].map((n) => modeleMessage(n, l, true))
  res.json({ ...p, canaux: canauxDisponibles(), modeles: { ar: modeles('ar'), fr: modeles('fr') } })
}))
router.put('/procedure', requireAuth, sansSecretaire, route(async (req, res) => {
  await ecrireProcedure(espaceDe(req), req.userId!, ProcedureSchema.parse(req.body))
  res.json(await lireProcedure(espaceDe(req)))
}))

const CanalSchema = z.enum(CANAUX)
const NiveauSchema = z.number().int().min(0).max(3)

/** Message proposé, dans la langue de la facture : l'avocat peut le modifier avant l'envoi. */
router.get('/factures/:id/message', requireAuth, route(async (req, res) => {
  const [f, p] = await Promise.all([lireFacture(req, req.params.id), lireProcedure(espaceDe(req))])
  const suite = etapeSuivante(f, p, dateDue(f))
  const niveau = req.query.niveau !== undefined ? NiveauSchema.parse(Number(req.query.niveau)) : suite?.ton ?? 3
  const { sujet, texte: corps, langue } = messageFacture(f, niveau, lienFacture(f.id, f.langue), niveau > 0 && suite?.ton === niveau ? p.etapes[suite.rang].message : undefined)
  res.json({ niveau, sujet, texte: corps, langue, canalPropose: niveau === 0 ? p.canalEnvoi : suite?.canal ?? 'WHATSAPP', whatsappMode: p.whatsappMode, canaux: canauxDisponibles(), telephone: numeroClient(f.client.telephone) ? f.client.telephone : null, email: f.client.email })
}))

const EnvoiSchema = z.object({
  niveau: NiveauSchema.optional(), canal: CanalSchema, texte: z.string().trim().max(1500).optional(),
  // Contact manquant saisi dans la fenêtre d'envoi : enregistré dans la fiche du client
  telephone: z.string().trim().max(30).refine((t) => !!numeroClient(t), 'Numéro invalide').optional(), email: z.string().trim().email().max(200).optional(),
})
router.post('/factures/:id/envoyer', requireAuth, limiter('facture-envoi', 100, 3600), route(async (req, res) => {
  const { telephone, email, ...d } = EnvoiSchema.parse(req.body)
  if (telephone || email) {
    const f = await lireFacture(req, req.params.id)
    await prisma.client.update({ where: { id: f.client.id }, data: { ...(telephone ? { telephone } : {}), ...(email ? { email } : {}) } })
  }
  res.json(await envoyerALaDemande(req, req.params.id, d))
}))

router.patch('/factures/:id/relances', requireAuth, route(async (req, res) => {
  const { pause } = z.object({ pause: z.boolean() }).parse(req.body)
  const f = await lireFacture(req, req.params.id)
  await prisma.facture.update({ where: { id: f.id }, data: { relancesPausees: pause } })
  res.json({ ok: true, pause })
}))

/** Factures non soldées, avec la prochaine étape de la procédure. */
router.get('/relances', requireAuth, route(async (req, res) => {
  const [p, l] = await Promise.all([
    lireProcedure(espaceDe(req)),
    prisma.facture.findMany({ where: { userId: { in: req.equipe! }, statut: 'EMISE', type: { not: 'AVOIR' } }, include: INCLURE, orderBy: { dateEmission: 'asc' }, take: 1000 }),
  ])
  const maintenant = new Date()
  res.json(l.flatMap((f) => {
    const resteCentimes = resteDu(f)
    if (resteCentimes <= 0) return []
    const due = dateDue(f), suite = etapeSuivante(f, p, due, maintenant)
    const derniere = f.relances.find((r) => r.niveau > 0 && r.statut === 'ENVOYEE')
    return [{
      id: f.id, numero: f.numero, client: f.client, dossier: f.dossier, dateEmission: f.dateEmission, langue: f.langue, resteCentimes, echeance: due, sansEcheance: !f.dateEcheance,
      joursRetard: -joursCalendaires(due, maintenant), relancesPausees: f.relancesPausees,
      derniereRelance: derniere ? { niveau: derniere.niveau, canal: derniere.canal, automatique: derniere.automatique, date: derniere.createdAt } : null,
      echec: f.relances[0]?.statut === 'ECHEC' ? f.relances[0].erreur : null,
      envoyee: f.relances.some((r) => r.niveau === 0 && r.statut === 'ENVOYEE'),
      prochaine: suite,
    }]
  }).sort((a, b) => b.joursRetard - a.joursRetard))
}))

// ─── Encaissements ───────────────────────────────────────────────────────────
router.get('/reglements', requireAuth, route(async (req, res) => {
  const where: Prisma.ReglementWhereInput = { userId: { in: req.equipe! } }
  if (typeof req.query.clientId === 'string') where.clientId = req.query.clientId
  if (typeof req.query.dossierId === 'string') where.dossierId = req.query.dossierId
  if (req.query.provisions === '1') where.factureId = null
  res.json(await prisma.reglement.findMany({
    where, orderBy: { date: 'desc' }, take: 1000,
    include: { client: { select: { id: true, nom: true } }, facture: { select: { id: true, numero: true } }, dossier: { select: { id: true, numeroDossier: true } } },
  }))
}))

router.post('/reglements', requireAuth, route(async (req, res) => { res.status(201).json(await enregistrerReglement(req, ReglementSchema.parse(req.body))) }))

// Imputer une provision sur une facture (ou la détacher : factureId null)
router.patch('/reglements/:id', requireAuth, route(async (req, res) => {
  const r = await prisma.reglement.findFirst({ where: { id: req.params.id, userId: { in: req.equipe! } } })
  if (!r) throw new ErreurMetier(404, 'Règlement non trouvé')
  const { factureId } = z.object({ factureId: z.string().max(40).nullable() }).parse(req.body)
  if (factureId) await verifierImputation(req, r.clientId, factureId)
  res.json(await prisma.reglement.update({ where: { id: r.id }, data: { factureId } }))
}))

router.delete('/reglements/:id', requireAuth, sansSecretaire, route(async (req, res) => {
  const n = await prisma.reglement.deleteMany({ where: { id: req.params.id, userId: { in: req.equipe! } } })
  if (!n.count) throw new ErreurMetier(404, 'Règlement non trouvé')
  res.json({ ok: true })
}))

// ─── Charges du cabinet (comptabilité : bénéfice = encaissements − charges) ──
const CATEGORIES_CHARGE = ['LOYER', 'SALAIRES', 'FRAIS_JUSTICE', 'DEPLACEMENTS', 'FOURNITURES', 'LOGICIELS', 'IMPOTS', 'AUTRE'] as const
const ChargeSchema = z.object({
  date: z.string().datetime({ offset: true }),
  categorie: z.enum(CATEGORIES_CHARGE),
  libelle: z.string().trim().min(2).max(200),
  montantCentimes: z.number().int().positive().max(1_000_000_000),
})

router.get('/charges', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const annee = typeof req.query.annee === 'string' && /^\d{4}$/.test(req.query.annee) ? Number(req.query.annee) : anneeMaroc(new Date())
  const c = await prisma.chargeCabinet.findMany({
    where: { userId: { in: req.equipe! }, date: { gte: new Date(Date.UTC(annee, 0, 1)), lt: new Date(Date.UTC(annee + 1, 0, 1)) } },
    orderBy: { date: 'desc' }, take: 2000,
  })
  res.json(c)
})

router.post('/charges', requireAuth, sansSecretaire, async (req: AuthRequest, res: Response): Promise<void> => {
  const parse = ChargeSchema.safeParse(req.body)
  if (!parse.success) { res.status(400).json({ error: parse.error.flatten() }); return }
  const c = await prisma.chargeCabinet.create({ data: { ...parse.data, date: new Date(parse.data.date), userId: req.userId!, cabinetId: req.cabinetId ?? null } })
  res.status(201).json(c)
})

router.delete('/charges/:id', requireAuth, sansSecretaire, async (req: AuthRequest, res: Response): Promise<void> => {
  const n = await prisma.chargeCabinet.deleteMany({ where: { id: req.params.id, userId: { in: req.equipe! } } })
  if (!n.count) { res.status(404).json({ error: 'Charge non trouvée' }); return }
  res.json({ ok: true })
})

// ─── Synthèse (tableau de bord de la facturation) ────────────────────────────
router.get('/synthese', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const annee = typeof req.query.annee === 'string' && /^\d{4}$/.test(req.query.annee) ? Number(req.query.annee) : anneeMaroc(new Date())
  const debut = new Date(Date.UTC(annee, 0, 1)), fin = new Date(Date.UTC(annee + 1, 0, 1))
  const equipe = { in: req.equipe! }
  const [factures, reglements, provisions, ouvertes, charges, convenus, parDossierRaw] = await Promise.all([
    prisma.facture.findMany({ where: { userId: equipe, statut: { not: 'BROUILLON' }, dateEmission: { gte: debut, lt: fin } }, select: { dateEmission: true, totalHtCentimes: true, tvaCentimes: true, totalTtcCentimes: true } }),
    prisma.reglement.findMany({ where: { userId: equipe, date: { gte: debut, lt: fin } }, select: { date: true, montantCentimes: true } }),
    prisma.reglement.aggregate({ where: { userId: equipe, factureId: null }, _sum: { montantCentimes: true } }),
    // Impayés : factures émises (toutes années) non soldées
    prisma.facture.findMany({ where: { userId: equipe, statut: 'EMISE', type: { not: 'AVOIR' } }, include: INCLURE, orderBy: { dateEmission: 'asc' } }),
    prisma.chargeCabinet.findMany({ where: { userId: equipe, date: { gte: debut, lt: fin } }, select: { date: true, montantCentimes: true, categorie: true } }),
    // À facturer : honoraires convenus pas encore facturés (factures émises nettes des avoirs, une facture annulée et son avoir s'annulent)
    prisma.dossier.findMany({
      where: { userId: equipe, estActif: true, honorairesConvenusCentimes: { gt: 0 } },
      select: { id: true, numeroDossier: true, titreAffaire: true, honorairesConvenusCentimes: true, client: { select: { id: true, nom: true } }, factures: { where: { statut: { not: 'BROUILLON' } }, select: { totalHtCentimes: true } } },
      take: 300,
    }),
    // Ce que chaque dossier rapporte vraiment : règlements encaissés de l'année, par dossier
    prisma.reglement.groupBy({ by: ['dossierId'], where: { userId: equipe, date: { gte: debut, lt: fin }, dossierId: { not: null } }, _sum: { montantCentimes: true } }),
  ])
  const mois = Array.from({ length: 12 }, (_, i) => ({ mois: i + 1, factureCentimes: 0, encaisseCentimes: 0, chargesCentimes: 0 }))
  for (const c of charges) mois[c.date.getUTCMonth()].chargesCentimes += c.montantCentimes
  const parCategorie: Record<string, number> = {}
  for (const c of charges) parCategorie[c.categorie] = (parCategorie[c.categorie] ?? 0) + c.montantCentimes
  const encaisse = reglements.reduce((s, r) => s + r.montantCentimes, 0)
  const totalCharges = charges.reduce((s, c) => s + c.montantCentimes, 0)
  for (const f of factures) mois[f.dateEmission!.getUTCMonth()].factureCentimes += f.totalTtcCentimes
  for (const r of reglements) mois[r.date.getUTCMonth()].encaisseCentimes += r.montantCentimes
  const impayes = ouvertes.map(presenter).filter((f) => f.resteCentimes > 0)
  const aFacturer = convenus
    .map((d) => ({ dossier: { id: d.id, numeroDossier: d.numeroDossier, titreAffaire: d.titreAffaire }, client: d.client?.nom ?? null, clientId: d.client?.id ?? null, resteCentimes: d.honorairesConvenusCentimes! - d.factures.reduce((s, f) => s + f.totalHtCentimes, 0) }))
    .filter((x) => x.resteCentimes > 0)
    .sort((a, b) => b.resteCentimes - a.resteCentimes)
  const topDossiers = parDossierRaw.filter((r) => r.dossierId && (r._sum.montantCentimes ?? 0) > 0)
    .sort((a, b) => (b._sum.montantCentimes ?? 0) - (a._sum.montantCentimes ?? 0)).slice(0, 5)
  const refs = topDossiers.length ? await prisma.dossier.findMany({ where: { id: { in: topDossiers.map((r) => r.dossierId!) } }, select: { id: true, numeroDossier: true, titreAffaire: true } }) : []
  const parDossier = topDossiers.flatMap((r) => { const d = refs.find((x) => x.id === r.dossierId); return d ? [{ dossier: d, encaisseCentimes: r._sum.montantCentimes ?? 0 }] : [] })
  res.json({
    aFacturerCentimes: aFacturer.reduce((s, x) => s + x.resteCentimes, 0),
    aFacturer: aFacturer.slice(0, 5),
    parDossier,
    annee,
    factureTtcCentimes: factures.reduce((s, f) => s + f.totalTtcCentimes, 0),
    factureHtCentimes: factures.reduce((s, f) => s + f.totalHtCentimes, 0),
    tvaCentimes: factures.reduce((s, f) => s + f.tvaCentimes, 0),
    encaisseCentimes: encaisse,
    chargesCentimes: totalCharges,
    beneficeCentimes: encaisse - totalCharges,
    chargesParCategorie: parCategorie,
    provisionsNonImputeesCentimes: provisions._sum.montantCentimes ?? 0,
    impayesCentimes: impayes.reduce((s, f) => s + f.resteCentimes, 0),
    impayes: impayes.slice(0, 50),
    mois,
  })
})

export default router
