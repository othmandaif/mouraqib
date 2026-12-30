import { TypeEvenement, TypeProcedure } from '@prisma/client'
import { calculerDelais, regimeDe } from '../deadlines/delaiRules'
import { dernierJourOuvrable, instantMaroc, jourFerie, jourMaroc } from '../../utils/dateMaroc'

/** Calculateur public : mêmes règles que l'application (delaiRules.ts), aucune donnée enregistrée. */
export const MATIERES = ['CIVILE', 'FAMILLE', 'COMMERCIALE', 'TRAVAIL', 'ADMINISTRATIVE', 'ETAT_CIVIL', 'DIFFICULTES', 'PENALE'] as const
export const DECISIONS = ['JUGEMENT', 'JUGEMENT_DEFAUT', 'ARRET', 'REFERE', 'INJONCTION', 'JUGEMENT_INJONCTION', 'COMPETENCE'] as const
export interface Demande { matiere: (typeof MATIERES)[number]; decision: (typeof DECISIONS)[number]; dateDecision: string; dateNotification?: string | null }

// Décisions et matières à délai court : reconnues par delaiRules.ts à leur texte
const TEXTES: Partial<Record<Demande['decision'], string>> = { INJONCTION: 'أمر بالأداء', JUGEMENT_INJONCTION: 'التعرض على الأمر بالأداء', COMPETENCE: 'الاختصاص النوعي' }
const OBJETS: Partial<Record<Demande['matiere'], string>> = { ETAT_CIVIL: 'الحالة المدنية', DIFFICULTES: 'صعوبات المقاولة' }
const procedure = (m: Demande['matiere']): TypeProcedure => (m === 'ETAT_CIVIL' ? 'CIVILE' : m === 'DIFFICULTES' ? 'COMMERCIALE' : m)

const midi = (iso: string) => { const [a, m, j] = iso.split('-').map(Number); return instantMaroc(a, m, j, 12, 0) }

export function calculerPublic(d: Demande) {
  const dateDecision = midi(d.dateDecision)
  const ordonnance = d.decision === 'REFERE' || d.decision === 'INJONCTION'
  // « Jugement sur opposition à injonction » : la matière n'est pas demandée
  const matiere = d.decision === 'JUGEMENT_INJONCTION' ? 'CIVILE' : d.matiere
  const delais = calculerDelais(
    ordonnance ? TypeEvenement.ORDONNANCE_RENDUE : TypeEvenement.JUGEMENT_RENDU,
    ordonnance ? TypeProcedure.REFERE : procedure(matiere),
    dateDecision, null,
    { notification: d.dateNotification ? midi(d.dateNotification) : null, courAppel: d.decision === 'ARRET', defaut: d.decision === 'JUGEMENT_DEFAUT', texte: TEXTES[d.decision] ?? '', objet: OBJETS[matiere] },
  ).filter((x) => x.typeDelai !== 'OPPOSITION' || d.decision === 'JUGEMENT_DEFAUT' || d.decision === 'INJONCTION') // opposition : jugement par défaut seulement
  return {
    regime: matiere === 'PENALE' && !ordonnance ? 'PENAL' : regimeDe(dateDecision),
    delais: delais.map((x) => {
      const depot = dernierJourOuvrable(x.dateLimite), ferie = jourFerie(x.dateLimite)
      return {
        type: x.typeDelai, jours: x.regle.dureeJours, article: { fr: x.regle.article, ar: x.regle.articleAr }, certitude: x.regle.certitude,
        libelle: { fr: x.description.split(' — ')[0], ar: x.descriptionAr.split(' - ')[0] },
        depart: jourMaroc(x.dateDepart), departDe: x.regle.pointDeDepart === 'DATE_NOTIFICATION' ? 'NOTIFICATION' : 'PRONONCE',
        limite: jourMaroc(x.dateLimite), depot: jourMaroc(depot), ferie: ferie && { fr: ferie.fr, ar: ferie.ar }, finLegale: jourMaroc(x.finLegale),
      }
    }),
  }
}
