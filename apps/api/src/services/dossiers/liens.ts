import type { Dossier, NatureLien, Prisma, TypeEvenement } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { logger } from '../../utils/logger'
import { limiteAtteinte } from '../../middleware/subscription'
import { libellesMahakim } from '../juridictions/referentiel'
import { findTribunalCode, resolveTribunalNames, type DossierData, type DossierLie, type DossierRecours } from '../scraper/mahakimScraper'
import { creerDossier, type Auteur, type Reponse } from './creation'

/**
 * Dossiers liés : ceux que mahakim montre sur la fiche (« الملفات المرتبطة ») et ceux que l'avocat relie lui-même.
 * La fiche mahakim est relue à chaque synchronisation : un dossier d'appel qui y apparaît est ajouté au suivi, relié à son
 * dossier d'origine, et l'avocat est prévenu ; sa première audience est annoncée dès que mahakim la publie.
 */

/** « 2026/1201/845 » ou « 845/1201/2026 », séparateurs et chiffres arabes acceptés. */
export function lireNumero(v: string): { anneeDossier: string; codeRole: string; numeroDossier: string } | null {
  const m = v.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).match(/\d+/g)
  if (!m || m.length !== 3) return null
  let [a, b, c] = m
  if (c.length === 4 && a.length !== 4) [a, c] = [c, a]
  return /^(19|20)\d{2}$/.test(a) && /^\d{4}$/.test(b) && /^\d{1,8}$/.test(c) ? { anneeDossier: a, codeRole: b, numeroDossier: c } : null
}

export type NatureDetectee = NatureLien | 'PREMIERE_INSTANCE'

/** Nature d'une ligne de « الملفات المرتبطة » : le type d'abord, la juridiction seulement s'il ne dit rien. */
export function natureDe(l: Pick<DossierLie, 'type' | 'tribunal'>): NatureDetectee {
  for (const t of [l.type, l.tribunal]) {
    if (/تنفيذ/.test(t)) return 'EXECUTION'
    if (/تبليغ/.test(t)) return 'NOTIFICATION'
    if (/[إا]ستئناف/.test(t)) return 'APPEL'
    if (/نقض/.test(t)) return 'CASSATION'
    if (/[إا]بتدائي/.test(t)) return 'PREMIERE_INSTANCE'
  }
  return 'CONNEXE'
}

/** Juridiction d'une ligne mahakim, sous la forme enregistrée sur Dossier.tribunal ; null si le référentiel ne la connaît pas. */
export function juridictionDe(codeRole: string, texte: string): { courAppel: string; tribunalPrimaire?: string; tribunal: string } | null {
  if (!texte.trim()) return null
  const l = libellesMahakim(codeRole, texte) ?? libellesMahakim(codeRole, '', texte)
  return l && { ...l, tribunal: findTribunalCode(l.courAppel, l.tribunalPrimaire) ?? l.tribunalPrimaire ?? l.courAppel }
}

type DossierSource = Pick<Dossier, 'id' | 'tribunal' | 'codeRole' | 'estCourAppel'>

/** Où se trouve un dossier né de celui-ci : l'appel à la cour dont dépend le tribunal, le reste au même tribunal. */
export function juridictionProbable(d: DossierSource, nature: NatureDetectee, codeRole: string): { courAppel: string; tribunalPrimaire?: string } | null {
  if (nature === 'PREMIERE_INSTANCE' || nature === 'CASSATION') return null // plusieurs tribunaux possibles ; la Cour de cassation n'est pas sur mahakim
  const o = resolveTribunalNames(d.tribunal, d.codeRole)
  return libellesMahakim(codeRole, o.courAppel, nature === 'APPEL' ? undefined : o.tribunalPrimaire)
}

/** Relie deux dossiers, une seule fois quel que soit le sens. `lie` est né de `d`, sauf pour l'instance d'origine d'un appel. */
export async function relier(d: Pick<Dossier, 'id' | 'estCourAppel'>, lieId: string, nature: NatureDetectee): Promise<void> {
  if (d.id === lieId) return
  const remonte = nature === 'PREMIERE_INSTANCE'
  const [origineId, suiteId] = remonte ? [lieId, d.id] : [d.id, lieId]
  const existe = await prisma.lienDossier.findFirst({ where: { OR: [{ origineId, suiteId }, { origineId: suiteId, suiteId: origineId }] }, select: { id: true } })
  if (existe) return
  await prisma.lienDossier.create({ data: { origineId, suiteId, nature: remonte ? (d.estCourAppel ? 'APPEL' : 'CONNEXE') : nature } })
    .catch((e: any) => { if (e?.code !== 'P2002') throw e }) // relié au même instant par une autre lecture
}

const cleLie = (l: DossierLie) => { const n = lireNumero(l.numeroDossier); return n ? `${n.anneeDossier}/${n.codeRole}/${n.numeroDossier}` : l.numeroDossier }

export interface LieDetecte extends DossierLie { nature: NatureDetectee; numero: string; suivable: boolean; dossierId: string | null }

/** Lignes « الملفات المرتبطة » d'un dossier, avec celles que le cabinet suit déjà. */
export async function liesDetectes(d: Pick<Dossier, 'id' | 'rawData'>, equipe: string[]): Promise<LieDetecte[]> {
  const brut = (d.rawData as { dossiersLies?: DossierLie[] } | null)?.dossiersLies
  const lignes = (Array.isArray(brut) ? brut : []).map((l) => {
    const n = lireNumero(l.numeroDossier ?? '')
    return { ...l, nature: natureDe({ type: l.type ?? '', tribunal: l.tribunal ?? '' }), numero: cleLie(l), juridiction: n && juridictionDe(n.codeRole, l.tribunal ?? '') }
  })
  if (!lignes.length) return []
  const suivis = await prisma.dossier.findMany({ where: { userId: { in: equipe }, estActif: true, id: { not: d.id }, numeroDossier: { in: lignes.map((l) => l.numero) } }, select: { id: true, numeroDossier: true, tribunal: true } })
  return lignes.map(({ juridiction, ...l }) => ({
    ...l, suivable: !!juridiction,
    dossierId: (juridiction && suivis.find((s) => s.numeroDossier === l.numero && s.tribunal === juridiction.tribunal)?.id) || null,
  }))
}

/** Relie le dossier à ceux du cabinet que sa fiche mahakim cite. Renvoie toutes les lignes citées. */
export async function relierAutomatiquement(d: Pick<Dossier, 'id' | 'rawData' | 'estCourAppel'>, equipe: string[]): Promise<LieDetecte[]> {
  const lies = await liesDetectes(d, equipe)
  for (const l of lies) if (l.dossierId) await relier(d, l.dossierId, l.nature)
  return lies
}

/** Création rapide d'un dossier lié : numéro seul, juridiction et client repris du dossier d'origine. */
export async function creerLie(d: Dossier, saisie: { numero: string; nature: NatureDetectee; tribunalTexte?: string; courAppel?: string; tribunalPrimaire?: string }, auteur: Auteur): Promise<Reponse> {
  const n = lireNumero(saisie.numero)
  if (!n) return { statut: 400, corps: { error: 'Numéro invalide' } }
  const j = saisie.courAppel ? { courAppel: saisie.courAppel, tribunalPrimaire: saisie.tribunalPrimaire }
    : (saisie.tribunalTexte ? juridictionDe(n.codeRole, saisie.tribunalTexte) : null) ?? (saisie.tribunalTexte ? null : juridictionProbable(d, saisie.nature, n.codeRole))
  if (!j) return { statut: 422, corps: { error: 'Tribunal à choisir', code: 'JURIDICTION' } }
  const r = await creerDossier(auteur, {
    ...n, courAppel: j.courAppel, tribunalPrimaire: j.tribunalPrimaire, saisieManuelle: true,
    titreAffaire: d.titreAffaire ?? undefined, clientId: d.clientId ?? undefined,
    // En appel, les rôles peuvent s'inverser : l'avocat le précise sur la fiche. Notification et exécution gardent le même.
    roleClient: saisie.nature === 'NOTIFICATION' || saisie.nature === 'EXECUTION' ? d.roleClient : 'INCONNU',
  })
  const id: string | undefined = r.statut < 300 ? r.corps.id : r.statut === 409 ? r.corps.dossierId : undefined
  if (!id) return r
  if (r.statut === 201 && d.partieAdverse) await prisma.dossier.update({ where: { id }, data: { partieAdverse: d.partieAdverse } })
  await relier(d, id, saisie.nature)
  return { statut: r.statut === 409 ? 200 : r.statut, corps: { id } }
}

type Fiche = Pick<DossierData, 'infosCarte' | 'parties' | 'expertises' | 'recours' | 'dossiersLies' | 'lus'>

/** Nouvelle lecture de la fiche. Un tableau revenu vide garde l'ancien : un onglet mal chargé n'efface rien. */
export function fusionnerFiche(avant: Partial<Fiche> | null, lu: Fiche): Fiche {
  const liste = <K extends 'parties' | 'expertises' | 'recours' | 'dossiersLies'>(k: K): Fiche[K] => (lu[k].length ? lu[k] : avant?.[k] ?? lu[k]) as Fiche[K]
  return {
    infosCarte: Object.keys(lu.infosCarte).length ? lu.infosCarte : avant?.infosCarte ?? {},
    parties: liste('parties'), expertises: liste('expertises'), recours: liste('recours'), dossiersLies: liste('dossiersLies'),
    lus: { recours: !!(avant?.lus?.recours || lu.lus?.recours), dossiersLies: !!(avant?.lus?.dossiersLies || lu.lus?.dossiersLies) },
  }
}

/**
 * Ce qui est apparu depuis la dernière lecture. Première vraie lecture d'un onglet : rien n'est « nouveau » (avant déc. 2026,
 * ces onglets étaient enregistrés vides sans avoir été ouverts : sans `lus`, d'anciens appels seraient annoncés d'un coup).
 */
export function nouveautes(avant: Partial<Fiche> | null, apres: Fiche): { recours: DossierRecours[]; lies: DossierLie[] } {
  const cleRecours = (r: DossierRecours) => `${r.type}|${r.dateDepot}|${r.numero}`
  const recours = new Set(avant?.recours?.map(cleRecours)), lies = new Set(avant?.dossiersLies?.map(cleLie))
  return {
    recours: avant?.lus?.recours ? apres.recours.filter((r) => !recours.has(cleRecours(r))) : [],
    lies: avant?.lus?.dossiersLies ? apres.dossiersLies.filter((l) => !lies.has(cleLie(l))) : [],
  }
}

const typeRecours = (t: string): TypeEvenement => (/نقض/.test(t) ? 'POURVOI_CASSATION' : /[إا]ستئناف/.test(t) ? 'APPEL_INTERJET' : 'AUTRE')
const NOM_NATURE: Record<NatureDetectee, string> = { APPEL: 'استئناف', CASSATION: 'نقض', NOTIFICATION: 'تبليغ', EXECUTION: 'تنفيذ', CONNEXE: 'مرتبط', PREMIERE_INSTANCE: 'ابتدائي' }

function jourMahakim(v: string): Date {
  const m = v?.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  const d = m ? new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])) : new Date()
  return Number.isNaN(d.getTime()) || d > new Date() ? new Date() : d
}

/**
 * Après chaque lecture de mahakim : enregistre la fiche (recours, dossiers liés…), signale ce qui est nouveau comme un acte
 * du dossier (donc par les alertes habituelles) et ajoute au suivi l'appel qui vient d'être enregistré.
 */
export async function majFiche(dossierId: string, lu: Fiche): Promise<void> {
  const d = await prisma.dossier.findUnique({ where: { id: dossierId }, include: { user: { select: { id: true, cabinetId: true } } } })
  if (!d) return
  const avant = d.rawData as Partial<Fiche> | null
  const fiche = fusionnerFiche(avant, lu)
  const neuf = nouveautes(avant, fiche)
  const equipe = d.user.cabinetId ? (await prisma.user.findMany({ where: { cabinetId: d.user.cabinetId }, select: { id: true } })).map((u) => u.id) : [d.userId]
  const auteur: Auteur = { userId: d.userId, cabinetId: d.user.cabinetId, equipe }

  const actes: Prisma.EvenementCreateManyInput[] = []
  const acte = (texteArabe: string, typeEvenement: TypeEvenement, date: string) =>
    actes.push({ dossierId, texteArabe, typeEvenement, datePublicationGreffe: jourMahakim(date), confiance: 1, estNouvel: true, estTraite: true, raw: { source: 'fiche' } })

  for (const l of neuf.lies) {
    const nature = natureDe(l), n = lireNumero(l.numeroDossier)
    if (nature === 'PREMIERE_INSTANCE') continue // l'instance d'origine n'est pas une nouvelle
    let suivi = false
    if (nature === 'APPEL' && n && !d.estCourAppel && juridictionDe(n.codeRole, l.tribunal) && !(await limiteAtteinte(auteur))) {
      const r = await creerLie(d, { numero: l.numeroDossier, nature, tribunalTexte: l.tribunal }, auteur)
      suivi = r.statut < 300
      if (!suivi) logger.warn(`Dossier d'appel détecté mais non ajouté (${r.statut})`)
    }
    acte(nature === 'APPEL'
      ? `فُتح ملف الاستئناف رقم ${cleLie(l)}${l.tribunal ? ` لدى ${l.tribunal}` : ''}. ${suivi ? 'أضفناه إلى ملفاتكم ونتابع أول جلسة.' : 'أضيفوه إلى ملفاتكم لمتابعة أول جلسة.'}`
      : `فُتح ملف ${NOM_NATURE[nature]} رقم ${cleLie(l)}${l.tribunal ? ` لدى ${l.tribunal}` : ''}.`,
    nature === 'APPEL' ? 'APPEL_INTERJET' : nature === 'CASSATION' ? 'POURVOI_CASSATION' : 'AUTRE', l.dateInscription)
  }
  for (const r of neuf.recours) {
    const type = typeRecours(r.type)
    // Même recours déjà annoncé, par la liste des actes ou par le dossier d'appel lui-même
    if (type !== 'AUTRE' && (actes.some((a) => a.typeEvenement === type) || await prisma.evenement.findFirst({ where: { dossierId, typeEvenement: type, datePublicationGreffe: { gte: new Date(jourMahakim(r.dateDepot).getTime() - 60 * 86_400_000) } }, select: { id: true } }))) continue
    acte(`وُضعت عريضة ${r.type}${r.partie ? ` من طرف ${r.partie}` : ''}${r.numero ? ` تحت رقم ${r.numero}` : ''}.`, type, r.dateDepot)
  }
  // La fiche en dernier : si une étape ci-dessus échoue, la prochaine lecture retrouve les mêmes nouveautés
  await prisma.$transaction([
    ...(actes.length ? [prisma.evenement.createMany({ data: actes })] : []),
    prisma.dossier.update({ where: { id: dossierId }, data: { rawData: fiche as unknown as Prisma.InputJsonValue } }),
  ])
  await relierAutomatiquement({ id: d.id, estCourAppel: d.estCourAppel, rawData: fiche as unknown as Prisma.JsonValue }, equipe)
}
