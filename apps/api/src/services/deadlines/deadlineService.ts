import { Evenement, Dossier, Prisma, TypeDelai, NatureJugement, RoleClient, CampDelai, TypeProcedure, ResultatJugement } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { compteSuivi } from '../abonnements/suivi'
import { calculerDelais, campPour, delaiApplicable, deduireResultat, exigeNotification, TYPES_AVEC_DELAIS, TYPES_EXIGEANT_NOTIFICATION } from './delaiRules'
import { logger } from '../../utils/logger'
import { dernierJourOuvrable, finDeJourMaroc } from '../../utils/dateMaroc'
import { redisConnection } from '../../jobs/queues'


/**
 * Procédure à appliquer : un dossier reste « civil » tant que l'IA ne l'a pas reclassé. Si l'acte
 * ou l'objet mentionne le référé, on applique les délais du référé (15 j), plus courts : prudence.
 */
export function procedurePour(texteActe: string, dossier: { typeProcedure: TypeProcedure; titreAffaire?: string | null }): TypeProcedure {
  if (dossier.typeProcedure === TypeProcedure.REFERE || dossier.typeProcedure === TypeProcedure.PENALE) return dossier.typeProcedure
  return /استعجال|مستعجل/.test(`${texteActe} ${dossier.titreAffaire ?? ''}`) ? TypeProcedure.REFERE : dossier.typeProcedure
}

/** Délais d'un acte enregistré : un seul endroit où l'acte et son dossier deviennent des paramètres de calcul. */
export function delaisDe(ev: Evenement & { dossier: Pick<Dossier, 'typeProcedure' | 'titreAffaire' | 'estCourAppel'> }) {
  if (!ev.typeEvenement) return []
  return calculerDelais(ev.typeEvenement, procedurePour(ev.texteArabe, ev.dossier), ev.datePublicationGreffe, ev.dateAudience, {
    notification: ev.dateNotification, courAppel: ev.dossier.estCourAppel, texte: ev.texteArabe, objet: ev.dossier.titreAffaire, defaut: ev.natureJugement === NatureJugement.DEFAUT,
  })
}

const rappelDOffice = (d: ReturnType<typeof delaisDe>[number]): Date | null => {
  if (!d.regle.rappelApresJours) return null
  const quand = new Date(d.dateDepart.getTime() + d.regle.rappelApresJours * 86_400_000)
  return quand > new Date() ? quand : null
}

// Liste des délais : seulement ce que les cartes affichent (un grand cabinet en a plusieurs milliers)
const INCLUDE_LISTE = {
  id: true, typeDelai: true, description: true, descriptionAr: true, dateDepart: true, dateLimite: true,
  estCritique: true, estComplete: true, estExpire: true, completeAt: true, rappelAt: true, camp: true, dossierId: true,
  dossier: { select: { id: true, numeroDossier: true, tribunal: true, titreAffaire: true, roleClient: true } },
  evenement: { select: { id: true, typeEvenement: true, natureJugement: true } },
} as const

/** Compte, ou comptes du cabinet (dossiers partagés), propriétaires des dossiers visibles. */
type Proprietaires = string | string[]
const proprietaires = (u: Proprietaires) => (typeof u === 'string' ? u : { in: u })

export class DeadlineService {
  async genererEcheances(): Promise<string[]> {
    const evenements = await prisma.evenement.findMany({
      where: {
        typeEvenement: { in: TYPES_AVEC_DELAIS },
        estTraite: true,
        echeancesGenerees: { none: {} },
        dossier: { user: await compteSuivi() },
        // Jugement / ordonnance : une fois la date de notification connue (T-02). Exceptions récentes dont le délai court
        // du prononcé : décision pénale, refus d'une ordonnance sur requête (sans date de notification à attendre).
        OR: [
          { typeEvenement: { notIn: TYPES_EXIGEANT_NOTIFICATION } },
          { dateNotification: { not: null } },
          { datePublicationGreffe: { gte: new Date(Date.now() - 20 * 86_400_000) }, OR: [{ dossier: { typeProcedure: TypeProcedure.PENALE } }, { typeEvenement: 'ORDONNANCE_RENDUE' }] },
        ],
      },
      include: { dossier: true },
    })

    // Sens du jugement pas encore connu : déduit du dispositif (proposé à l'avocat, modifiable sur la fiche)
    await this.deduireResultats()

    logger.info(`Génération des échéances pour ${evenements.length} événements`)
    const creees: string[] = []
    for (const ev of evenements) creees.push(...(await this.creerPourEvenement(ev)))
    return creees
  }

  /** Crée les délais d'un événement (départ = notification pour un jugement). Renvoie les identifiants créés. */
  private async creerPourEvenement(ev: Prisma.EvenementGetPayload<{ include: { dossier: true } }>): Promise<string[]> {
    if (!ev.typeEvenement) return []
    // Avant : dateAudience (prochaine audience, souvent FUTURE) servait de départ aux recours → limite trop tardive
    const delais = delaisDe(ev).filter((d) => delaiApplicable(d.typeDelai, ev.natureJugement))
    const ids: string[] = []
    for (const d of delais) {
      const e = await prisma.echeance.create({
        data: {
          dossierId: ev.dossierId,
          evenementId: ev.id,
          typeDelai: d.typeDelai,
          description: d.description,
          descriptionAr: d.descriptionAr,
          dateDepart: d.dateDepart,
          dateLimite: d.dateLimite,
          estCritique: d.estCritique,
          estExpire: d.dateLimite < new Date(),
          camp: campPour(d.typeDelai, ev.dossier.roleClient, ev.resultat) as CampDelai,
          rappelAt: rappelDOffice(d),
        },
      })
      ids.push(e.id)
    }
    return ids
  }

  /** Jugements sans sens connu : déduction depuis le texte (une fois). */
  private async deduireResultats(): Promise<void> {
    const jugements = await prisma.evenement.findMany({
      where: { typeEvenement: { in: TYPES_EXIGEANT_NOTIFICATION }, resultat: null, estTraite: true, dossier: { roleClient: { not: 'INCONNU' } } },
      select: { id: true, texteArabe: true, dossier: { select: { roleClient: true } } },
      take: 500,
    })
    for (const j of jugements) {
      const r = deduireResultat(j.texteArabe, j.dossier.roleClient)
      if (r) await prisma.evenement.update({ where: { id: j.id }, data: { resultat: r } })
    }
  }

  /**
   * « تاريخ التبليغ » saisi par l'avocat (ou confirmé depuis l'acte تبليغ de mahakim) : les délais du jugement
   * sont recalculés depuis cette date. Les délais déjà cochés « faits » sont gardés.
   */
  async definirNotification(evenementId: string, userId: Proprietaires, date: Date | null): Promise<string[]> {
    const ev = await prisma.evenement.findFirst({ where: { id: evenementId, dossier: { userId: proprietaires(userId) } }, include: { dossier: true } })
    if (!ev) throw Object.assign(new Error('Événement non trouvé'), { status: 404 })
    if (!exigeNotification(ev.typeEvenement)) throw Object.assign(new Error("Cet acte n'est pas une décision"), { status: 400 })
    const maj = await prisma.evenement.update({ where: { id: ev.id }, data: { dateNotification: date }, include: { dossier: true } })
    await prisma.alerte.deleteMany({ where: { echeance: { evenementId: ev.id, estComplete: false } } })
    await prisma.echeance.deleteMany({ where: { evenementId: ev.id, estComplete: false } })
    return date ? this.creerPourEvenement(maj) : []
  }

  /** Délais que donnerait cette date de notification, sans rien enregistrer : montrés à l'avocat avant qu'il confirme. */
  async apercuNotification(evenementId: string, userId: Proprietaires, date: Date) {
    const ev = await prisma.evenement.findFirst({ where: { id: evenementId, dossier: { userId: proprietaires(userId) } }, include: { dossier: true } })
    if (!ev) throw Object.assign(new Error('Événement non trouvé'), { status: 404 })
    return delaisDe({ ...ev, dateNotification: date }).filter((d) => delaiApplicable(d.typeDelai, ev.natureJugement)).map((d) => ({
      typeDelai: d.typeDelai, description: d.description, descriptionAr: d.descriptionAr, dateLimite: d.dateLimite, depot: dernierJourOuvrable(d.dateLimite),
      camp: campPour(d.typeDelai, ev.dossier.roleClient, ev.resultat),
    }))
  }

  /** Sens du jugement choisi par l'avocat : recalcule à qui appartiennent l'appel et le pourvoi. */
  async definirResultat(evenementId: string, userId: Proprietaires, resultat: ResultatJugement | null): Promise<void> {
    const ev = await prisma.evenement.findFirst({ where: { id: evenementId, dossier: { userId: proprietaires(userId) } }, include: { dossier: true } })
    if (!ev) throw Object.assign(new Error('Événement non trouvé'), { status: 404 })
    await prisma.evenement.update({ where: { id: ev.id }, data: { resultat } })
    const ouvertes = await prisma.echeance.findMany({ where: { evenementId: ev.id, estComplete: false }, select: { id: true, typeDelai: true } })
    for (const e of ouvertes) {
      await prisma.echeance.update({ where: { id: e.id }, data: { camp: campPour(e.typeDelai, ev.dossier.roleClient, resultat) as CampDelai } })
    }
  }

  /**
   * Une seule fois (drapeau Redis) : les délais ouverts créés avant la correction couraient jusqu'à
   * minuit le MATIN du dernier jour. On les porte à 23:59:59 heure du Maroc. Idempotent.
   */
  async normaliserLimites(): Promise<void> {
    const drapeau = 'migration:fin-de-jour-v1'
    if (await redisConnection.get(drapeau)) return
    const ouvertes = await prisma.echeance.findMany({ where: { estComplete: false }, select: { id: true, dateLimite: true } })
    let n = 0
    for (const e of ouvertes) {
      const fin = finDeJourMaroc(e.dateLimite)
      if (fin.getTime() === e.dateLimite.getTime()) continue
      await prisma.echeance.update({ where: { id: e.id }, data: { dateLimite: fin, estExpire: fin < new Date() } })
      n++
    }
    await redisConnection.set(drapeau, new Date().toISOString())
    logger.info(`Limites de délais recalées sur la fin de journée (Maroc) : ${n}`)
  }

  /**
   * Une seule fois (drapeau Redis) : les délais ouverts calculés avec les règles d'avant (appel famille à 30 jours au lieu
   * de 15, opposition à 10 jours, pénal compté comme du civil…) sont recalculés selon la loi applicable à la décision.
   * Un délai que les nouvelles règles ne prévoient plus reste affiché : on n'efface rien de ce que suit l'avocat.
   */
  async recalculerSelonLoi5825(): Promise<void> {
    const drapeau = 'migration:regles-58-25-v2' // v2 : délais courts (injonction de payer, compétence, état civil, difficultés des entreprises)
    if (await redisConnection.get(drapeau)) return
    const ouvertes = await prisma.echeance.findMany({
      where: { estComplete: false, evenement: { typeEvenement: { in: TYPES_EXIGEANT_NOTIFICATION } } },
      include: { evenement: { include: { dossier: true } } },
    })
    let n = 0
    for (const e of ouvertes) {
      const d = delaisDe(e.evenement!).find((x) => x.typeDelai === e.typeDelai)
      if (!d) continue
      if (d.dateLimite.getTime() !== e.dateLimite.getTime()) n++
      await prisma.echeance.update({
        where: { id: e.id },
        data: { description: d.description, descriptionAr: d.descriptionAr, dateDepart: d.dateDepart, dateLimite: d.dateLimite, estCritique: d.estCritique, estExpire: d.dateLimite < new Date() },
      })
    }
    await redisConnection.set(drapeau, new Date().toISOString())
    logger.info(`Délais recalculés selon la loi applicable : ${n} date(s) changée(s) sur ${ouvertes.length}`)
  }

  async mettreAJourStatuts(): Promise<void> {
    const now = new Date()
    const dans7Jours = new Date(now.getTime() + 7 * 86_400_000)

    await prisma.echeance.updateMany({
      where: { dateLimite: { lt: now }, estExpire: false, estComplete: false },
      data: { estExpire: true },
    })

    await prisma.echeance.updateMany({
      where: {
        dateLimite: { gte: now, lt: dans7Jours },
        estCritique: false,
        estComplete: false,
        estExpire: false,
      },
      data: { estCritique: true },
    })
  }

  /** statut : 'actives' (défaut) | 'completees' (faits des 30 derniers jours) | 'expirees' (expirés non faits des 30 derniers jours, des deux camps) */
  async getEcheancesUtilisateur(userId: Proprietaires, statut: 'actives' | 'completees' | 'expirees' = 'actives') {
    if (statut === 'completees') {
      return prisma.echeance.findMany({
        where: { dossier: { userId: proprietaires(userId) }, estComplete: true, completeAt: { gte: new Date(Date.now() - 30 * 86_400_000) } },
        select: INCLUDE_LISTE,
        orderBy: { completeAt: 'desc' },
        take: 20,
      })
    }
    if (statut === 'expirees') {
      return prisma.echeance.findMany({
        where: { dossier: { userId: proprietaires(userId) }, estExpire: true, estComplete: false, dateLimite: { gte: new Date(Date.now() - 30 * 86_400_000) } },
        select: INCLUDE_LISTE,
        orderBy: { dateLimite: 'desc' },
        take: 20,
      })
    }
    return prisma.echeance.findMany({
      where: { dossier: { userId: proprietaires(userId) }, estExpire: false, estComplete: false },
      select: INCLUDE_LISTE,
      orderBy: { dateLimite: 'asc' },
    })
  }

  private async trouver(echeanceId: string, userId: Proprietaires) {
    const echeance = await prisma.echeance.findFirst({ where: { id: echeanceId, dossier: { userId: proprietaires(userId) } } })
    if (!echeance) throw Object.assign(new Error('Échéance non trouvée'), { status: 404 })
    return echeance
  }

  async marquerComplete(echeanceId: string, userId: Proprietaires): Promise<void> {
    await this.trouver(echeanceId, userId)
    await prisma.echeance.update({ where: { id: echeanceId }, data: { estComplete: true, completeAt: new Date() } })
  }

  /** « إلغاء الإنجاز » */
  async rouvrir(echeanceId: string, userId: Proprietaires): Promise<void> {
    const e = await this.trouver(echeanceId, userId)
    await prisma.echeance.update({
      where: { id: echeanceId },
      data: { estComplete: false, completeAt: null, estExpire: e.dateLimite < new Date() },
    })
  }

  async changerCamp(echeanceId: string, userId: Proprietaires, camp: CampDelai): Promise<void> {
    await this.trouver(echeanceId, userId)
    await prisma.echeance.update({ where: { id: echeanceId }, data: { camp } })
  }

  /** « ذكّروني يوم … » : une alerte sera créée ce jour-là. */
  async programmerRappel(echeanceId: string, userId: Proprietaires, date: Date): Promise<void> {
    await this.trouver(echeanceId, userId)
    await prisma.echeance.update({ where: { id: echeanceId }, data: { rappelAt: date } })
  }

  /** Après changement du rôle du client : recalcule le camp des délais encore ouverts. */
  async recalculerCamps(dossierId: string, roleClient: RoleClient): Promise<void> {
    // Le sens du jugement dépend du rôle : déduit à nouveau depuis le texte
    const jugements = await prisma.evenement.findMany({ where: { dossierId, typeEvenement: { in: TYPES_EXIGEANT_NOTIFICATION } }, select: { id: true, texteArabe: true } })
    for (const j of jugements) await prisma.evenement.update({ where: { id: j.id }, data: { resultat: deduireResultat(j.texteArabe, roleClient) } })
    const ouvertes = await prisma.echeance.findMany({ where: { dossierId, estComplete: false }, select: { id: true, typeDelai: true, evenement: { select: { id: true } } } })
    const resultats = new Map((await prisma.evenement.findMany({ where: { dossierId, typeEvenement: { in: TYPES_EXIGEANT_NOTIFICATION } }, select: { id: true, resultat: true } })).map((j) => [j.id, j.resultat]))
    for (const e of ouvertes) {
      await prisma.echeance.update({ where: { id: e.id }, data: { camp: campPour(e.typeDelai, roleClient, e.evenement ? resultats.get(e.evenement.id) : null) as CampDelai } })
    }
  }

  /**
   * Réponse de l'avocat à « طبيعة الحكم » : حضوري supprime le délai d'opposition non fait,
   * غيابي le recrée s'il manque.
   */
  async appliquerNature(evenementId: string, userId: Proprietaires, nature: NatureJugement): Promise<void> {
    const ev = await prisma.evenement.findFirst({ where: { id: evenementId, dossier: { userId: proprietaires(userId) } }, include: { dossier: true } })
    if (!ev) throw Object.assign(new Error('Événement non trouvé'), { status: 404 })
    await prisma.evenement.update({ where: { id: ev.id }, data: { natureJugement: nature } })

    if (nature === NatureJugement.CONTRADICTOIRE) {
      await prisma.echeance.deleteMany({ where: { evenementId: ev.id, typeDelai: TypeDelai.OPPOSITION, estComplete: false } })
      return
    }
    if (!ev.typeEvenement) return
    const existe = await prisma.echeance.findFirst({ where: { evenementId: ev.id, typeDelai: TypeDelai.OPPOSITION } })
    if (existe) return
    // Sans date de notification, l'opposition reste « en attente de notification » (aucune date inventée)
    const opp = delaisDe({ ...ev, natureJugement: nature }).find((d) => d.typeDelai === TypeDelai.OPPOSITION)
    if (!opp) return
    await prisma.echeance.create({
      data: {
        dossierId: ev.dossierId, evenementId: ev.id, typeDelai: opp.typeDelai, description: opp.description,
        descriptionAr: opp.descriptionAr, dateDepart: opp.dateDepart, dateLimite: opp.dateLimite, estCritique: opp.estCritique,
        estExpire: opp.dateLimite < new Date(), camp: campPour(opp.typeDelai, ev.dossier.roleClient, ev.resultat) as CampDelai,
      },
    })
  }

  /**
   * L'IA vient de reclasser le dossier en référé : les délais d'appel ouverts calculés sur 30 j
   * (procédure civile) sont ramenés à 15 j. On ne raccourcit jamais un délai déjà plus court.
   */
  async passerEnRefere(dossierId: string): Promise<number> {
    const ouverts = await prisma.echeance.findMany({
      where: { dossierId, typeDelai: TypeDelai.APPEL, estComplete: false, evenement: { typeEvenement: 'JUGEMENT_RENDU' } },
      select: { id: true, dateDepart: true, dateLimite: true, evenement: { select: { datePublicationGreffe: true } } },
    })
    let n = 0
    for (const e of ouverts) {
      const d = calculerDelais('JUGEMENT_RENDU', TypeProcedure.REFERE, e.evenement!.datePublicationGreffe, null, { notification: e.dateDepart })[0]
      if (d.dateLimite >= e.dateLimite) continue
      await prisma.echeance.update({
        where: { id: e.id },
        data: { dateLimite: d.dateLimite, estExpire: d.dateLimite < new Date(), estCritique: d.estCritique, description: d.description, descriptionAr: d.descriptionAr },
      })
      n++
    }
    if (n) logger.info(`Dossier ${dossierId} reclassé en référé : ${n} délai(s) d'appel ramené(s) à 15 jours`)
    return n
  }
}
