// Annuaire public des avocats : fiche choisie et écrite par l'avocat, visible sans compte (et sur Google).
// La profession interdit la publicité (loi 66-23) : contenu factuel, ni note, ni classement, ni témoignage, et rien n'est
// public sans l'accord de l'avocat et sa déclaration d'autorisation du bâtonnier.
import { randomBytes } from 'crypto'
import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../../utils/prisma'

/** Spécialités proposées à l'inscription et dans l'annuaire (codes stables ; libellés côté web). */
export const SPECIALITES = ['CIVIL', 'FAMILLE', 'COMMERCIAL', 'PENAL', 'SOCIAL', 'IMMOBILIER', 'ADMINISTRATIF', 'AFFAIRES'] as const
export const LANGUES = ['ar', 'fr', 'ber', 'en', 'es', 'de', 'nl', 'it'] as const
/** Code de ville (adresse de la page) : la liste et les noms sont dans apps/web/lib/annuaire.ts. */
export const champVille = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(40)

const texte = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || null)
export const FicheSchema = z.object({
  nomAr: texte(120), nomFr: texte(120), barreau: texte(120), ville: champVille,
  specialites: z.array(z.enum(SPECIALITES)).max(SPECIALITES.length), langues: z.array(z.enum(LANGUES)).max(LANGUES.length),
  anneeSerment: z.number().int().min(1950).max(2100).nullish().transform((v) => v ?? null),
  adresse: texte(200),
  telephone: texte(20).refine((v) => !v || /^\+?[\d\s]{9,16}$/.test(v), 'Téléphone invalide'),
  email: texte(160).refine((v) => !v || z.string().email().safeParse(v).success, 'E-mail invalide'),
  presentation: texte(600), photo: z.boolean(), publiee: z.boolean(), accordOrdre: z.boolean(),
}).refine((d) => d.nomAr || d.nomFr, { message: 'Nom requis', path: ['nomAr'] })
  .refine((d) => !d.publiee || d.accordOrdre, { message: 'Accord du bâtonnier requis', path: ['accordOrdre'] })
  .refine((d) => !d.anneeSerment || d.anneeSerment <= new Date().getFullYear(), { message: 'Année future', path: ['anneeSerment'] })
export type SaisieFiche = z.output<typeof FicheSchema>

/** Condition unique de visibilité : toute lecture publique passe par elle. */
export const VISIBLE = {
  publiee: true, masqueeAt: null, verifieeAt: { not: null }, accordOrdreAt: { not: null },
  user: { statut: 'ACTIF', suppressionDemandeeAt: null, role: { in: ['AVOCAT', 'ASSOCIE_GERANT'] } },
} satisfies Prisma.FicheAvocatWhereInput

const latin = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
/** Adresse publique : nom en lettres latines s'il existe, ville, et une fin au hasard (homonymes). */
export const adresseFiche = (nomFr: string | null, ville: string) => `${[latin(nomFr ?? '') || 'avocat', ville].join('-')}-${randomBytes(3).toString('hex')}`

const arabe = (t: string) => /\p{Script=Arabic}/u.test(t)
interface Demande { annuaire?: { ville?: string }; specialites?: string[]; essaiImmediat?: boolean }

const compte = (userId: string) => prisma.user.findUniqueOrThrow({
  where: { id: userId },
  select: { prenom: true, nom: true, barreau: true, telephone: true, demande: true, activeAt: true, abonnements: { where: { statut: 'ACTIF' }, take: 1, select: { id: true } } },
})

/** Fiche préremplie avec ce que le compte sait déjà (rien n'est enregistré ni publié). */
export async function proposerFiche(userId: string) {
  const u = await compte(userId), d = (u.demande ?? {}) as Demande, nom = `${u.prenom} ${u.nom}`.trim()
  return {
    nomAr: arabe(nom) ? nom : null, nomFr: arabe(nom) ? null : nom, barreau: u.barreau, ville: d.annuaire?.ville ?? '',
    specialites: (d.specialites ?? []).filter((s) => (SPECIALITES as readonly string[]).includes(s)), langues: ['ar', 'fr'],
    anneeSerment: null, adresse: null, telephone: null, email: null, presentation: null, photo: false, publiee: false,
    accordOrdreAt: null, verifieeAt: null, masqueeAt: null, slug: null,
  }
}

/**
 * Titulaire d'un compte que l'équipe a ouvert à la main après un appel : sa qualité d'avocat est déjà vérifiée. Compte
 * ouvert seul ou membre invité par un cabinet : l'administrateur vérifie la fiche avant qu'elle soit publique.
 */
const dejaVerifie = (u: Awaited<ReturnType<typeof compte>>) => !!u.activeAt && u.abonnements.length > 0 && !(u.demande as Demande | null)?.essaiImmediat

export async function enregistrerFiche(userId: string, { accordOrdre, ...d }: SaisieFiche) {
  const [u, avant] = await Promise.all([compte(userId), prisma.ficheAvocat.findUnique({ where: { userId } })])
  const data = {
    ...d,
    accordOrdreAt: accordOrdre ? avant?.accordOrdreAt ?? new Date() : null,
    // Nom changé : ce n'est plus la personne vérifiée
    verifieeAt: avant && avant.nomAr === d.nomAr && avant.nomFr === d.nomFr ? avant.verifieeAt ?? (dejaVerifie(u) ? new Date() : null) : !avant && dejaVerifie(u) ? new Date() : null,
  }
  return prisma.ficheAvocat.upsert({ where: { userId }, create: { ...data, userId, slug: adresseFiche(d.nomFr, d.ville) }, update: data })
}

/** À l'activation du compte : la fiche demandée à l'inscription est publiée avec les informations de la demande. */
export async function creerFicheDepuisDemande(userId: string): Promise<boolean> {
  const p = await proposerFiche(userId)
  if (!p.ville || await prisma.ficheAvocat.findUnique({ where: { userId }, select: { id: true } })) return false
  const parse = FicheSchema.safeParse({ ...p, publiee: true, accordOrdre: true })
  if (!parse.success) return false
  await enregistrerFiche(userId, parse.data)
  return true
}
