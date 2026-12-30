import { createReadStream } from 'fs'
import { access } from 'fs/promises'
import path from 'path'
import { Readable } from 'stream'
import JSZip from 'jszip'
import { prisma } from '../../utils/prisma'
import { jourMaroc } from '../../utils/dateMaroc'
import { cheminAbsolu, TYPES_PIECES, type MimePiece } from '../pieces/stockage'
import { NOM_STATUT } from '../suivis/etapes'

/**
 * Copie complète des données d'un compte, dans une archive : tableaux lisibles dans Excel, données brutes (donnees.json) et
 * fichiers des pièces, rangés par dossier. Toujours possible, même compte bloqué : les données appartiennent à l'avocat.
 */
/** Une archive ZIP classique ne dépasse pas 4 Go : au-delà, les pièces sont réparties en plusieurs parties. */
const TAILLE_PARTIE = Number(process.env.EXPORT_PARTIE_MO ?? 1500) * 1024 * 1024

export type Cellule = string | number | Date | null | undefined
/** Point-virgule et marque UTF-8 : Excel (français ou arabe) ouvre le fichier directement. Une cellule n'est jamais lue comme une formule. */
export function csv(entetes: string[], lignes: Cellule[][]): string {
  const cellule = (v: Cellule) => {
    if (typeof v === 'number') return String(v).replace('.', ',')
    const t = v instanceof Date ? dateCourte(v) : (v ?? '')
    // « +212 6… » reste un numéro de téléphone
    const sur = /^[=@\t\r]|^[+-](?![\d\s]+$)/.test(t) ? `'${t}` : t
    return /[;"\n\r]/.test(sur) ? `"${sur.replace(/"/g, '""')}"` : sur
  }
  return `\ufeff${[entetes, ...lignes].map((l) => l.map(cellule).join(';')).join('\r\n')}\r\n`
}
const dateCourte = (d: Date) => jourMaroc(d).split('-').reverse().join('/')
const dh = (centimes: number) => centimes / 100
const propre = (t: string) => t.replace(/[\u0000-\u001f\\/:*?"<>|\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').replace(/^[ .]+|[ .]+$/g, '').slice(0, 120) || 'piece'

interface Piece { nom: string; mime: string; taille: number; chemin: string; numero: string }
/** Chemin de chaque pièce dans l'archive : « pieces/2026-1201-345/nom.pdf », jamais deux fois le même. */
export function nommerPieces<P extends Omit<Piece, 'chemin' | 'taille'>>(pieces: P[]): (P & { entree: string })[] {
  const vus = new Set<string>()
  return pieces.map((p) => {
    const ext = `.${TYPES_PIECES[p.mime as MimePiece] ?? 'bin'}`
    const nom = propre(p.nom), base = nom.toLowerCase().endsWith(ext) ? nom.slice(0, -ext.length) : nom
    let entree = ''
    for (let i = 1; !entree || vus.has(entree.toLowerCase()); i++) entree = `pieces/${propre(p.numero.replace(/\//g, '-'))}/${base}${i > 1 ? ` (${i})` : ''}${ext}`
    vus.add(entree.toLowerCase())
    return { ...p, entree }
  })
}
/** Répartit les pièces en parties de taille raisonnable, dans l'ordre. */
export function repartir<P extends { taille: number }>(pieces: P[], max = TAILLE_PARTIE): P[][] {
  const parties: P[][] = [[]]
  let somme = 0
  for (const p of pieces) {
    if (somme + p.taille > max && parties[parties.length - 1].length) { parties.push([]); somme = 0 }
    parties[parties.length - 1].push(p); somme += p.taille
  }
  return parties
}

const piecesDe = async (userId: string) => {
  const l = await prisma.pieceDossier.findMany({ where: { dossier: { userId } }, select: { nom: true, mime: true, taille: true, chemin: true, dossier: { select: { numeroDossier: true } } }, orderBy: [{ dossierId: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }] })
  return repartir(nommerPieces(l.map(({ dossier, ...p }) => ({ ...p, numero: dossier.numeroDossier }))))
}
export const nombreParties = async (userId: string) => (await piecesDe(userId)).length

/** Ouvre le fichier seulement quand son tour vient : des milliers de pièces sans des milliers de fichiers ouverts. */
const paresseux = (chemin: string) => Readable.from((async function* () { yield* createReadStream(chemin) })(), { objectMode: false })

/** @param partie 1 = tableaux, données et premières pièces ; au-delà, la suite des pièces. */
export async function archiveCompte(userId: string, partie = 1): Promise<NodeJS.ReadableStream> {
  const zip = new JSZip()
  if (partie === 1) await ajouterTableaux(zip, userId)
  for (const p of (await piecesDe(userId))[partie - 1] ?? []) {
    const abs = cheminAbsolu(p.chemin)
    // Fichier absent du disque : l'archive se fait sans lui plutôt que d'échouer au milieu
    if (await access(abs).then(() => true, () => false)) zip.file(p.entree, paresseux(abs), { compression: 'STORE' })
  }
  return zip.generateNodeStream({ streamFiles: true, compression: 'DEFLATE', compressionOptions: { level: 5 } })
}

async function ajouterTableaux(zip: JSZip, userId: string): Promise<void> {
  const [compte, dossiers, documents, conversations, clients, factures, reglements, memoire, notes, pieces, tribunaux, suivis, liens] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true, nom: true, prenom: true, telephone: true, whatsappNumero: true, createdAt: true, preferences: true, langue: true } }),
    prisma.dossier.findMany({ where: { userId }, include: { evenements: { orderBy: { datePublicationGreffe: 'asc' } }, echeances: { orderBy: { dateLimite: 'asc' } }, client: { select: { nom: true } } }, orderBy: { createdAt: 'asc' } }),
    prisma.document.findMany({ where: { userId } }),
    prisma.conversation.findMany({ where: { userId }, include: { messages: { select: { role: true, contenu: true, createdAt: true } } } }),
    prisma.client.findMany({ where: { userId }, include: { interactions: true } }),
    prisma.facture.findMany({ where: { userId }, include: { client: { select: { nom: true } }, dossier: { select: { numeroDossier: true } } }, orderBy: { createdAt: 'asc' } }),
    prisma.reglement.findMany({ where: { userId }, include: { client: { select: { nom: true } }, facture: { select: { numero: true } } }, orderBy: { date: 'asc' } }),
    prisma.memoireAvocat.findMany({ where: { userId }, select: { type: true, texte: true, actif: true, createdAt: true } }), // mémoire de l'assistant
    prisma.noteDossier.findMany({ where: { userId }, include: { dossier: { select: { numeroDossier: true } } }, orderBy: { createdAt: 'asc' } }),
    prisma.pieceDossier.findMany({ where: { dossier: { userId } }, select: { id: true, dossierId: true, nom: true, mime: true, taille: true, texte: true, createdAt: true } }),
    prisma.tribunal.findMany({ select: { code: true, nom: true, nomAr: true } }),
    prisma.suivi.findMany({ where: { userId }, include: { etapes: { orderBy: { date: 'asc' } }, client: { select: { nom: true } }, dossier: { select: { numeroDossier: true } } }, orderBy: { createdAt: 'asc' } }),
    prisma.lienDossier.findMany({ where: { origine: { userId } }, select: { nature: true, origine: { select: { numeroDossier: true } }, suite: { select: { numeroDossier: true } } } }),
  ])
  const fr = compte.langue === 'fr'
  const trib = new Map(tribunaux.map((t) => [t.code, (fr ? t.nom : t.nomAr) || t.code]))
  const oui = (b: boolean) => (b ? (fr ? 'oui' : 'نعم') : fr ? 'non' : 'لا')
  const feuille = (nomFr: string, nomAr: string, enFr: string[], enAr: string[], lignes: Cellule[][]) => { zip.file(`${fr ? nomFr : nomAr}.csv`, csv(fr ? enFr : enAr, lignes)) }

  feuille('dossiers', 'الملفات', ['Numéro', 'Tribunal', 'Affaire', 'Client', 'Suivi', 'Ajouté le', 'Dernière lecture mahakim'], ['رقم الملف', 'المحكمة', 'القضية', 'الموكل', 'قيد المتابعة', 'أُضيف يوم', 'آخر قراءة من محاكم'],
    dossiers.map((d) => [d.numeroDossier, trib.get(d.tribunal) ?? d.tribunal, d.titreAffaire, d.client?.nom, oui(d.estActif), d.createdAt, d.derniereVerif]))
  feuille('delais', 'الآجال', ['Dossier', 'Délai', 'À partir du', 'Dernier jour', 'À votre charge', 'Fait'], ['رقم الملف', 'الأجل', 'ابتداءً من', 'آخر يوم', 'عليكم', 'أُنجز'],
    dossiers.flatMap((d) => d.echeances.map((e) => [d.numeroDossier, fr ? e.description : e.descriptionAr ?? e.description, e.dateDepart, e.dateLimite, oui(e.camp === 'AGIR'), oui(e.estComplete)])))
  feuille('actes', 'الإجراءات', ['Dossier', 'Date', 'Acte (texte du greffe)', 'Audience', 'Notifié le'], ['رقم الملف', 'التاريخ', 'الإجراء', 'الجلسة', 'تاريخ التبليغ'],
    dossiers.flatMap((d) => d.evenements.map((e) => [d.numeroDossier, e.datePublicationGreffe, e.texteArabe, e.dateAudience, e.dateNotification])))
  feuille('clients', 'الموكلون', ['Nom', 'Téléphone', 'E-mail', 'Adresse', 'Ville', 'CIN', 'ICE', 'Notes'], ['الاسم', 'الهاتف', 'البريد', 'العنوان', 'المدينة', 'رقم البطاقة', 'ICE', 'ملاحظات'],
    clients.map((c) => [c.nom, c.telephone, c.email, c.adresse, c.ville, c.cin, c.ice, c.notes]))
  const STATUT = { BROUILLON: ['Brouillon', 'مسودة'], EMISE: ['Émise', 'صادرة'], ANNULEE: ['Annulée', 'ملغاة'] } as const
  feuille('factures', 'الفواتير', ['Numéro', 'Date', 'Client', 'Dossier', 'État', 'Total HT (DH)', 'TVA (DH)', 'Total TTC (DH)'], ['الرقم', 'التاريخ', 'الموكل', 'رقم الملف', 'الحالة', 'المبلغ دون ضريبة (درهم)', 'الضريبة (درهم)', 'المبلغ الإجمالي (درهم)'],
    factures.map((f) => [f.numero, f.dateEmission, f.client.nom, f.dossier?.numeroDossier, STATUT[f.statut][fr ? 0 : 1], dh(f.totalHtCentimes), dh(f.tvaCentimes), dh(f.totalTtcCentimes)]))
  const MODE = { ESPECES: ['Espèces', 'نقداً'], CHEQUE: ['Chèque', 'شيك'], VIREMENT: ['Virement', 'تحويل'], EFFET: ['Effet', 'كمبيالة'], AUTRE: ['Autre', 'آخر'] } as const
  feuille('encaissements', 'المبالغ المحصلة', ['Date', 'Client', 'Montant (DH)', 'Mode', 'Référence', 'Facture'], ['التاريخ', 'الموكل', 'المبلغ (درهم)', 'طريقة الأداء', 'المرجع', 'الفاتورة'],
    reglements.map((r) => [r.date, r.client.nom, dh(r.montantCentimes), MODE[r.mode][fr ? 0 : 1], r.reference, r.facture?.numero]))
  feuille('notes', 'الملاحظات والمهام', ['Date', 'Dossier', 'Texte', 'Tâche prévue le', 'Faite le'], ['التاريخ', 'رقم الملف', 'النص', 'موعد المهمة', 'أُنجزت يوم'],
    notes.map((n) => [n.createdAt, n.dossier?.numeroDossier, n.texte, n.echeance, n.faiteAt]))
  feuille('proces-verbaux-et-executions', 'المحاضر وتنفيذ التأمين', ['Type', 'Numéro', 'Dossier', 'Client', 'Compagnie ou service', 'Date', 'Étape', 'Note', 'Reçu (DH)', 'Référence'], ['النوع', 'الرقم', 'رقم الملف', 'الموكل', 'الشركة أو المصلحة', 'التاريخ', 'المرحلة', 'ملاحظة', 'المبلغ المتوصل به (درهم)', 'المرجع'],
    suivis.flatMap((s) => s.etapes.map((e) => [s.type === 'PV' ? (fr ? 'Procès-verbal' : 'محضر') : (fr ? 'Assurance' : 'تأمين'), s.numero, s.dossier?.numeroDossier, s.client?.nom, s.compagnie ?? s.service, e.date, NOM_STATUT[e.statut][fr ? 1 : 0], e.note, e.montantCentimes == null ? null : dh(e.montantCentimes), e.reference])))
  zip.file('donnees.json', JSON.stringify({ exporteLe: new Date(), compte, dossiers, documents, conversations, clients, factures, reglements, memoire, notes, pieces, suivis, liens }, null, 2))
}
