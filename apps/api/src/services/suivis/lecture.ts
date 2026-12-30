import { Prisma, TypeAlerte, type StatutSuivi, type Suivi } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { logger } from '../../utils/logger'
import { avecVerrou } from '../../utils/verrou'
import { redisConnection, scraperQueue } from '../../jobs/queues'
import { limiteAtteinte } from '../../middleware/subscription'
import { compteSuivi } from '../abonnements/suivi'
import { AlertService } from '../alerts/alertService'
import { creerDossier } from '../dossiers/creation'
import { lireNumero } from '../dossiers/liens'
import { JuridictionIntrouvable } from '../juridictions/referentiel'
import { effacerEchecDossier, enAttenteApresEchec, mahakimEchec, mahakimRepond, noterEchecDossier } from '../scraper/santeMahakim'
import type { MahakimScraper } from '../scraper/mahakimScraper'
import { lireExecution, lirePv, listerServices, TYPES_POLICE, type ExecutionLue, type PvLu, type ServicePolice } from '../scraper/suivisMahakim'
import { ETAPES, STATUTS_FINIS, prochainRappel } from './etapes'

/** Lecture quotidienne des procès-verbaux et des exécutions sur mahakim, quand l'avocat a donné de quoi les retrouver. */

const FREQUENCE_MS = 20 * 3_600_000 // une fois par jour
const cleEchec = (id: string) => `suivi:${id}`

type Champs = Pick<Suivi, 'type' | 'numero' | 'courAppel' | 'tribunal' | 'service' | 'typePolice'>

/** « 1234/2026 » : numéro et année du procès-verbal. */
export function lireNumeroPv(v: string | null): { numero: string; annee: string } | null {
  const m = (v ?? '').replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).match(/^\s*(\d{1,10})\s*[/-]\s*((?:19|20)\d{2})\s*$/)
  return m ? { numero: m[1], annee: m[2] } : null
}

/** mahakim peut-il le trouver avec ce que l'avocat a saisi ? */
export const lisible = (s: Champs): boolean => (s.type === 'PV'
  ? !!lireNumeroPv(s.numero) && !!s.courAppel && !!s.service && s.typePolice != null && s.typePolice in TYPES_POLICE
  : !!lireNumero(s.numero ?? '') && !!s.courAppel && !!s.tribunal)

export interface Etape { statut: StatutSuivi; note: string }

/** On n'avance qu'en avant : ce que l'avocat a noté de plus récent n'est jamais défait par mahakim. */
const avancer = (s: Pick<Suivi, 'type' | 'statut'>, vers: StatutSuivi): StatutSuivi =>
  (ETAPES[s.type].indexOf(vers) > ETAPES[s.type].indexOf(s.statut) ? vers : s.statut)

/** Procès-verbal trouvé au tribunal, ou dernier acte différent de la dernière lecture. Les dossiers ouverts sont traités à part. */
export function etapePv(s: Pick<Suivi, 'type' | 'statut'>, avant: PvLu | null, lu: PvLu): Etape | null {
  if (avant && avant.acte === lu.acte && avant.numeroTribunal === lu.numeroTribunal) return null
  const note = [lu.numeroTribunal && lu.numeroTribunal !== avant?.numeroTribunal && `رقم المحضر بالمحكمة: ${lu.numeroTribunal}`, lu.acte && [lu.acte, lu.dateActe].filter(Boolean).join(' ')].filter(Boolean).join(' · ')
  return note ? { statut: avancer(s, 'PV_PARQUET'), note } : null
}

const DEPOT = 'تاريخ إيداع الحوالة بالخزينة'
const CHAMPS_EXECUTION = ['نوعية التنفيذ', 'تاريخ التنفيذ', 'رقم الحوالة', 'تاريخ إرسال الحوالة', DEPOT, 'مبلغ التنفيذ المباشر', 'المبلغ الأصلي', 'ملاحظات']

/** Fiche d'exécution trouvée ou modifiée. Seul le dépôt à la caisse fait avancer l'étape ; la remise au client reste à l'avocat. */
export function etapeExecution(s: Pick<Suivi, 'type' | 'statut'>, avant: ExecutionLue | null, lu: ExecutionLue): Etape | null {
  const change = CHAMPS_EXECUTION.filter((c) => lu[c] && lu[c] !== avant?.[c])
  if (avant && !change.length) return null
  return { statut: avancer(s, lu[DEPOT] ? 'EXE_CONSIGNEE' : 'EXE_DEPOSEE'), note: change.map((c) => `${c}: ${lu[c]}`).join(' · ') || 'وجدنا ملف التنفيذ على محاكم' }
}

/** Un job par suivi à relire aujourd'hui (appelé par le planificateur, toutes les 30 minutes). */
export async function planifierSuivis(): Promise<number> {
  const l = await prisma.suivi.findMany({
    where: { statut: { notIn: STATUTS_FINIS }, courAppel: { not: null }, numero: { not: null }, OR: [{ luAt: null }, { luAt: { lte: new Date(Date.now() - FREQUENCE_MS) } }], user: await compteSuivi() },
    orderBy: { luAt: { sort: 'asc', nulls: 'first' } }, take: 1000,
  })
  const lisibles = l.filter(lisible)
  const attente = await enAttenteApresEchec(lisibles.map((s) => cleEchec(s.id)))
  const dus = lisibles.filter((s) => !attente.has(cleEchec(s.id)))
  await scraperQueue.addBulk(dus.map((s) => ({ name: 'lire-suivi', data: { suiviId: s.id }, opts: { jobId: `suivi-${s.id}`, priority: 6, attempts: 1, removeOnComplete: true, removeOnFail: true } })))
  return dus.length
}

/** Lecture demandée par l'avocat (création, modification, bouton « vérifier ») : passe devant. */
export async function demanderLecture(s: Champs & { id: string }): Promise<boolean> {
  if (!lisible(s)) return false
  await effacerEchecDossier(cleEchec(s.id))
  await scraperQueue.remove(`suivi-${s.id}`).catch(() => {}) // déjà en file avec une priorité plus basse
  await scraperQueue.add('lire-suivi', { suiviId: s.id }, { jobId: `suivi-${s.id}`, priority: 1, attempts: 1, removeOnComplete: true, removeOnFail: true })
  return true
}

export async function lireSuivi(id: string, scraper: MahakimScraper): Promise<void> {
  await avecVerrou(`suivi:${id}`, 300, async () => {
    const s = await prisma.suivi.findFirst({ where: { id, statut: { notIn: STATUTS_FINIS }, user: await compteSuivi() } })
    if (!s || !lisible(s)) return
    let lu: PvLu | ExecutionLue | null
    try {
      if (s.type === 'PV') {
        const n = lireNumeroPv(s.numero)!
        lu = await scraper.avecPage('rapport-police-judiciaire', (p) => lirePv(p, { ...n, courAppel: s.courAppel!, tribunal: s.tribunal, typePolice: s.typePolice!, service: s.service! }))
      } else {
        const n = lireNumero(s.numero!)!
        lu = await scraper.avecPage('dossier-execution-ca', (p) => lireExecution(p, { annee: n.anneeDossier, code: n.codeRole, numero: n.numeroDossier, courAppel: s.courAppel!, tribunal: s.tribunal! }))
      }
    } catch (e) {
      await noterEchecDossier(cleEchec(id))
      if (!(e instanceof JuridictionIntrouvable)) await mahakimEchec()
      throw e
    }
    await mahakimRepond()
    await effacerEchecDossier(cleEchec(id))
    // Pas (encore) publié : normal pour un procès-verbal récent. Une fiche déjà lue n'est pas effacée.
    if (!lu) { await prisma.suivi.updateMany({ where: { id }, data: { luAt: new Date() } }); return }
    await enregistrer(s, lu)
  })
}

async function enregistrer(s: Suivi, lu: PvLu | ExecutionLue): Promise<void> {
  const etapes: Etape[] = []
  let dossierId = s.dossierId
  if (s.type === 'PV') {
    const pv = lu as PvLu, avant = s.lu as unknown as PvLu | null
    const e = etapePv(s, avant, pv)
    if (e) etapes.push(e)
    for (const d of pv.dossiers.filter((x) => !avant?.dossiers.some((y) => y.numero === x.numero))) {
      const cree = dossierId ? null : await ouvrirDossier(s, d.numero)
      dossierId ??= cree
      etapes.push({ statut: dossierId ? 'PV_DOSSIER' : etapes[0]?.statut ?? s.statut, note: `فُتح الملف رقم ${d.numero}${d.type ? ` (${d.type})` : ''}${cree ? '. أضفناه إلى ملفاتكم ونتابعه على محاكم.' : dossierId ? '' : '. أضيفوه إلى ملفاتكم لمتابعته.'}` })
    }
  } else {
    const e = etapeExecution(s, s.lu as unknown as ExecutionLue | null, lu as ExecutionLue)
    if (e) etapes.push(e)
  }
  const statut = etapes[etapes.length - 1]?.statut ?? s.statut, date = new Date()
  const ecrit = await prisma.$transaction(async (tx) => {
    // L'avocat a changé l'étape pendant la lecture : la sienne reste, la prochaine lecture reprendra
    const r = await tx.suivi.updateMany({ where: { id: s.id, statut: s.statut }, data: { luAt: date, lu: lu as unknown as Prisma.InputJsonValue, statut, dossierId, ...(etapes.length ? { rappelAt: STATUTS_FINIS.includes(statut) ? null : prochainRappel(s.rappelJours) } : {}) } })
    if (!r.count) return false
    // Une milliseconde d'écart : l'ordre d'affichage suit l'ordre des événements
    if (etapes.length) await tx.etapeSuivi.createMany({ data: etapes.map((e, i) => ({ suiviId: s.id, statut: e.statut, note: e.note.slice(0, 1000), date: new Date(date.getTime() + i), createdAt: new Date(date.getTime() + i), auto: true })) })
    return true
  })
  if (ecrit && etapes.length) await new AlertService().alerterSuivi(s.id, statut, etapes.map((e) => e.note).join(' · '), date)
}

/** Dossier né du procès-verbal : ajouté au suivi mahakim si l'offre le permet. */
async function ouvrirDossier(s: Suivi, numero: string): Promise<string | null> {
  const n = lireNumero(numero)
  if (!n) return null
  const user = await prisma.user.findUniqueOrThrow({ where: { id: s.userId }, select: { cabinetId: true } })
  const equipe = user.cabinetId ? (await prisma.user.findMany({ where: { cabinetId: user.cabinetId }, select: { id: true } })).map((u) => u.id) : [s.userId]
  const auteur = { userId: s.userId, cabinetId: user.cabinetId, equipe }
  if (await limiteAtteinte(auteur)) return null
  const r = await creerDossier(auteur, { ...n, courAppel: s.courAppel!, tribunalPrimaire: s.tribunal ?? undefined, saisieManuelle: true, clientId: s.clientId ?? undefined })
  if (r.statut >= 400 && !r.corps?.dossierId) logger.warn(`Dossier né d'un procès-verbal non ajouté (${r.statut})`)
  return r.corps?.dossierId ?? (r.statut < 300 ? r.corps.id : null)
}

/* ── Services de police : listes lues sur mahakim à la demande, gardées 30 jours ── */

export type ListeServices = { statut: 'pret'; services: { type: number; nom: string }[] } | { statut: 'encours' | 'echec' }
export const cleServices = (s: ServicePolice) => `mahakim:services:${s.courAppel}|${s.tribunal ?? ''}|${s.typePolice}`

export async function lireServices(s: ServicePolice, scraper: MahakimScraper): Promise<void> {
  const cle = cleServices(s)
  try {
    const services: { type: number; nom: string }[] = []
    // Un même nom peut occuper deux positions du menu (« الدرك الملكي ») : les deux listes sont réunies
    for (let t = 0; t < TYPES_POLICE.length; t++) {
      if (TYPES_POLICE[t] !== TYPES_POLICE[s.typePolice]) continue
      const noms = await scraper.avecPage('rapport-police-judiciaire', (p) => listerServices(p, { ...s, typePolice: t }))
      services.push(...noms.filter((nom) => !services.some((x) => x.nom === nom)).map((nom) => ({ type: t, nom })))
    }
    await redisConnection.set(cle, JSON.stringify({ statut: 'pret', services } satisfies ListeServices), 'EX', services.length ? 30 * 86_400 : 3600)
  } catch (e) {
    await redisConnection.set(cle, JSON.stringify({ statut: 'echec' } satisfies ListeServices), 'EX', 60)
    throw e
  }
}
