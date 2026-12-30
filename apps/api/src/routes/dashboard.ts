import { Router, Response } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from '../utils/prisma'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

const DAY_MS = 86_400_000

/** Construit le filtre Prisma sur les dossiers à partir des query params. */
function construireFiltre(userId: string | Prisma.StringFilter, q: any): Prisma.DossierWhereInput {
  const where: Prisma.DossierWhereInput = { userId }
  const and: Prisma.DossierWhereInput[] = []

  if (q.tribunal) and.push({ tribunal: String(q.tribunal) })
  if (q.typeProcedure) and.push({ typeProcedure: String(q.typeProcedure) as any })
  if (q.statut) and.push({ statutIA: String(q.statut) as any })
  // Année : le numéro de dossier commence par "AAAA/"
  if (q.annee && /^\d{4}$/.test(String(q.annee))) {
    and.push({ numeroDossier: { startsWith: `${q.annee}/` } })
  }
  // Ville : fragment contenu dans le nom du tribunal (ex: "بالدار البيضاء")
  if (q.ville) and.push({ tribunal: { contains: String(q.ville) } })

  if (and.length) where.AND = and
  return where
}

/* ── Options de filtres (pour remplir les menus déroulants) ── */
// GET /dashboard/filtres
router.get('/filtres', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = { in: req.equipe! }
  const dossiers = await prisma.dossier.findMany({
    where: { userId },
    select: { tribunal: true, numeroDossier: true, typeProcedure: true, statutIA: true },
  })

  const tribunaux = Array.from(new Set(dossiers.map((d) => d.tribunal).filter(Boolean))).sort()
  const annees = Array.from(new Set(dossiers.map((d) => d.numeroDossier.split('/')[0]).filter((a) => /^\d{4}$/.test(a)))).sort().reverse()
  const types = Array.from(new Set(dossiers.map((d) => d.typeProcedure).filter(Boolean)))
  const statuts = Array.from(new Set(dossiers.map((d) => d.statutIA).filter(Boolean)))
  // Villes : on extrait un fragment lisible du nom du tribunal (après "ب" généralement).
  const villes = Array.from(new Set(
    dossiers.map((d) => {
      const m = d.tribunal.match(/(?:ب|بال)(\S+)$/)
      return m ? m[1] : null
    }).filter(Boolean) as string[],
  )).sort()

  res.json({ tribunaux, annees, types, statuts, villes })
})

/* ── Vue agrégée du tableau de bord (avec filtres) ── */
// GET /dashboard/overview?tribunal=&annee=&typeProcedure=&statut=&ville=
// Compteurs de la navigation (pastilles) : un seul appel léger par page
router.get('/compteurs', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!
  const equipe = { in: req.equipe! }
  const [dossiers, critiques, nonLues, derniereAlerte, derniereSync] = await Promise.all([
    prisma.dossier.count({ where: { userId: equipe, estActif: true } }),
    prisma.echeance.count({ where: { dossier: { userId: equipe }, camp: 'AGIR', estCritique: true, estComplete: false, estExpire: false } }),
    prisma.alerte.count({ where: { userId, canal: 'IN_APP', luAt: null } }),
    prisma.alerte.aggregate({ where: { userId }, _max: { createdAt: true } }),
    prisma.dossier.aggregate({ where: { userId: equipe }, _max: { derniereVerif: true } }),
  ])
  // Signature des nouveautés : change dès qu'une alerte arrive ou qu'un dossier est resynchronisé.
  // L'interface la relit toutes les 30 s et met l'écran à jour sur place (sans rechargement) quand elle change.
  const maj = `${derniereAlerte._max.createdAt?.getTime() ?? 0}-${derniereSync._max.derniereVerif?.getTime() ?? 0}`
  // Commercial : nombre de demandes d'inscription à traiter (pastille du menu)
  const demandes = req.userRole === 'ADMIN' ? await prisma.user.count({ where: { statut: 'EN_ATTENTE' } }) : undefined
  res.json({ dossiers, critiques, nonLues, demandes, maj })
})

router.get('/overview', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!
  const now = new Date()
  const today0 = new Date(now); today0.setHours(0, 0, 0, 0)
  const semaineAgo = new Date(today0.getTime() - 6 * DAY_MS)

  // Filtre dossiers (sans le critère estActif, qu'on combine ensuite).
  const baseFiltre = construireFiltre({ in: req.equipe! }, req.query)
  const filtreActif: Prisma.DossierWhereInput = { AND: [baseFiltre, { estActif: true }] }
  const filtreArchive: Prisma.DossierWhereInput = { AND: [baseFiltre, { estActif: false }] }
  // Filtre événements/échéances : via la relation dossier.
  const evtWhere: Prisma.EvenementWhereInput = { dossier: baseFiltre }
  const echWhere: Prisma.EcheanceWhereInput = { dossier: baseFiltre }

  const seuilDormant = new Date(today0.getTime() - 90 * DAY_MS)
  const dans7j = new Date(today0.getTime() + 7 * DAY_MS)
  // Toutes les mesures en parallèle (avant : ~20 requêtes l'une après l'autre)
  const [
    dossiersActifs, dossiersArchives, delaisCritiques,
    evtAujourdhui, evtSemaine, evtSemainePrec, evtsRecents,
    parProcedure, renvoisCetteSemaine, delaisTotal, delaisComplets, delaisExpires,
    parStatut, dossiersDormants, audiencesSemaine, parTribunalRaw,
    alertesNonLues, dossiersNonLusGroupes, nouveauxCeMois,
    jugementsSansNotif, qualiteManquante, cetteNuit,
  ] = await Promise.all([
    prisma.dossier.count({ where: filtreActif }),
    prisma.dossier.count({ where: filtreArchive }),
    prisma.echeance.count({ where: { ...echWhere, estComplete: false, estExpire: false, estCritique: true } }),
    prisma.evenement.count({ where: { ...evtWhere, datePublicationGreffe: { gte: today0 } } }),
    prisma.evenement.count({ where: { ...evtWhere, datePublicationGreffe: { gte: semaineAgo } } }),
    prisma.evenement.count({ where: { ...evtWhere, datePublicationGreffe: { gte: new Date(semaineAgo.getTime() - 7 * DAY_MS), lt: semaineAgo } } }),
    // Heatmap 7 jours
    prisma.evenement.findMany({ where: { ...evtWhere, datePublicationGreffe: { gte: semaineAgo } }, select: { datePublicationGreffe: true } }),
    prisma.dossier.groupBy({ by: ['typeProcedure'], where: filtreActif, _count: { _all: true } }),
    prisma.evenement.count({
      where: { ...evtWhere, datePublicationGreffe: { gte: semaineAgo }, typeEvenement: { in: ['RENVOI_SIMPLE', 'RENVOI_EXPERT', 'RENVOI_NOTIFICATION'] as any } },
    }),
    prisma.echeance.count({ where: echWhere }),
    prisma.echeance.count({ where: { ...echWhere, estComplete: true } }),
    prisma.echeance.count({ where: { ...echWhere, estExpire: true, estComplete: false } }),
    prisma.dossier.groupBy({ by: ['statutIA'], where: filtreActif, _count: { _all: true } }),
    // Dormant = aucun acte depuis 90 jours : compté en base (avant : tous les actes chargés en mémoire)
    prisma.dossier.count({ where: { AND: [filtreActif, { evenements: { none: { datePublicationGreffe: { gte: seuilDormant } } } }] } }),
    prisma.evenement.count({ where: { ...evtWhere, dateAudience: { gte: today0, lte: dans7j } } }),
    prisma.dossier.groupBy({ by: ['tribunal'], where: filtreActif, _count: { _all: true } }),
    prisma.alerte.count({ where: { userId, canal: 'IN_APP', luAt: null } }),
    prisma.alerte.groupBy({ by: ['dossierId'], where: { userId, canal: 'IN_APP', luAt: null, dossierId: { not: null } } }),
    prisma.dossier.count({ where: { ...filtreActif, createdAt: { gte: new Date(now.getFullYear(), now.getMonth(), 1) } } }),
    // Travail en attente de l'avocat (rien ne se calcule sans lui) : jugements des 12 derniers mois sans date de notification,
    // et dossiers dont la qualité du client (demandeur/défendeur) manque.
    prisma.evenement.findMany({
      where: { dossier: filtreActif, typeEvenement: { in: ['JUGEMENT_RENDU', 'ORDONNANCE_RENDUE'] as any }, dateNotification: null, datePublicationGreffe: { gte: new Date(today0.getTime() - 365 * DAY_MS) } },
      select: { id: true, datePublicationGreffe: true, dossier: { select: { id: true, numeroDossier: true, tribunal: true, titreAffaire: true, roleClient: true } } },
      orderBy: { datePublicationGreffe: 'desc' }, take: 50,
    }),
    prisma.dossier.findMany({ where: { AND: [filtreActif, { roleClient: 'INCONNU' }] }, select: { id: true, numeroDossier: true, tribunal: true, titreAffaire: true }, orderBy: { updatedAt: 'desc' }, take: 20 }),
    // « Cette nuit » : actes trouvés sur mahakim depuis 24 h dans des dossiers déjà suivis
    // (pas l'historique importé à l'ajout d'un dossier). Le texte reste en base : jamais loggé.
    prisma.evenement.findMany({
      where: { createdAt: { gte: new Date(now.getTime() - DAY_MS) }, dossier: { AND: [filtreActif, { createdAt: { lt: new Date(now.getTime() - DAY_MS) } }] } },
      select: {
        id: true, typeEvenement: true, dateAudience: true, datePublicationGreffe: true, texteArabe: true,
        dossier: { select: { id: true, numeroDossier: true, tribunal: true, titreAffaire: true, roleClient: true, client: { select: { nom: true, telephone: true } } } },
      },
      orderBy: { datePublicationGreffe: 'desc' }, take: 12,
    }),
  ])
  // Un seul rappel par dossier (le jugement le plus récent)
  const vus = new Set<string>()
  const notificationsASaisir = jugementsSansNotif.filter((j) => !vus.has(j.dossier.id) && vus.add(j.dossier.id))
    .map((j) => ({ evenementId: j.id, date: j.datePublicationGreffe, dossier: j.dossier }))

  const heatmap = Array(7).fill(0)
  for (const e of evtsRecents) {
    const d = new Date(e.datePublicationGreffe); d.setHours(0, 0, 0, 0)
    const idx = Math.round((d.getTime() - semaineAgo.getTime()) / DAY_MS)
    if (idx >= 0 && idx <= 6) heatmap[idx]++
  }
  const procedures = parProcedure
    .map((p) => ({ type: p.typeProcedure, count: p._count._all }))
    .sort((a, b) => b.count - a.count)
  const pct = (n: number) => (delaisTotal > 0 ? Math.round((n / delaisTotal) * 100) : 0)
  const evolutionEvt = evtSemainePrec > 0
    ? Math.round(((evtSemaine - evtSemainePrec) / evtSemainePrec) * 1000) / 10
    : null
  const statutMap: Record<string, number> = { OUVERT: 0, EN_DELIBERE: 0, CLOS: 0, INCONNU: 0 }
  for (const s of parStatut) statutMap[s.statutIA] = s._count._all
  const statutsIA = { ouvert: statutMap.OUVERT, enDelibere: statutMap.EN_DELIBERE, clos: statutMap.CLOS, inconnu: statutMap.INCONNU }
  const delaisExpiresCount = delaisExpires
  const parTribunal = parTribunalRaw
    .map((t) => ({ tribunal: t.tribunal, count: t._count._all }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)

  res.json({
    kpi: {
      alertesNonLues,
      dossiersNonLus: dossiersNonLusGroupes.length,
      nouveauxCeMois,
      dossiersActifs, dossiersArchives, delaisCritiques,
      evenementsAujourdhui: evtAujourdhui, renvoisCetteSemaine,
      dossiersDormants, audiencesSemaine, delaisExpires: delaisExpiresCount,
      notificationsASaisir: notificationsASaisir.length, qualitesManquantes: qualiteManquante.length,
    },
    aFaire: { notifications: notificationsASaisir.slice(0, 10), qualites: qualiteManquante.slice(0, 10) },
    cetteNuit,
    statutsIA,
    parTribunal,
    evenements: { semaine: evtSemaine, evolutionPct: evolutionEvt, heatmap },
    procedures,
    delais: { total: delaisTotal, completsPct: pct(delaisComplets), expiresPct: pct(delaisExpires), actifs: dossiersActifs },
    statutFichiers: {
      actifs: dossiersActifs, archives: dossiersArchives,
      actifsPct: dossiersActifs + dossiersArchives > 0 ? Math.round((dossiersActifs / (dossiersActifs + dossiersArchives)) * 100) : 100,
      archivesPct: dossiersActifs + dossiersArchives > 0 ? Math.round((dossiersArchives / (dossiersActifs + dossiersArchives)) * 100) : 0,
    },
  })
})

/* ── Carte des tribunaux : dossiers en cours par juridiction (les villes sont placées par l'interface) ── */
router.get('/carte', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  // « Clos » vient de l'analyse IA : tant qu'un délai court ou qu'une audience est fixée, le dossier est encore en cours
  const enCours: Prisma.DossierWhereInput = {
    userId: { in: req.equipe! }, estActif: true,
    OR: [{ statutIA: { not: 'CLOS' } }, { echeances: { some: { estComplete: false, estExpire: false } } }, { evenements: { some: { dateAudience: { gte: new Date() } } } }],
  }
  const maintenant = new Date(), dans7j = new Date(maintenant.getTime() + 7 * DAY_MS)
  const compter = (where: Prisma.DossierWhereInput) => prisma.dossier.groupBy({ by: ['tribunal'], where: { AND: [enCours, where] }, _count: { _all: true } })
  const [tous, delibere, audiences, urgents] = await Promise.all([
    compter({}), compter({ statutIA: 'EN_DELIBERE' }),
    compter({ evenements: { some: { dateAudience: { gte: maintenant, lte: dans7j } } } }),
    compter({ echeances: { some: { camp: 'AGIR', estComplete: false, estExpire: false, dateLimite: { lte: dans7j } } } }),
  ])
  const de = (l: typeof tous) => new Map(l.map((x) => [x.tribunal, x._count._all]))
  const d = de(delibere), a = de(audiences), u = de(urgents)
  res.json({
    total: tous.reduce((s, x) => s + x._count._all, 0),
    tribunaux: tous.map((x) => ({ tribunal: x.tribunal, total: x._count._all, enDelibere: d.get(x.tribunal) ?? 0, audiences7j: a.get(x.tribunal) ?? 0, urgents: u.get(x.tribunal) ?? 0 })).sort((x, y) => y.total - x.total),
  })
})

export default router
