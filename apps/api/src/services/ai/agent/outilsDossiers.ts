import { z } from 'zod'
import { prisma } from '../../../utils/prisma'
import { logger } from '../../../utils/logger'
import { fuseauMaroc, instantMaroc, jourMaroc } from '../../../utils/dateMaroc'
import { ErreurMetier } from '../../facturation/factures'
import { montant } from '../../facturation/documentFacture'
import { droitsCompte, limiteAtteinte } from '../../../middleware/subscription'
import { consommerIA } from '../../abonnements/quotaIA'
import { AddDossierSchema, creerDossier, dossierExistant } from '../../dossiers/creation'
import { relierAutomatiquement } from '../../dossiers/liens'
import { juridictionsPour, libellesMahakim } from '../../juridictions/referentiel'
import { DeadlineService } from '../../deadlines/deadlineService'
import { exigeNotification } from '../../deadlines/delaiRules'
import { AlertService } from '../../alerts/alertService'
import { FREQUENCES } from '../../scraper/frequence'
import { scraperQueue } from '../../../jobs/queues'
import { genererDocument } from '../../documents/generateurDocument'
import { TYPES_ACTES, getTypeActe } from '../../documents/typesActes'
import { L, centimes, ecriture, heure, jj, jour, objet, s, type Contexte, type Ecriture, type Lecture } from './socle'

/** Outils de l'assistant-agent sur les dossiers, les délais, les tâches et les documents. Mêmes services que les écrans. */
const delais = new DeadlineService(), alertes = new AlertService()

const id = z.string().min(1).max(40)
const ROLES = ['DEMANDEUR', 'DEFENDEUR'] as const
const nomRole = (c: Contexte, r: string) => (r === 'DEMANDEUR' ? L(c, 'مدعٍ', 'demandeur') : r === 'DEFENDEUR' ? L(c, 'مدعى عليه', 'défendeur') : '—')
const nomFrequence = (c: Contexte, h: number) => (h === 0 ? L(c, 'تلقائية', 'automatique') : h === 168 ? L(c, 'كل أسبوع', 'chaque semaine') : h === 24 ? L(c, 'كل يوم', 'chaque jour') : h === 72 ? L(c, 'كل 3 أيام', 'tous les 3 jours') : L(c, h === 2 ? 'كل ساعتين' : h === 6 ? 'كل 6 ساعات' : 'كل 12 ساعة', `toutes les ${h} heures`))
const lignes = (l: [string, string | null | undefined | false][]) => l.filter((x): x is [string, string] => !!x[1])
const avant = (c: Contexte, ancien: string | null | undefined, nouveau: string) => (ancien && ancien !== nouveau ? `${ancien} ${L(c, '←', '→')} ${nouveau}` : nouveau)

const dossierDe = async (c: Contexte, dossierId: string) => {
  const d = await prisma.dossier.findFirst({ where: { id: dossierId, userId: { in: c.equipe } }, include: { client: { select: { nom: true } } } })
  if (!d) throw new ErreurMetier(404, 'Dossier non trouvé')
  return d
}
const lignesDossier = (c: Contexte, d: { numeroDossier: string; titreAffaire: string | null }): [string, string][] => lignes([[L(c, 'الملف', 'Dossier'), d.numeroDossier], [L(c, 'القضية', 'Affaire'), d.titreAffaire]])
const clientDe = async (c: Contexte, clientId: string) => {
  if (c.droitsRetires?.includes('CRM')) throw new ErreurMetier(403, 'Droit non accordé par le responsable du cabinet')
  const x = await prisma.client.findFirst({ where: { id: clientId, userId: { in: c.equipe } } })
  if (!x) throw new ErreurMetier(404, 'Client non trouvé')
  return x
}

export const LECTURES_DOSSIERS: Lecture[] = [
  {
    nom: 'lire_dossier', description: "Tout d'un dossier : derniers actes du greffe, délais, jugements dont la date de notification manque, notes et tâches, client. Renvoie les id utiles aux autres outils. À utiliser pour résumer un dossier.",
    parametres: objet({ dossierId: s('id du dossier (chercher_dossiers)') }, ['dossierId']),
    lire: async (c, p) => {
      const d = await prisma.dossier.findFirst({
        where: { id: String(p.dossierId), userId: { in: c.equipe } },
        select: {
          id: true, numeroDossier: true, tribunal: true, titreAffaire: true, roleClient: true, statutIA: true, resumeIA: true, estActif: true, derniereVerif: true, introuvableAt: true, frequenceVerif: true, client: { select: { id: true, nom: true } },
          evenements: { orderBy: { datePublicationGreffe: 'desc' }, take: 15, select: { id: true, texteArabe: true, typeEvenement: true, datePublicationGreffe: true, dateAudience: true, dateNotification: true } },
          echeances: { where: { estComplete: false, estExpire: false }, orderBy: { dateLimite: 'asc' }, take: 10, select: { id: true, description: true, dateLimite: true, camp: true } },
          notes: { orderBy: { createdAt: 'desc' }, take: 10, select: { id: true, texte: true, estTache: true, echeance: true, faiteAt: true } },
        },
      })
      if (!d) throw new ErreurMetier(404, 'Dossier non trouvé')
      return {
        id: d.id, numero: d.numeroDossier, tribunal: d.tribunal, affaire: d.titreAffaire, qualiteDuClient: d.roleClient, etat: d.statutIA, resume: d.resumeIA, archive: !d.estActif, introuvableSurMahakim: !!d.introuvableAt, derniereLecture: d.derniereVerif && jourMaroc(d.derniereVerif),
        client: c.droitsRetires?.includes('CRM') ? undefined : d.client,
        delais: d.echeances.map((e) => ({ echeanceId: e.id, delai: e.description, dernierJour: jourMaroc(e.dateLimite), aLaChargeDe: e.camp === 'AGIR' ? 'cabinet' : 'adversaire' })),
        actes: d.evenements.map((e) => ({ evenementId: e.id, date: jourMaroc(e.datePublicationGreffe), texte: e.texteArabe.slice(0, 400), audience: e.dateAudience && jourMaroc(e.dateAudience), ...(exigeNotification(e.typeEvenement) ? { decision: true, notification: e.dateNotification ? jourMaroc(e.dateNotification) : 'MANQUANTE' } : {}) })),
        notes: d.notes.map((n) => ({ ...(n.estTache ? { tacheId: n.id, tache: true, faite: !!n.faiteAt, jour: n.echeance && jourMaroc(n.echeance) } : {}), texte: n.texte.slice(0, 400) })),
      }
    },
  },
]

// ─── Dossiers ────────────────────────────────────────────────────────────────
const NUMERO = /^(\d{4})\/(\d{1,6})\/(\d{1,8})$/
const AjouterDossier = z.object({
  numero: z.string().trim().regex(NUMERO, 'Format attendu : année/code/numéro, ex. 2026/1201/845'), tribunal: z.string().trim().min(2).max(120),
  demandeur: z.string().trim().max(140).optional(), defendeur: z.string().trim().max(140).optional(), objet: z.string().trim().max(140).optional(), roleClient: z.enum(ROLES).optional(), clientId: id.optional(),
})
/** Même saisie que le formulaire. Le tribunal doit exister dans la liste de mahakim pour ce code : sinon le modèle reçoit la liste. */
function saisieDossier(p: z.output<typeof AjouterDossier>) {
  const [, anneeDossier, codeRole, numeroDossier] = p.numero.match(NUMERO)!
  const juridiction = libellesMahakim(codeRole, '', p.tribunal) ?? libellesMahakim(codeRole, p.tribunal)
  if (!juridiction) throw new ErreurMetier(422, 'TRIBUNAL_INCONNU', `Tribunal absent de la liste mahakim pour le code ${codeRole}. Reprends exactement l'un de ces noms, seulement si l'avocat l'a désigné ; sinon demande-lui lequel : ${juridictionsPour(codeRole).cours.flatMap((x) => [x.nom, ...(x.tribunaux ?? [])]).join(' ; ')}`)
  const lu = AddDossierSchema.safeParse({ anneeDossier, codeRole, numeroDossier, ...juridiction, demandeur: p.demandeur, defendeur: p.defendeur, objet: p.objet, roleClient: p.roleClient, clientId: p.clientId, saisieManuelle: true })
  if (!lu.success) throw new ErreurMetier(422, 'NUMERO_INVALIDE', lu.error.issues[0].message)
  return { saisie: lu.data, juridiction: juridiction.tribunalPrimaire ?? juridiction.courAppel }
}
async function verifierPlace(c: Contexte) {
  if (await limiteAtteinte(c)) throw new ErreurMetier(403, 'LIMITE_DOSSIERS', "Limite de dossiers de l'offre atteinte : l'avocat doit changer d'offre (page Abonnement) ou archiver un dossier.")
}

const ModifierDossier = z.object({ dossierId: id, clientId: id.optional(), roleClient: z.enum(ROLES).optional(), titreAffaire: z.string().trim().min(2).max(300).optional(), honorairesDh: z.number().min(0).max(10_000_000).optional(), frequenceHeures: z.number().int().refine((v) => v === 0 || (FREQUENCES as readonly number[]).includes(v), 'Fréquence invalide').optional() })
  .refine((x) => Object.entries(x).some(([k, v]) => k !== 'dossierId' && v !== undefined), 'Aucun changement')

const CompleterClient = z.object({ clientId: id, telephone: z.string().trim().min(6).max(30).optional(), email: z.string().trim().email().max(200).optional(), ville: z.string().trim().max(80).optional(), adresse: z.string().trim().max(400).optional(), cin: z.string().trim().max(20).optional(), ice: z.string().regex(/^\d{15}$/).optional(), langue: z.enum(['ar', 'fr']).optional() })
  .refine((x) => Object.entries(x).some(([k, v]) => k !== 'clientId' && v !== undefined), 'Aucun changement')

const TYPES = TYPES_ACTES.map((t) => t.cle)
const Rediger = z.object({ typeActe: z.string().refine((v) => TYPES.includes(v), 'Type inconnu').optional(), titre: z.string().trim().min(2).max(200), consigne: z.string().trim().min(5).max(6000), dossierId: id.optional(), langue: z.enum(['ar', 'fr']).default('ar') })

const echeanceDe = async (c: Contexte, echeanceId: string) => {
  const e = await prisma.echeance.findFirst({ where: { id: echeanceId, dossier: { userId: { in: c.equipe } } }, include: { dossier: { select: { id: true, numeroDossier: true, titreAffaire: true } } } })
  if (!e) throw new ErreurMetier(404, 'Délai non trouvé')
  if (e.estComplete) throw new ErreurMetier(409, 'DEJA_FAIT', 'Délai déjà marqué comme fait')
  return e
}
const tacheDe = async (c: Contexte, tacheId: string) => {
  const n = await prisma.noteDossier.findFirst({ where: { id: tacheId, estTache: true, userId: { in: c.equipe } } })
  if (!n) throw new ErreurMetier(404, 'Tâche non trouvée')
  if (n.faiteAt) throw new ErreurMetier(409, 'DEJA_FAIT', 'Tâche déjà faite')
  return n
}
const rdvDe = async (c: Contexte, rendezVousId: string) => {
  const r = await prisma.rendezVous.findFirst({ where: { id: rendezVousId, userId: { in: c.equipe } } })
  if (!r) throw new ErreurMetier(404, 'Rendez-vous non trouvé')
  return r
}
const heureMarocDe = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: fuseauMaroc(d) })
/** Erreurs prévues des services partagés ({ status, message }) : rendues lisibles au modèle et à l'écran. */
const metier = async <T>(p: Promise<T>): Promise<T> => p.catch((e: Error & { status?: number }) => { throw e.status ? new ErreurMetier(e.status, e.message) : e })

export const ECRITURES_DOSSIERS: Ecriture[] = [
  ecriture({
    nom: 'ajouter_dossier', schema: AjouterDossier,
    description: "Ajoute un dossier à suivre ; ses actes sont ensuite lus sur mahakim. Il faut le numéro complet année/code/numéro et le tribunal, tels que l'avocat les a donnés.",
    parametres: objet({ numero: s('année/code/numéro, ex. 2026/1201/845'), tribunal: s('nom arabe du tribunal comme sur mahakim, ex. المحكمة الابتدائية بالرباط'), demandeur: s('nom, si connu'), defendeur: s('nom, si connu'), objet: s('si connu'), roleClient: s('qualité du client du cabinet', { enum: [...ROLES] }), clientId: s('id du client (chercher_clients)') }, ['numero', 'tribunal']),
    preparer: async (c, p) => {
      const { saisie, juridiction } = saisieDossier(p)
      const existant = await dossierExistant(c, saisie)
      if (existant?.estActif) throw new ErreurMetier(409, 'DOSSIER_EXISTANT', 'Ce dossier est déjà suivi')
      await verifierPlace(c)
      const client = p.clientId ? await clientDe(c, p.clientId) : null
      return { apercu: { titre: L(c, 'إضافة ملف للمتابعة', 'Ajouter un dossier à suivre'), lignes: lignes([[L(c, 'رقم الملف', 'Numéro'), p.numero], [L(c, 'المحكمة', 'Tribunal'), juridiction], [L(c, 'المدعي', 'Demandeur'), p.demandeur], [L(c, 'المدعى عليه', 'Défendeur'), p.defendeur], [L(c, 'الموضوع', 'Objet'), p.objet], [L(c, 'الموكل', 'Client'), client?.nom], [L(c, 'صفة الموكل', 'Qualité du client'), p.roleClient && nomRole(c, p.roleClient)]]), note: L(c, 'تأكدوا من الرقم والمحكمة: نبحث عنه في محاكم مباشرة بعد الموافقة.', 'Vérifiez le numéro et le tribunal : la recherche sur mahakim part dès votre accord.') } }
    },
    executer: async (c, p) => {
      await verifierPlace(c)
      const r = await creerDossier(c, saisieDossier(p).saisie)
      if (r.statut === 409) throw new ErreurMetier(409, 'DOSSIER_EXISTANT')
      if (r.statut >= 400) throw new ErreurMetier(r.statut, typeof r.corps.error === 'string' ? r.corps.error : 'ERREUR')
      if (r.statut === 201) await relierAutomatiquement(r.corps, c.equipe).catch((e) => logger.warn('Liens automatiques:', e))
      return { message: L(c, 'أُضيف الملف، ونقرأ إجراءاته الآن من محاكم.', 'Le dossier est ajouté. Ses actes sont en cours de lecture sur mahakim.'), lien: `/dossiers/${r.corps.id}` }
    },
  }),
  ecriture({
    nom: 'modifier_dossier', schema: ModifierDossier,
    description: "Complète ou corrige un dossier : client lié, qualité du client, titre de l'affaire, honoraires convenus, fréquence de lecture sur mahakim.",
    parametres: objet({ dossierId: s('id du dossier'), clientId: s('id du client à lier'), roleClient: s('qualité du client', { enum: [...ROLES] }), titreAffaire: s('parties et objet'), honorairesDh: { type: 'number', description: 'honoraires convenus, en dirhams' }, frequenceHeures: { type: 'integer', enum: [0, ...FREQUENCES], description: '0 = automatique' } }, ['dossierId']),
    preparer: async (c, p) => {
      const d = await dossierDe(c, p.dossierId), client = p.clientId ? await clientDe(c, p.clientId) : null
      return { apercu: { titre: L(c, 'تعديل ملف', 'Modifier un dossier'), lignes: lignes([[L(c, 'الملف', 'Dossier'), d.numeroDossier], [L(c, 'الموكل', 'Client'), client && avant(c, d.client?.nom, client.nom)], [L(c, 'صفة الموكل', 'Qualité du client'), p.roleClient && avant(c, d.roleClient === 'INCONNU' ? null : nomRole(c, d.roleClient), nomRole(c, p.roleClient))], [L(c, 'القضية', 'Affaire'), p.titreAffaire && avant(c, d.titreAffaire, p.titreAffaire)], [L(c, 'الأتعاب المتفق عليها', 'Honoraires convenus'), p.honorairesDh !== undefined && avant(c, d.honorairesConvenusCentimes == null ? null : montant(d.honorairesConvenusCentimes, c.langue), montant(centimes(p.honorairesDh), c.langue))], [L(c, 'القراءة من محاكم', 'Lecture sur mahakim'), p.frequenceHeures !== undefined && nomFrequence(c, p.frequenceHeures)]]), note: p.roleClient && p.roleClient !== d.roleClient ? L(c, 'تغيير الصفة يعيد توزيع الآجال بين «عليكم» و«على الخصم».', 'Changer la qualité redistribue les délais entre vous et l’adversaire.') : undefined } }
    },
    executer: async (c, p) => {
      const d = await dossierDe(c, p.dossierId)
      if (p.clientId) await clientDe(c, p.clientId)
      await prisma.dossier.update({ where: { id: d.id }, data: { clientId: p.clientId, roleClient: p.roleClient, titreAffaire: p.titreAffaire, honorairesConvenusCentimes: p.honorairesDh === undefined ? undefined : centimes(p.honorairesDh), frequenceVerif: p.frequenceHeures === undefined ? undefined : p.frequenceHeures || null } })
      if (p.roleClient && p.roleClient !== d.roleClient) await delais.recalculerCamps(d.id, p.roleClient)
      return { message: L(c, 'عُدّل الملف.', 'Le dossier est modifié.'), lien: `/dossiers/${d.id}` }
    },
  }),
  ecriture({
    nom: 'actualiser_dossier', schema: z.object({ dossierId: id }), description: 'Relit tout de suite un dossier sur mahakim, sans attendre la prochaine lecture automatique.', parametres: objet({ dossierId: s('id du dossier') }, ['dossierId']),
    preparer: async (c, p) => ({ apercu: { titre: L(c, 'تحديث الملف من محاكم', 'Relire le dossier sur mahakim'), lignes: lignesDossier(c, await dossierDe(c, p.dossierId)) } }),
    executer: async (c, p) => {
      const d = await dossierDe(c, p.dossierId)
      await scraperQueue.add('scrape-dossier', { dossierId: d.id, userId: c.userId }, { attempts: 3, backoff: { type: 'exponential', delay: 5000 } })
      return { message: L(c, 'بدأت القراءة من محاكم. سيظهر كل جديد في الملف.', 'La lecture sur mahakim est lancée. Tout nouvel acte apparaîtra dans le dossier.'), lien: `/dossiers/${d.id}` }
    },
  }),
  // ─── Délais ──────────────────────────────────────────────────────────────────
  ecriture({
    nom: 'enregistrer_notification', schema: z.object({ evenementId: id, date: jour }),
    description: "Enregistre la date de notification d'un jugement ou d'une ordonnance : les délais de recours sont calculés depuis cette date. evenementId vient de lire_dossier (decision: true).", parametres: objet({ evenementId: s('id de la décision'), date: s('AAAA-MM-JJ, jour de la notification') }, ['evenementId', 'date']),
    preparer: async (c, p) => {
      if (p.date > jourMaroc(new Date())) throw new ErreurMetier(422, 'DATE_FUTURE')
      const ev = await prisma.evenement.findFirst({ where: { id: p.evenementId, dossier: { userId: { in: c.equipe } } }, include: { dossier: true } })
      if (!ev) throw new ErreurMetier(404, 'Décision non trouvée')
      if (!exigeNotification(ev.typeEvenement)) throw new ErreurMetier(422, "Cet acte n'est pas une décision")
      if (p.date < jourMaroc(ev.datePublicationGreffe)) throw new ErreurMetier(422, 'NOTIFICATION_AVANT_DECISION', `La décision est du ${jj(jourMaroc(ev.datePublicationGreffe))} : la notification ne peut pas être antérieure. Vérifie la date avec l'avocat.`)
      const calcules = await metier(delais.apercuNotification(ev.id, c.equipe, new Date(p.date)))
      return { apercu: { titre: L(c, 'تسجيل تاريخ التبليغ', 'Enregistrer la date de notification'), lignes: [...lignesDossier(c, ev.dossier), [L(c, 'المقرر', 'Décision'), ev.texteArabe.slice(0, 160)], [L(c, 'تاريخ التبليغ', 'Date de notification'), ev.dateNotification ? avant(c, jj(jourMaroc(ev.dateNotification)), jj(p.date)) : jj(p.date)], ...calcules.map((x) => [L(c, x.descriptionAr ?? x.description, x.description), `${L(c, 'آخر أجل', 'dernier jour')} ${jj(jourMaroc(x.dateLimite))}${x.camp === 'AGIR' ? '' : L(c, ' (على الخصم)', ' (adversaire)')}`] as [string, string])], note: L(c, 'تأكدوا من التاريخ في شهادة التسليم: منه تُحسب الآجال.', 'Vérifiez la date sur le certificat de remise : les délais en dépendent.') } }
    },
    executer: async (c, p) => {
      const nouvelles = await metier(delais.definirNotification(p.evenementId, c.equipe, new Date(p.date)))
      await alertes.alerterNouveauxDelais(nouvelles)
      const ev = await prisma.evenement.findUniqueOrThrow({ where: { id: p.evenementId }, select: { dossierId: true } })
      return { message: L(c, 'سُجّل التبليغ وحُسبت الآجال.', 'La notification est enregistrée et les délais sont calculés.'), lien: `/dossiers/${ev.dossierId}` }
    },
  }),
  ecriture({
    nom: 'terminer_delai', schema: z.object({ echeanceId: id }), description: "Marque un délai comme fait (acte déposé). Seulement si l'avocat dit que c'est déposé ou fait. echeanceId vient de lire_dossier ou lire_agenda.", parametres: objet({ echeanceId: s('id du délai') }, ['echeanceId']),
    preparer: async (c, p) => {
      const e = await echeanceDe(c, p.echeanceId)
      return { apercu: { titre: L(c, 'وضع علامة «تم» على أجل', 'Marquer un délai comme fait'), lignes: [...lignesDossier(c, e.dossier), [L(c, 'الأجل', 'Délai'), L(c, e.descriptionAr ?? e.description, e.description)], [L(c, 'آخر أجل', 'Dernier jour'), jj(jourMaroc(e.dateLimite))]], note: L(c, 'بعد الموافقة تتوقف تنبيهات هذا الأجل.', 'Après votre accord, les alertes de ce délai s’arrêtent.') } }
    },
    executer: async (c, p) => { const e = await echeanceDe(c, p.echeanceId); await delais.marquerComplete(e.id, c.equipe); return { message: L(c, 'وُضعت علامة «تم» على الأجل.', 'Le délai est marqué comme fait.'), lien: `/dossiers/${e.dossier.id}` } },
  }),
  // ─── Tâches, notes, agenda ───────────────────────────────────────────────────
  ecriture({
    nom: 'ajouter_note', schema: z.object({ texte: z.string().trim().min(2).max(4000), dossierId: id }), description: "Garde une note dans un dossier (compte rendu, information). Pour quelque chose à faire, utilise ajouter_tache.", parametres: objet({ texte: s('la note'), dossierId: s('id du dossier') }, ['texte', 'dossierId']),
    preparer: async (c, p) => ({ apercu: { titre: L(c, 'إضافة ملاحظة إلى ملف', 'Ajouter une note au dossier'), lignes: [...lignesDossier(c, await dossierDe(c, p.dossierId)), [L(c, 'الملاحظة', 'Note'), p.texte]] } }),
    executer: async (c, p) => { const d = await dossierDe(c, p.dossierId); await prisma.noteDossier.create({ data: { texte: p.texte, dossierId: d.id, userId: c.userId } }); return { message: L(c, 'أُضيفت الملاحظة.', 'La note est ajoutée.'), lien: `/dossiers/${d.id}` } },
  }),
  ecriture({
    nom: 'terminer_tache', schema: z.object({ tacheId: id }), description: 'Marque une tâche comme faite. tacheId vient de lire_agenda ou lire_dossier.', parametres: objet({ tacheId: s('id de la tâche') }, ['tacheId']),
    preparer: async (c, p) => { const n = await tacheDe(c, p.tacheId); return { apercu: { titre: L(c, 'إنهاء مهمة', 'Terminer une tâche'), lignes: lignes([[L(c, 'المهمة', 'Tâche'), n.texte.slice(0, 300)], [L(c, 'اليوم', 'Jour'), n.echeance && jj(jourMaroc(n.echeance))]]) } } },
    executer: async (c, p) => { const n = await tacheDe(c, p.tacheId); await prisma.noteDossier.update({ where: { id: n.id }, data: { faiteAt: new Date() } }); return { message: L(c, 'أُنجزت المهمة.', 'La tâche est faite.'), lien: n.dossierId ? `/dossiers/${n.dossierId}` : '/dashboard' } },
  }),
  ecriture({
    nom: 'deplacer_rendez_vous', schema: z.object({ rendezVousId: id, date: jour, heure }), description: "Change le jour ou l'heure d'un rendez-vous de l'agenda (pas d'une audience). rendezVousId vient de lire_agenda.", parametres: objet({ rendezVousId: s('id du rendez-vous'), date: s('AAAA-MM-JJ'), heure: s('HH:MM, heure du Maroc') }, ['rendezVousId', 'date', 'heure']),
    preparer: async (c, p) => {
      if (p.date < jourMaroc(new Date())) throw new ErreurMetier(422, 'DATE_PASSEE')
      const r = await rdvDe(c, p.rendezVousId)
      return { apercu: { titre: L(c, 'تغيير موعد', 'Déplacer un rendez-vous'), lignes: lignes([[L(c, 'الموضوع', 'Objet'), r.titre], [L(c, 'الموعد الحالي', 'Actuellement'), `${jj(jourMaroc(r.debut))} · ${heureMarocDe(r.debut)}`], [L(c, 'الموعد الجديد', 'Nouveau'), `${jj(p.date)} · ${p.heure}`], [L(c, 'المكان', 'Lieu'), r.lieu]]) } }
    },
    executer: async (c, p) => {
      const r = await rdvDe(c, p.rendezVousId), [y, m, j] = p.date.split('-').map(Number), [h, mi] = p.heure.split(':').map(Number)
      await prisma.rendezVous.update({ where: { id: r.id }, data: { debut: instantMaroc(y, m, j, h, mi) } })
      return { message: L(c, 'تغيّر الموعد في الأجندة.', "Le rendez-vous est déplacé dans l'agenda."), lien: '/calendrier' }
    },
  }),
  ecriture({
    nom: 'completer_client', droits: ['CRM'], schema: CompleterClient, description: "Complète ou corrige la fiche d'un client existant (téléphone, e-mail, ville, adresse, CIN, ICE, langue de ses factures).",
    parametres: objet({ clientId: s('id du client'), telephone: s(''), email: s(''), ville: s(''), adresse: s(''), cin: s(''), ice: s('15 chiffres'), langue: s('', { enum: ['ar', 'fr'] }) }, ['clientId']),
    preparer: async (c, p) => {
      const x = await clientDe(c, p.clientId), l = (nom: string, k: 'telephone' | 'email' | 'ville' | 'adresse' | 'cin' | 'ice'): [string, string | undefined] => [nom, p[k] && avant(c, x[k], p[k]!)]
      return { apercu: { titre: L(c, 'تكملة بيانات موكل', "Compléter la fiche d'un client"), lignes: lignes([[L(c, 'الموكل', 'Client'), x.nom], l(L(c, 'الهاتف', 'Téléphone'), 'telephone'), l(L(c, 'البريد', 'E-mail'), 'email'), l(L(c, 'المدينة', 'Ville'), 'ville'), l(L(c, 'العنوان', 'Adresse'), 'adresse'), l(L(c, 'البطاقة الوطنية', 'CIN'), 'cin'), l('ICE', 'ice'), [L(c, 'لغة الفواتير', 'Langue des factures'), p.langue && (p.langue === 'fr' ? L(c, 'الفرنسية', 'français') : L(c, 'العربية', 'arabe'))]]) } }
    },
    executer: async (c, { clientId, ...d }) => { const x = await clientDe(c, clientId); await prisma.client.update({ where: { id: x.id }, data: d }); return { message: L(c, 'حُفظت بيانات الموكل.', 'La fiche du client est à jour.'), lien: `/clients/${x.id}` } },
  }),
  // ─── Documents ───────────────────────────────────────────────────────────────
  ecriture({
    nom: 'rediger_document', schema: Rediger,
    description: `Rédige un document (requête, mémoire, contrat, mise en demeure, lettre…) et l'enregistre en brouillon dans Documents. consigne = tout ce que l'avocat a dit d'utile (parties, faits, montants, dates), sans rien inventer. Types : ${TYPES_ACTES.map((t) => `${t.cle} (${t.titreFr})`).join(', ')}. Aucun ne convient : sans typeActe.`,
    parametres: objet({ typeActe: s('type, sinon absent', { enum: TYPES }), titre: s('titre court du document'), consigne: s('demande et faits donnés par l’avocat'), dossierId: s('id du dossier lié : ses parties et sa juridiction sont reprises'), langue: s('ar par défaut ; fr si demandé', { enum: ['ar', 'fr'] }) }, ['titre', 'consigne']),
    preparer: async (c, p) => {
      const d = p.dossierId ? await dossierDe(c, p.dossierId) : null, type = p.typeActe ? getTypeActe(p.typeActe) : undefined
      return { apercu: { titre: L(c, 'تحرير وثيقة', 'Rédiger un document'), lignes: lignes([[L(c, 'العنوان', 'Titre'), p.titre], [L(c, 'النوع', 'Type'), type && L(c, type.titreAr, type.titreFr)], ...(d ? lignesDossier(c, d) : []), [L(c, 'اللغة', 'Langue'), p.langue === 'fr' ? L(c, 'الفرنسية', 'français') : L(c, 'العربية', 'arabe')], [L(c, 'المعطيات', 'Éléments repris'), p.consigne]]), note: L(c, 'مسودة تراجعونها قبل أي استعمال. التحرير يستغرق دقيقة تقريباً ويُحتسب طلباً واحداً.', 'Un brouillon à relire avant tout usage. La rédaction prend environ une minute et compte pour une demande.') } }
    },
    executer: async (c, p) => {
      const d = p.dossierId ? await dossierDe(c, p.dossierId) : null
      if (!(await consommerIA(c.cabinetId ?? c.userId, (await droitsCompte(c.userId)).ia))) throw new ErreurMetier(403, 'QUOTA_IA')
      const r = await genererDocument({ userId: c.userId, cabinetId: c.cabinetId ?? null, typeActe: p.typeActe, promptLibre: `${p.titre}\n${p.consigne}`, dossierId: d?.id, langue: p.langue === 'fr' ? 'FR' : 'AR', premium: c.premium })
      if (!r) throw new ErreurMetier(502, 'REDACTION_ECHOUEE')
      const doc = await prisma.document.create({ data: { userId: c.userId, dossierId: d?.id ?? null, typeActe: r.typeActe, categorie: getTypeActe(r.typeActe)?.categorie ?? 'AUTRE', titre: p.titre, langue: r.langue, contenu: r.contenu, promptLibre: p.consigne }, select: { id: true } })
      const n = r.champsManquants.length
      return { message: n ? L(c, `المسودة جاهزة. معطيات ناقصة تكملونها: ${n}.`, `Le brouillon est prêt. Éléments à compléter : ${n}.`) : L(c, 'المسودة جاهزة للمراجعة.', 'Le brouillon est prêt à relire.'), lien: `/documents?id=${doc.id}` }
    },
  }),
]
