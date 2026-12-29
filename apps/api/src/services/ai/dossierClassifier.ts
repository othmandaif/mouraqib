import { TypeProcedure, StatutDossier } from '@prisma/client'
import { compteSuivi } from '../abonnements/suivi'
import { prisma } from '../../utils/prisma'
import { DeadlineService } from '../deadlines/deadlineService'
import { askDeepseek, limiterTexte } from './deepseek'
import { PROMPT_CLASSIFICATION, CONSIGNE_FR_CLASSIFICATION } from './prompts.ar'
import { logger } from '../../utils/logger'


interface ClassificationDossier {
  typeProcedure: string
  statutDossier: string
  resume: string
}

const PROCEDURES = ['CIVILE', 'PENALE', 'COMMERCIALE', 'ADMINISTRATIVE', 'TRAVAIL', 'FAMILLE', 'REFERE']
const STATUTS = ['OUVERT', 'EN_DELIBERE', 'CLOS', 'INCONNU']

/**
 * Analyse un dossier avec DeepSeek : déduit statut, type de procédure, résumé.
 * Met à jour Dossier.statutIA, typeProcedure, resumeIA, analyseAt.
 */
export async function analyserDossierIA(dossierId: string): Promise<void> {
  const dossier = await prisma.dossier.findUnique({
    where: { id: dossierId },
    include: {
      user: { select: { langue: true } }, // le résumé suit la langue du compte
      evenements: { orderBy: { datePublicationGreffe: 'desc' }, take: 20 },
    },
  })
  if (!dossier) return
  if (dossier.evenements.length === 0) return

  const historique = limiterTexte(
    dossier.evenements.map((e) =>
      `${new Date(e.datePublicationGreffe).toLocaleDateString('fr-MA')} : ${e.texteArabe}`,
    ),
    6000,
  )

  const userPrompt = `رقم الملف: ${dossier.id}
المحكمة: ${dossier.tribunal}
لائحة الإجراءات (من الأحدث إلى الأقدم):
${historique}`

  try {
    const res = await askDeepseek<ClassificationDossier>(PROMPT_CLASSIFICATION + (dossier.user.langue === 'fr' ? CONSIGNE_FR_CLASSIFICATION : ''), userPrompt, { json: true })

    const typeProcedure = PROCEDURES.includes(res.typeProcedure)
      ? (res.typeProcedure as TypeProcedure)
      : dossier.typeProcedure
    const statutIA = STATUTS.includes(res.statutDossier)
      ? (res.statutDossier as StatutDossier)
      : StatutDossier.INCONNU

    await prisma.dossier.update({
      where: { id: dossierId },
      data: {
        typeProcedure,
        statutIA,
        resumeIA: (res.resume || '').slice(0, 500),
        analyseAt: new Date(),
      },
    })

    logger.info(`IA dossier ${dossier.id}: ${statutIA} / ${typeProcedure}`)
    if (typeProcedure === TypeProcedure.REFERE && dossier.typeProcedure !== TypeProcedure.REFERE) {
      await new DeadlineService().passerEnRefere(dossier.id)
    }
  } catch (err) {
    logger.error(`Échec analyse IA dossier ${dossierId}:`, err)
  }
}

/**
 * Analyse tous les dossiers ayant de NOUVEAUX événements non encore reflétés.
 * Ciblage anti-coût : on ne rappelle l'IA que si un événement est plus récent
 * que la dernière analyse (analyseAt).
 */
export async function analyserDossiersAvecNouveautes(): Promise<void> {
  // Dossiers jamais analysés, ou ayant reçu un acte APRÈS la dernière analyse. On compare la date
  // d'enregistrement de l'acte (createdAt) : la date du greffe est souvent antérieure à l'analyse,
  // et les nouveaux actes ne déclenchaient jamais de nouvelle analyse.
  const dossiers = await prisma.dossier.findMany({
    where: { estActif: true, evenements: { some: {} }, user: await compteSuivi() },
    select: {
      id: true,
      analyseAt: true,
      evenements: { orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true } },
    },
  })

  const aTraiter = dossiers.filter((d) => {
    const dernier = d.evenements[0]?.createdAt
    if (!dernier) return false
    return !d.analyseAt || dernier.getTime() > d.analyseAt.getTime()
  }).slice(0, 50) // borne par passage : le reste au passage suivant (coût IA maîtrisé)

  logger.info(`IA: ${aTraiter.length}/${dossiers.length} dossier(s) à (ré)analyser`)
  for (const d of aTraiter) {
    await analyserDossierIA(d.id)
  }
}