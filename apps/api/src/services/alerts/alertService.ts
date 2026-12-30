import { CanalAlerte, TypeAlerte, StatutAlerte, TypeEvenement, Prisma, type StatutSuivi } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { compteSuivi } from '../abonnements/suivi'
import { WhatsAppService } from '../whatsapp/whatsappService'
import { numeroAlertes, ROLES_CLIENTS } from '../whatsapp/numero'
import { composerBulletin, texteNonVerifies, type Nouvelle, texteSuivi } from './bulletin'
import { STATUTS_FINIS, SUIVI_MAJ, etapeAnnoncee, prochainRappel } from '../suivis/etapes'
import { enLangue, type Langue } from '../facturation/langue'
import { WAHA_REPORTE } from '../whatsapp/waha'
import { redigerMessageEvenement } from '../ai/audienceMessage'
import { lirePreferences, nouvellesRetenues, Preferences, CleEvenement } from './preferences'
import { logger } from '../../utils/logger'
import { joursCalendaires, dernierJourOuvrable, finDeDelai, fuseauMaroc } from '../../utils/dateMaroc'
import { emailConfigure, envoyerEmail, messageSimple } from '../email/emailService'

const whatsapp = new WhatsAppService()

const MAX_TENTATIVES = 3
const MAX_TENTATIVES_URGENT = 12 // délai ≤ 48 h : on réessaie pendant 1 h (job toutes les 5 min) avant d'abandonner WhatsApp
const JOUR_MS = 86_400_000
// Jours CALENDAIRES (heure du Maroc) jusqu'au dernier jour : 0 = aujourd'hui.
// Avant : Math.ceil sur des millisecondes → « 1 jour » le matin du dernier jour, et J-0 jamais atteint.
const joursRestants = (d: Date) => joursCalendaires(d)
// Pour les rappels « à agir » : si le dernier jour tombe un week-end ou un jour férié fixe,
// on prévient par rapport au dernier jour ouvrable précédent (prudence).
const joursAvantAction = (d: Date) => joursCalendaires(dernierJourOuvrable(d))
const estUrgente = (e: { camp: string; dateLimite: Date } | null) => !!e && e.camp === 'AGIR' && joursAvantAction(e.dateLimite) <= 2
/** Deux messages de nouvelles à un même avocat sont espacés d'au moins 3 h : ce qui arrive entre-temps est regroupé. */
const ESPACEMENT_MS = 3 * 3_600_000
/** File WhatsApp. ECHEC = abandon définitif ; les urgentes restent EN_ATTENTE jusqu'à MAX_TENTATIVES_URGENT. */
const EN_FILE = {
  canal: CanalAlerte.WHATSAPP, statut: StatutAlerte.EN_ATTENTE, tentatives: { lt: MAX_TENTATIVES_URGENT },
} satisfies Prisma.AlerteWhereInput

/**
 * Rappel à envoyer pour un délai à j jours : le plus petit seuil choisi qui est ≥ j.
 * « عليكم » : J-2, J-1 et J-0 sont toujours inclus. Adversaire : un seul rappel à J-2.
 */
export function seuilRappel(j: number, rappels: number[], camp: 'AGIR' | 'SURVEILLER'): number | undefined {
  const seuils = camp === 'AGIR' ? [...new Set([...rappels, 2, 1, 0])] : [2]
  return seuils.filter((r) => r >= j).sort((a, b) => a - b)[0]
}

/** Quelle ligne de la matrice des préférences s'applique à un événement mahakim. */
function cleEvenement(t: TypeEvenement | null): CleEvenement {
  if (t === 'JUGEMENT_RENDU' || t === 'ORDONNANCE_RENDUE') return 'jugement'
  if (t === 'NOTIFICATION_PARTIE' || t === 'SIGNIFICATION') return 'nouveauDelai'
  return 'audience'
}

async function nomTribunal(code: string, langue: Langue = 'ar'): Promise<string> {
  const t = await prisma.tribunal.findUnique({ where: { code }, select: { nom: true, nomAr: true } })
  return (langue === 'fr' ? t?.nom : t?.nomAr) ?? code
}

const NON_VERIFIES = 'sync:non-verifies:'
const nombreNonVerifies = (message: string) => (message.startsWith(NON_VERIFIES) ? Number(message.slice(NON_VERIFIES.length).split(':')[0]) : 0)

/** Texte d'alerte d'un jugement dont la notification n'est pas encore connue : ce qui s'est passé + l'action. */
function texteJugementEnAttente(j: { datePublicationGreffe: Date; resultat: string | null }, numero: string): string {
  const date = new Intl.DateTimeFormat('fr-MA', { timeZone: fuseauMaroc(j.datePublicationGreffe), day: '2-digit', month: '2-digit', year: 'numeric' }).format(j.datePublicationGreffe)
  const sens = j.resultat === 'FAVORABLE' ? ' لصالح موكلكم' : j.resultat === 'DEFAVORABLE' ? ' ضد موكلكم' : j.resultat === 'PARTIEL' ? ' لصالح موكلكم جزئياً' : ''
  const action = j.resultat === 'FAVORABLE'
    ? 'الخطوة التالية: طلب تبليغ الحكم للخصم ثم الصيغة التنفيذية. سجّلوا تاريخ التبليغ لنراقب أجل طعن الخصم.'
    : 'سجّلوا تاريخ تبليغ الحكم في الملف: نحسب منه أجل الاستئناف (والتعرض إن كان غيابياً).'
  return `صدر حكم${sens} بتاريخ ${date} في الملف ${numero}. ${action}`
}

/**
 * Alertes MalafiPro (design V2) :
 * - chaque alerte existe en IN_APP (page « التنبيهات ») ; WhatsApp en plus selon les préférences ;
 * - les délais de l'adversaire (SURVEILLER) suivent la ligne « آجال الخصم » ;
 * - pas de WhatsApp pendant les heures calmes, sauf délai à agir sous 48 h ;
 * - compte désactivé ou bloqué (abonnement terminé) : ni création ni envoi, sur aucun canal (compteSuivi).
 */
export class AlertService {
  private cachePrefs = new Map<string, Preferences>()
  private inactifs = new Set<string>() // vidé avec cachePrefs à chaque passage

  private async prefs(userId: string): Promise<Preferences> {
    if (!this.cachePrefs.has(userId)) {
      const u = await prisma.user.findUnique({ where: { id: userId }, select: { preferences: true, statut: true } })
      this.cachePrefs.set(userId, lirePreferences(u?.preferences))
      if (u && u.statut !== 'ACTIF') this.inactifs.add(userId); else this.inactifs.delete(userId)
    }
    return this.cachePrefs.get(userId)!
  }

  /**
   * Crée l'alerte in-app (déjà « envoyée ») et, selon les préférences, l'alerte WhatsApp et l'e-mail en file.
   * Dédoublonnage (T-04 / M-22) : un même fait (acte ou délai + type + message) n'est créé qu'une fois par canal.
   */
  private async creer(params: {
    userId: string; dossierId?: string; evenementId?: string; echeanceId?: string; suiviId?: string
    typeAlerte: TypeAlerte; message: string; messageAr?: string | null; cle: CleEvenement; whatsappOk: boolean
    /** Clé de dédoublonnage ; par défaut dérivée de l'acte / du délai et du message. */
    cleDedup?: string
  }): Promise<void> {
    const p = await this.prefs(params.userId)
    if (this.inactifs.has(params.userId)) return // compte désactivé : aucune alerte
    const ligne = p.matrice[params.cle]
    const cle = params.cleDedup ?? (params.evenementId || params.echeanceId ? `${params.typeAlerte}|${params.evenementId ?? ''}|${params.echeanceId ?? ''}|${params.message}` : undefined)
    const base = {
      userId: params.userId, dossierId: params.dossierId, evenementId: params.evenementId, echeanceId: params.echeanceId, suiviId: params.suiviId,
      typeAlerte: params.typeAlerte, message: params.message, messageAr: params.messageAr ?? undefined, cle,
    }
    const creerUne = (data: Parameters<typeof prisma.alerte.create>[0]['data']) =>
      prisma.alerte.create({ data }).catch((e: any) => { if (e?.code !== 'P2002') throw e }) // déjà créée : doublon évité
    if (ligne.app) await creerUne({ ...base, canal: CanalAlerte.IN_APP, statut: StatutAlerte.ENVOYEE, envoyeAt: new Date() })
    if (ligne.whatsapp && params.whatsappOk) await creerUne({ ...base, canal: CanalAlerte.WHATSAPP, statut: StatutAlerte.EN_ATTENTE })
    if (ligne.email && emailConfigure()) await creerUne({ ...base, canal: CanalAlerte.EMAIL, statut: StatutAlerte.EN_ATTENTE })
  }

  /**
   * T-02 / T-04 : jugement rendu sans date de notification connue → UNE alerte « ce qu'il s'est passé + quoi faire »,
   * même pour un jugement déjà publié à l'ajout du dossier (avant : aucune alerte pour le seul vrai événement).
   */
  async alerterJugementsEnAttente(): Promise<void> {
    this.cachePrefs.clear()
    const depuis = new Date(Date.now() - 365 * JOUR_MS)
    const jugements = await prisma.evenement.findMany({
      where: {
        typeEvenement: { in: ['JUGEMENT_RENDU', 'ORDONNANCE_RENDUE'] }, estTraite: true, dateNotification: null,
        datePublicationGreffe: { gte: depuis }, dossier: { estActif: true, user: await compteSuivi() },
        alertes: { none: { message: 'jugement:attente-notification' } },
      },
      include: { dossier: { select: { id: true, numeroDossier: true, user: { select: { id: true, whatsappNumero: true, role: true, whatsappVerifie: true, telephone: true } } } } },
      orderBy: { datePublicationGreffe: 'desc' },
      take: 500,
    })
    const vus = new Set<string>()
    for (const j of jugements) {
      if (vus.has(j.dossierId)) continue // le plus récent seulement
      vus.add(j.dossierId)
      const u = j.dossier.user
      await this.creer({
        userId: u.id, dossierId: j.dossierId, evenementId: j.id, typeAlerte: TypeAlerte.NOUVEL_EVENEMENT,
        message: 'jugement:attente-notification', messageAr: texteJugementEnAttente(j, j.dossier.numeroDossier),
        cle: 'jugement', whatsappOk: false, // jugement déjà publié à l'ajout : pas de WhatsApp a posteriori
        cleDedup: `jugement-attente:${j.id}`,
      })
    }
  }

  /**
   * Notifications WhatsApp, automatiques (toutes les 5 min) : tout ce qui attend pour un avocat part en UN message.
   * 1. délais à agir sous 48 h : tout de suite, même pendant les heures calmes, avant tout le reste ;
   * 2. nouvelles : hors heures calmes, après l'heure du résumé, et au plus un message toutes les 3 h.
   * Aucune nouvelle = aucun message. Limite de 4 min par passage (le verrou d'envoi dure 5 min).
   */
  async envoyerAlertesEnAttente(): Promise<void> {
    this.cachePrefs.clear()
    await this.envoyerEmailsEnAttente().catch((e) => logger.error('Envoi des e-mails d\'alerte:', e))
    await this.ecarterAlertesPerimees()
    // Téléphone délié (WAHA) : les alertes attendent la reconnexion au lieu d'épuiser leurs tentatives
    if (!(await whatsapp.pret())) { logger.error('WhatsApp déconnecté : alertes gardées en attente'); return }
    const fin = Date.now() + 4 * 60_000
    const enFile = await prisma.alerte.findMany({ where: { ...EN_FILE, user: await compteSuivi() }, distinct: ['userId'], select: { userId: true }, orderBy: { userId: 'asc' } })
    for (const urgent of [true, false]) {
      for (const { userId } of enFile) {
        if (Date.now() > fin) return // la suite part au passage suivant
        await this.notifier(userId, urgent).catch((e) => logger.error(`Notification WhatsApp ${userId}:`, e))
      }
    }
  }

  /** N'ont plus lieu d'être : comptes qui ne sont pas des clients, délais déjà traités ou expirés entre-temps. */
  private async ecarterAlertesPerimees(): Promise<void> {
    await prisma.alerte.updateMany({
      where: {
        canal: CanalAlerte.WHATSAPP, statut: StatutAlerte.EN_ATTENTE,
        OR: [
          { user: { role: { notIn: ROLES_CLIENTS } } },
          { echeance: { estComplete: true } },
          { typeAlerte: { not: TypeAlerte.RAPPEL_DELAI }, echeance: { estExpire: true } },
        ],
      },
      data: { statut: StatutAlerte.IGNOREE },
    })
  }

  /** M-07 : alertes par e-mail (Resend), dans la langue du compte, avec le lien vers l'action. */
  private async envoyerEmailsEnAttente(): Promise<void> {
    if (!emailConfigure()) return
    const alertes = await prisma.alerte.findMany({
      where: { canal: CanalAlerte.EMAIL, statut: StatutAlerte.EN_ATTENTE, tentatives: { lt: MAX_TENTATIVES }, user: await compteSuivi() },
      include: {
        user: { select: { email: true, prenom: true, langue: true } },
        dossier: { select: { id: true, numeroDossier: true } },
        echeance: { select: { descriptionAr: true, description: true, dateLimite: true, camp: true } },
        evenement: { select: { typeEvenement: true, texteArabe: true, dateAudience: true } },
        suivi: { select: { type: true, numero: true } },
      },
      orderBy: { id: 'asc' },
      take: 200,
    })
    const web = process.env.WEB_URL ?? 'https://malafipro.ma'
    for (const a of alertes) {
      const fr = a.user.langue === 'fr'
      const num = a.dossier?.numeroDossier ?? ''
      const nbNonVerifies = nombreNonVerifies(a.message)
      const lien = a.suivi ? `${web}/suivis?type=${a.suivi.type}` : a.dossier ? `${web}/dossiers/${a.dossier.id}` : nbNonVerifies ? `${web}/dossiers?onglet=nonverifies` : `${web}/alertes`
      const fmt = (d: Date) => new Intl.DateTimeFormat(fr ? 'fr-MA' : 'ar-MA', { timeZone: fuseauMaroc(d), weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)
      let titre: string, lignes: string[]
      if (a.suivi) {
        [titre, ...lignes] = texteSuivi(a.suivi.type, a.suivi.numero, fr, etapeAnnoncee(a.message))
      } else if (nbNonVerifies) {
        [titre, ...lignes] = texteNonVerifies(nbNonVerifies, fr)
      } else if (a.echeance) {
        const desc = fr ? a.echeance.description : (a.echeance.descriptionAr ?? a.echeance.description)
        const j = joursRestants(a.echeance.dateLimite)
        titre = fr ? `${desc} — dossier ${num}` : `${desc} — الملف ${num}`
        lignes = fr
          ? [`Dernier jour : ${fmt(a.echeance.dateLimite)} (${j <= 0 ? "aujourd'hui" : j === 1 ? 'demain' : `dans ${j} jours`}).`, a.echeance.camp === 'SURVEILLER' ? "Délai de la partie adverse : aucune action de votre part, nous surveillons." : 'Action : préparer et déposer l’acte avant cette date.']
          : [`آخر يوم: ${fmt(a.echeance.dateLimite)} (${j <= 0 ? 'اليوم' : j === 1 ? 'غداً' : `بعد ${j} أيام`}).`, a.echeance.camp === 'SURVEILLER' ? 'أجل الخصم: لا شيء عليكم، نراقبه لكم.' : 'الإجراء: تحضير المقال وإيداعه قبل هذا التاريخ.']
      } else {
        titre = fr ? `Nouveau sur mahakim — dossier ${num}` : `مستجد على محاكم — الملف ${num}`
        lignes = [a.messageAr ?? a.evenement?.texteArabe ?? a.message]
      }
      const ok = await envoyerEmail({ to: a.user.email, ...messageSimple({ langue: a.user.langue, sujet: `${titre} · MalafiPro`, titre, lignes, bouton: { texte: a.suivi ? (fr ? 'Ouvrir le suivi' : 'فتح المتابعة') : nbNonVerifies ? (fr ? 'Voir ces dossiers' : 'عرض هذه الملفات') : fr ? 'Ouvrir le dossier' : 'فتح الملف', url: lien } }) })
      if (ok) await prisma.alerte.update({ where: { id: a.id }, data: { statut: StatutAlerte.ENVOYEE, envoyeAt: new Date(), tentatives: { increment: 1 } } })
      else await this.marquerEchec([a.id], 'E-mail refusé')
    }
  }

  /** Réunit les alertes en attente d'un avocat dans un seul message. `urgent` : seulement s'il a un délai à 48 h. */
  private async notifier(userId: string, urgent: boolean): Promise<void> {
    const prefs = await this.prefs(userId)
    const retenues = nouvellesRetenues(prefs)
    if (!urgent && retenues) return
    const [user, enAttente] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { langue: true, role: true, whatsappNumero: true, whatsappVerifie: true, telephone: true } }),
      prisma.alerte.findMany({
        where: { ...EN_FILE, userId },
        include: {
          dossier: { select: { id: true, numeroDossier: true, tribunal: true } },
          echeance: { select: { id: true, descriptionAr: true, description: true, dateLimite: true, camp: true } },
          evenement: { select: { id: true, typeEvenement: true, dateAudience: true, dateNotification: true, premiereAudience: true } },
          suivi: { select: { id: true, type: true, numero: true } },
        },
        orderBy: { createdAt: 'asc' },
        take: 200,
      }),
    ])
    const urgentes = enAttente.filter((a) => estUrgente(a.echeance))
    if (urgent && !urgentes.length) return
    // Un message urgent emporte aussi les nouvelles, si elles peuvent déjà partir
    const alertes = retenues ? urgentes : enAttente
    if (!alertes.length) return
    const ids = alertes.map((a) => a.id)
    const telephone = numeroAlertes(user)
    if (!telephone) { await this.marquerEchec(ids, 'Pas de numéro WhatsApp', MAX_TENTATIVES); return }
    if (!urgent && (await prisma.alerte.findFirst({ where: { userId, canal: CanalAlerte.WHATSAPP, statut: StatutAlerte.ENVOYEE, envoyeAt: { gte: new Date(Date.now() - ESPACEMENT_MS) } }, select: { id: true } }))) return

    const langue = enLangue(user.langue)
    const nouvelles: Nouvelle[] = []
    let nonVerifies = 0
    const vus = new Set<string>() // un délai qui vient de s'ouvrir et son rappel : une seule ligne
    for (const a of alertes) {
      nonVerifies = nombreNonVerifies(a.message) || nonVerifies // le plus récent
      if (a.suivi && !vus.has(a.suivi.id)) { vus.add(a.suivi.id); nouvelles.push({ dossierId: a.suivi.id, numero: a.suivi.numero ?? '', tribunal: '', suivi: { type: a.suivi.type, statut: etapeAnnoncee(a.message) } }) }
      const fait = a.echeance?.id ?? a.evenement?.id
      if (!a.dossier || !fait || vus.has(fait)) continue
      vus.add(fait)
      nouvelles.push({
        dossierId: a.dossier.id, numero: a.dossier.numeroDossier, tribunal: await nomTribunal(a.dossier.tribunal, langue), nouveau: a.typeAlerte === TypeAlerte.NOUVEAU_DELAI, urgent: estUrgente(a.echeance),
        echeance: a.echeance && { ...a.echeance, description: langue === 'fr' ? a.echeance.description : a.echeance.descriptionAr ?? a.echeance.description },
        evenement: a.evenement,
      })
    }
    if (!nouvelles.length && !nonVerifies) { await prisma.alerte.updateMany({ where: { id: { in: ids } }, data: { statut: StatutAlerte.IGNOREE } }); return } // dossier supprimé entre-temps

    const maintenant = new Date()
    const audiencesDuJour = (await prisma.evenement.findMany({
      where: { dossier: { userId, estActif: true }, dateAudience: { gte: finDeDelai(maintenant, -1), lte: finDeDelai(maintenant, 0) } },
      distinct: ['dossierId'], select: { dossierId: true },
    })).length

    const maxTentatives = urgent ? MAX_TENTATIVES_URGENT : MAX_TENTATIVES
    try {
      if (await whatsapp.envoyerBulletin(telephone, composerBulletin({ langue, nouvelles, audiencesDuJour, nonVerifies }))) {
        await prisma.alerte.updateMany({ where: { id: { in: ids } }, data: { statut: StatutAlerte.ENVOYEE, envoyeAt: new Date(), tentatives: { increment: 1 } } })
      } else if (whatsapp.derniereErreur !== WAHA_REPORTE) { // reportée : reste en attente, sans tentative comptée
        await this.marquerEchec(ids, 'Envoi retourné false', maxTentatives)
      }
    } catch (error: any) {
      logger.error('Erreur envoi WhatsApp:', error)
      await this.marquerEchec(ids, error.message, maxTentatives)
    }
  }

  async traiterNouveauxEvenements(): Promise<void> {
    this.cachePrefs.clear()
    const evenements = await prisma.evenement.findMany({
      where: { estNouvel: true, estTraite: true, dossier: { user: await compteSuivi() } },
      include: { dossier: { include: { user: { select: { id: true, whatsappNumero: true, role: true, whatsappVerifie: true, telephone: true } } } } },
    })

    logger.info(`${evenements.length} nouveaux événements à notifier`)

    for (const ev of evenements) {
      const user = ev.dossier.user
      // Jugement sans notification : alerte « fait + action » (la même que alerterJugementsEnAttente, jamais deux)
      if ((ev.typeEvenement === 'JUGEMENT_RENDU' || ev.typeEvenement === 'ORDONNANCE_RENDUE') && !ev.dateNotification) {
        await this.creer({
          userId: user.id, dossierId: ev.dossierId, evenementId: ev.id, typeAlerte: TypeAlerte.NOUVEL_EVENEMENT,
          message: 'jugement:attente-notification', messageAr: texteJugementEnAttente(ev, ev.dossier.numeroDossier),
          cle: 'jugement', whatsappOk: !!numeroAlertes(user), cleDedup: `jugement-attente:${ev.id}`,
        })
        await prisma.evenement.update({ where: { id: ev.id }, data: { estNouvel: false } })
        continue
      }
      // Texte rédigé par l'IA pour la page des alertes (le WhatsApp, lui, suit un modèle sans noms).
      const messageAr = await redigerMessageEvenement({
        numeroDossier: ev.dossier.numeroDossier,
        tribunal: ev.dossier.tribunal,
        texteArabe: ev.texteArabe,
        dateAudience: ev.dateAudience,
        titreAffaire: ev.dossier.titreAffaire,
        typeEvenement: ev.typeEvenement ?? undefined,
      })
      await this.creer({
        userId: user.id, dossierId: ev.dossierId, evenementId: ev.id, typeAlerte: TypeAlerte.NOUVEL_EVENEMENT,
        message: ev.texteArabe.substring(0, 200), messageAr, cle: cleEvenement(ev.typeEvenement),
        whatsappOk: !!numeroAlertes(user),
      })
      await prisma.evenement.update({ where: { id: ev.id }, data: { estNouvel: false } })
    }
  }

  /** Après génération : « بدأ أجل … » pour chaque délai nouvellement ouvert. */
  async alerterNouveauxDelais(echeanceIds: string[]): Promise<void> {
    if (!echeanceIds.length) return
    this.cachePrefs.clear()
    const echeances = await prisma.echeance.findMany({
      where: { id: { in: echeanceIds }, estExpire: false, dossier: { user: await compteSuivi() } },
      include: { dossier: { include: { user: { select: { id: true, whatsappNumero: true, role: true, whatsappVerifie: true, telephone: true } } } } },
    })
    for (const e of echeances) {
      const u = e.dossier.user
      await this.creer({
        userId: u.id, dossierId: e.dossierId, echeanceId: e.id, typeAlerte: TypeAlerte.NOUVEAU_DELAI,
        message: `nouveau:${e.descriptionAr ?? e.description}`, cle: e.camp === 'SURVEILLER' ? 'surveiller' : 'nouveauDelai',
        whatsappOk: !!numeroAlertes(u),
      })
    }
  }

  /**
   * Rappels avant échéance (Paramètres › التذكير قبل آخر أجل) + rappels « ذكّروني يوم … ».
   * Dédoublonné par (échéance, message « rappel:J-n »).
   */
  async genererAlertesDelaisCritiques(): Promise<void> {
    this.cachePrefs.clear()
    const dossier = { user: await compteSuivi() }
    const echeances = await prisma.echeance.findMany({
      where: { dossier, estComplete: false, estExpire: false, dateLimite: { lte: new Date(Date.now() + 31 * JOUR_MS) } },
      select: {
        id: true, dossierId: true, dateLimite: true, camp: true,
        dossier: { select: { user: { select: { id: true, whatsappNumero: true, role: true, whatsappVerifie: true, telephone: true } } } },
      },
    })
    // Rappels déjà créés et annonces récentes, lus en 2 requêtes au lieu de 2 par délai
    const ids = echeances.map((e) => e.id)
    const [dejaCrees, annonces] = ids.length ? await Promise.all([
      prisma.alerte.findMany({ where: { echeanceId: { in: ids }, message: { startsWith: 'rappel:J-' } }, select: { echeanceId: true, message: true } }),
      prisma.alerte.findMany({ where: { echeanceId: { in: ids }, typeAlerte: TypeAlerte.NOUVEAU_DELAI, createdAt: { gte: new Date(Date.now() - JOUR_MS) } }, select: { echeanceId: true } }),
    ]) : [[], []]
    const rappelsFaits = new Set(dejaCrees.map((a) => `${a.echeanceId}|${a.message}`))
    const annoncesRecentes = new Set(annonces.map((a) => a.echeanceId))

    for (const e of echeances) {
      const u = e.dossier.user
      const p = await this.prefs(u.id)
      const j = Math.max(0, e.camp === 'AGIR' ? joursAvantAction(e.dateLimite) : joursRestants(e.dateLimite))
      const whatsappOk = !!numeroAlertes(u)

      // Seuil franchi = le plus petit rappel choisi qui est ≥ j (J-2, J-1, J-0 toujours inclus pour « عليكم »).
      // On rattrape ainsi un rappel manqué (serveur arrêté, délai créé tard) au lieu de l'ignorer.
      const seuil = seuilRappel(j, p.rappels, e.camp)
      if (seuil !== undefined) {
        const cle = `rappel:J-${seuil}`
        const deja = rappelsFaits.has(`${e.id}|${cle}`)
        // Délai qui vient d'être annoncé (« بدأ أجل ») : pas de second message le même jour, sauf à ≤ 48 h
        const annonceRecente = seuil > 2 && annoncesRecentes.has(e.id)
        if (!deja && !annonceRecente) {
          await this.creer({
            userId: u.id, dossierId: e.dossierId, echeanceId: e.id,
            typeAlerte: j <= 1 ? TypeAlerte.DELAI_APPROCHE_1J : j <= 3 ? TypeAlerte.DELAI_APPROCHE_3J : j <= 7 ? TypeAlerte.DELAI_APPROCHE_7J : TypeAlerte.DELAI_CRITIQUE,
            message: cle,
            cle: e.camp === 'SURVEILLER' ? 'surveiller' : j <= 2 ? 'delai48h' : 'nouveauDelai',
            whatsappOk,
          })
        }
      }

    }

    // « ذكّروني يوم … » : requête à part. Dans la boucle ci-dessus, un rappel posé sur un délai à plus de
    // 31 jours ou déjà expiré (délai de l'adversaire à surveiller, par ex.) ne partait jamais.
    const persos = await prisma.echeance.findMany({
      where: { dossier, estComplete: false, rappelAt: { lte: new Date() } },
      select: { id: true, dossierId: true, camp: true, dossier: { select: { user: { select: { id: true, whatsappNumero: true, role: true, whatsappVerifie: true, telephone: true } } } } },
    })
    for (const e of persos) {
      const u = e.dossier.user
      // rappelAt remis à null d'abord : si deux passages se chevauchent, un seul envoie
      const r = await prisma.echeance.updateMany({ where: { id: e.id, rappelAt: { not: null } }, data: { rappelAt: null } })
      if (!r.count) continue
      await this.creer({
        userId: u.id, dossierId: e.dossierId, echeanceId: e.id, typeAlerte: TypeAlerte.RAPPEL_DELAI,
        message: 'rappel:perso', cle: e.camp === 'SURVEILLER' ? 'surveiller' : 'nouveauDelai',
        whatsappOk: !!numeroAlertes(u),
      })
    }
  }

  /** Du nouveau lu sur mahakim pour un procès-verbal ou une exécution. */
  async alerterSuivi(suiviId: string, statut: StatutSuivi, texte: string, date: Date): Promise<void> {
    this.cachePrefs.clear()
    const s = await prisma.suivi.findUnique({ where: { id: suiviId }, select: { user: { select: { id: true, whatsappNumero: true, role: true, whatsappVerifie: true, telephone: true } } } })
    if (!s) return
    await this.creer({ userId: s.user.id, suiviId, typeAlerte: TypeAlerte.SUIVI, message: `${SUIVI_MAJ}${statut}`, messageAr: texte, cle: 'nouveauDelai', whatsappOk: !!numeroAlertes(s.user), cleDedup: `suivi:${suiviId}:maj:${date.toISOString()}` })
  }

  /**
   * PV et exécutions d'assurance : mahakim ne dit pas tout (parquet, paiement au client). On rappelle à l'avocat de vérifier à la date
   * prévue, puis tous les `rappelJours` jours tant que le suivi reste ouvert : aucun n'est oublié.
   */
  async rappelerSuivis(): Promise<void> {
    this.cachePrefs.clear()
    const dus = await prisma.suivi.findMany({
      where: { rappelAt: { lte: new Date() }, statut: { notIn: STATUTS_FINIS }, user: await compteSuivi() },
      select: { id: true, type: true, numero: true, rappelJours: true, rappelAt: true, user: { select: { id: true, whatsappNumero: true, role: true, whatsappVerifie: true, telephone: true } } }, take: 1000,
    })
    for (const s of dus) {
      const r = await prisma.suivi.updateMany({ where: { id: s.id, rappelAt: s.rappelAt }, data: { rappelAt: prochainRappel(s.rappelJours) } })
      if (!r.count) continue // modifié entre-temps par l'avocat ou un autre processus
      await this.creer({
        userId: s.user.id, suiviId: s.id, typeAlerte: TypeAlerte.SUIVI, message: 'suivi:rappel', messageAr: texteSuivi(s.type, s.numero, false).join('. '),
        cle: 'nouveauDelai', whatsappOk: !!numeroAlertes(s.user), cleDedup: `suivi:${s.id}:${s.rappelAt!.toISOString()}`,
      })
    }
  }

  /**
   * Dossiers non vérifiés sur mahakim depuis plus de 48 h : une alerte par avocat pour tous ses dossiers, répétée
   * tous les 3 jours tant que cela dure (application, WhatsApp et e-mail selon la ligne « nouveau délai »).
   */
  async alerterNonVerifies(userId: string, nombre: number, panne: boolean): Promise<void> {
    const recente = await prisma.alerte.findFirst({ where: { userId, message: { startsWith: NON_VERIFIES }, createdAt: { gte: new Date(Date.now() - 3 * JOUR_MS) } }, select: { id: true } })
    if (recente) return
    this.cachePrefs.delete(userId)
    const u = await prisma.user.findFirst({ where: { AND: [{ id: userId }, await compteSuivi()] }, select: { role: true, whatsappNumero: true, whatsappVerifie: true, telephone: true } })
    if (!u) return
    await this.creer({
      userId, typeAlerte: TypeAlerte.RAPPORT_SYNC, message: `${NON_VERIFIES}${nombre}:${panne ? 1 : 0}`,
      messageAr: texteNonVerifies(nombre, false).join('. '), cle: 'nouveauDelai', whatsappOk: !!numeroAlertes(u),
      cleDedup: `non-verifies:${Math.floor(Date.now() / JOUR_MS)}`,
    })
  }

  /** Signale un dossier que mahakim n'a pas pu synchroniser (après toutes les tentatives). */
  async alerterEchecSync(dossierId: string): Promise<void> {
    const d = await prisma.dossier.findFirst({ where: { id: dossierId, user: await compteSuivi() }, select: { userId: true } })
    if (!d) return
    const recent = await prisma.alerte.findFirst({
      where: { dossierId, typeAlerte: TypeAlerte.RAPPORT_SYNC, createdAt: { gte: new Date(Date.now() - JOUR_MS) } },
    })
    if (recent) return
    await prisma.alerte.create({
      data: { userId: d.userId, dossierId, canal: CanalAlerte.IN_APP, typeAlerte: TypeAlerte.RAPPORT_SYNC, message: 'sync:echec', statut: StatutAlerte.ENVOYEE, envoyeAt: new Date() },
    })
  }

  private async marquerEchec(ids: string[], raison: string, maxTentatives = MAX_TENTATIVES): Promise<void> {
    await prisma.alerte.updateMany({ where: { id: { in: ids } }, data: { tentatives: { increment: 1 }, erreur: raison } })
    await prisma.alerte.updateMany({ where: { id: { in: ids }, tentatives: { gte: maxTentatives } }, data: { statut: StatutAlerte.ECHEC } })
  }
}
