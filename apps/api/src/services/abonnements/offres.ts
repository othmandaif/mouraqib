import { joursCalendaires } from '../../utils/dateMaroc'
import type { Abonnement, PlanAbonnement } from '@prisma/client'

export interface Offre {
  nomAr: string
  nomFr: string
  prix: number | null // DH par mois ; null = sur devis
  maxDossiers: number // valeur par défaut à la création ; l'administrateur peut fixer une limite par compte
  utilisateurs: number
  stockageMo: number
  /** Demandes à l'assistant par mois, pour tout l'espace (cabinet ou avocat seul). 0 = pas d'IA. */
  ia: number
  /** Modèle le plus puissant, avec raisonnement (services/ai/deepseek.ts). */
  iaPremium: boolean
  /** Scans relus par le grand modèle (services/pieces/ocr.ts) ; sinon lecture simple. */
  ocrAvance: boolean
  /** Clients différents que l'on peut facturer. */
  clientsFactures: number
}

/** Offres vendues par le commercial (pas de paiement en ligne). -1 = illimité. Prix : à garder égaux à apps/web/lib/prix.ts. */
export const OFFRES: Record<PlanAbonnement, Offre> = {
  GRATUIT: { nomAr: 'مجاني', nomFr: 'Gratuit', prix: 0, maxDossiers: 5, utilisateurs: 1, stockageMo: 200, ia: 0, iaPremium: false, ocrAvance: false, clientsFactures: 5 },
  SOLO: { nomAr: 'أساسي', nomFr: 'Essentiel', prix: 149, maxDossiers: 100, utilisateurs: 2, stockageMo: 10_000, ia: 100, iaPremium: false, ocrAvance: true, clientsFactures: -1 },
  CABINET: { nomAr: 'مكتب', nomFr: 'Cabinet', prix: 349, maxDossiers: -1, utilisateurs: 10, stockageMo: 50_000, ia: 1000, iaPremium: false, ocrAvance: true, clientsFactures: -1 },
  PREMIUM: { nomAr: 'بريميوم', nomFr: 'Premium', prix: 849, maxDossiers: -1, utilisateurs: 20, stockageMo: 200_000, ia: -1, iaPremium: true, ocrAvance: true, clientsFactures: -1 },
  SUR_MESURE: { nomAr: 'عرض مخصص', nomFr: 'Sur mesure', prix: null, maxDossiers: -1, utilisateurs: -1, stockageMo: -1, ia: -1, iaPremium: true, ocrAvance: true, clientsFactures: -1 },
  // Ancienne offre, gardée pour les comptes existants
  PRO: { nomAr: 'احترافي', nomFr: 'Pro', prix: 390, maxDossiers: -1, utilisateurs: 2, stockageMo: 50_000, ia: 1000, iaPremium: false, ocrAvance: true, clientsFactures: -1 },
}
/** Offres proposées par le commercial, dans l'ordre. */
export const PLANS_VENDUS = ['GRATUIT', 'SOLO', 'CABINET', 'PREMIUM', 'SUR_MESURE'] as const satisfies readonly PlanAbonnement[]
/** Offres prévues pour plusieurs avocats : le cabinet est créé dès l'ouverture du compte. */
export const estOffreCabinet = (plan: PlanAbonnement) => plan === 'CABINET' || plan === 'PREMIUM' || plan === 'SUR_MESURE'
/** Dans l'offre à 149 DH, la deuxième place est celle d'une secrétaire. */
export const secretaireSeulement = (plan: PlanAbonnement) => plan === 'SOLO' || plan === 'PRO'

/** Membres fondateurs (programme fermé en déc. 2026) : leur prix reste bloqué même si les prix publics montent. */
const PRIX_FONDATEUR: Partial<Record<PlanAbonnement, number>> = { SOLO: 149, CABINET: 349 }
const IA_FONDATEUR = 1000 // l'assistant n'avait pas de quota quand ils se sont engagés

export const prixDe = (a: Pick<Abonnement, 'plan' | 'prixMensuel' | 'estFondateur'>): number | null =>
  a.prixMensuel ?? (a.estFondateur ? PRIX_FONDATEUR[a.plan] : undefined) ?? OFFRES[a.plan].prix

export const GRACE_JOURS = 15 // offre jamais payée, ou mois offert à un compte gratuit : tout continue 15 jours, puis limites de l'offre gratuite

/**
 * GRATUIT : offre gratuite, sans fin. ESSAI : période offerte par le commercial ou par le parrainage.
 * ATTENTE_PAIEMENT : offre payante ouverte, premier paiement pas encore reçu.
 * GRACE puis EXPIRE : offre ouverte sans essai et jamais payée, ou mois de parrainage d'un compte gratuit terminé ; après 15 jours, limites de l'offre gratuite.
 * BLOQUE : essai ou abonnement payé terminé. Le compte n'ouvre plus rien (requireAuth) jusqu'à ce qu'un admin le débloque.
 */
export type EtatAbonnement = 'GRATUIT' | 'ESSAI' | 'PAYE' | 'ATTENTE_PAIEMENT' | 'A_RENOUVELER' | 'GRACE' | 'EXPIRE' | 'BLOQUE'
type Couverture = Pick<Abonnement, 'plan' | 'essaiJusquAu' | 'payeJusquAu' | 'dateFin'> & Partial<Pick<Abonnement, 'retourGratuit'>>

/** Fin d'une période offerte qui commence maintenant. */
export const finOfferte = (jours: number, maintenant = new Date()) => new Date(maintenant.getTime() + jours * 86_400_000)

/** Fin de la couverture = la plus tardive entre la période offerte et la période payée. */
export function finCouverture(a: Omit<Couverture, 'plan'>): Date | null {
  const dates = [a.essaiJusquAu, a.payeJusquAu].filter(Boolean) as Date[]
  if (!dates.length) return a.dateFin ?? null
  return new Date(Math.max(...dates.map((d) => d.getTime())))
}

/**
 * Ce compte sera (ou est) bloqué à la fin de sa couverture : abonnement payé, ou essai. Jamais : offre gratuite, offre
 * ouverte sans essai qui attend son premier paiement, mois de parrainage offert à un compte gratuit (il y revient).
 */
export const bloqueALaFin = (a: Couverture): boolean => a.plan !== 'GRATUIT' && (!!a.payeJusquAu || (!!a.essaiJusquAu && !a.retourGratuit))

/**
 * Essai ou abonnement payé terminé : bloqué dès le lendemain du dernier jour (heure du Maroc).
 * Des jours accordés par l'admin (essaiJusquAu) repoussent la fin, donc débloquent.
 */
export function estBloque(a: Couverture | null, maintenant = new Date()): boolean {
  if (!a || !bloqueALaFin(a)) return false
  return joursCalendaires(finCouverture(a)!, maintenant) < 0
}

export function etatAbonnement(a: Couverture, maintenant = new Date()): { etat: EtatAbonnement; fin: Date | null; joursRestants: number | null } {
  if (a.plan === 'GRATUIT') return { etat: 'GRATUIT', fin: null, joursRestants: null }
  const fin = finCouverture(a)
  if (!fin) return { etat: 'PAYE', fin: null, joursRestants: null }
  const joursRestants = Math.ceil((fin.getTime() - maintenant.getTime()) / 86_400_000)
  const paye = !!a.payeJusquAu && a.payeJusquAu >= maintenant
  let etat: EtatAbonnement
  if (estBloque(a, maintenant)) etat = 'BLOQUE'
  else if (joursRestants < -GRACE_JOURS) etat = 'EXPIRE'
  else if (!a.essaiJusquAu && !a.payeJusquAu && joursRestants <= 0) etat = 'ATTENTE_PAIEMENT'
  else if (joursRestants < 0) etat = 'GRACE'
  else if (joursRestants <= 7) etat = 'A_RENOUVELER'
  else etat = paye ? 'PAYE' : 'ESSAI'
  return { etat, fin, joursRestants }
}

export interface Droits extends Omit<Offre, 'prix'> { plan: PlanAbonnement }

/**
 * Ce que le compte peut faire aujourd'hui. Sans abonnement, expiré ou bloqué : limites de l'offre gratuite (un compte bloqué
 * est en plus refusé par requireAuth ; ici, cela arrête l'assistant et les rapports automatiques).
 * Rien n'est supprimé. Offre gratuite ou expirée : les dossiers déjà suivis restent surveillés et alertés. Compte bloqué : tout s'arrête (suivi.ts).
 */
export function droitsDe(a: (Couverture & Pick<Abonnement, 'maxDossiers' | 'estFondateur'>) | null, maintenant = new Date()): Droits {
  const gratuit = { plan: 'GRATUIT' as const, ...OFFRES.GRATUIT }
  if (!a || ['EXPIRE', 'BLOQUE'].includes(etatAbonnement(a, maintenant).etat)) return gratuit
  const o = OFFRES[a.plan]
  return { plan: a.plan, ...o, maxDossiers: a.maxDossiers, ia: a.estFondateur && o.ia >= 0 && a.plan !== 'GRATUIT' ? Math.max(o.ia, IA_FONDATEUR) : o.ia }
}

/** Champs d'un abonnement qui s'ouvre : `jours` offerts (0 = en attente du premier paiement). */
export function ouverture(plan: PlanAbonnement, jours = 0, maxDossiers?: number, maintenant = new Date()) {
  const essaiJusquAu = plan !== 'GRATUIT' && jours > 0 ? finOfferte(jours, maintenant) : null
  return { plan, statut: 'ACTIF' as const, maxDossiers: maxDossiers ?? OFFRES[plan].maxDossiers, essaiJusquAu, dateFin: plan === 'GRATUIT' ? null : essaiJusquAu ?? maintenant }
}

/** Ajoute `mois` mois à la couverture payée, à partir d'aujourd'hui ou de la fin actuelle si elle est plus tard. */
export function prolonger(payeJusquAu: Date | null, mois: number, maintenant = new Date()): Date {
  const base = payeJusquAu && payeJusquAu > maintenant ? new Date(payeJusquAu) : new Date(maintenant)
  // setMonth seul déborde : 31 janvier + 1 mois donnait le 3 mars. On s'arrête au dernier jour du mois.
  const jour = base.getUTCDate()
  base.setUTCDate(1)
  base.setUTCMonth(base.getUTCMonth() + mois)
  const dernier = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate()
  base.setUTCDate(Math.min(jour, dernier))
  return base
}
