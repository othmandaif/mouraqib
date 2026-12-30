import { Worker, Job } from 'bullmq'
import { redisConnection, searchResultKey } from '../queues'
import { MahakimScraper } from '../../services/scraper/mahakimScraper'
import { JuridictionIntrouvable } from '../../services/juridictions/referentiel'
import { lireServices } from '../../services/suivis/lecture'
import { logger, refDossier } from '../../utils/logger'

// Une seule instance de scraper réutilisée (browser persistant) — clé de la performance.
const scraper = new MahakimScraper()

// TTL du résultat dans Redis (5 min) : largement assez pour que le front le récupère.
const RESULT_TTL_SECONDS = 300

interface SearchJobData {
  anneeDossier: string
  codeRole: string
  numeroDossier: string
  courAppel: string
  tribunalPrimaire?: string
}

export const searchWorker = new Worker(
  'search',
  async (job: Job) => {
    if (job.name === 'services-police') {
      if (!scraper['browser']) await scraper.init()
      return lireServices(job.data, scraper)
    }
    const { anneeDossier, codeRole, numeroDossier, courAppel, tribunalPrimaire } = job.data as SearchJobData
    const numComplet = `${anneeDossier}/${codeRole}/${numeroDossier}`

    if (!scraper['browser']) {
      await scraper.init()
    }

    let payload
    try {
      const data = await scraper.scrapeDossier(numComplet, courAppel, tribunalPrimaire)
      if (!data) {
        payload = {
          trouve: false, titreAffaire: null, evenements: [], infosCarte: null,
          parties: [], expertises: [], recours: [], dossiersLies: [],
        }
        logger.warn(`Recherche live: aucun résultat pour ${refDossier(numComplet)}`)
      } else {
        payload = {
          trouve: true,
          titreAffaire: data.titreAffaire ?? null,
          evenements: data.evenements,
          infosCarte: data.infosCarte,
          parties: data.parties,
          expertises: data.expertises,
          recours: data.recours,
          dossiersLies: data.dossiersLies,
          lus: data.lus,
        }
        logger.info(`Recherche live OK pour ${refDossier(numComplet)}: ${data.evenements.length} événements`)
      }
    } catch (err) {
      // Juridiction absente du menu de mahakim : message précis à l'avocat (≠ panne de mahakim)
      const juridiction = err instanceof JuridictionIntrouvable
      logger.error(`Recherche live échouée pour ${refDossier(numComplet)}:`, err)
      payload = {
        trouve: false, titreAffaire: null, evenements: [], infosCarte: null,
        parties: [], expertises: [], recours: [], dossiersLies: [], erreur: true, ...(juridiction ? { cause: 'juridiction' } : {}),
      }
    }

    // On stocke le résultat dans Redis ; le front le récupère via /rechercher/:jobId
    await redisConnection.set(
      searchResultKey(job.id as string),
      JSON.stringify(payload),
      'EX',
      RESULT_TTL_SECONDS,
    )

    return payload
  },
  {
    connection: redisConnection,
    // concurrency 1 : Playwright = 1 browser/contexte. On peut augmenter plus tard
    // si on lance plusieurs contextes en parallèle.
    concurrency: 1,
  },
)

searchWorker.on('failed', (job, err) => {
  logger.error(`Search job ${job?.id} failed:`, err)
})