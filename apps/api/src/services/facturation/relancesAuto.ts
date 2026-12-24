import { compteBloque } from '../abonnements/rappelsAbonnement'
import { prisma } from '../../utils/prisma'
import { logger } from '../../utils/logger'
import { estJourNonOuvrable, jourMaroc } from '../../utils/dateMaroc'
import { heureMaroc } from '../alerts/preferences'
import { INCLURE, dateDue, resteDu, type FactureComplete } from './factures'
import { choisirCanal, envoyerAuClient, etapeSuivante, messagesPasses } from './envoi'
import { lireProcedure, prochaineEtape, type Procedure } from './procedure'

/**
 * Relances automatiques, chaque heure : jours ouvrables, de 9 h à 18 h au Maroc, seulement pour les cabinets qui les ont
 * activées. Une étape par facture et par passage au plus ; les étapes qui demandent le WhatsApp personnel de l'avocat
 * restent dans sa liste « à envoyer ».
 */
export async function relancesAutomatiques(maintenant = new Date()): Promise<number> {
  const h = heureMaroc(maintenant)
  if (estJourNonOuvrable(maintenant) || h < '09:00' || h >= '18:00') return 0
  // Envoi interrompu par un arrêt du serveur : on ignore s'il est parti, donc on ne le refait pas ; l'avocat le voit
  await prisma.relanceFacture.updateMany({ where: { statut: 'EN_COURS', updatedAt: { lt: new Date(maintenant.getTime() - 3_600_000) } }, data: { statut: 'ECHEC', erreur: 'INTERROMPU', essais: 3 } })

  let envoyees = 0
  for (const { espace } of await prisma.procedureRelance.findMany({ where: { relanceAuto: true }, select: { espace: true } })) {
    const p = await lireProcedure(espace)
    if (!p.relanceAuto) continue
    const factures = await prisma.facture.findMany({ where: { espace, statut: 'EMISE', type: { not: 'AVOIR' }, relancesPausees: false }, include: INCLURE, orderBy: { dateEmission: 'asc' }, take: 1000 })
    const actifs = new Set((await prisma.user.findMany({ where: { id: { in: [...new Set(factures.map((f) => f.userId))] }, statut: 'ACTIF', suppressionDemandeeAt: null }, select: { id: true } })).map((u) => u.id))
    // Compte bloqué (abonnement terminé) : plus rien ne part en son nom
    for (const id of actifs) if (await compteBloque(id)) actifs.delete(id)
    for (const f of factures) {
      if (!actifs.has(f.userId) || resteDu(f) <= 0) continue
      try { if (await relancerUne(f, p, maintenant)) envoyees++ } catch (e) { logger.error(`Relance automatique ignorée: ${(e as Error).message}`) }
    }
  }
  return envoyees
}

/** Étape à envoyer maintenant sans l'avocat, ou null. */
export function aEnvoyerMaintenant(f: FactureComplete, p: Procedure, maintenant: Date, dispo?: { email: boolean; service: boolean }) {
  const due = dateDue(f), passes = messagesPasses(f)
  let suite = etapeSuivante(f, p, due, maintenant)
  while (suite && suite.dansJours <= 0) {
    const canal = choisirCanal(f, p, suite.canal, dispo)
    // WhatsApp personnel jamais cliqué : la procédure continue avec l'étape suivante, à sa date, si elle peut partir seule
    if (canal && (suite.canal !== 'WHATSAPP' || p.whatsappMode === 'SERVICE')) return { ...suite, canal }
    const rang = suite.rang
    const sautee = prochaineEtape(p.etapes, due, [...passes, { niveau: 1, etape: rang, statut: 'ENVOYEE', createdAt: new Date(0) }], maintenant)
    if (!sautee || sautee.rang <= rang) return null
    suite = { ...sautee, canal: p.etapes[sautee.rang].canal, ton: p.etapes[sautee.rang].ton }
  }
  return null
}

async function relancerUne(f: FactureComplete, p: Procedure, maintenant: Date): Promise<boolean> {
  const e = aEnvoyerMaintenant(f, p, maintenant)
  if (!e) return false
  const cle = `${f.id}:${e.rang}`
  const ratee = f.relances.find((r) => r.cle === cle)
  if (ratee && jourMaroc(ratee.updatedAt) === jourMaroc(maintenant)) return false // nouvel essai le lendemain seulement
  const r = await envoyerAuClient(f, p, { niveau: e.ton, canal: e.canal, perso: p.etapes[e.rang].message, etape: e.rang, automatique: true, cle }, f.userId)
  return r.statut === 'ENVOYEE'
}
