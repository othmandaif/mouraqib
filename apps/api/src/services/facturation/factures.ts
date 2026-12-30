// Règles de la facturation (CGI art. 145), partagées par les routes et par l'assistant : numéro attribué à l'émission,
// série annuelle continue et chronologique ; une facture émise ne se modifie ni ne se supprime, on l'annule par un avoir.
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { finDeJourMaroc, jourMaroc } from '../../utils/dateMaroc'
import { TAUX_TVA, calculerTotaux, etatPaiement, formaterNumero, lignesAvoir, resteAPayer, type LigneFacture } from './calculs'
import { abonnementDe } from '../abonnements/rappelsAbonnement'
import { droitsDe } from '../abonnements/offres'
import { enLangue, localiser, type Langue } from './langue'

/** Qui agit : mêmes champs que la requête authentifiée. */
export interface Acteur { userId?: string; equipe?: string[]; cabinetId?: string | null; droitsRetires?: string[] }

/** Refus métier : `code` lisible par l'interface, `message` pour les journaux et l'API. */
export class ErreurMetier extends Error {
  constructor(public status: number, public code: string, message?: string) { super(message ?? code) }
}

export const espaceDe = (a: Acteur) => a.cabinetId ?? a.userId!
export const anneeMaroc = (d: Date) => Number(jourMaroc(d).slice(0, 4))
const vide = (v: unknown) => (typeof v === 'string' && !v.trim() ? null : v)
export const texte = (max: number) => z.preprocess(vide, z.string().trim().max(max).nullable().optional())

const LigneSchema = z.object({
  designation: z.string().trim().min(1).max(500),
  quantite: z.number().positive().max(100_000),
  prixUnitaireCentimes: z.number().int().min(0).max(1_000_000_000),
})
export const FactureSchema = z.object({
  type: z.enum(['FACTURE', 'NOTE_HONORAIRES']),
  clientId: z.string().min(1).max(40),
  dossierId: z.string().max(40).nullable().optional(),
  lignes: z.array(LigneSchema).min(1).max(50),
  // Absente : langue du client, sinon celle de l'avocat
  langue: z.enum(['ar', 'fr']).optional(),
  // Absent : taux réglé une fois dans le profil du cabinet (sinon 0)
  tauxTva: z.number().refine((t) => (TAUX_TVA as readonly number[]).includes(t), 'Taux de TVA non prévu').optional(),
  remiseCentimes: z.number().int().min(0).max(1_000_000_000).optional(),
  provisionCentimes: z.number().int().min(0).max(1_000_000_000).optional(),
  dateEcheance: z.string().datetime({ offset: true }).nullable().optional(),
  modePaiement: texte(120),
  notes: texte(2000),
})
export type SaisieFacture = z.infer<typeof FactureSchema>

export const INCLURE = {
  client: { select: { id: true, nom: true, type: true, telephone: true, email: true, langue: true } },
  dossier: { select: { id: true, numeroDossier: true } },
  reglements: { select: { id: true, montantCentimes: true, date: true, mode: true, reference: true }, orderBy: { date: 'asc' } },
  avoir: { select: { id: true, numero: true } },
  factureOrigine: { select: { id: true, numero: true } },
  relances: { select: { id: true, niveau: true, canal: true, automatique: true, statut: true, erreur: true, etape: true, essais: true, cle: true, createdAt: true, updatedAt: true }, orderBy: { createdAt: 'desc' }, take: 20 },
} satisfies Prisma.FactureInclude
export type FactureComplete = Prisma.FactureGetPayload<{ include: typeof INCLURE }>

export const SANS_ECHEANCE_JOURS = 30 // facture sans date d'échéance : due 30 jours après son émission
export const dateDue = (f: { dateEcheance: Date | null; dateEmission: Date | null }) =>
  f.dateEcheance ?? new Date((f.dateEmission ?? new Date()).getTime() + SANS_ECHEANCE_JOURS * 86_400_000)

/**
 * Ce que le client doit encore. La provision déduite sur la facture n'est pas toujours rattachée comme règlement :
 * on ne la réclame jamais deux fois.
 */
export function resteDu(f: { totalTtcCentimes: number; provisionCentimes: number; dateEmission: Date | null; reglements: { montantCentimes: number; date: Date }[] }): number {
  const somme = (l: { montantCentimes: number }[]) => l.reduce((s, r) => s + r.montantCentimes, 0)
  const emise = f.dateEmission ?? new Date()
  const avant = somme(f.reglements.filter((r) => r.date <= emise)), apres = somme(f.reglements.filter((r) => r.date > emise))
  return f.totalTtcCentimes - Math.max(f.provisionCentimes, avant) - apres
}

export function presenter(f: FactureComplete) {
  const regle = f.reglements.reduce((s, r) => s + r.montantCentimes, 0)
  const due = f.statut === 'EMISE' && f.type !== 'AVOIR' ? dateDue(f) : null
  const resteDuCentimes = Math.max(0, resteDu(f))
  return {
    ...f, regleCentimes: regle, resteAPayerCentimes: resteAPayer(f.totalTtcCentimes, f.provisionCentimes), resteCentimes: f.totalTtcCentimes - regle, resteDuCentimes,
    etatPaiement: f.statut === 'BROUILLON' ? null : etatPaiement(f.totalTtcCentimes, regle),
    enRetard: !!due && resteDuCentimes > 0 && due < new Date() && jourMaroc(due) !== jourMaroc(new Date()),
  }
}

/** Facture visible par l'équipe. */
export async function lireFacture(a: Acteur, id: string): Promise<FactureComplete> {
  const f = await prisma.facture.findFirst({ where: { id, userId: { in: a.equipe! } }, include: INCLURE })
  if (!f) throw new ErreurMetier(404, 'Facture non trouvée')
  return f
}

/** Client et dossier doivent appartenir à l'équipe ; le dossier doit être celui du client s'il en a un. */
export async function verifierLiens(a: Acteur, clientId: string, dossierId?: string | null): Promise<{ langue: string | null }> {
  const client = await prisma.client.findFirst({ where: { id: clientId, userId: { in: a.equipe! } }, select: { langue: true } })
  if (!client) throw new ErreurMetier(404, 'Client non trouvé')
  if (dossierId) {
    const d = await prisma.dossier.findFirst({ where: { id: dossierId, userId: { in: a.equipe! } }, select: { clientId: true } })
    if (!d) throw new ErreurMetier(404, 'Dossier non trouvé')
    if (d.clientId && d.clientId !== clientId) throw new ErreurMetier(404, 'Ce dossier appartient à un autre client')
  }
  return client
}

/** Offre gratuite : 5 clients facturés au plus. Un client déjà facturé reste facturable sans limite. */
async function verifierLimiteClients(a: Acteur, clientId: string): Promise<void> {
  const max = droitsDe(await abonnementDe(a.userId!)).clientsFactures
  if (max < 0) return
  const dejaFactures = await prisma.facture.findMany({ where: { espace: espaceDe(a) }, distinct: ['clientId'], select: { clientId: true }, take: max + 1 })
  if (dejaFactures.length < max || dejaFactures.some((f) => f.clientId === clientId)) return
  if (await prisma.facture.findFirst({ where: { espace: espaceDe(a), clientId }, select: { id: true } })) return
  throw new ErreurMetier(403, 'LIMITE_CLIENTS', `Votre offre permet de facturer ${max} clients.`)
}

export async function langueFacture(a: Acteur, client: { langue: string | null }, voulue?: string): Promise<Langue> {
  if (voulue || client.langue) return enLangue(voulue ?? client.langue)
  return enLangue((await prisma.user.findUnique({ where: { id: a.userId! }, select: { langue: true } }))?.langue)
}

export async function creerFacture(a: Acteur, d: SaisieFacture): Promise<FactureComplete> {
  const client = await verifierLiens(a, d.clientId, d.dossierId)
  await verifierLimiteClients(a, d.clientId)
  const [langue, profil] = await Promise.all([langueFacture(a, client, d.langue), d.tauxTva === undefined ? prisma.profilFacturation.findUnique({ where: { espace: espaceDe(a) }, select: { tauxTvaDefaut: true } }) : null])
  const tauxTva = d.tauxTva ?? profil?.tauxTvaDefaut ?? 0
  return prisma.facture.create({
    data: {
      ...d, langue, tauxTva, dossierId: d.dossierId ?? null, dateEcheance: d.dateEcheance ? new Date(d.dateEcheance) : null,
      lignes: d.lignes as unknown as Prisma.InputJsonValue, ...calculerTotaux(d.lignes, tauxTva, d.remiseCentimes ?? 0),
      espace: espaceDe(a), userId: a.userId!, cabinetId: a.cabinetId ?? null,
    },
    include: INCLURE,
  })
}

export async function modifierFacture(a: Acteur, id: string, d: Partial<SaisieFacture>): Promise<FactureComplete> {
  const f = await lireFacture(a, id)
  if (f.statut !== 'BROUILLON') throw new ErreurMetier(409, 'Facture émise : non modifiable (annulez-la par un avoir)')
  const clientId = d.clientId ?? f.clientId
  const dossierId = d.dossierId === undefined ? f.dossierId : d.dossierId
  await verifierLiens(a, clientId, dossierId)
  if (clientId !== f.clientId) await verifierLimiteClients(a, clientId)
  const lignes = (d.lignes ?? f.lignes) as unknown as LigneFacture[]
  return prisma.facture.update({
    where: { id: f.id },
    data: {
      ...d, clientId, dossierId,
      ...(d.dateEcheance !== undefined ? { dateEcheance: d.dateEcheance ? new Date(d.dateEcheance) : null } : {}),
      lignes: lignes as unknown as Prisma.InputJsonValue, ...calculerTotaux(lignes, d.tauxTva ?? f.tauxTva, d.remiseCentimes ?? f.remiseCentimes),
    },
    include: INCLURE,
  })
}

/** Attribue le numéro suivant de la série (verrou de ligne : deux émissions simultanées ne prennent pas le même). */
async function prochainNumero(tx: Prisma.TransactionClient, espace: string, annee: number): Promise<string> {
  const [{ dernier }] = await tx.$queryRaw<{ dernier: number }[]>`
    INSERT INTO "SequenceFacture" ("espace", "annee", "dernier") VALUES (${espace}, ${annee}, 1)
    ON CONFLICT ("espace", "annee") DO UPDATE SET "dernier" = "SequenceFacture"."dernier" + 1
    RETURNING "dernier"`
  return formaterNumero(annee, dernier)
}

/** En-tête et client tels qu'ils figurent sur le document, dans la langue de la facture. */
export async function partiesFacture(f: FactureComplete, profil: object | null): Promise<{ emetteur: Record<string, unknown>; destinataire: Record<string, unknown> }> {
  if (f.statut !== 'BROUILLON') return { emetteur: (f.emetteur ?? {}) as Record<string, unknown>, destinataire: (f.destinataire ?? { nom: f.client.nom }) as Record<string, unknown> }
  const langue = enLangue(f.langue)
  const client = await prisma.client.findUniqueOrThrow({ where: { id: f.clientId } })
  const p = (profil ?? {}) as Record<string, unknown>
  const { id: _i, espace: _e, updatedAt: _u, traductions: tp, tauxTvaDefaut: _t, existe: _x, ...emetteur } = p
  return {
    emetteur: localiser(emetteur, tp, langue),
    destinataire: localiser({ type: client.type, nom: client.nom, cin: client.cin, ice: client.ice, rc: client.rc, identifiantFiscal: client.identifiantFiscal, adresse: client.adresse, ville: client.ville, representant: client.representant }, client.traductions, langue),
  }
}

export async function emettreFacture(a: Acteur, id: string, date?: string): Promise<FactureComplete> {
  const f = await lireFacture(a, id)
  if (f.statut !== 'BROUILLON') throw new ErreurMetier(409, 'Facture déjà émise')
  const espace = espaceDe(a)
  const profil = await prisma.profilFacturation.findUnique({ where: { espace } })
  if (!profil?.ice || !profil.identifiantFiscal) throw new ErreurMetier(422, 'PROFIL_INCOMPLET', 'Complétez ICE et identifiant fiscal du cabinet avant d’émettre.')
  const { emetteur, destinataire } = await partiesFacture(f, profil)
  if (destinataire.type === 'SOCIETE' && !/^\d{15}$/.test(String(destinataire.ice ?? ''))) throw new ErreurMetier(422, 'ICE_CLIENT', 'ICE du client (société, 15 chiffres) obligatoire sur la facture.')
  if (f.provisionCentimes > f.totalTtcCentimes) throw new ErreurMetier(422, 'PROVISION', 'La provision déduite dépasse le total.')
  if (f.totalTtcCentimes <= 0) throw new ErreurMetier(422, 'MONTANT_NUL', 'Montant nul.')
  const dateEmission = date ? new Date(date) : new Date()
  if (dateEmission > finDeJourMaroc(new Date())) throw new ErreurMetier(422, 'DATE_FUTURE', 'Date d’émission dans le futur.')
  const annee = anneeMaroc(dateEmission)

  return prisma.$transaction(async (tx) => {
    // Double clic ou deux membres du cabinet : une seule émission (sinon un numéro serait perdu)
    const verrou = await tx.facture.updateMany({ where: { id: f.id, statut: 'BROUILLON' }, data: { statut: 'EMISE' } })
    if (!verrou.count) throw new ErreurMetier(409, 'Facture déjà émise')
    // Ordre chronologique de la série : pas de date antérieure à la dernière facture émise de l'année
    const derniere = await tx.facture.findFirst({ where: { espace, id: { not: f.id }, statut: { not: 'BROUILLON' }, numero: { startsWith: `${annee}-` } }, orderBy: { dateEmission: 'desc' }, select: { dateEmission: true } })
    if (derniere?.dateEmission && jourMaroc(dateEmission) < jourMaroc(derniere.dateEmission)) throw new ErreurMetier(422, 'DATE_ANTERIEURE', 'Date antérieure à la dernière facture émise : la série doit rester chronologique.')
    const numero = await prochainNumero(tx, espace, annee)
    return tx.facture.update({
      where: { id: f.id },
      data: { numero, dateEmission, emiseAt: new Date(), emetteur: emetteur as Prisma.InputJsonValue, destinataire: destinataire as Prisma.InputJsonValue },
      include: INCLURE,
    })
  })
}

/** Annulation : avoir émis dans la même série, qui compense la facture. */
export async function annulerFacture(a: Acteur, id: string, motif: string): Promise<FactureComplete> {
  const f = await lireFacture(a, id)
  if (f.statut !== 'EMISE' || f.type === 'AVOIR') throw new ErreurMetier(409, 'Seule une facture émise peut être annulée')
  const espace = espaceDe(a), maintenant = new Date()
  const avoir = await prisma.$transaction(async (tx) => {
    // Deux annulations simultanées : une seule passe la mise à jour conditionnelle
    const verrou = await tx.facture.updateMany({ where: { id: f.id, statut: 'EMISE' }, data: { statut: 'ANNULEE', annuleeAt: maintenant } })
    if (!verrou.count) return null
    const numero = await prochainNumero(tx, espace, anneeMaroc(maintenant))
    const lignes = lignesAvoir(f.lignes as unknown as LigneFacture[])
    return tx.facture.create({
      data: {
        espace, userId: a.userId!, cabinetId: a.cabinetId ?? null, type: 'AVOIR', statut: 'EMISE', numero, langue: f.langue,
        clientId: f.clientId, dossierId: f.dossierId, factureOrigineId: f.id, dateEmission: maintenant, emiseAt: maintenant,
        lignes: lignes as unknown as Prisma.InputJsonValue, tauxTva: f.tauxTva, remiseCentimes: -f.remiseCentimes, ...calculerTotaux(lignes, f.tauxTva, -f.remiseCentimes),
        emetteur: f.emetteur ?? Prisma.JsonNull, destinataire: f.destinataire ?? Prisma.JsonNull, notes: motif || null, // le n° annulé est déjà écrit sous le titre
      },
      include: INCLURE,
    })
  })
  if (!avoir) throw new ErreurMetier(409, 'Facture déjà annulée')
  return avoir
}

// ─── Encaissements ───────────────────────────────────────────────────────────
export const ReglementSchema = z.object({
  clientId: z.string().min(1).max(40),
  dossierId: z.string().max(40).nullable().optional(),
  factureId: z.string().max(40).nullable().optional(),
  montantCentimes: z.number().int().positive().max(1_000_000_000),
  date: z.string().datetime({ offset: true }),
  mode: z.enum(['ESPECES', 'CHEQUE', 'VIREMENT', 'EFFET', 'AUTRE']),
  reference: texte(80),
  note: texte(500),
})

/** La facture imputée doit être émise, du même client. Le dossier se déduit de la facture. */
export async function verifierImputation(a: Acteur, clientId: string, factureId: string): Promise<string | null> {
  const f = await prisma.facture.findFirst({ where: { id: factureId, userId: { in: a.equipe! } }, select: { clientId: true, statut: true, type: true, dossierId: true } })
  if (!f) throw new ErreurMetier(422, 'Facture non trouvée')
  if (f.clientId !== clientId) throw new ErreurMetier(422, 'Facture d’un autre client')
  if (f.statut !== 'EMISE' || f.type === 'AVOIR') throw new ErreurMetier(422, 'Imputation possible seulement sur une facture émise')
  return f.dossierId
}

export async function enregistrerReglement(a: Acteur, d: z.infer<typeof ReglementSchema>) {
  await verifierLiens(a, d.clientId, d.dossierId)
  const dossierFacture = d.factureId ? await verifierImputation(a, d.clientId, d.factureId) : null
  return prisma.reglement.create({ data: { ...d, dossierId: d.dossierId ?? dossierFacture, factureId: d.factureId ?? null, date: new Date(d.date), userId: a.userId!, cabinetId: a.cabinetId ?? null } })
}
