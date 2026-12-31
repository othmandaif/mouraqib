import type { CSSProperties } from 'react'
import { t as tr, type Langue } from '@/lib/langue'
// Types et libellés partagés par les pages Clients, Facturation et le pack du dossier.
// Montants reçus de l'API en centimes (entiers).

export type TypeClient = 'PERSONNE' | 'SOCIETE'
export type TypeFacture = 'FACTURE' | 'NOTE_HONORAIRES' | 'AVOIR'
export type StatutFacture = 'BROUILLON' | 'EMISE' | 'ANNULEE'
export type ModeReglement = 'ESPECES' | 'CHEQUE' | 'VIREMENT' | 'EFFET' | 'AUTRE'
export type EtatPaiement = 'NON_PAYEE' | 'PARTIELLE' | 'PAYEE'

export interface Client {
  id: string; type: TypeClient; nom: string; cin?: string | null; ice?: string | null; rc?: string | null; identifiantFiscal?: string | null
  representant?: string | null; telephone?: string | null; email?: string | null; adresse?: string | null; ville?: string | null; notes?: string | null; estArchive?: boolean
  /** Langue de ses factures et messages ; null = langue du compte de l'avocat */
  langue?: Langue | null
  /** Écriture dans l'autre langue (nom, adresse…), pour des factures entièrement en français ou en arabe */
  traductions?: Traductions | null
}
export type Traductions = Partial<Record<Langue, Record<string, string | null | undefined>>>
export type Canal = 'WHATSAPP' | 'EMAIL'
/** Message parti au client : niveau 0 = envoi de la facture, 1 à 3 = relances */
export interface MessageClient { id: string; niveau: number; canal: Canal; automatique: boolean; statut: 'EN_COURS' | 'ENVOYEE' | 'ECHEC'; erreur: string | null; createdAt: string }
export interface ResultatEnvoi { statut: 'ENVOYEE' | 'ECHEC' | 'A_OUVRIR'; canal: Canal; erreur?: string; url?: string }
export interface Ligne { designation: string; quantite: number; prixUnitaireCentimes: number }
export interface Profil {
  existe: boolean; nom: string; barreau?: string | null; adresse?: string | null; ville?: string | null; telephone?: string | null; email?: string | null
  ice?: string | null; identifiantFiscal?: string | null; taxeProfessionnelle?: string | null; rib?: string | null; banque?: string | null; piedPage?: string | null
  /** Taux de TVA réglé une fois, pré-rempli sur chaque facture */
  tauxTvaDefaut?: number | null
  traductions?: Traductions | null
}
export interface Reglement { id: string; montantCentimes: number; date: string; mode: ModeReglement; reference?: string | null; note?: string | null; factureId?: string | null; facture?: { id?: string; numero: string | null } | null; client?: { id: string; nom: string }; dossier?: { id: string; numeroDossier: string } | null }
export interface Facture {
  id: string; type: TypeFacture; statut: StatutFacture; numero: string | null; clientId: string; dossierId: string | null
  dateEmission: string | null; dateEcheance: string | null; lignes: Ligne[]; tauxTva: number
  totalHtCentimes: number; tvaCentimes: number; totalTtcCentimes: number; modePaiement?: string | null; notes?: string | null
  /** Remise sur le HT ; provision déjà reçue, déduite du reste à payer affiché */
  remiseCentimes?: number; provisionCentimes?: number; resteAPayerCentimes?: number
  emetteur?: Partial<Profil> | null; destinataire?: Partial<Client> | null
  langue: Langue; relancesPausees: boolean; relances: MessageClient[]
  /** Reste à réclamer au client (provision déduite) ; échéance dépassée */
  resteDuCentimes: number; enRetard: boolean
  /** Fiche seule : textes encore écrits dans l'autre langue (brouillon), page du client (émise) */
  autreLangue?: string[]; lien?: string | null
  client: { id: string; nom: string; type: TypeClient; telephone?: string | null; email?: string | null }; dossier: { id: string; numeroDossier: string } | null
  reglements: Reglement[]; regleCentimes: number; resteCentimes: number; etatPaiement: EtatPaiement | null
  avoir?: { id: string; numero: string | null } | null; factureOrigine?: { id: string; numero: string | null } | null
  createdAt: string; updatedAt?: string
}
export interface Solde { factureCentimes: number; regleCentimes: number; resteCentimes: number; resteSurConvenuCentimes: number | null }

export const TAUX_TVA = [0, 7, 10, 14, 20]

export const TYPE_FACTURE: Record<TypeFacture, string> = { FACTURE: tr('فاتورة'), NOTE_HONORAIRES: tr('مذكرة أتعاب'), AVOIR: tr('فاتورة مضادة') }
export const MODE: Record<ModeReglement, string> = { ESPECES: tr('نقداً'), CHEQUE: tr('شيك'), VIREMENT: tr('تحويل بنكي'), EFFET: tr('كمبيالة'), AUTRE: tr('أخرى') }
export const ETAT: Record<EtatPaiement | 'BROUILLON' | 'ANNULEE', { label: string; bg: string; fg: string }> = {
  BROUILLON: { label: tr('مسودة'), bg: '#F1EFEA', fg: '#3B4A47' },
  NON_PAYEE: { label: tr('غير مؤداة'), bg: '#FDF1DC', fg: '#7A4E06' },
  PARTIELLE: { label: tr('مؤداة جزئياً'), bg: '#EAF0F5', fg: '#22476A' },
  PAYEE: { label: tr('مؤداة'), bg: '#E3F0EC', fg: '#0B4A40' },
  ANNULEE: { label: tr('ملغاة'), bg: '#F1EFEA', fg: '#5E6B67' },
}
export const etatFacture = (f: Pick<Facture, 'statut' | 'etatPaiement'>) => ETAT[f.statut === 'EMISE' ? (f.etatPaiement ?? 'NON_PAYEE') : f.statut]

// Même règle que l'API (services/facturation/langue.ts) : sigles et adresses s'écrivent en latin dans les deux langues
const NEUTRE = /\b(ICE|RIB|IBAN|SWIFT|TVA|SARL|S\.?A\.?|SA|TP|RC|IF|CIN|PDF|MalafiPro)\b|\S+@\S+|https?:\/\/\S+|www\.\S+/gi
/** Ce texte contient-il des mots de l'autre langue que celle de la facture ? */
export const autreLangue = (texte: string | null | undefined, langue: Langue): boolean =>
  !!texte && (langue === 'fr' ? /[\u0600-\u06ff]/.test(texte) : /[A-Za-zÀ-ÿ]{3,}/.test(texte.replace(NEUTRE, '')))
/** Champs d'une fiche encore écrits dans l'autre langue, sans traduction saisie. */
export const champsATraduire = (fiche: object | null | undefined, champs: string[], langue: Langue): string[] => {
  const f = (fiche ?? {}) as Record<string, unknown> & { traductions?: Traductions | null }
  return champs.filter((c) => typeof f[c] === 'string' && autreLangue(f[c] as string, langue) && !f.traductions?.[langue]?.[c])
}

/** Nom d'un message au client selon son niveau. */
export const NIVEAU_MESSAGE = [tr('إرسال الفاتورة'), tr('تذكير ودي'), tr('تذكير ثانٍ'), tr('تذكير أخير')]
export const CANAL: Record<Canal, string> = { WHATSAPP: tr('واتساب'), EMAIL: tr('البريد') }
/** Refus renvoyés par l'API (codes) : phrase claire pour l'avocat. */
const REFUS: Record<string, string> = {
  PROFIL_INCOMPLET: tr('أكملوا ICE والتعريف الضريبي للمكتب في «معلومات المكتب» قبل الإصدار.'),
  ICE_CLIENT: tr('المعرّف الموحد (ICE) للموكل (شركة) إلزامي على الفاتورة: أضيفوه في بطاقة الموكل.'),
  DATE_ANTERIEURE: tr('التاريخ أقدم من آخر فاتورة مصدرة: يجب أن يبقى الترقيم متسلسلاً زمنياً.'),
  DATE_FUTURE: tr('لا يمكن إصدار فاتورة بتاريخ لاحق.'),
  MONTANT_NUL: tr('مبلغ الفاتورة منعدم.'),
  PROVISION: tr('التسبيق أكبر من مجموع الفاتورة.'),
  SANS_EMAIL: tr('لا بريد إلكتروني لهذا الموكل.'),
  SANS_TELEPHONE: tr('لا رقم هاتف صحيح لهذا الموكل.'),
  EMAIL_NON_CONFIGURE: tr('إرسال البريد غير مفعّل بعد في ملفاتي. استعملوا واتساب أو تواصلوا معنا.'),
  WHATSAPP_NON_CONFIGURE: tr('خدمة واتساب غير متصلة حالياً. استعملوا واتساب الخاص بكم أو البريد.'),
  WHATSAPP_REFUSE: tr('تعذّر الإرسال عبر واتساب. أعيدوا المحاولة بعد قليل.'),
  SANS_WHATSAPP: tr('هذا الرقم غير مسجّل في واتساب.'),
  REPORTE: tr('بلغت الرسائل حدها اليومي. سيُعاد الإرسال غداً.'),
  EMAIL_REFUSE: tr('لم يُقبل البريد. تحقّقوا من العنوان ثم أعيدوا المحاولة.'),
  ERREUR_ENVOI: tr('تعذّر الإرسال. أعيدوا المحاولة بعد قليل.'),
  DEJA_ENVOYE: tr('أُرسلت هذه الرسالة قبل لحظات.'),
  ACTION_EXPIREE: tr('انتهت صلاحية هذا الاقتراح. أعيدوا الطلب.'),
  ACTION_DEJA_TRAITEE: tr('عولج هذا الاقتراح من قبل.'),
  MONTANT_TROP_ELEVE: tr('المبلغ أكبر من الباقي للأداء.'),
  LIMITE_DOSSIERS: tr('بلغتم الحد الأقصى للملفات في عرضكم. غيّروا العرض من صفحة «اشتراكي» أو أرشفوا ملفاً.'),
  DOSSIER_EXISTANT: tr('هذا الملف موجود ضمن ملفاتكم.'),
  DEJA_FAIT: tr('سُجّل هذا من قبل.'),
  REDACTION_ECHOUEE: tr('تعذّر تحرير الوثيقة. أعيدوا الطلب بعد قليل.'),
  QUOTA_IA: tr('بلغتم عدد طلبات المساعد لهذا الشهر. يعود في أول الشهر القادم، أو غيّروا العرض من صفحة «اشتراكي».'),
  DATE_PASSEE: tr('هذا التاريخ مضى.'),
  FACTURE_SOLDEE: tr('هذه الفاتورة مؤداة بالكامل.'),
  A_LA_MAIN: tr('يُفتح واتساب بنقرة منكم: لا إرسال تلقائي بهذه الطريقة.'),
}
export const texteRefus = (code: string | null | undefined, defaut = tr('تعذّر الإرسال. أعيدوا المحاولة بعد قليل.')) => (code && REFUS[code]) || defaut

/** 1155110 → « 11 551,10 » (format marocain, espace pour les milliers). */
export function dh(centimes: number | null | undefined, avecDevise = true): string {
  if (centimes == null) return '—'
  const s = (centimes / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/[  ]/g, ' ')
  return avecDevise ? tr('{s} درهم', { s: `\u2066${s}\u2069` }) : s // nombre isolé : reste « 1 500,00 » dans une phrase arabe
}

/** Saisie « 1 500,50 » → 150050 ; null si illisible. */
export function versCentimes(v: string): number | null {
  const s = v.replace(/[\s  ]/g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null
  return Math.round(Number(s) * 100)
}
export const centimesVersSaisie = (c: number | null | undefined) => (c == null ? '' : (c / 100).toFixed(2).replace(/\.00$/, '').replace('.', ','))

export const totalLigne = (l: Ligne) => Math.round(l.quantite * l.prixUnitaireCentimes)
/** Même calcul que l'API : remise sur le HT (jamais au-delà), TVA arrondie une fois sur le HT net. */
export function totaux(lignes: Ligne[], taux: number, remise = 0) {
  const brut = lignes.reduce((s, l) => s + totalLigne(l), 0)
  const ht = brut - Math.min(Math.max(0, remise), Math.max(0, brut))
  const tva = Math.round((ht * taux) / 100)
  return { brut, ht, tva, ttc: ht + tva }
}

/** Champs de formulaire communs (tokens V2). */
export const INPUT: CSSProperties = { fontFamily: 'inherit', fontSize: 15, color: '#15201E', background: '#FFFFFF', border: '1px solid #8C877C', borderRadius: 10, minHeight: 46, padding: '0 12px', boxSizing: 'border-box', width: '100%', minWidth: 0 }
export const LABEL: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#3B4A47', minWidth: 0 }
export const CARTE: CSSProperties = { background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 16, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }
export const H2: CSSProperties = { margin: 0, fontSize: 18, fontWeight: 600 }

/** Catégories des charges du cabinet (onglet المصاريف). */
export const CATEGORIE_CHARGE: Record<string, string> = {
  LOYER: tr('الكراء'), SALAIRES: tr('الأجور'), FRAIS_JUSTICE: tr('مصاريف المحكمة والمفوضين'), DEPLACEMENTS: tr('التنقل'),
  FOURNITURES: tr('اللوازم المكتبية'), LOGICIELS: tr('البرامج والاشتراكات'), IMPOTS: tr('الضرائب والرسوم'), AUTRE: tr('أخرى'),
}
