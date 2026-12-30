import { Router, Request, Response } from 'express'
import { randomBytes } from 'crypto'
import { compteBloque } from '../services/abonnements/rappelsAbonnement'
import { prisma } from '../utils/prisma'
import { requireAuth, AuthRequest } from '../middleware/auth'
import { limiter } from '../middleware/securite'
import { versIcs, type EvenementAgenda } from '../services/agenda/ics'
import { dernierJourOuvrable, jourMaroc } from '../utils/dateMaroc'

/**
 * Abonnement Google Agenda / Outlook / iPhone : l'avocat ajoute UNE adresse .ics secrète, son agenda la relit seul.
 * Sens unique (MalafiPro → agenda) et aucun accès donné à son compte Google ou Microsoft.
 */
const router = Router()
const lienDe = (jeton: string | null) => (jeton ? `${process.env.WEB_URL ?? ''}/api/agenda/${jeton}.ics` : null)

router.get('/lien', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const u = await prisma.user.findUnique({ where: { id: req.userId! }, select: { calendarToken: true } })
  res.json({ lien: lienDe(u?.calendarToken ?? null) })
})

// Crée le lien, ou le remplace (l'ancienne adresse cesse aussitôt de fonctionner)
router.post('/lien', requireAuth, limiter('agenda-lien', 20, 3600), async (req: AuthRequest, res: Response): Promise<void> => {
  const jeton = randomBytes(24).toString('base64url')
  await prisma.user.update({ where: { id: req.userId! }, data: { calendarToken: jeton } })
  res.json({ lien: lienDe(jeton) })
})

router.delete('/lien', requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  await prisma.user.update({ where: { id: req.userId! }, data: { calendarToken: null } })
  res.json({ lien: null })
})

const TXT = {
  ar: { nom: 'ملفاتي · الجلسات والآجال', audience: 'جلسة', delai: 'آخر أجل', dossier: 'الملف', depot: 'يوم عطلة: أودعوا قبل', source: 'المصدر: ملفاتي. تحققوا من الموعد في محاكم قبل التنقل.' },
  fr: { nom: 'MalafiPro · audiences et délais', audience: 'Audience', delai: 'Dernier jour', dossier: 'Dossier', depot: 'Jour chômé : déposez au plus tard le', source: "Source : MalafiPro. Vérifiez l'horaire sur mahakim avant de vous déplacer." },
}
const jjmm = (d: Date) => jourMaroc(d).split('-').reverse().join('/')

router.get('/:fichier', limiter('agenda-ics', 60, 3600, (r) => r.params?.fichier), async (req: Request, res: Response): Promise<void> => {
  const jeton = /^([\w-]{20,64})\.ics$/.exec(String(req.params.fichier))?.[1]
  const u = jeton ? await prisma.user.findUnique({ where: { calendarToken: jeton }, select: { id: true, cabinetId: true, statut: true, langue: true } }) : null
  if (!u || u.statut !== 'ACTIF' || await compteBloque(u.id)) { res.status(404).send('Not found'); return }
  // Même périmètre que l'agenda de l'application : tout le cabinet
  const equipe = u.cabinetId ? (await prisma.user.findMany({ where: { cabinetId: u.cabinetId }, select: { id: true } })).map((x) => x.id) : [u.id]
  const depuis = new Date(Date.now() - 60 * 86_400_000)
  const dossier = { select: { numeroDossier: true, titreAffaire: true, tribunal: true } }
  const [audiences, delais, rdv, tribunaux] = await Promise.all([
    prisma.evenement.findMany({ where: { dossier: { userId: { in: equipe }, estActif: true }, dateAudience: { gte: depuis } }, select: { dossierId: true, dateAudience: true, dossier }, orderBy: { dateAudience: 'asc' }, take: 3000 }),
    prisma.echeance.findMany({ where: { dossier: { userId: { in: equipe }, estActif: true }, estComplete: false, camp: 'AGIR', dateLimite: { gte: depuis } }, select: { id: true, description: true, descriptionAr: true, dateLimite: true, dossier }, take: 1500 }),
    prisma.rendezVous.findMany({ where: { userId: { in: equipe }, debut: { gte: depuis } }, select: { id: true, titre: true, lieu: true, debut: true, dossier }, take: 1500 }),
    prisma.tribunal.findMany({ select: { code: true, nomAr: true } }),
  ])
  const t = TXT[u.langue === 'fr' ? 'fr' : 'ar']
  const nomTrib = new Map(tribunaux.map((x) => [x.code, x.nomAr]))
  const vues = new Set<string>() // le greffe répète parfois la même audience sur deux actes
  const ev: EvenementAgenda[] = []
  for (const a of audiences) {
    const d = a.dateAudience!, uid = `aud-${a.dossierId}-${d.getTime()}`
    if (vues.has(uid)) continue
    vues.add(uid)
    // 00:00 UTC = heure non publiée par mahakim : journée entière
    const sansHeure = !d.getUTCHours() && !d.getUTCMinutes()
    ev.push({ uid, titre: `${t.audience} · ${a.dossier.titreAffaire ?? a.dossier.numeroDossier}`, lieu: nomTrib.get(a.dossier.tribunal) ?? a.dossier.tribunal, description: `${t.dossier} ${a.dossier.numeroDossier}\n${t.source}`, debut: d, ...(sansHeure ? { jour: d.toISOString().slice(0, 10) } : {}) })
  }
  for (const e of delais) {
    const depot = dernierJourOuvrable(e.dateLimite)
    const avance = jourMaroc(depot) !== jourMaroc(e.dateLimite) ? `\n${t.depot} ${jjmm(depot)}` : ''
    const libelle = (u.langue === 'fr' ? e.description : e.descriptionAr ?? e.description)
    ev.push({ uid: `del-${e.id}`, titre: `${t.delai} · ${libelle.split(/\s+[—-]\s+/)[0]} · ${e.dossier.titreAffaire ?? e.dossier.numeroDossier}`, description: `${t.dossier} ${e.dossier.numeroDossier}\n${libelle}${avance}`, debut: e.dateLimite, jour: jourMaroc(e.dateLimite) })
  }
  for (const r of rdv) ev.push({ uid: `rdv-${r.id}`, titre: r.titre, lieu: r.lieu, description: r.dossier ? `${t.dossier} ${r.dossier.numeroDossier}` : null, debut: r.debut })
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
  res.setHeader('Cache-Control', 'private, no-store')
  res.send(versIcs(t.nom, ev))
})

export default router
