import { z } from 'zod'
import { fuseauMaroc } from '../../utils/dateMaroc'

// Préférences d'alertes (Paramètres › التنبيهات). Stockées dans User.preferences (JSON).
// M-07 : l'e-mail est un canal à part entière (actif par défaut sur ce qui ouvre ou ferme un délai)
const Canaux = z.object({ whatsapp: z.boolean(), app: z.boolean(), email: z.boolean() })
const Heure = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)

const RAPPORT_DEFAUT = { frequence: 'SEMAINE' as const, heure: '18:00', jour: 5, email: true, whatsapp: false, mensuel: true }

export const PreferencesSchema = z.object({
  matrice: z.object({
    delai48h: Canaux,     // toujours actif (verrouillé côté UI et ici)
    nouveauDelai: Canaux,
    jugement: Canaux,
    audience: Canaux,
    surveiller: Canaux,   // délais de l'adversaire
  }),
  digestActif: z.boolean(),
  digestHeure: Heure,
  calmeDebut: Heure,
  calmeFin: Heure,
  rappels: z.array(z.number().int().min(0).max(30)).max(6),
  // Rapport de l'assistant : fin de journée (jours ouvrables) ou fin de semaine ; toujours visible dans l'application
  rapport: z.object({
    frequence: z.enum(['JAMAIS', 'JOUR', 'SEMAINE']),
    heure: Heure,
    jour: z.number().int().min(0).max(6), // 0 = dimanche (fréquence SEMAINE)
    email: z.boolean(),
    whatsapp: z.boolean(),
    mensuel: z.boolean().optional(), // bilan du mois, le 1er ; absent : oui, sauf si l'avocat ne veut aucun rapport
  }).default(RAPPORT_DEFAUT), // absent : onglet ouvert avant l'arrivée du rapport
})
export type Preferences = z.infer<typeof PreferencesSchema>
export type CleEvenement = keyof Preferences['matrice']

export const PREFERENCES_DEFAUT: Preferences = {
  matrice: {
    delai48h: { whatsapp: true, app: true, email: true },
    nouveauDelai: { whatsapp: true, app: true, email: true },
    jugement: { whatsapp: true, app: true, email: true },
    audience: { whatsapp: true, app: true, email: false },
    surveiller: { whatsapp: false, app: true, email: false },
  },
  digestActif: true,
  digestHeure: '07:00',
  calmeDebut: '21:00',
  calmeFin: '07:00',
  rappels: [7, 3, 1, 0],
  rapport: RAPPORT_DEFAUT,
}

/** Fusionne ce qui est stocké avec les valeurs par défaut (champs manquants ou invalides → défaut). */
export function lirePreferences(brut: unknown): Preferences {
  const b = (brut && typeof brut === 'object' ? brut : {}) as Partial<Preferences>
  const fusion = {
    ...PREFERENCES_DEFAUT,
    ...b,
    // Ligne par ligne : les préférences enregistrées avant l'arrivée de l'e-mail gardent leurs choix
    matrice: Object.fromEntries(Object.entries(PREFERENCES_DEFAUT.matrice).map(([k, v]) => [k, { ...v, ...((b.matrice as Record<string, object> | undefined)?.[k] ?? {}) }])) as Preferences['matrice'],
    rapport: { ...PREFERENCES_DEFAUT.rapport, ...(b.rapport ? { mensuel: b.rapport.frequence !== 'JAMAIS', ...b.rapport } : {}) },
  }
  // Rappel « عليكم » à 48 h, la veille et le jour même : jamais désactivable, sur tous les canaux (M-07)
  fusion.matrice.delai48h = { whatsapp: true, app: true, email: true }
  const p = PreferencesSchema.safeParse(fusion)
  return p.success ? p.data : PREFERENCES_DEFAUT
}

/** Heure courante au Maroc, « HH:MM ». */
export function heureMaroc(d = new Date()): string {
  return new Intl.DateTimeFormat('fr-FR', { timeZone: fuseauMaroc(d), hour: '2-digit', minute: '2-digit', hour12: false }).format(d)
}

/** Vrai si l'heure est dans la plage calme (gère la plage qui passe minuit, ex. 21:00 → 07:00). */
export function enHeuresCalmes(p: Preferences, d = new Date()): boolean {
  const h = heureMaroc(d)
  return p.calmeDebut <= p.calmeFin ? h >= p.calmeDebut && h < p.calmeFin : h >= p.calmeDebut || h < p.calmeFin
}

/**
 * Les nouvelles attendent-elles encore ? Pendant les heures calmes, et le matin jusqu'à l'heure choisie pour le
 * résumé : ce qui est arrivé la nuit part alors en un seul message.
 */
export function nouvellesRetenues(p: Preferences, d = new Date()): boolean {
  return enHeuresCalmes(p, d) || (p.digestActif && heureMaroc(d) < p.digestHeure)
}

/** Fin d'un numéro de dossier pour WhatsApp : « …/1801/77 » (jamais le nom des parties). */
export function numeroCourt(numero: string): string {
  const parts = numero.split('/')
  return parts.length >= 3 ? `…/${parts.slice(-2).join('/')}` : numero
}
