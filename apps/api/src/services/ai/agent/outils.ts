import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../../../utils/prisma'
import { finDeJourMaroc, instantMaroc, jourMaroc, joursCalendaires } from '../../../utils/dateMaroc'
import { normaliserArabe } from '../../../utils/texteArabe'
import type { Droit } from '../../../middleware/auth'
import type { Outil } from '../deepseek'
import { lirePreferences, PreferencesSchema } from '../../alerts/preferences'
import {
  ErreurMetier, FactureSchema, INCLURE, creerFacture, dateDue, emettreFacture, enregistrerReglement, espaceDe, langueFacture, lireFacture, presenter, resteDu, verifierLiens, type Acteur, type FactureComplete,
} from '../../facturation/factures'
import { TAUX_TVA, calculerTotaux } from '../../facturation/calculs'
import { envoiInitialAuto, envoyerALaDemande, etapeSuivante, type ResultatEnvoi } from '../../facturation/envoi'
import { CANAUX, ProcedureSchema, ecrireProcedure, lireProcedure, type Canal } from '../../facturation/procedure'
import { jourFacture, montant, nomType } from '../../facturation/documentFacture'
import type { Langue } from '../../facturation/langue'
import { traduireTextes } from '../../facturation/traduction'

/**
 * Outils de l'assistant-agent. Lecture : exécutée tout de suite. Écriture : PRÉPARÉE (aperçu lisible), puis exécutée
 * seulement quand l'avocat approuve, avec ses propres droits et les mêmes règles que les écrans.
 */
export interface Contexte extends Acteur { userId: string; equipe: string[]; langue: Langue; premium?: boolean }
export interface Apercu { titre: string; lignes: [string, string][]; note?: string }
export interface Resultat { message: string; lien?: string; ouvrir?: string }

interface Lecture { nom: string; droit?: Droit; description: string; parametres: object; lire: (c: Contexte, p: Record<string, unknown>) => Promise<unknown> }
interface Ecriture<S extends z.ZodTypeAny = z.ZodTypeAny> {
  nom: string; droits?: Droit[]; description: string; parametres: object; schema: S
  preparer: (c: Contexte, p: z.output<S>) => Promise<{ apercu: Apercu; params?: z.output<S> }>
  executer: (c: Contexte, p: z.output<S>) => Promise<Resultat>
}
const ecriture = <S extends z.ZodTypeAny>(e: Ecriture<S>) => e as unknown as Ecriture

const L = (c: { langue: Langue }, ar: string, fr: string) => (c.langue === 'fr' ? fr : ar)
const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => !Number.isNaN(Date.parse(v)) && new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v, 'Date invalide')
const heure = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const jj = (v: string) => v.split('-').reverse().join('/')
const midi = (v: string) => new Date(`${v}T12:00:00Z`)
const centimes = (dh: number) => Math.round(dh * 100)
const s = (description: string, extra: object = {}) => ({ type: 'string', description, ...extra })
const objet = (properties: object, required: string[] = []) => ({ type: 'object', properties, required, additionalProperties: false })
const CANAL = s('EMAIL ou WHATSAPP. Absent : canal prévu par la procédure', { enum: [...CANAUX] })
const nomCanal = (c: Contexte, x: Canal) => (x === 'EMAIL' ? L(c, 'البريد الإلكتروني', 'e-mail') : L(c, 'واتساب', 'WhatsApp'))
const nomLangue = (c: Contexte, x: Langue) => (x === 'fr' ? L(c, 'الفرنسية', 'français') : L(c, 'العربية', 'arabe'))
const JOURS: [string, string][] = [['الأحد', 'dimanche'], ['الإثنين', 'lundi'], ['الثلاثاء', 'mardi'], ['الأربعاء', 'mercredi'], ['الخميس', 'jeudi'], ['الجمعة', 'vendredi'], ['السبت', 'samedi']]

const joursAr = (n: number) => (n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : ` ${n} ${n >= 3 && n <= 10 ? 'أيام' : 'يوماً'}`)

const correspond = (q: unknown, texte: string) => { const t = normaliserArabe(texte); return normaliserArabe(String(q ?? '')).split(' ').filter(Boolean).every((m) => t.includes(m)) }

// ─── Lecture ─────────────────────────────────────────────────────────────────
export const LECTURES: Lecture[] = [
  {
    nom: 'chercher_clients', droit: 'CRM', description: "Cherche des clients du cabinet par nom, téléphone ou ville. Renvoie leur id, à utiliser dans les autres outils.",
    parametres: objet({ q: s('nom ou partie du nom, dans la langue où il a été dit') }, ['q']),
    lire: async (c, p) => {
      const l = await prisma.client.findMany({ where: { userId: { in: c.equipe }, estArchive: false }, select: { id: true, nom: true, type: true, telephone: true, email: true, ville: true, langue: true, traductions: true, dossiers: { select: { id: true, numeroDossier: true, honorairesConvenusCentimes: true }, take: 10 } }, take: 2000 })
      const trouves = l.filter((x) => correspond(p.q, `${x.nom} ${x.telephone ?? ''} ${x.ville ?? ''} ${JSON.stringify(x.traductions ?? '')}`)).slice(0, 8)
      return {
        clients: trouves.map((x) => ({ id: x.id, nom: x.nom, type: x.type, aUnTelephone: !!x.telephone, aUnEmail: !!x.email, langue: x.langue, dossiers: x.dossiers.map((d) => ({ id: d.id, numero: d.numeroDossier, honorairesConvenusDh: d.honorairesConvenusCentimes == null ? null : d.honorairesConvenusCentimes / 100 })) })),
        // Nom dit en arabe et enregistré en français, ou l'inverse : le modèle peut rapprocher lui-même
        ...(trouves.length ? {} : { aucunResultat: true, tousLesNoms: l.slice(0, 200).map((x) => ({ id: x.id, nom: x.nom })) }),
      }
    },
  },
  {
    nom: 'chercher_dossiers', description: 'Cherche des dossiers suivis par numéro, partie ou tribunal. Renvoie leur id, leur client, la prochaine audience et les délais.',
    parametres: objet({ q: s('numéro de dossier, nom ou tribunal ; vide = les plus récents') }),
    lire: async (c, p) => {
      const l = await prisma.dossier.findMany({
        where: { userId: { in: c.equipe }, estActif: true }, orderBy: { updatedAt: 'desc' }, take: 1000,
        select: { id: true, numeroDossier: true, titreAffaire: true, tribunal: true, statutIA: true, honorairesConvenusCentimes: true, client: { select: { id: true, nom: true } }, evenements: { where: { dateAudience: { gte: new Date() } }, orderBy: { dateAudience: 'asc' }, take: 1, select: { dateAudience: true } }, echeances: { where: { estComplete: false, estExpire: false, camp: 'AGIR' }, orderBy: { dateLimite: 'asc' }, take: 3, select: { description: true, dateLimite: true } } },
      })
      const t = l.filter((d) => correspond(p.q, `${d.numeroDossier} ${d.titreAffaire ?? ''} ${d.tribunal} ${d.client?.nom ?? ''}`))
      return { total: t.length, dossiers: t.slice(0, 10).map((d) => ({ id: d.id, numero: d.numeroDossier, affaire: d.titreAffaire, tribunal: d.tribunal, etat: d.statutIA, client: d.client, honorairesConvenusDh: d.honorairesConvenusCentimes == null ? null : d.honorairesConvenusCentimes / 100, prochaineAudience: d.evenements[0]?.dateAudience ? jourMaroc(d.evenements[0].dateAudience) : null, delais: d.echeances.map((e) => ({ delai: e.description, dernierJour: jourMaroc(e.dateLimite) })) })) }
    },
  },
  {
    nom: 'lister_factures', droit: 'FACTURATION', description: 'Liste les factures du cabinet avec le reste à payer. Renvoie leur id.',
    parametres: objet({ etat: s('filtre', { enum: ['TOUTES', 'BROUILLONS', 'IMPAYEES', 'EN_RETARD'] }), q: s('numéro ou nom du client') }),
    lire: async (c, p) => {
      const l = (await prisma.facture.findMany({ where: { userId: { in: c.equipe }, type: { not: 'AVOIR' } }, include: INCLURE, orderBy: { createdAt: 'desc' }, take: 1000 })).map(presenter)
        .filter((f) => correspond(p.q, `${f.numero ?? ''} ${f.client.nom} ${f.dossier?.numeroDossier ?? ''}`))
        .filter((f) => (p.etat === 'BROUILLONS' ? f.statut === 'BROUILLON' : p.etat === 'IMPAYEES' ? f.statut === 'EMISE' && f.resteDuCentimes > 0 : p.etat === 'EN_RETARD' ? f.enRetard : true))
      return {
        total: l.length, resteTotalDh: l.filter((f) => f.statut === 'EMISE').reduce((x, f) => x + f.resteDuCentimes, 0) / 100,
        factures: l.slice(0, 20).map((f) => ({ id: f.id, numero: f.numero, statut: f.statut, client: f.client.nom, totalDh: f.totalTtcCentimes / 100, resteDh: f.statut === 'EMISE' ? f.resteDuCentimes / 100 : null, echeance: f.statut === 'EMISE' ? jourMaroc(dateDue(f)) : null, enRetard: f.enRetard, derniereRelance: f.relances[0] ? jourMaroc(f.relances[0].createdAt) : null })),
      }
    },
  },
  {
    nom: 'lire_agenda', description: "Audiences, derniers jours de délais, rendez-vous et tâches entre deux dates.",
    parametres: objet({ du: s('AAAA-MM-JJ'), au: s('AAAA-MM-JJ') }, ['du', 'au']),
    lire: async (c, p) => {
      const { du, au } = z.object({ du: jour, au: jour }).parse(p)
      const plage = { gte: new Date(`${du}T00:00:00Z`), lte: finDeJourMaroc(midi(au)) }, dossier = { select: { id: true, numeroDossier: true, titreAffaire: true, tribunal: true } } as const
      const [a, d, r, t] = await Promise.all([
        prisma.evenement.findMany({ where: { dossier: { userId: { in: c.equipe }, estActif: true }, dateAudience: plage }, select: { dateAudience: true, dossier }, orderBy: { dateAudience: 'asc' }, take: 60 }),
        prisma.echeance.findMany({ where: { dossier: { userId: { in: c.equipe }, estActif: true }, camp: 'AGIR', estComplete: false, dateLimite: plage }, select: { dateLimite: true, description: true, dossier }, orderBy: { dateLimite: 'asc' }, take: 60 }),
        prisma.rendezVous.findMany({ where: { userId: { in: c.equipe }, debut: plage }, select: { titre: true, lieu: true, debut: true }, orderBy: { debut: 'asc' }, take: 60 }),
        prisma.noteDossier.findMany({ where: { userId: { in: c.equipe }, estTache: true, faiteAt: null, echeance: plage }, select: { texte: true, echeance: true }, take: 60 }),
      ])
      return { audiences: a.map((x) => ({ quand: x.dateAudience, ...x.dossier })), delais: d.map((x) => ({ dernierJour: jourMaroc(x.dateLimite), delai: x.description, ...x.dossier })), rendezVous: r, taches: t.map((x) => ({ texte: x.texte, jour: x.echeance && jourMaroc(x.echeance) })) }
    },
  },
  {
    nom: 'lire_reglages', description: "Réglages actuels : procédure de relance des factures, rapport de l'assistant, résumé du matin, heures calmes, langue.",
    parametres: objet({}),
    lire: async (c) => {
      const [u, procedure] = await Promise.all([prisma.user.findUniqueOrThrow({ where: { id: c.userId }, select: { preferences: true, langue: true } }), lireProcedure(espaceDe(c))])
      const p = lirePreferences(u.preferences)
      return { langue: u.langue, rapport: p.rapport, resumeDuMatin: { actif: p.digestActif, heure: p.digestHeure }, heuresCalmes: { debut: p.calmeDebut, fin: p.calmeFin }, relances: procedure }
    },
  },
]

// ─── Écriture (préparée, puis approuvée) ─────────────────────────────────────
const messageEnvoi = (c: Contexte, r: ResultatEnvoi): string =>
  r.statut === 'ENVOYEE' ? L(c, `أُرسلت إلى الموكل عبر ${nomCanal(c, r.canal)}.`, `Envoyée au client par ${nomCanal(c, r.canal)}.`)
    : r.statut === 'A_OUVRIR' ? L(c, 'الرسالة جاهزة في واتساب: افتحوها ثم أرسلوها.', 'Le message est prêt dans WhatsApp : ouvrez-le puis envoyez-le.')
      : L(c, 'لم يصل الإرسال إلى الموكل. راجعوا وسيلة الاتصال به من صفحة الفوترة.', "L'envoi au client a échoué. Vérifiez son contact depuis la page Facturation.")
const contactManquant = (c: Contexte, f: { client: { telephone: string | null; email: string | null } }, canal: Canal) =>
  canal === 'EMAIL' && !f.client.email ? L(c, 'لا بريد إلكتروني لهذا الموكل', "Ce client n'a pas d'adresse e-mail") : canal === 'WHATSAPP' && !f.client.telephone ? L(c, 'لا رقم هاتف لهذا الموكل', "Ce client n'a pas de numéro de téléphone") : undefined
/** Le canal voulu s'il peut joindre le client, sinon l'autre ; aucun contact = l'assistant l'explique au lieu de proposer un envoi impossible. */
function canalJoignable(c: Contexte, f: { client: { telephone: string | null; email: string | null } }, voulu: Canal): Canal {
  const canal = ([voulu, voulu === 'EMAIL' ? 'WHATSAPP' : 'EMAIL'] as const).find((x) => !contactManquant(c, f, x))
  if (!canal) throw new ErreurMetier(422, 'CONTACT_MANQUANT', "Ce client n'a ni téléphone ni e-mail : l'avocat doit compléter sa fiche (page Clients).")
  return canal
}

const LigneOutil = z.object({ designation: z.string().trim().min(1).max(500), quantite: z.number().positive().max(100_000).default(1), prixDh: z.number().min(0).max(10_000_000) })
const CreerFacture = z.object({
  clientId: z.string().min(1).max(40), dossierId: z.string().max(40).optional(), type: z.enum(['NOTE_HONORAIRES', 'FACTURE']).optional(), langue: z.enum(['ar', 'fr']).optional(),
  lignes: z.array(LigneOutil).min(1).max(20), tauxTva: z.number().refine((t) => (TAUX_TVA as readonly number[]).includes(t)).optional(),
  echeance: jour.optional(), modePaiement: z.string().trim().max(120).optional(), notes: z.string().trim().max(1000).optional(),
  emettre: z.boolean().default(false), envoyer: z.enum(CANAUX).optional(),
})
const factureDe = async (c: Contexte, id: string, niveau0 = false): Promise<FactureComplete> => {
  const f = await lireFacture(c, id)
  if (f.statut !== 'EMISE' || f.type === 'AVOIR') throw new ErreurMetier(409, 'FACTURE_NON_EMISE')
  if (!niveau0 && resteDu(f) <= 0) throw new ErreurMetier(409, 'FACTURE_SOLDEE')
  return f
}
const lignesFacture = (c: Contexte, f: FactureComplete): [string, string][] => [[L(c, 'الفاتورة', 'Facture'), f.numero ?? '—'], [L(c, 'الموكل', 'Client'), f.client.nom], [L(c, 'الباقي للأداء', 'Reste à payer'), montant(Math.max(0, resteDu(f)), c.langue)]]

const ReglageRelances = z.object({
  relanceAuto: z.boolean().optional(), envoiAuto: z.boolean().optional(), canalEnvoi: z.enum(CANAUX).optional(), whatsappMode: z.enum(['PERSONNEL', 'SERVICE']).optional(),
  etapes: z.array(z.object({ jours: z.number().int().min(-30).max(180), canal: z.enum(CANAUX), ton: z.union([z.literal(1), z.literal(2), z.literal(3)]) })).min(1).max(6).optional(),
}).refine((x) => Object.values(x).some((v) => v !== undefined), 'Aucun réglage')
const ReglageRapport = z.object({ frequence: z.enum(['JAMAIS', 'JOUR', 'SEMAINE']).optional(), heure: heure.optional(), jour: z.number().int().min(0).max(6).optional(), email: z.boolean().optional(), whatsapp: z.boolean().optional() }).refine((x) => Object.values(x).some((v) => v !== undefined), 'Aucun réglage')
const ReglageNotifications = z.object({ digestActif: z.boolean().optional(), digestHeure: heure.optional(), calmeDebut: heure.optional(), calmeFin: heure.optional() }).refine((x) => Object.values(x).some((v) => v !== undefined), 'Aucun réglage')
const ouiNon = (c: Contexte, v: boolean) => (v ? L(c, 'مفعّل', 'activé') : L(c, 'متوقف', 'désactivé'))

/** Fusionne un changement de préférences puis le revalide en entier : l'assistant ne peut rien écrire d'invalide. */
async function changerPreferences(c: Contexte, changement: (p: ReturnType<typeof lirePreferences>) => object) {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: c.userId }, select: { preferences: true } })
  const p = lirePreferences(u.preferences)
  await prisma.user.update({ where: { id: c.userId }, data: { preferences: PreferencesSchema.parse({ ...p, ...changement(p) }) as unknown as Prisma.InputJsonValue } })
}

export const ECRITURES: Ecriture[] = [
  ecriture({
    nom: 'creer_facture', droits: ['FACTURATION'], schema: CreerFacture,
    description: "Prépare une facture ou une note d'honoraires. emettre=true seulement si l'avocat demande de l'émettre, de la numéroter ou de l'envoyer ; sinon c'est un brouillon. Les prix sont HORS TAXES, en dirhams.",
    parametres: objet({
      clientId: s('id du client (chercher_clients)'), dossierId: s('id du dossier (facultatif)'), type: s('NOTE_HONORAIRES par défaut ; FACTURE pour une société', { enum: ['NOTE_HONORAIRES', 'FACTURE'] }), langue: s('langue du document si elle est demandée', { enum: ['ar', 'fr'] }),
      lignes: { type: 'array', items: objet({ designation: s('dans la langue de la facture'), quantite: { type: 'number' }, prixDh: { type: 'number', description: 'prix unitaire hors taxes, en dirhams' } }, ['designation', 'prixDh']) },
      tauxTva: { type: 'number', enum: [...TAUX_TVA], description: 'absent = taux habituel du cabinet' }, echeance: s('AAAA-MM-JJ'), modePaiement: s('mention facultative'), notes: s('note facultative'), emettre: { type: 'boolean' }, envoyer: CANAL,
    }, ['clientId', 'lignes']),
    preparer: async (c, p) => {
      const lien = await verifierLiens(c, p.clientId, p.dossierId)
      const [client, dossier, profil] = await Promise.all([
        prisma.client.findUniqueOrThrow({ where: { id: p.clientId } }), p.dossierId ? prisma.dossier.findUnique({ where: { id: p.dossierId }, select: { numeroDossier: true } }) : null,
        prisma.profilFacturation.findUnique({ where: { espace: espaceDe(c) } }),
      ])
      const langue = await langueFacture(c, lien, p.langue)
      const [textes] = await Promise.all([traduireTextes([...p.lignes.map((l) => l.designation), p.notes ?? '', p.modePaiement ?? ''], langue)])
      const lignes = p.lignes.map((l, i) => ({ ...l, designation: textes[i] }))
      const taux = p.tauxTva ?? profil?.tauxTvaDefaut ?? 0, t = calculerTotaux(lignes.map((l) => ({ designation: l.designation, quantite: l.quantite, prixUnitaireCentimes: centimes(l.prixDh) })), taux)
      const type = p.type ?? (client.type === 'SOCIETE' ? 'FACTURE' : 'NOTE_HONORAIRES')
      const emettre = p.emettre || !!p.envoyer
      if (emettre && (!profil?.ice || !profil.identifiantFiscal)) throw new ErreurMetier(422, 'PROFIL_INCOMPLET', "ICE et identifiant fiscal du cabinet manquants : la facture ne peut être créée qu'en brouillon.")
      if (emettre && client.type === 'SOCIETE' && !client.ice) throw new ErreurMetier(422, 'ICE_CLIENT', "ICE de la société cliente manquant : la facture ne peut être créée qu'en brouillon.")
      return {
        params: { ...p, type, langue, lignes, tauxTva: taux, emettre, notes: textes[p.lignes.length] || undefined, modePaiement: textes[p.lignes.length + 1] || undefined },
        apercu: {
          titre: emettre ? L(c, `إصدار ${nomType(type, 'ar')}`, `Émettre : ${nomType(type, 'fr').toLowerCase()}`) : L(c, `مسودة ${nomType(type, 'ar')}`, `Brouillon : ${nomType(type, 'fr').toLowerCase()}`),
          lignes: [[L(c, 'الموكل', 'Client'), client.nom], ...(dossier ? [[L(c, 'الملف', 'Dossier'), dossier.numeroDossier] as [string, string]] : []),
            ...lignes.map((l) => [l.quantite === 1 ? l.designation : `${l.designation} × ${String(l.quantite).replace('.', ',')}`, montant(centimes(l.prixDh * l.quantite), c.langue)] as [string, string]),
            [L(c, `الرسم على القيمة المضافة ${taux}%`, `TVA ${taux} %`), montant(t.tvaCentimes, c.langue)], [L(c, 'المجموع مع الرسوم', 'Total TTC'), montant(t.totalTtcCentimes, c.langue)],
            [L(c, 'لغة الوثيقة', 'Langue du document'), nomLangue(c, langue)], ...(p.echeance ? [[L(c, 'أجل الأداء', 'Échéance'), jj(p.echeance)] as [string, string]] : []), ...(p.envoyer ? [[L(c, 'الإرسال إلى الموكل', 'Envoi au client'), nomCanal(c, p.envoyer)] as [string, string]] : [])],
          note: (p.envoyer && contactManquant(c, { client }, p.envoyer)) || (emettre ? L(c, 'بعد الإصدار يصبح الرقم نهائياً ولا يمكن تعديل الفاتورة.', 'Après émission, le numéro est définitif et la facture ne se modifie plus.') : undefined),
        },
      }
    },
    executer: async (c, p) => {
      const f = await creerFacture(c, FactureSchema.parse({ type: p.type ?? 'NOTE_HONORAIRES', clientId: p.clientId, dossierId: p.dossierId ?? null, langue: p.langue, tauxTva: p.tauxTva, lignes: p.lignes.map((l) => ({ designation: l.designation, quantite: l.quantite, prixUnitaireCentimes: centimes(l.prixDh) })), dateEcheance: p.echeance ? midi(p.echeance).toISOString() : null, modePaiement: p.modePaiement ?? null, notes: p.notes ?? null }))
      if (!p.emettre) return { message: L(c, 'أُنشئت المسودة.', 'Le brouillon est créé.'), lien: `/facturation/${f.id}` }
      return emettreEtEnvoyer(c, f.id, p.envoyer)
    },
  }),
  ecriture({
    nom: 'emettre_facture', droits: ['FACTURATION'], schema: z.object({ factureId: z.string().max(40), envoyer: z.enum(CANAUX).optional() }),
    description: 'Émet un brouillon existant (numéro définitif), et peut l’envoyer au client.', parametres: objet({ factureId: s('id du brouillon (lister_factures)'), envoyer: CANAL }, ['factureId']),
    preparer: async (c, p) => {
      const f = await lireFacture(c, p.factureId)
      if (f.statut !== 'BROUILLON') throw new ErreurMetier(409, 'Facture déjà émise')
      return { apercu: { titre: L(c, 'إصدار فاتورة وترقيمها', 'Émettre et numéroter la facture'), lignes: [[L(c, 'الموكل', 'Client'), f.client.nom], [L(c, 'المجموع مع الرسوم', 'Total TTC'), montant(f.totalTtcCentimes, c.langue)], ...(p.envoyer ? [[L(c, 'الإرسال إلى الموكل', 'Envoi au client'), nomCanal(c, p.envoyer)] as [string, string]] : [])], note: (p.envoyer && contactManquant(c, f, p.envoyer)) || L(c, 'بعد الإصدار يصبح الرقم نهائياً ولا يمكن تعديل الفاتورة.', 'Après émission, le numéro est définitif et la facture ne se modifie plus.') } }
    },
    executer: (c, p) => emettreEtEnvoyer(c, p.factureId, p.envoyer),
  }),
  ecriture({
    nom: 'envoyer_facture', droits: ['FACTURATION'], schema: z.object({ factureId: z.string().max(40), canal: z.enum(CANAUX).optional() }),
    description: 'Envoie au client une facture déjà émise.', parametres: objet({ factureId: s('id de la facture émise'), canal: CANAL }, ['factureId']),
    preparer: async (c, p) => {
      const f = await factureDe(c, p.factureId, true), canal = canalJoignable(c, f, p.canal ?? (await lireProcedure(espaceDe(c))).canalEnvoi)
      return { params: { ...p, canal }, apercu: { titre: L(c, 'إرسال الفاتورة إلى الموكل', 'Envoyer la facture au client'), lignes: [...lignesFacture(c, f), [L(c, 'الوسيلة', 'Canal'), nomCanal(c, canal)]] } }
    },
    executer: async (c, p) => { const r = await envoyerALaDemande(c, p.factureId, { niveau: 0, canal: p.canal ?? 'EMAIL' }); return { message: messageEnvoi(c, r), lien: `/facturation/${p.factureId}`, ouvrir: r.url } },
  }),
  ecriture({
    nom: 'relancer_client', droits: ['FACTURATION'], schema: z.object({ factureId: z.string().max(40), canal: z.enum(CANAUX).optional() }),
    description: "Relance un client pour UNE facture impayée. Pour plusieurs factures, appelle l'outil une fois par facture.", parametres: objet({ factureId: s('id de la facture impayée'), canal: CANAL }, ['factureId']),
    preparer: async (c, p) => {
      const f = await factureDe(c, p.factureId), proc = await lireProcedure(espaceDe(c)), suite = etapeSuivante(f, proc, dateDue(f)), canal = canalJoignable(c, f, p.canal ?? suite?.canal ?? 'WHATSAPP')
      const retard = -joursCalendaires(dateDue(f))
      const ton = suite?.ton ?? 3
      return { params: { ...p, canal }, apercu: { titre: L(c, 'تذكير الموكل بالأداء', 'Relancer le client'), lignes: [...lignesFacture(c, f), [L(c, 'أجل الأداء', 'Échéance'), `${jourFacture(dateDue(f))}${retard > 0 ? L(c, ` (تأخر ${retard})`, ` (${retard} j de retard)`) : ''}`], [L(c, 'الرسالة', 'Message'), [L(c, 'تذكير ودي', 'rappel amical'), L(c, 'تذكير ثانٍ', 'deuxième rappel'), L(c, 'تذكير أخير', 'dernier rappel')][ton - 1]], [L(c, 'الوسيلة', 'Canal'), nomCanal(c, canal)]] } }
    },
    executer: async (c, p) => { const r = await envoyerALaDemande(c, p.factureId, { canal: p.canal ?? 'WHATSAPP' }); return { message: messageEnvoi(c, r), lien: '/facturation?onglet=relances', ouvrir: r.url } },
  }),
  ecriture({
    nom: 'enregistrer_reglement', droits: ['FACTURATION'], schema: z.object({ factureId: z.string().max(40), montantDh: z.number().positive().max(10_000_000).optional(), mode: z.enum(['ESPECES', 'CHEQUE', 'VIREMENT', 'EFFET', 'AUTRE']).default('VIREMENT'), date: jour.optional(), reference: z.string().trim().max(80).optional() }),
    description: "Enregistre un paiement reçu sur une facture émise. Montant absent = tout le reste.", parametres: objet({ factureId: s('id de la facture'), montantDh: { type: 'number' }, mode: s('mode', { enum: ['ESPECES', 'CHEQUE', 'VIREMENT', 'EFFET', 'AUTRE'] }), date: s('AAAA-MM-JJ, absent = aujourd’hui'), reference: s('n° de chèque ou de virement') }, ['factureId']),
    preparer: async (c, p) => {
      const f = await factureDe(c, p.factureId), montantDh = p.montantDh ?? resteDu(f) / 100, date = p.date ?? jourMaroc(new Date())
      if (date > jourMaroc(new Date())) throw new ErreurMetier(422, 'DATE_FUTURE')
      if (centimes(montantDh) > resteDu(f)) throw new ErreurMetier(422, 'MONTANT_TROP_ELEVE', `Reste dû : ${resteDu(f) / 100} DH`)
      const MODES: Record<string, [string, string]> = { ESPECES: ['نقداً', 'espèces'], CHEQUE: ['شيك', 'chèque'], VIREMENT: ['تحويل', 'virement'], EFFET: ['كمبيالة', 'effet'], AUTRE: ['أخرى', 'autre'] }
      return { params: { ...p, montantDh, date }, apercu: { titre: L(c, 'تسجيل أداء', 'Enregistrer un paiement'), lignes: [...lignesFacture(c, f), [L(c, 'المبلغ المؤدى', 'Montant reçu'), montant(centimes(montantDh), c.langue)], [L(c, 'الطريقة', 'Mode'), L(c, ...MODES[p.mode])], [L(c, 'التاريخ', 'Date'), jj(date)]] } }
    },
    executer: async (c, p) => {
      const f = await factureDe(c, p.factureId)
      await enregistrerReglement(c, { clientId: f.clientId, factureId: f.id, montantCentimes: centimes(p.montantDh ?? resteDu(f) / 100), date: midi(p.date ?? jourMaroc(new Date())).toISOString(), mode: p.mode, reference: p.reference ?? null })
      return { message: L(c, 'سُجّل الأداء.', 'Le paiement est enregistré.'), lien: `/facturation/${f.id}` }
    },
  }),
  ecriture({
    nom: 'creer_client', droits: ['CRM'], schema: z.object({ nom: z.string().trim().min(2).max(200), type: z.enum(['PERSONNE', 'SOCIETE']).default('PERSONNE'), telephone: z.string().trim().max(30).optional(), email: z.string().trim().email().max(200).optional(), ville: z.string().trim().max(80).optional(), adresse: z.string().trim().max(400).optional(), ice: z.string().regex(/^\d{15}$/).optional(), langue: z.enum(['ar', 'fr']).optional() }),
    description: "Ajoute un client. Vérifie d'abord avec chercher_clients qu'il n'existe pas.", parametres: objet({ nom: s('nom complet ou raison sociale'), type: s('type', { enum: ['PERSONNE', 'SOCIETE'] }), telephone: s(''), email: s(''), ville: s(''), adresse: s(''), ice: s('15 chiffres, société'), langue: s('langue de ses factures', { enum: ['ar', 'fr'] }) }, ['nom']),
    preparer: async (c, p) => ({ apercu: { titre: L(c, 'إضافة موكل', 'Ajouter un client'), lignes: ([[L(c, 'الاسم', 'Nom'), p.nom], [L(c, 'النوع', 'Type'), p.type === 'SOCIETE' ? L(c, 'شركة', 'société') : L(c, 'شخص ذاتي', 'particulier')], [L(c, 'الهاتف', 'Téléphone'), p.telephone], [L(c, 'البريد', 'E-mail'), p.email], [L(c, 'المدينة', 'Ville'), p.ville], [L(c, 'العنوان', 'Adresse'), p.adresse], ['ICE', p.ice], [L(c, 'لغة الفواتير', 'Langue des factures'), p.langue && nomLangue(c, p.langue)]] as [string, string | undefined][]).filter((x): x is [string, string] => !!x[1]) } }),
    executer: async (c, p) => { const x = await prisma.client.create({ data: { ...p, userId: c.userId, cabinetId: c.cabinetId ?? null } }); return { message: L(c, 'أُضيف الموكل.', 'Le client est ajouté.'), lien: `/clients/${x.id}` } },
  }),
  ecriture({
    nom: 'ajouter_rendez_vous', schema: z.object({ titre: z.string().trim().min(2).max(200), date: jour, heure, lieu: z.string().trim().max(200).optional(), dossierId: z.string().max(40).optional() }),
    description: "Ajoute un rendez-vous à l'agenda (heure du Maroc).", parametres: objet({ titre: s('objet'), date: s('AAAA-MM-JJ'), heure: s('HH:MM'), lieu: s(''), dossierId: s('facultatif') }, ['titre', 'date', 'heure']),
    preparer: async (c, p) => {
      if (p.date < jourMaroc(new Date())) throw new ErreurMetier(422, 'DATE_PASSEE')
      const d = p.dossierId ? await prisma.dossier.findFirst({ where: { id: p.dossierId, userId: { in: c.equipe } }, select: { numeroDossier: true } }) : null
      if (p.dossierId && !d) throw new ErreurMetier(404, 'Dossier non trouvé')
      return { apercu: { titre: L(c, 'إضافة موعد', 'Ajouter un rendez-vous'), lignes: [[L(c, 'الموضوع', 'Objet'), p.titre], [L(c, 'التاريخ', 'Date'), `${L(c, ...JOURS[midi(p.date).getUTCDay()])} ${jj(p.date)}`], [L(c, 'الساعة', 'Heure'), p.heure], ...(p.lieu ? [[L(c, 'المكان', 'Lieu'), p.lieu] as [string, string]] : []), ...(d ? [[L(c, 'الملف', 'Dossier'), d.numeroDossier] as [string, string]] : [])] } }
    },
    executer: async (c, p) => {
      const [y, m, j] = p.date.split('-').map(Number), [h, mi] = p.heure.split(':').map(Number)
      await prisma.rendezVous.create({ data: { titre: p.titre, lieu: p.lieu, dossierId: p.dossierId, debut: instantMaroc(y, m, j, h, mi), userId: c.userId } })
      return { message: L(c, 'أُضيف الموعد إلى الأجندة.', "Le rendez-vous est dans l'agenda."), lien: '/calendrier' }
    },
  }),
  ecriture({
    nom: 'ajouter_tache', schema: z.object({ texte: z.string().trim().min(2).max(2000), date: jour.optional(), dossierId: z.string().max(40).optional() }),
    description: 'Ajoute une tâche ou un rappel personnel.', parametres: objet({ texte: s('la tâche'), date: s('AAAA-MM-JJ facultatif'), dossierId: s('facultatif') }, ['texte']),
    preparer: async (c, p) => {
      const d = p.dossierId ? await prisma.dossier.findFirst({ where: { id: p.dossierId, userId: { in: c.equipe } }, select: { numeroDossier: true } }) : null
      if (p.dossierId && !d) throw new ErreurMetier(404, 'Dossier non trouvé')
      return { apercu: { titre: L(c, 'إضافة مهمة', 'Ajouter une tâche'), lignes: [[L(c, 'المهمة', 'Tâche'), p.texte], ...(p.date ? [[L(c, 'اليوم', 'Jour'), jj(p.date)] as [string, string]] : []), ...(d ? [[L(c, 'الملف', 'Dossier'), d.numeroDossier] as [string, string]] : [])] } }
    },
    executer: async (c, p) => { await prisma.noteDossier.create({ data: { texte: p.texte, estTache: true, echeance: p.date ? new Date(`${p.date}T00:00:00Z`) : null, dossierId: p.dossierId, userId: c.userId } }); return { message: L(c, 'أُضيفت المهمة.', 'La tâche est ajoutée.'), lien: p.dossierId ? `/dossiers/${p.dossierId}` : '/dashboard' } },
  }),
  ecriture({
    nom: 'regler_relances', droits: ['FACTURATION', 'SUPPRESSION_DOSSIERS'], schema: ReglageRelances,
    description: "Change la procédure de relance des factures : activation, étapes (jours après l'échéance, canal, ton 1 courtois à 3 dernier rappel), envoi automatique à l'émission. etapes remplace TOUTES les étapes.",
    parametres: objet({ relanceAuto: { type: 'boolean' }, envoiAuto: { type: 'boolean', description: "envoyer la facture au client dès l'émission" }, canalEnvoi: CANAL, whatsappMode: s('PERSONNEL = WhatsApp de l’avocat, un clic ; SERVICE = numéro MalafiPro, automatique', { enum: ['PERSONNEL', 'SERVICE'] }), etapes: { type: 'array', items: objet({ jours: { type: 'integer' }, canal: s('', { enum: [...CANAUX] }), ton: { type: 'integer', enum: [1, 2, 3] } }, ['jours', 'canal', 'ton']) } }),
    preparer: async (c, p) => {
      const n = ProcedureSchema.parse({ ...(await lireProcedure(espaceDe(c))), ...p })
      return { apercu: { titre: L(c, 'تغيير مسطرة التذكير بالأداء', 'Modifier la procédure de relance'), lignes: [[L(c, 'التذكير التلقائي', 'Relances automatiques'), ouiNon(c, n.relanceAuto)], [L(c, 'إرسال الفاتورة عند الإصدار', "Envoi à l'émission"), ouiNon(c, n.envoiAuto)], ...n.etapes.map((e, i) => [L(c, `المرحلة ${i + 1}`, `Étape ${i + 1}`), `${e.jours < 0 ? L(c, `قبل الأجل بـ${joursAr(-e.jours)}`, `${-e.jours} j avant l'échéance`) : L(c, `بعد الأجل بـ${joursAr(e.jours)}`, `${e.jours} j après l'échéance`)} · ${nomCanal(c, e.canal)}`] as [string, string])] } }
    },
    executer: async (c, p) => { await ecrireProcedure(espaceDe(c), c.userId, ProcedureSchema.parse({ ...(await lireProcedure(espaceDe(c))), ...p })); return { message: L(c, 'حُفظت المسطرة.', 'La procédure est enregistrée.'), lien: '/facturation?onglet=procedure' } },
  }),
  ecriture({
    nom: 'regler_rapport', schema: ReglageRapport, description: "Change le rapport de l'assistant : fréquence (JOUR, SEMAINE, JAMAIS), heure, jour (0 dimanche à 6 samedi), e-mail, WhatsApp.",
    parametres: objet({ frequence: s('', { enum: ['JAMAIS', 'JOUR', 'SEMAINE'] }), heure: s('HH:MM'), jour: { type: 'integer' }, email: { type: 'boolean' }, whatsapp: { type: 'boolean' } }),
    preparer: async (c, p) => {
      const u = await prisma.user.findUniqueOrThrow({ where: { id: c.userId }, select: { preferences: true } }), r = { ...lirePreferences(u.preferences).rapport, ...p }
      return { apercu: { titre: L(c, 'ضبط تقرير المساعد', "Régler le rapport de l'assistant"), lignes: [[L(c, 'الوتيرة', 'Fréquence'), r.frequence === 'JAMAIS' ? L(c, 'متوقف', 'désactivé') : r.frequence === 'JOUR' ? L(c, 'نهاية كل يوم عمل', 'chaque fin de journée') : L(c, `كل أسبوع، يوم ${JOURS[r.jour][0]}`, `chaque semaine, le ${JOURS[r.jour][1]}`)], ...(r.frequence === 'JAMAIS' ? [] : [[L(c, 'الساعة', 'Heure'), r.heure], [L(c, 'البريد الإلكتروني', 'E-mail'), ouiNon(c, r.email)], [L(c, 'واتساب', 'WhatsApp'), ouiNon(c, r.whatsapp)]] as [string, string][])] } }
    },
    executer: async (c, p) => { await changerPreferences(c, (x) => ({ rapport: { ...x.rapport, ...p } })); return { message: L(c, 'حُفظ إعداد التقرير.', 'Le rapport est réglé.'), lien: '/parametres?section=notif' } },
  }),
  ecriture({
    nom: 'regler_notifications', schema: ReglageNotifications, description: 'Règle les nouveautés de la nuit sur WhatsApp (digestActif : attendre digestHeure pour un seul message, sinon dès la fin des heures calmes ; rien de nouveau = aucun message) et les heures calmes.', parametres: objet({ digestActif: { type: 'boolean' }, digestHeure: s('HH:MM'), calmeDebut: s('HH:MM'), calmeFin: s('HH:MM') }),
    preparer: async (c, p) => ({ apercu: { titre: L(c, 'تغيير التنبيهات', 'Modifier les notifications'), lignes: ([[L(c, 'رسالة صباحية بمستجدات الليل', 'Nouveautés de la nuit en un message'), p.digestActif === undefined ? undefined : ouiNon(c, p.digestActif)], [L(c, 'ساعة الرسالة', 'Heure du message'), p.digestHeure], [L(c, 'بداية الهدوء', 'Début des heures calmes'), p.calmeDebut], [L(c, 'نهاية الهدوء', 'Fin des heures calmes'), p.calmeFin]] as [string, string | undefined][]).filter((x): x is [string, string] => !!x[1]), note: L(c, 'تبقى تنبيهات آجال 48 ساعة مفعّلة دائماً.', 'Les alertes de délais à 48 heures restent toujours actives.') } }),
    executer: async (c, p) => { await changerPreferences(c, () => p); return { message: L(c, 'حُفظت التنبيهات.', 'Les notifications sont réglées.'), lien: '/parametres?section=notif' } },
  }),
]

async function emettreEtEnvoyer(c: Contexte, id: string, canal?: Canal): Promise<Resultat> {
  const f = await emettreFacture(c, id)
  const fait = L(c, `صدرت الفاتورة رقم ${f.numero}.`, `La facture n° ${f.numero} est émise.`), lien = `/facturation/${f.id}`
  // L'émission est acquise : un envoi raté est signalé, jamais présenté comme un échec de la facture
  try {
    const r = canal ? await envoyerALaDemande(c, f.id, { niveau: 0, canal }) : await envoiInitialAuto(c, f)
    return { message: r ? `${fait} ${messageEnvoi(c, r)}` : fait, lien, ouvrir: r?.url }
  } catch { return { message: `${fait} ${messageEnvoi(c, { statut: 'ECHEC', canal: canal ?? 'EMAIL' })}`, lien } }
}

const permis = (c: Contexte, droits: (Droit | undefined)[]) => droits.every((d) => !d || !c.droitsRetires?.includes(d))
export const lecturesPermises = (c: Contexte) => LECTURES.filter((o) => permis(c, [o.droit]))
export const ecrituresPermises = (c: Contexte) => ECRITURES.filter((o) => permis(c, o.droits ?? []))
/** Définitions envoyées au modèle : seulement ce que ce membre du cabinet a le droit de faire. */
export const outilsPour = (c: Contexte): Outil[] => [...lecturesPermises(c), ...ecrituresPermises(c)].map((o) => ({ type: 'function', function: { name: o.nom, description: o.description, parameters: o.parametres } }))
