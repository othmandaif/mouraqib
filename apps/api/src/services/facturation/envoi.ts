import { Prisma } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { logger } from '../../utils/logger'
import { emailConfigure, envoyerEmail, messageSimple } from '../email/emailService'
import { WhatsAppService } from '../whatsapp/whatsappService'
import { wahaActif, WAHA_NUMERO_SANS_WHATSAPP, WAHA_REPORTE } from '../whatsapp/waha'
import { normaliserNumero } from '../whatsapp/numero'
import { ErreurMetier, dateDue, espaceDe, lireFacture, partiesFacture, resteDu, type Acteur, type FactureComplete } from './factures'
import { htmlFacture, titreFacture } from './documentFacture'
import { htmlVersPdf } from './pdf'
import { jetonFacture, lienFacture } from './lienFacture'
import { messageFacture } from './messages'
import { lireProcedure, prochaineEtape, type Canal, type Etape, type MessagePasse, type Procedure } from './procedure'
import { enLangue } from './langue'

const whatsapp = new WhatsAppService()
export const canauxDisponibles = () => ({ email: emailConfigure(), service: wahaActif() })

export const numeroClient = (tel: string | null): string | null => {
  const n = tel ? normaliserNumero(tel) : ''
  return /^\d{10,15}$/.test(n) ? n : null
}

export async function pdfFacture(f: FactureComplete, profil: object | null = null): Promise<{ nom: string; contenu: Buffer }> {
  const { emetteur, destinataire } = await partiesFacture(f, profil)
  const contenu = await htmlVersPdf(htmlFacture(f, emetteur, destinataire))
  return { nom: `${titreFacture({ type: f.type, numero: null }, enLangue(f.langue)).replace(/['’]/g, ' ')} ${f.numero ?? ''}`.trim().replace(/\s+/g, '-') + '.pdf', contenu }
}

/** Relances déjà faites ; trois échecs de suite comptent comme une étape passée (l'avocat voit l'échec dans la liste). */
export const messagesPasses = (f: FactureComplete): MessagePasse[] =>
  f.relances.map((r) => ({ niveau: r.niveau, etape: r.etape, statut: r.statut === 'ECHEC' && r.essais >= 3 ? 'ENVOYEE' : r.statut, createdAt: r.createdAt }))

export function etapeSuivante(f: FactureComplete, p: Procedure, due: Date, maintenant = new Date()) {
  const s = prochaineEtape(p.etapes, due, messagesPasses(f), maintenant)
  return s && { ...s, canal: p.etapes[s.rang].canal, ton: p.etapes[s.rang].ton }
}

export interface ResultatEnvoi { statut: 'ENVOYEE' | 'ECHEC' | 'A_OUVRIR'; canal: Canal; erreur?: string; url?: string }
interface Demande { niveau: number; canal: Canal; texte?: string; perso?: Etape['message']; etape?: number | null; automatique?: boolean; cle?: string }

/**
 * Envoie la facture ou une relance au client. La trace est créée AVANT l'envoi (clé unique pour les étapes automatiques) :
 * un arrêt du serveur au mauvais moment ne fait jamais partir deux fois le même message.
 */
export async function envoyerAuClient(f: FactureComplete, p: Procedure, d: Demande, userId: string): Promise<ResultatEnvoi> {
  if (f.statut !== 'EMISE' || f.type === 'AVOIR') throw new ErreurMetier(409, 'FACTURE_NON_EMISE', 'Seule une facture émise peut être envoyée')
  if (d.niveau > 0 && resteDu(f) <= 0) throw new ErreurMetier(409, 'FACTURE_SOLDEE', 'Facture déjà réglée')
  const langue = enLangue(f.langue), lien = lienFacture(f.id, langue)
  const m = messageFacture(f, d.niveau, lien, d.perso)
  const texte = d.texte?.trim() || m.texte
  const numero = numeroClient(f.client.telephone)

  if (d.canal === 'WHATSAPP' && p.whatsappMode === 'PERSONNEL') {
    // WhatsApp de l'avocat : l'interface ouvre la conversation, message prêt. La trace est notée ici.
    await prisma.relanceFacture.create({ data: { factureId: f.id, userId, niveau: d.niveau, canal: 'WHATSAPP', etape: d.etape ?? null } })
    return { statut: 'A_OUVRIR', canal: 'WHATSAPP', url: `https://wa.me/${numero ?? ''}?text=${encodeURIComponent(texte)}` }
  }
  if (d.canal === 'EMAIL' && !f.client.email) throw new ErreurMetier(422, 'SANS_EMAIL', "Le client n'a pas d'adresse e-mail")
  if (d.canal === 'EMAIL' && !emailConfigure()) throw new ErreurMetier(503, 'EMAIL_NON_CONFIGURE', "L'envoi d'e-mails n'est pas configuré")
  if (d.canal === 'WHATSAPP' && !numero) throw new ErreurMetier(422, 'SANS_TELEPHONE', "Le client n'a pas de numéro valide")
  if (d.canal === 'WHATSAPP' && !wahaActif()) throw new ErreurMetier(503, 'WHATSAPP_NON_CONFIGURE', "WhatsApp n'est pas relié")

  const trace = await prendreTrace(f, d, userId)
  if (!trace) throw new ErreurMetier(409, 'DEJA_ENVOYE', 'Ce message vient de partir')
  let erreur: string | null = null
  try {
    if (d.canal === 'EMAIL') {
      const emetteur = (f.emetteur ?? {}) as { nom?: string; email?: string | null }
      const mail = messageSimple({
        langue, sujet: m.sujet, titre: titreFacture(f, langue), enTete: emetteur.nom,
        // Le lien devient un bouton : la phrase qui le portait disparaît du corps HTML
        lignes: texte.split(/\n{2,}/).filter((l) => !l.includes(jetonFacture(f.id))),
        bouton: { texte: langue === 'fr' ? 'Voir la facture' : 'عرض الفاتورة', url: lien },
        pied: langue === 'fr' ? 'Envoyé par votre avocat avec MalafiPro. Répondez à cet e-mail pour lui écrire.' : 'أرسلها محاميكم عبر ملفاتي. أجيبوا على هذا البريد لمراسلته.',
      })
      const ok = await envoyerEmail({ ...mail, to: f.client.email!, nomExpediteur: emetteur.nom, repondreA: emetteur.email, piecesJointes: [await pdfFacture(f)] })
      if (!ok) erreur = 'EMAIL_REFUSE'
    } else if (!(await whatsapp.envoyerAuClient(numero!, texte))) {
      erreur = whatsapp.derniereErreur === WAHA_NUMERO_SANS_WHATSAPP ? 'SANS_WHATSAPP' : whatsapp.derniereErreur === WAHA_REPORTE ? 'REPORTE' : 'WHATSAPP_REFUSE'
    }
  } catch (e) {
    logger.error(`Envoi de facture échoué: ${(e as Error).message}`)
    erreur = 'ERREUR_ENVOI'
  }
  // Plafond de nouveaux destinataires : ce n'est pas un essai raté, l'étape sera reprise demain
  await prisma.relanceFacture.update({ where: { id: trace.id }, data: erreur ? { statut: 'ECHEC', erreur, ...(erreur === 'REPORTE' ? { essais: Math.max(0, trace.essais - 1) } : {}) } : { statut: 'ENVOYEE', erreur: null, createdAt: new Date() } })
  return erreur ? { statut: 'ECHEC', canal: d.canal, erreur } : { statut: 'ENVOYEE', canal: d.canal }
}

/** Réserve l'envoi. null = le même message est déjà parti ou en train de partir. */
async function prendreTrace(f: FactureComplete, d: Demande, userId: string) {
  const data = { userId, canal: d.canal, statut: 'EN_COURS', erreur: null, etape: d.etape ?? null, automatique: !!d.automatique }
  if (d.cle) {
    const existante = f.relances.find((r) => r.cle === d.cle)
    if (existante) {
      const r = await prisma.relanceFacture.updateMany({ where: { id: existante.id, statut: 'ECHEC', essais: existante.essais }, data: { ...data, essais: { increment: 1 } } })
      return r.count ? { id: existante.id, essais: existante.essais + 1 } : null
    }
  } else {
    // Double clic ou deux membres du cabinet : pas deux fois le même message en une minute
    const recent = await prisma.relanceFacture.count({ where: { factureId: f.id, niveau: d.niveau, canal: d.canal, statut: { in: ['EN_COURS', 'ENVOYEE'] }, createdAt: { gte: new Date(Date.now() - 60_000) } } })
    if (recent) return null
  }
  try {
    return await prisma.relanceFacture.create({ data: { ...data, factureId: f.id, niveau: d.niveau, cle: d.cle ?? null }, select: { id: true, essais: true } })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return null
    throw e
  }
}

/** Relance ou envoi demandé par l'avocat. `etape` : la relance à la main prend la place de l'étape suivante. */
export async function envoyerALaDemande(a: Acteur, factureId: string, d: { niveau?: number; canal: Canal; texte?: string }): Promise<ResultatEnvoi> {
  const [f, p] = await Promise.all([lireFacture(a, factureId), lireProcedure(espaceDe(a))])
  const suite = etapeSuivante(f, p, dateDue(f))
  const niveau = d.niveau ?? suite?.ton ?? 3
  return envoyerAuClient(f, p, { ...d, niveau, etape: niveau > 0 ? suite?.rang ?? null : null, perso: niveau > 0 && suite?.ton === niveau ? p.etapes[suite.rang].message : undefined }, a.userId!)
}

/** À l'émission, si l'avocat a activé l'envoi automatique. Le résultat est affiché ; un échec n'annule jamais l'émission. */
export async function envoiInitialAuto(a: Acteur, f: FactureComplete): Promise<ResultatEnvoi | null> {
  const p = await lireProcedure(espaceDe(a))
  if (!p.envoiAuto) return null
  const canal = choisirCanal(f, p, p.canalEnvoi)
  if (!canal) return { statut: 'ECHEC', canal: p.canalEnvoi, erreur: p.canalEnvoi === 'EMAIL' ? 'SANS_EMAIL' : 'A_LA_MAIN' }
  try { return await envoyerAuClient(f, p, { niveau: 0, canal, automatique: true, cle: `${f.id}:envoi` }, a.userId!) } catch (e) {
    return { statut: 'ECHEC', canal, erreur: e instanceof ErreurMetier ? e.code : 'ERREUR_ENVOI' }
  }
}

/** Canal utilisable sans l'avocat : celui qu'il a choisi, sinon l'autre. null = il faut son clic, ou un contact manque. */
export function choisirCanal(f: Pick<FactureComplete, 'client'>, p: Pick<Procedure, 'whatsappMode'>, voulu: Canal, dispo = canauxDisponibles()): Canal | null {
  const possible: Record<Canal, boolean> = {
    EMAIL: dispo.email && !!f.client.email,
    WHATSAPP: dispo.service && p.whatsappMode === 'SERVICE' && !!numeroClient(f.client.telephone),
  }
  return possible[voulu] ? voulu : possible[voulu === 'EMAIL' ? 'WHATSAPP' : 'EMAIL'] ? (voulu === 'EMAIL' ? 'WHATSAPP' : 'EMAIL') : null
}
