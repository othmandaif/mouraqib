import axios from 'axios'
import { logger } from '../../utils/logger'
import { envoyerParWaha, wahaActif, wahaConnecte, WAHA_REPORTE, type Carte } from './waha'
import { normaliserNumero } from './numero'
import { dejaContacte, noterContact, quotaAtteint, PIED_PREMIER_MESSAGE } from './premierContact'
import type { Bulletin } from '../alerts/bulletin'
import { htmlVersJpeg } from '../facturation/pdf'

const META_API_URL = 'https://graph.facebook.com/v19.0'

/**
 * Meta n'accepte le texte libre que dans les 24 h qui suivent un message de l'avocat. Pour les
 * alertes (envoyées à l'initiative de l'app), il faut des MODÈLES approuvés : leurs noms se règlent
 * par variables d'environnement (textes à créer : docs/MODELES_WHATSAPP.md). Sans nom configuré,
 * le texte libre est utilisé (développement, ou avocat qui vient d'écrire).
 */
const MODELES = {
  delai: process.env.WA_TPL_DELAI,
  digest: process.env.WA_TPL_DIGEST,
  code: process.env.WA_TPL_CODE,
}
const LANGUE_MODELES = process.env.WA_TPL_LANGUE ?? 'ar'
type Modele = { nom: string | undefined; params: string[]; code?: boolean; urgent?: boolean }
// Meta refuse retours à la ligne, tabulations et plus de 4 espaces dans un paramètre
const param = (t: string) => t.replace(/\s*\n+\s*/g, ' · ').replace(/\t/g, ' ').replace(/ {4,}/g, '   ').slice(0, 900)

export class WhatsAppService {
  private phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!
  private accessToken = process.env.WHATSAPP_ACCESS_TOKEN!
  /** Code d'erreur Meta du dernier échec (diagnostic : affiché à l'avocat pour l'envoi du code). */
  derniereErreur: number | null = null

  /** Peut-on envoyer maintenant ? WAHA : téléphone relié. Meta : toujours (les erreurs viennent à l'envoi). */
  async pret(): Promise<boolean> {
    return wahaActif() ? wahaConnecte() : true
  }

  /** Notification d'un avocat : carte illustrée avec WAHA (texte seul si l'image échoue), modèle avec Meta. */
  async envoyerBulletin(telephone: string, b: Bulletin): Promise<boolean> {
    const modele: Modele = { nom: b.urgent ? MODELES.delai : MODELES.digest, urgent: b.urgent, params: b.params }
    return this.envoyer(telephone, b.texte, modele, false, async () => ({ image: await htmlVersJpeg(b.html, 540), legende: b.legende }))
  }

  async envoyerCodeVerification(telephone: string, code: string): Promise<boolean> {
    const lisible = `${code.slice(0, 3)} ${code.slice(3)}`
    return this.envoyer(telephone, `*رمز ملفاتي: ${lisible}*\nصالح لمدة 10 دقائق. لا تشاركوه مع أحد.`, { nom: MODELES.code, params: [code], code: true })
  }

  /** Envoi public d'un texte brut. */
  async envoyerTexte(telephone: string, message: string): Promise<boolean> {
    return this.envoyer(telephone, message)
  }

  /** Message au CLIENT d'un avocat (facture, relance) : sans le pied « numéro officiel de vos alertes », écrit pour l'avocat. */
  async envoyerAuClient(telephone: string, message: string): Promise<boolean> {
    return this.envoyer(telephone, message, undefined, true)
  }

  private async envoyer(telephone: string, message: string, modele?: Modele, client = false, carte?: () => Promise<Carte>): Promise<boolean> {
    // « 0612… » → 212612… ; « 00212… » → 212… (avant : « 00212… » devenait « 2120212… », numéro faux)
    const numero = normaliserNumero(telephone)
    this.derniereErreur = null
    if (wahaActif()) {
      // Codes et délais à 48 h : jamais retenus par le plafond de nouveaux destinataires
      const nouveau = !(await dejaContacte(numero))
      if (nouveau && !modele?.code && !modele?.urgent && (await quotaAtteint())) { this.derniereErreur = WAHA_REPORTE; return false }
      const pied = nouveau && !modele?.code && !client ? PIED_PREMIER_MESSAGE : ''
      // WAHA_IMAGES=0 : texte seul
      const image = carte && process.env.WAHA_IMAGES !== '0'
        ? await carte().catch((e) => { logger.warn(`Carte WhatsApp non dessinée, texte seul : ${(e as Error).message}`); return null })
        : null
      this.derniereErreur = await envoyerParWaha(numero, message + pied, modele?.code, image && { ...image, legende: image.legende + pied }) // texte libre : pas de modèles avec WAHA
      if (nouveau && this.derniereErreur === null) await noterContact(numero)
      return this.derniereErreur === null
    }
    if (!this.phoneNumberId || !this.accessToken) {
      logger.error('WhatsApp : WHATSAPP_PHONE_NUMBER_ID ou WHATSAPP_ACCESS_TOKEN absent')
      this.derniereErreur = -1
      return false
    }
    const contenu = modele?.nom
      ? {
          type: 'template',
          template: {
            name: modele.nom,
            language: { code: LANGUE_MODELES },
            components: [
              { type: 'body', parameters: modele.params.map((t) => ({ type: 'text', text: param(t) })) },
              // Modèle d'authentification : bouton « copier le code »
              ...(modele.code ? [{ type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: modele.params[0] }] }] : []),
            ],
          },
        }
      : { type: 'text', text: { body: message, preview_url: false } }

    try {
      const response = await axios.post(
        `${META_API_URL}/${this.phoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: numero,
          ...contenu,
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 15_000, // Meta lent : on n'immobilise pas la file d'envoi
        }
      )
      logger.debug(`WhatsApp envoyé: HTTP ${response.status}`)
      return response.status === 200
    } catch (error: any) {
      const e = error?.response?.data?.error
      this.derniereErreur = typeof e?.code === 'number' ? e.code : 0
      // Code Meta journalisé en clair (jamais le numéro) : 190 jeton, 131030 numéro non autorisé, 131047 hors 24 h…
      logger.error(`WhatsApp refusé par Meta : code ${e?.code ?? '?'}${e?.error_subcode ? `/${e.error_subcode}` : ''} — ${e?.message ?? error.message}`)
      return false
    }
  }
}
