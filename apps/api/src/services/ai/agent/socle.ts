import { z } from 'zod'
import { normaliserArabe } from '../../../utils/texteArabe'
import type { Droit } from '../../../middleware/auth'
import type { Acteur } from '../../facturation/factures'
import type { Langue } from '../../facturation/langue'

/* Types et petites briques communes aux outils de l'assistant-agent. */

/** `dossierOuvert` : la conversation porte sur ce dossier. */
export interface Contexte extends Acteur { userId: string; equipe: string[]; langue: Langue; premium?: boolean; dossierOuvert?: string }
export interface Apercu { titre: string; lignes: [string, string][]; note?: string }
export interface Resultat { message: string; lien?: string; ouvrir?: string }

export interface Lecture { nom: string; droit?: Droit; description: string; parametres: object; lire: (c: Contexte, p: Record<string, unknown>) => Promise<unknown> }
export interface Ecriture<S extends z.ZodTypeAny = z.ZodTypeAny> {
  nom: string; droits?: Droit[]; description: string; parametres: object; schema: S
  preparer: (c: Contexte, p: z.output<S>) => Promise<{ apercu: Apercu; params?: z.output<S> }>
  executer: (c: Contexte, p: z.output<S>) => Promise<Resultat>
}
export const ecriture = <S extends z.ZodTypeAny>(e: Ecriture<S>) => e as unknown as Ecriture

export const L = (c: { langue: Langue }, ar: string, fr: string) => (c.langue === 'fr' ? fr : ar)
export const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => !Number.isNaN(Date.parse(v)) && new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v, 'Date invalide')
export const heure = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
export const jj = (v: string) => v.split('-').reverse().join('/')
export const midi = (v: string) => new Date(`${v}T12:00:00Z`)
export const centimes = (dh: number) => Math.round(dh * 100)
export const s = (description: string, extra: object = {}) => ({ type: 'string', description, ...extra })
export const objet = (properties: object, required: string[] = []) => ({ type: 'object', properties, required, additionalProperties: false })
export const JOURS: [string, string][] = [['الأحد', 'dimanche'], ['الإثنين', 'lundi'], ['الثلاثاء', 'mardi'], ['الأربعاء', 'mercredi'], ['الخميس', 'jeudi'], ['الجمعة', 'vendredi'], ['السبت', 'samedi']]

export const joursAr = (n: number) => (n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : ` ${n} ${n >= 3 && n <= 10 ? 'أيام' : 'يوماً'}`)

export const correspond = (q: unknown, texte: string) => { const t = normaliserArabe(texte); return normaliserArabe(String(q ?? '')).split(' ').filter(Boolean).every((m) => t.includes(m)) }
