import { TypeEvenement, TypeProcedure, TypeDelai } from '@prisma/client'
import { finDeDelai, finLegale, joursCalendaires } from '../../utils/dateMaroc'

/**
 * Règles de délais, revues en décembre 2026 sur la loi 58.25 (nouveau Code de procédure civile) et l'ancien CPC de 1974.
 * Fiche de relecture avec sources et doutes : docs/DELAIS_VALIDATION.md.
 * ⚠️ Revue faite par une IA sur les textes, PAS par un avocat inscrit : à faire relire avant de s'y fier.
 * Cette absence de relecture n'est pas affichée sur le site ; en revanche, ne jamais y écrire « validé par un avocat ».
 *
 * Droit transitoire (art. 643) : les recours contre une décision RENDUE avant le 24/08/2026 suivent l'ancien code,
 * même si elle est notifiée après. Le critère est donc la date de la décision, jamais celle de la notification.
 */
export const ENTREE_VIGUEUR_58_25 = new Date('2026-08-24T00:00:00Z')

export type Regime = 'CPC_1974' | 'LOI_58_25' | 'PENAL'
/** Texte lu sur une copie du Bulletin officiel ; repris de sources juridiques concordantes ; ou à confirmer avant de s'y fier. */
export type Certitude = 'TEXTE_LU' | 'SOURCES' | 'A_CONFIRMER'

export interface RegleDelai {
  typeDelai: TypeDelai
  description: string
  descriptionAr: string
  dureeJours: number
  critiqueSousJours: number
  pointDeDepart: 'DATE_AUDIENCE' | 'DATE_DECISION' | 'DATE_NOTIFICATION'
  regime?: Regime
  article?: string
  articleAr?: string
  certitude?: Certitude
  /** Rappel posé d'office ce nombre de jours après le départ (règle dont un point reste à confirmer). */
  rappelApresJours?: number
}

export interface DelaiCalcule {
  typeDelai: TypeDelai
  description: string
  descriptionAr: string
  dateLimite: Date
  estCritique: boolean
}

export const regimeDe = (dateDecision: Date): 'CPC_1974' | 'LOI_58_25' => (dateDecision < ENTREE_VIGUEUR_58_25 ? 'CPC_1974' : 'LOI_58_25')

/** « 15 jours », « 10 أيام » / « 15 يوماً » */
const joursAr = (n: number) => `${n} ${n >= 3 && n <= 10 ? 'أيام' : 'يوماً'}`

function regle(r: {
  type: TypeDelai; fr: string; ar: string; jours: number; article: string; articleAr: string
  regime: Regime; certitude: Certitude; depart?: RegleDelai['pointDeDepart']; critique?: number
}): RegleDelai {
  const depart = r.depart ?? 'DATE_NOTIFICATION'
  const aConfirmer = r.certitude === 'A_CONFIRMER'
  return {
    typeDelai: r.type,
    description: `${r.fr} — ${r.jours} jours à compter ${depart === 'DATE_DECISION' ? 'du prononcé' : 'de la notification'} (${r.article})${aConfirmer ? ' — à confirmer' : ''}`,
    descriptionAr: `${r.ar} - ${joursAr(r.jours)} من تاريخ ${depart === 'DATE_DECISION' ? 'النطق' : 'التبليغ'} (${r.articleAr})${aConfirmer ? ' - يتعين التأكد' : ''}`,
    dureeJours: r.jours,
    critiqueSousJours: r.critique ?? (r.jours >= 30 ? 7 : r.jours >= 15 ? 4 : 3),
    pointDeDepart: depart,
    regime: r.regime, article: r.article, articleAr: r.articleAr, certitude: r.certitude,
  }
}

const N = 'loi 58.25', NA = 'القانون 58.25', A = 'CPC 1974', AA = 'ق.م.م 1974'
const { APPEL, OPPOSITION, CASSATION } = TypeDelai

/** Appel d'un jugement de première instance, selon la matière et le régime. */
function appel(procedure: TypeProcedure, regime: 'CPC_1974' | 'LOI_58_25'): RegleDelai[] {
  const base = { type: APPEL, regime }
  if (regime === 'LOI_58_25') {
    switch (procedure) {
      case TypeProcedure.REFERE:
        return [regle({ ...base, fr: "Délai d'appel en référé", ar: 'أجل الاستئناف في الأمور المستعجلة', jours: 15, article: `art. 230, ${N}`, articleAr: `المادة 230، ${NA}`, certitude: 'TEXTE_LU' })]
      case TypeProcedure.TRAVAIL:
        return [regle({ ...base, fr: "Délai d'appel (social)", ar: 'أجل الاستئناف في المادة الاجتماعية', jours: 30, article: `art. 323, ${N}`, articleAr: `المادة 323، ${NA}`, certitude: 'SOURCES' })]
      case TypeProcedure.COMMERCIALE:
        // L'abrogation complète de la loi 53-95 (appel en 15 jours) reste à lire au BO : rappel posé avant l'ancien délai
        return [{
          ...regle({ ...base, fr: "Délai d'appel (commercial ; par prudence, visez 15 jours)", ar: 'أجل الاستئناف في المادة التجارية (احتياطاً: استهدفوا 15 يوماً)', jours: 30, article: `art. 204, ${N}`, articleAr: `المادة 204، ${NA}`, certitude: 'SOURCES' }),
          rappelApresJours: 10,
        }]
      default:
        return [regle({ ...base, fr: "Délai d'appel", ar: 'أجل الاستئناف', jours: 30, article: `art. 204, ${N}`, articleAr: `المادة 204، ${NA}`, certitude: procedure === TypeProcedure.CIVILE ? 'TEXTE_LU' : 'SOURCES' })]
    }
  }
  switch (procedure) {
    case TypeProcedure.REFERE:
      return [regle({ ...base, fr: "Délai d'appel en référé", ar: 'أجل الاستئناف في الأمور المستعجلة', jours: 15, article: `art. 153, ${A}`, articleAr: `الفصل 153، ${AA}`, certitude: 'SOURCES' })]
    case TypeProcedure.FAMILLE:
      return [regle({ ...base, fr: "Délai d'appel (famille)", ar: 'أجل الاستئناف في قضايا الأسرة', jours: 15, article: `art. 134, ${A}`, articleAr: `الفصل 134، ${AA}`, certitude: 'SOURCES' })]
    case TypeProcedure.COMMERCIALE:
      return [regle({ ...base, fr: "Délai d'appel (commercial)", ar: 'أجل الاستئناف في المادة التجارية', jours: 15, article: 'art. 18, loi 53-95', articleAr: 'المادة 18، القانون 53.95', certitude: 'TEXTE_LU' })]
    case TypeProcedure.ADMINISTRATIVE:
      return [regle({ ...base, fr: "Délai d'appel (administratif)", ar: 'أجل الاستئناف في المادة الإدارية', jours: 30, article: 'art. 9, loi 80-03', articleAr: 'المادة 9، القانون 80.03', certitude: 'TEXTE_LU' })]
    case TypeProcedure.TRAVAIL:
      return [regle({ ...base, fr: "Délai d'appel (social)", ar: 'أجل الاستئناف في المادة الاجتماعية', jours: 30, article: `art. 287, ${A}`, articleAr: `الفصل 287، ${AA}`, certitude: 'SOURCES' })]
    default:
      return [regle({ ...base, fr: "Délai d'appel", ar: 'أجل الاستئناف', jours: 30, article: `art. 134, ${A}`, articleAr: `الفصل 134، ${AA}`, certitude: 'SOURCES' })]
  }
}

/** L'opposition n'existe que si le jugement par défaut n'est PAS susceptible d'appel : le libellé le rappelle. */
function opposition(regime: 'CPC_1974' | 'LOI_58_25'): RegleDelai {
  const nouveau = regime === 'LOI_58_25'
  return regle({
    type: OPPOSITION, regime, jours: nouveau ? 15 : 10,
    fr: "Délai d'opposition (seulement si le jugement par défaut n'est pas susceptible d'appel)", ar: 'أجل التعرض (فقط إذا كان الحكم الغيابي غير قابل للاستئناف)',
    article: nouveau ? `art. 200, ${N}` : `art. 130, ${A}`, articleAr: nouveau ? `المادة 200، ${NA}` : `الفصل 130، ${AA}`, certitude: nouveau ? 'TEXTE_LU' : 'SOURCES',
  })
}

function cassation(procedure: TypeProcedure, regime: 'CPC_1974' | 'LOI_58_25'): RegleDelai {
  const nouveau = regime === 'LOI_58_25'
  return regle({
    type: CASSATION, regime, jours: 30, fr: 'Délai de pourvoi en cassation', ar: 'أجل الطعن بالنقض',
    article: nouveau ? `art. 380, ${N}` : procedure === TypeProcedure.ADMINISTRATIVE ? 'art. 16, loi 80-03' : `art. 358, ${A}`,
    articleAr: nouveau ? `المادة 380، ${NA}` : procedure === TypeProcedure.ADMINISTRATIVE ? 'المادة 16، القانون 80.03' : `الفصل 358، ${AA}`,
    certitude: 'SOURCES',
  })
}

/**
 * Pénal : 10 jours, en principe depuis le PRONONCÉ si la partie était présente ou avisée (sinon depuis la notification).
 * Articles modifiés par la loi 03-23 et pas encore relus : toujours « à confirmer ».
 * Sans jugement par défaut déclaré par l'avocat, on part du prononcé : la date la plus tôt.
 */
function penal(courAppel: boolean, defaut: boolean): RegleDelai[] {
  const base = { regime: 'PENAL' as const, jours: 10, certitude: 'A_CONFIRMER' as const, depart: (defaut ? 'DATE_NOTIFICATION' : 'DATE_DECISION') as RegleDelai['pointDeDepart'] }
  if (courAppel) return [regle({ ...base, type: CASSATION, fr: 'Délai de pourvoi en cassation (pénal)', ar: 'أجل الطعن بالنقض (زجري)', article: 'art. 527, CPP', articleAr: 'المادة 527، ق.م.ج' })]
  return [
    regle({ ...base, type: APPEL, fr: "Délai d'appel (pénal)", ar: 'أجل الاستئناف (زجري)', article: 'art. 400, CPP', articleAr: 'المادة 400، ق.م.ج' }),
    ...(defaut ? [regle({ ...base, type: OPPOSITION, fr: "Délai d'opposition (pénal)", ar: 'أجل التعرض (زجري)', article: 'art. 393, CPP', articleAr: 'المادة 393، ق.م.ج' })] : []),
  ]
}

const INJONCTION = /(ال)?[أا]مر\s+ب(ال)?[أا]داء/
const SUR_REQUETE = /(ال)?(مبني|مبنية|بناء)\s+على\s+(ال)?طلب/

/** Ordonnances : injonction de payer, refus d'une ordonnance sur requête, sinon référé. */
function ordonnance(regime: 'CPC_1974' | 'LOI_58_25', texte: string): RegleDelai[] {
  const nouveau = regime === 'LOI_58_25'
  const t = texte.replace(/[\u064B-\u0652\u0640]/g, '')
  if (INJONCTION.test(t)) {
    return [regle({
      type: OPPOSITION, regime, jours: 15, fr: "Délai d'opposition à l'injonction de payer", ar: 'أجل التعرض على الأمر بالأداء',
      article: nouveau ? `art. 239, ${N}` : `art. 161, ${A}`, articleAr: nouveau ? `المادة 239، ${NA}` : `الفصل 161، ${AA}`, certitude: nouveau ? 'TEXTE_LU' : 'A_CONFIRMER',
    })]
  }
  if (SUR_REQUETE.test(t) && /رفض/.test(t)) {
    return [regle({
      type: APPEL, regime, jours: nouveau ? 7 : 15, depart: 'DATE_DECISION', fr: "Délai d'appel du refus d'une ordonnance sur requête", ar: 'أجل استئناف رفض الأمر المبني على طلب',
      article: nouveau ? `art. 225, ${N}` : `art. 148, ${A}`, articleAr: nouveau ? `المادة 225، ${NA}` : `الفصل 148، ${AA}`, certitude: nouveau ? 'TEXTE_LU' : 'SOURCES',
    })]
  }
  return appel(TypeProcedure.REFERE, regime)
}

/**
 * Jugements dont le délai est PLUS COURT que les 30 jours de droit commun, reconnus à leur texte ou à l'objet du dossier.
 * Manquer l'un d'eux annonce à l'avocat une date trop tardive ; en reconnaître un à tort annonce une date trop tôt.
 */
function delaisCourts(procedure: TypeProcedure, regime: 'CPC_1974' | 'LOI_58_25', courAppel: boolean, texte: string, objet: string): RegleDelai[] | null {
  const nouveau = regime === 'LOI_58_25'
  const t = normaliser(texte), tout = `${t} ${normaliser(objet)}`
  // Le code de commerce est spécial : ses délais ne dépendent pas de la réforme de la procédure civile
  if (procedure === TypeProcedure.COMMERCIALE && DIFFICULTES.test(tout)) {
    return [courAppel
      ? regle({ type: CASSATION, regime, jours: 10, fr: 'Délai de pourvoi en cassation (difficultés des entreprises)', ar: 'أجل الطعن بالنقض (صعوبات المقاولة)', article: 'art. 766, code de commerce', articleAr: 'المادة 766، مدونة التجارة', certitude: 'TEXTE_LU' })
      : regle({ type: APPEL, regime, jours: 10, fr: "Délai d'appel (difficultés des entreprises)", ar: 'أجل الاستئناف (صعوبات المقاولة)', article: 'art. 764, code de commerce', articleAr: 'المادة 764، مدونة التجارة', certitude: 'TEXTE_LU' })]
  }
  if (courAppel) return null
  // Incident de compétence tranché seul ; un jugement qui statue aussi au fond garde le délai de droit commun
  if (COMPETENCE.test(t) && !/في الموضوع/.test(t)) {
    return [regle({ type: APPEL, regime, jours: 10, fr: "Délai d'appel (compétence matérielle)", ar: 'أجل الاستئناف (الاختصاص النوعي)', article: nouveau ? `art. 27, ${N}` : `art. 16, ${A}`, articleAr: nouveau ? `المادة 27، ${NA}` : `الفصل 16، ${AA}`, certitude: nouveau ? 'TEXTE_LU' : 'A_CONFIRMER' })]
  }
  if (/امر بالاداء/.test(tout)) {
    return [regle({ type: APPEL, regime, jours: 15, fr: "Délai d'appel (opposition à une injonction de payer)", ar: 'أجل الاستئناف (التعرض على الأمر بالأداء)', article: nouveau ? `art. 242, ${N}` : `art. 155 et s., ${A}`, articleAr: nouveau ? `المادة 242، ${NA}` : `الفصل 155 وما يليه، ${AA}`, certitude: nouveau ? 'TEXTE_LU' : 'A_CONFIRMER' })]
  }
  // « إشعار ضابط الحالة المدنية » figure dans des jugements de famille : ce n'est pas l'objet du jugement
  if (nouveau && /الحاله المدنيه/.test(tout.replace(/(ضابط|ضباط|مكتب) الحاله المدنيه/g, ''))) {
    return [regle({ type: APPEL, regime, jours: 15, fr: "Délai d'appel (état civil)", ar: 'أجل الاستئناف (الحالة المدنية)', article: `art. 279, ${N}`, articleAr: `المادة 279، ${NA}`, certitude: 'SOURCES' })]
  }
  return null
}

const normaliser = (t: string) => t.replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/\s+/g, ' ')
const COMPETENCE = /اختصاص[^.،]{0,40}نوعيا?/
const DIFFICULTES = /صعوبات المقاول|(فتح|تحويل|تمديد|قفل|حصر|فسخ)[^.،]{0,30}(مسطره|مخطط)[^.،]{0,30}(الانقاذ|التسويه|التصفيه|الاستمراريه|التفويت)/

const DELIBERE: RegleDelai = {
  typeDelai: TypeDelai.AUTRE,
  description: 'Surveiller la date de prononcé du jugement',
  descriptionAr: 'مراقبة تاريخ النطق بالحكم',
  dureeJours: 60,
  critiqueSousJours: 7,
  pointDeDepart: 'DATE_AUDIENCE',
}

// NOTIFICATION_PARTIE : ne crée pas de délai à elle seule (une « تبليغ » peut viser une convocation). Quand elle suit
// un jugement, sa date est proposée à l'avocat comme date de notification du jugement (fiche du dossier).
// APPEL_INTERJET : le pourvoi court de la notification de l'ARRÊT d'appel, pas du dépôt de l'appel.
export function reglesPour(
  typeEvenement: TypeEvenement,
  typeProcedure: TypeProcedure,
  dateDecision: Date,
  options: { courAppel?: boolean; texte?: string; objet?: string | null; defaut?: boolean } = {},
): RegleDelai[] {
  const regime = regimeDe(dateDecision)
  if (typeEvenement === TypeEvenement.MISE_EN_DELIBERE) return [DELIBERE]
  if (typeEvenement === TypeEvenement.ORDONNANCE_RENDUE && typeProcedure !== TypeProcedure.PENALE) return ordonnance(regime, options.texte ?? '')
  if (typeEvenement !== TypeEvenement.JUGEMENT_RENDU && typeEvenement !== TypeEvenement.ORDONNANCE_RENDUE) return []
  if (typeProcedure === TypeProcedure.PENALE) return penal(!!options.courAppel, !!options.defaut)
  const courts = typeProcedure === TypeProcedure.REFERE ? null : delaisCourts(typeProcedure, regime, !!options.courAppel, options.texte ?? '', options.objet ?? '')
  if (courts) return courts // tous susceptibles d'appel ou de pourvoi : pas d'opposition
  if (options.courAppel) return [cassation(typeProcedure, regime)]
  // Référé : pas d'opposition (art. 153 ancien, art. 230 nouveau)
  return typeProcedure === TypeProcedure.REFERE ? appel(typeProcedure, regime) : [...appel(typeProcedure, regime), opposition(regime)]
}

/** Types d'événements qui créent au moins un délai (évite de relire tous les renvois chaque heure). */
export const TYPES_AVEC_DELAIS: TypeEvenement[] = [TypeEvenement.JUGEMENT_RENDU, TypeEvenement.ORDONNANCE_RENDUE, TypeEvenement.MISE_EN_DELIBERE]

/** Décisions dont les recours courent (sauf exception) de la NOTIFICATION : l'avocat est invité à la saisir. */
export const TYPES_EXIGEANT_NOTIFICATION: TypeEvenement[] = [TypeEvenement.JUGEMENT_RENDU, TypeEvenement.ORDONNANCE_RENDUE]
export const exigeNotification = (t: TypeEvenement | null | undefined) => !!t && TYPES_EXIGEANT_NOTIFICATION.includes(t)

/**
 * @param dateAction   date de la décision ou de l'acte au greffe : fixe le régime (ancien ou nouveau code).
 * @param dateAudience utilisée seulement par les règles « DATE_AUDIENCE ».
 * @param options.notification point de départ OBLIGATOIRE des règles « DATE_NOTIFICATION » : absente, la règle est
 *                     ignorée (« en attente de notification »), jamais de date inventée.
 *
 * Prudence : la limite retenue est J + durée à 23:59:59 (heure du Maroc), un jour avant la fin légale du délai
 * « كامل » (J + durée + 1, reportée au premier jour ouvrable), renvoyée à part dans `finLegale` pour information.
 */
export function calculerDelais(
  typeEvenement: TypeEvenement,
  typeProcedure: TypeProcedure,
  dateAction: Date,
  dateAudience?: Date | null,
  options: { notification?: Date | null; courAppel?: boolean; texte?: string; objet?: string | null; defaut?: boolean } = {},
): (DelaiCalcule & { dateDepart: Date; finLegale: Date; regle: RegleDelai })[] {
  return reglesPour(typeEvenement, typeProcedure, dateAction, options).flatMap((r) => {
    if (r.pointDeDepart === 'DATE_NOTIFICATION' && !options.notification) return []
    const dateDepart = r.pointDeDepart === 'DATE_AUDIENCE' ? (dateAudience ?? dateAction) : r.pointDeDepart === 'DATE_NOTIFICATION' ? options.notification! : dateAction
    const dateLimite = finDeDelai(dateDepart, r.dureeJours)
    return [{
      typeDelai: r.typeDelai,
      description: r.description,
      descriptionAr: r.descriptionAr,
      dateDepart,
      dateLimite,
      finLegale: finLegale(dateDepart, r.dureeJours),
      estCritique: joursCalendaires(dateLimite) <= r.critiqueSousJours,
      regle: r,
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
