import { TypeEvenement, TypeProcedure, TypeDelai } from '@prisma/client'
import { finDeDelai, joursCalendaires } from '../../utils/dateMaroc'

export interface RegleDelai {
  typeDelai: TypeDelai
  description: string
  descriptionAr: string
  dureeJours: number
  critiqueSousJours: number
  pointDeDepart: 'DATE_AUDIENCE' | 'DATE_PUBLICATION' | 'DATE_NOTIFICATION'
}

export interface DelaiCalcule {
  typeDelai: TypeDelai
  description: string
  descriptionAr: string
  dateLimite: Date
  estCritique: boolean
}

// Délais selon le Code de Procédure Civile marocain (Dahir 1974)
// ⚠️ Faire valider par un avocat marocain avant mise en production
const REGLES: Partial<Record<TypeEvenement, RegleDelai[]>> = {
  [TypeEvenement.JUGEMENT_RENDU]: [
    {
      typeDelai: TypeDelai.APPEL,
      description: "Délai d'appel — 30 jours à compter de la notification",
      descriptionAr: 'أجل الاستئناف - 30 يوماً من تاريخ التبليغ',
      dureeJours: 30,
      critiqueSousJours: 7,
      pointDeDepart: 'DATE_NOTIFICATION',
    },
    {
      typeDelai: TypeDelai.OPPOSITION,
      description: "Délai d'opposition (jugement par défaut) — 10 jours",
      descriptionAr: 'أجل التعرض - 10 أيام من تاريخ التبليغ',
      dureeJours: 10,
      critiqueSousJours: 3,
      pointDeDepart: 'DATE_NOTIFICATION',
    },
  ],

  // NOTIFICATION_PARTIE : ne crée plus de délai à elle seule (une « تبليغ » peut viser une convocation). Quand elle suit
  // un jugement, sa date est proposée à l'avocat comme date de notification du jugement (fiche du dossier).
  // APPEL_INTERJET : le pourvoi court de la notification de l'ARRÊT d'appel, pas du dépôt de l'appel (règle retirée) ;
  // il est créé par le jugement rendu dans un dossier de cour d'appel (REGLES_COUR_APPEL).

  [TypeEvenement.ORDONNANCE_RENDUE]: [
    {
      typeDelai: TypeDelai.APPEL,
      description: "Délai d'appel ordonnance de référé — 15 jours",
      descriptionAr: 'أجل الاستئناف في المستعجلات - 15 يوماً',
      dureeJours: 15,
      critiqueSousJours: 4,
      pointDeDepart: 'DATE_NOTIFICATION',
    },
  ],

  [TypeEvenement.MISE_EN_DELIBERE]: [
    {
      typeDelai: TypeDelai.AUTRE,
      description: 'Surveiller la date de prononcé du jugement',
      descriptionAr: 'مراقبة تاريخ النطق بالحكم',
      dureeJours: 60,
      critiqueSousJours: 7,
      pointDeDepart: 'DATE_AUDIENCE',
    },
  ],
}

// Décision rendue par une cour d'appel : pourvoi en cassation (30 jours à compter de la notification de l'arrêt)
const REGLES_COUR_APPEL: Partial<Record<TypeEvenement, RegleDelai[]>> = {
  [TypeEvenement.JUGEMENT_RENDU]: [
    {
      typeDelai: TypeDelai.CASSATION,
      description: "Délai de pourvoi en cassation — 30 jours à compter de la notification de l'arrêt",
      descriptionAr: 'أجل الطعن بالنقض - 30 يوماً من تاريخ تبليغ القرار',
      dureeJours: 30,
      critiqueSousJours: 7,
      pointDeDepart: 'DATE_NOTIFICATION',
    },
  ],
}

// Tribunaux de commerce : appel des jugements dans 15 jours de la notification (art. 18, loi 53-95).
// ⚠️ À valider par un avocat (procédure commerciale)
const REGLES_COMMERCIALE: Partial<Record<TypeEvenement, RegleDelai[]>> = {
  [TypeEvenement.JUGEMENT_RENDU]: [
    {
      typeDelai: TypeDelai.APPEL,
      description: "Délai d'appel (tribunal de commerce, art. 18 loi 53-95) — 15 jours à compter de la notification",
      descriptionAr: 'أجل الاستئناف أمام المحاكم التجارية (المادة 18 من القانون 53.95) - 15 يوماً من تاريخ التبليغ',
      dureeJours: 15,
      critiqueSousJours: 4,
      pointDeDepart: 'DATE_NOTIFICATION',
    },
    REGLES[TypeEvenement.JUGEMENT_RENDU]![1],
  ],
}

// Délais spéciaux référé — remplacent les délais standards
const REGLES_REFERE: Partial<Record<TypeEvenement, RegleDelai[]>> = {
  [TypeEvenement.JUGEMENT_RENDU]: [
    {
      typeDelai: TypeDelai.APPEL,
      description: "Délai d'appel en référé — 15 jours",
      descriptionAr: 'أجل الاستئناف في الأمور المستعجلة - 15 يوماً',
      dureeJours: 15,
      critiqueSousJours: 4,
      pointDeDepart: 'DATE_NOTIFICATION',
    },
  ],
}

/**
 * @param dateAction  date de l'acte au greffe (jugement, notification…) : point de départ des recours.
 * @param dateAudience date de la prochaine audience, utilisée seulement par les règles « DATE_AUDIENCE ».
 *
 * Prudence : les recours partent de la date de l'acte (jamais d'une audience future, qui
 * repousserait la limite au-delà du délai légal). La limite = 23:59:59 heure du Maroc du dernier jour.
 * Le délai n'est PAS calculé « franc » ni prorogé après un jour férié : on retient la date la plus
 * tôt possible. ⚠️ À valider par un avocat.
 */
/** Types d'événements qui créent au moins un délai (évite de relire tous les renvois chaque heure). */
export const TYPES_AVEC_DELAIS = Array.from(new Set([...Object.keys(REGLES), ...Object.keys(REGLES_REFERE)])) as TypeEvenement[]

/** Décisions dont les recours courent de la NOTIFICATION : sans date de notification, aucun délai n'est daté. */
export const TYPES_EXIGEANT_NOTIFICATION: TypeEvenement[] = [TypeEvenement.JUGEMENT_RENDU, TypeEvenement.ORDONNANCE_RENDUE]
export const exigeNotification = (t: TypeEvenement | null | undefined) => !!t && TYPES_EXIGEANT_NOTIFICATION.includes(t)

/**
 * @param dateAction       date de l'acte au greffe (jugement, notification…).
 * @param options.notification date de notification du jugement : point de départ OBLIGATOIRE des règles
 *                         « DATE_NOTIFICATION ». Absente → la règle est ignorée (statut « en attente de notification »).
 * @param options.courAppel décision d'une cour d'appel → pourvoi en cassation au lieu de l'appel.
 */
export function calculerDelais(
  typeEvenement: TypeEvenement,
  typeProcedure: TypeProcedure,
  dateAction: Date,
  dateAudience?: Date | null,
  options: { notification?: Date | null; courAppel?: boolean } = {},
): (DelaiCalcule & { dateDepart: Date })[] {
  const regles =
    options.courAppel && REGLES_COUR_APPEL[typeEvenement]
      ? REGLES_COUR_APPEL[typeEvenement]!
      : typeProcedure === TypeProcedure.REFERE && REGLES_REFERE[typeEvenement]
        ? REGLES_REFERE[typeEvenement]!
        : typeProcedure === TypeProcedure.COMMERCIALE && REGLES_COMMERCIALE[typeEvenement]
          ? REGLES_COMMERCIALE[typeEvenement]!
          : (REGLES[typeEvenement] ?? [])

  const notificationRequise = exigeNotification(typeEvenement)
  return regles.flatMap((r) => {
    // Jamais de recours compté depuis la date du jugement : sans notification, pas de date (T-02)
    if (r.pointDeDepart === 'DATE_NOTIFICATION' && notificationRequise && !options.notification) return []
    const dateDepart = r.pointDeDepart === 'DATE_AUDIENCE'
      ? (dateAudience ?? dateAction)
      : r.pointDeDepart === 'DATE_NOTIFICATION' && options.notification ? options.notification : dateAction
    const dateLimite = finDeDelai(dateDepart, r.dureeJours)
    return [{
      typeDelai: r.typeDelai,
      description: r.description,
      descriptionAr: r.descriptionAr,
      dateDepart,
      dateLimite,
      estCritique: joursCalendaires(dateLimite) <= r.critiqueSousJours,
    }]
  })
}

/**
 * Design V2 « Agir ou surveiller » : à qui appartient le délai ?
 * - Opposition : ouverte contre la partie défaillante, en pratique le défendeur.
 *   Client demandeur → délai de l'adversaire (SURVEILLER) ; défendeur ou inconnu → AGIR.
 * - Autres délais : la partie qui perd peut agir ; on ne le sait pas → AGIR par défaut,
 *   l'avocat peut basculer le délai à la main (PATCH /echeances/:id/camp).
 * ⚠️ Règle à faire valider par un avocat, comme le reste de ce fichier.
 */
export function campPour(
  typeDelai: TypeDelai,
  roleClient: 'DEMANDEUR' | 'DEFENDEUR' | 'INCONNU',
  resultat?: 'FAVORABLE' | 'DEFAVORABLE' | 'PARTIEL' | null,
): 'AGIR' | 'SURVEILLER' {
  if (typeDelai === TypeDelai.OPPOSITION) return roleClient === 'DEMANDEUR' ? 'SURVEILLER' : 'AGIR'
  // Appel / pourvoi : c'est la partie qui perd qui agit. Client gagnant → recours de l'adversaire, à surveiller.
  if ((typeDelai === TypeDelai.APPEL || typeDelai === TypeDelai.CASSATION) && resultat === 'FAVORABLE') return 'SURVEILLER'
  return 'AGIR'
}

/**
 * Sens du jugement pour le client, déduit du dispositif publié sur mahakim (proposé à l'avocat, modifiable).
 * null = on ne sait pas : prudence, le recours reste « عليكم ».
 */
export function deduireResultat(texte: string, roleClient: 'DEMANDEUR' | 'DEFENDEUR' | 'INCONNU'): 'FAVORABLE' | 'DEFAVORABLE' | 'PARTIEL' | null {
  if (roleClient === 'INCONNU') return null
  const t = texte.replace(/[\u064B-\u0652\u0640]/g, '')
  let pourDemandeur: 'OUI' | 'NON' | 'PARTIEL' | null = null
  if (/جزئيا|جزئياً|برفض الباقي|ورفض باقي|رفض باقي الطلبات|في حدود/.test(t)) pourDemandeur = 'PARTIEL'
  else if (/برفض الطلب|رفض الطلب|بعدم قبول|عدم قبول الطلب|عدم قبول الدعوى|برفض الدعوى|رفض الدعوى|بسقوط الدعوى|بعدم الاختصاص/.test(t)) pourDemandeur = 'NON'
  else if (/على المدعى عليه|عليه بأداء|بأدائه|بأدائها|بإفراغ|بإرجاع|بالمصادقة|بقبول الطلب|وفق الطلب|بتعويض|بأداء المدعى عليه|في مواجهة المدعى عليه/.test(t)) pourDemandeur = 'OUI'
  if (!pourDemandeur) return null
  if (pourDemandeur === 'PARTIEL') return 'PARTIEL'
  const gagne = pourDemandeur === 'OUI'
  return (roleClient === 'DEMANDEUR') === gagne ? 'FAVORABLE' : 'DEFAVORABLE'
}

/** L'opposition n'existe que contre un jugement par défaut (غيابي). */
export function delaiApplicable(typeDelai: TypeDelai, nature: 'CONTRADICTOIRE' | 'DEFAUT' | null | undefined): boolean {
  return !(typeDelai === TypeDelai.OPPOSITION && nature === 'CONTRADICTOIRE')
}
