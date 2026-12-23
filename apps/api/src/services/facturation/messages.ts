import type { FactureComplete } from './factures'
import { dateDue, resteDu } from './factures'
import { jourFacture, montant, titreFacture } from './documentFacture'
import { autreLangue, enLangue, type Langue } from './langue'
import type { Etape } from './procedure'
import { joursCalendaires } from '../../utils/dateMaroc'

/** Messages au CLIENT, dans la langue de la facture. Aucun détail du dossier : seulement la facture. */
// Dans une phrase arabe (WhatsApp, e-mail), dates et numéros gardent leur sens de lecture
const ltr = (s: string) => `\u2066${s}\u2069`

/** Repères que l'avocat peut placer dans son propre message. */
export const REPERES = ['{client}', '{facture}', '{reste}', '{echeance}', '{lien}'] as const

export function modeleMessage(niveau: number, langue: Langue, enRetard: boolean): string {
  if (langue === 'fr') {
    return [
      `Bonjour {client},\n\nVeuillez trouver votre {facture}. Montant à régler : {reste}, au plus tard le {echeance}.\n\nLa consulter et la télécharger :\n{lien}`,
      enRetard
        ? `Bonjour {client},\n\nSauf erreur de notre part, il reste {reste} à régler sur la {facture}, échue le {echeance}. Si le paiement est déjà parti, merci de ne pas tenir compte de ce message.\n\nLa facture :\n{lien}`
        : `Bonjour {client},\n\nPetit rappel : la {facture} arrive à échéance le {echeance}. Montant à régler : {reste}.\n\nLa facture :\n{lien}`,
      `Bonjour {client},\n\nNous revenons vers vous au sujet de la {facture}, échue le {echeance} : {reste} restent à régler. Pouvez-vous nous indiquer la date prévue du paiement ? En cas de difficulté, nous pouvons convenir d’un échéancier.\n\nLa facture :\n{lien}`,
      `Bonjour {client},\n\nMalgré nos rappels, la {facture}, échue le {echeance}, n’est pas soldée : {reste} restent dus. Merci de procéder au règlement ou de nous appeler sous 8 jours.\n\nLa facture :\n{lien}`,
    ][niveau]
  }
  return [
    'السلام عليكم {client}،\n\nتجدون رفقته {facture}. المبلغ الواجب أداؤه: {reste}، في أجل أقصاه {echeance}.\n\nللاطلاع عليها وتحميلها:\n{lien}',
    enRetard
      ? 'السلام عليكم {client}،\n\nنذكركم، ما لم يكن هناك خطأ من جانبنا، بأن مبلغ {reste} ما زال مستحقاً عن {facture} التي حلّ أجلها في {echeance}. إذا تم الأداء، فلا تأخذوا هذه الرسالة بعين الاعتبار.\n\nالفاتورة:\n{lien}'
      : 'السلام عليكم {client}،\n\nتذكير بسيط: يحل أجل أداء {facture} في {echeance}. المبلغ الواجب أداؤه: {reste}.\n\nالفاتورة:\n{lien}',
    'السلام عليكم {client}،\n\nنعود إليكم بخصوص {facture} التي حلّ أجلها في {echeance}، حيث ما زال مبلغ {reste} مستحقاً. نرجو إخبارنا بالتاريخ المتوقع للأداء. وإذا كانت لديكم صعوبة، يمكن الاتفاق على أداء مجزأ.\n\nالفاتورة:\n{lien}',
    'السلام عليكم {client}،\n\nرغم تذكيراتنا السابقة، ما زال مبلغ {reste} مستحقاً عن {facture} التي حلّ أجلها في {echeance}. نرجو الأداء أو الاتصال بنا خلال 8 أيام.\n\nالفاتورة:\n{lien}',
  ][niveau]
}

export function messageFacture(f: FactureComplete, niveau: number, lien: string, perso?: Etape['message']): { sujet: string; texte: string; langue: Langue; signature: string } {
  const langue = enLangue(f.langue), due = dateDue(f)
  const iso = langue === 'ar' ? ltr : (s: string) => s
  const emetteur = (f.emetteur ?? {}) as { nom?: string }, dest = (f.destinataire ?? {}) as { nom?: string }
  const nomFacture = langue === 'fr' ? titreFacture(f, 'fr').replace(/^./, (c) => c.toLowerCase()) : `${f.type === 'FACTURE' ? 'الفاتورة' : 'مذكرة الأتعاب'} رقم ${ltr(f.numero ?? '')}`
  const valeurs: Record<string, string> = {
    client: dest.nom ?? f.client.nom, facture: nomFacture, echeance: iso(jourFacture(due)), lien, // jamais entouré de caractères de sens : WhatsApp les collerait à l'adresse
    reste: `${iso(montant(Math.max(0, resteDu(f))).replace(/\u00a0/g, ' '))} ${langue === 'fr' ? 'DH' : 'درهم'}`,
  }
  const signature = emetteur.nom ?? ''
  const modele = perso?.[langue] || modeleMessage(niveau, langue, joursCalendaires(due) < 0)
  // Un nom resté dans l'autre alphabet ne s'invite pas dans la salutation : « Bonjour, »
  let corps = (autreLangue(valeurs.client, langue) ? modele.replace(/ \{client\}/g, '') : modele).replace(/\{(client|facture|reste|echeance|lien)\}/g, (_, k: string) => valeurs[k])
  if (!modele.includes('{lien}')) corps += `\n\n${valeurs.lien}` // la facture reste toujours accessible
  const titre = titreFacture(f, langue)
  const sujet = langue === 'fr' ? (niveau === 0 ? titre : niveau === 3 ? `Dernier rappel : ${titre}` : `Rappel : ${titre}`) : niveau === 0 ? titre : niveau === 3 ? `تذكير أخير: ${titre}` : `تذكير: ${titre}`
  return { sujet: signature ? `${sujet} · ${signature}` : sujet, texte: `${corps}${signature ? `\n\n${langue === 'fr' ? 'Cordialement,' : 'مع التحية،'}\n${signature}` : ''}`, langue, signature }
}
