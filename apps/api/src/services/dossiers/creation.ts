import { z } from 'zod'
import { TypeProcedure } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { logger } from '../../utils/logger'
import { nlpQueue, scraperQueue } from '../../jobs/queues'
import { libellesMahakim } from '../juridictions/referentiel'
import { procedureParCode } from '../juridictions/typeParCode'
import { findTribunalCode } from '../scraper/mahakimScraper'
import { FrequenceSchema } from '../scraper/frequence'

/** Pour qui le dossier est créé : la requête de l'avocat, ou son compte quand la création est automatique (liens.ts). */
export interface Auteur { userId?: string; cabinetId?: string | null; equipe?: string[] }

const EvenementInputSchema = z.object({
  texteArabe: z.string().min(1).max(5000),
  dateAudience: z.string().max(40).optional().nullable(),
  datePublication: z.string().max(40),
  rawHtml: z.string().max(20_000).optional().nullable(),
})
export const dateLisible = (v?: string | null) => !!v && !Number.isNaN(Date.parse(v))

// Numéros tels que les affiche mahakim : chiffres seulement ; année plausible
const anneeValide = (a: string) => { const n = Number(a); return n >= 1990 && n <= new Date().getFullYear() + 1 }
export const champsNumero = {
  anneeDossier: z.string().regex(/^\d{4}$/, 'Format année invalide (ex: 2024)').refine(anneeValide, 'Année invalide'),
  codeRole: z.string().regex(/^\d{1,6}$/, 'Code rôle invalide'),
  numeroDossier: z.string().regex(/^\d{1,8}$/, 'Numéro dossier invalide'),
}

export const AddDossierSchema = z.object({
  ...champsNumero,
  courAppel: z.string().min(2).max(120),
  tribunalPrimaire: z.string().max(120).optional(),
  titreAffaire: z.string().max(300).optional(),
  // Valeurs du schéma Prisma (l'ancienne liste acceptait INJONCTION/APPEL/CASSATION → erreur 500)
  typeProcedure: z.nativeEnum(TypeProcedure).optional(),
  evenements: z.array(EvenementInputSchema).max(500).optional(),
  // Copie brute de la fiche mahakim : bornée (100 Ko) pour ne pas gonfler la base
  rawData: z.any().optional().refine((v) => v === undefined || JSON.stringify(v).length <= 100_000, 'Données brutes trop volumineuses'),
  roleClient: z.enum(['DEMANDEUR', 'DEFENDEUR', 'INCONNU']).optional(),
  // M-04 : dossier saisi à la main (pas encore publié sur mahakim) ; la synchronisation le cherchera ensuite
  saisieManuelle: z.boolean().optional(),
  demandeur: z.string().trim().max(140).optional(),
  defendeur: z.string().trim().max(140).optional(),
  objet: z.string().trim().max(140).optional(),
  // Client choisi ou créé dans le même formulaire
  clientId: z.string().max(40).optional(),
  // Heures entre deux lectures sur mahakim (vide = automatique)
  frequenceVerif: FrequenceSchema.optional(),
})

export type Reponse = { statut: number; corps: any }

type Numero = Pick<z.infer<typeof AddDossierSchema>, 'anneeDossier' | 'codeRole' | 'numeroDossier' | 'courAppel' | 'tribunalPrimaire'>

/** Numéro complet et tribunal tels qu'enregistrés ; `null` si le tribunal ne va pas avec le code. */
function identifier(n: Numero) {
  const lib = libellesMahakim(n.codeRole, n.courAppel, n.tribunalPrimaire)
  if (!lib) return null
  const { courAppel, tribunalPrimaire } = lib
  // « 0345 » et « 345 » sont le même dossier : sans les zéros du début
  const numComplet = `${n.anneeDossier}/${n.codeRole}/${n.numeroDossier.replace(/^0+(?=\d)/, '')}`
  // Ancien code du référentiel si la juridiction y figure, sinon le libellé exact de mahakim.
  // (Avant : `?? courAppel` → un tribunal hors de l'ancienne liste était perdu, et les synchronisations
  //  cherchaient au niveau de la cour d'appel : dossier « introuvable ».)
  return { numComplet, tribunal: findTribunalCode(courAppel, tribunalPrimaire) ?? tribunalPrimaire ?? courAppel, estCourAppel: !tribunalPrimaire }
}

/** Même dossier déjà suivi (ou archivé) par soi ou par un membre du cabinet. Le numéro est stocké complet : « 2026/1201/55 ». */
export async function dossierExistant(qui: Auteur, n: Numero) {
  const d = identifier(n)
  return d && prisma.dossier.findFirst({
    where: { numeroDossier: { in: [d.numComplet, `${n.anneeDossier}/${n.codeRole}/${n.numeroDossier}`] }, tribunal: d.tribunal, userId: { in: qui.equipe! } },
    orderBy: { estActif: 'desc' },
    select: { id: true, estActif: true, titreAffaire: true, roleClient: true, clientId: true },
  })
}

/** « A ضد B — objet », comme les titres lus sur mahakim. */
export const titreDesParties = (s: { demandeur?: string; defendeur?: string; objet?: string }) => s.demandeur
  ? `${s.demandeur}${s.defendeur ? ` ضد ${s.defendeur}` : ''}${s.objet ? ` — ${s.objet}` : ''}`
  : undefined

/** Ajout d'un dossier (formulaire ou ligne d'un import) : vérifie, crée ou réactive, puis lance la lecture sur mahakim. */
export async function creerDossier(qui: Auteur, saisie: z.infer<typeof AddDossierSchema>, options: { priorite?: number } = {}): Promise<Reponse> {
  try {
    const { anneeDossier, codeRole, rawData, roleClient, saisieManuelle, clientId } = saisie
    const titreAffaire = saisie.titreAffaire ?? titreDesParties(saisie)
    // Type de procédure : choix confirmé par l'avocat, sinon table code → type validée (M-02)
    const typeProcedure = saisie.typeProcedure ?? procedureParCode(codeRole)
    if (clientId && !(await prisma.client.findFirst({ where: { id: clientId, userId: { in: qui.equipe! } }, select: { id: true } }))) {
      return { statut: 404, corps: { error: 'Client non trouvé' } }
    }
    const identite = identifier(saisie)
    if (!identite) return { statut: 400, corps: { error: 'Juridiction incompatible avec le code du dossier' } }
    const { numComplet, tribunal, estCourAppel } = identite
    // Un acte dont la date est illisible (format inattendu sur mahakim) est ignoré : il ne doit pas empêcher
    // l'ajout du dossier. La synchronisation suivante le relira.
    const evenements = saisie.evenements
      ?.filter((ev) => dateLisible(ev.datePublication))
      .map((ev) => ({ ...ev, dateAudience: dateLisible(ev.dateAudience) ? ev.dateAudience : null }))

    const existing = await dossierExistant(qui, saisie)
    if (existing?.estActif) {
      return { statut: 409, corps: { error: 'Dossier déjà ajouté', dossierId: existing.id } }
    }
    if (existing) {
      // Dossier archivé puis ré-ajouté : on le réactive (la contrainte d'unicité refusait la création → 409)
      const restaure = await prisma.dossier.update({
        where: { id: existing.id },
        data: { estActif: true, ...(titreAffaire && (saisie.titreAffaire || !existing.titreAffaire) ? { titreAffaire } : {}), ...(typeProcedure ? { typeProcedure } : {}), ...(roleClient ? { roleClient } : {}), ...(saisie.frequenceVerif !== undefined ? { frequenceVerif: saisie.frequenceVerif } : {}) },
        include: { evenements: { orderBy: { datePublicationGreffe: 'desc' } } },
      })
      await scraperQueue.add('scrape-dossier', { dossierId: existing.id, userId: qui.userId! }, { attempts: 3, backoff: { type: 'exponential', delay: 5000 }, priority: options.priorite })
      return { statut: 200, corps: restaure }
    }

    const dossier = await prisma.$transaction(async (tx) => {
      // Deux membres du cabinet qui ajoutent le même dossier au même instant : la contrainte d'unicité est par
      // compte, elle ne les départage pas. Un verrou par (cabinet, numéro, tribunal) sérialise ces ajouts.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${qui.cabinetId ?? qui.userId}|${numComplet}|${tribunal}`}))`
      const doublon = await tx.dossier.findFirst({ where: { numeroDossier: numComplet, tribunal, userId: { in: qui.equipe! } }, select: { id: true } })
      if (doublon) throw Object.assign(new Error('Dossier déjà ajouté'), { code: 'P2002' })
      const d = await tx.dossier.create({
        data: {
          numeroDossier: numComplet,
          anneeDossier,
          codeRole,
          tribunal,
          estCourAppel,
          titreAffaire,
          typeProcedure: typeProcedure ?? TypeProcedure.CIVILE,
          roleClient: roleClient ?? 'INCONNU',
          saisieManuelle: !!saisieManuelle && !evenements?.length,
          clientId: clientId ?? null,
          frequenceVerif: saisie.frequenceVerif ?? null,
          userId: qui.userId!,
          cabinetId: qui.cabinetId ?? null,
          derniereVerif: evenements ? new Date() : undefined,
          rawData: rawData ?? undefined,
        },
      })

      if (evenements && evenements.length > 0) {
        await tx.evenement.createMany({
          data: evenements.map((ev) => ({
            dossierId: d.id,
            texteArabe: ev.texteArabe,
            dateAudience: ev.dateAudience ? new Date(ev.dateAudience) : null,
            datePublicationGreffe: new Date(ev.datePublication),
            raw: ev.rawHtml ? { html: ev.rawHtml } : undefined,
            estNouvel: false, // historique au moment de l'ajout : pas d'alerte « مستجد » par acte ancien
            estTraite: false,
          })),
        })
      }

      return tx.dossier.findUnique({
        where: { id: d.id },
        include: {
          evenements: { orderBy: { datePublicationGreffe: 'desc' } },
        },
      })
    })

    if (!evenements || evenements.length === 0) {
      await scraperQueue.add('scrape-dossier', { dossierId: dossier!.id, userId: qui.userId!, premiere: true }, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        priority: options.priorite,
      })
    } else {
      await nlpQueue.add('process-pending', {}, { delay: 2000 })
    }

    return { statut: 201, corps: dossier }
  } catch (error: any) {
    if (error?.code === 'P2002' || /Unique constraint/i.test(String(error?.message))) {
      return { statut: 409, corps: { error: 'Dossier déjà ajouté', dossierId: (await dossierExistant(qui, saisie).catch(() => null))?.id } }
    }
    logger.error('Erreur création dossier:', error)
    return { statut: 500, corps: { error: 'Erreur lors de la création du dossier' } }
  }
}

