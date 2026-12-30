import axios from 'axios'
import { logger } from '../../utils/logger'

/**
 * WAHA : notre propre passerelle WhatsApp (conteneur Docker, voir docs/WAHA.md).
 * Active dès que WAHA_URL est renseigné ; vide = API Meta. Variables relues à chaque appel.
 * WAHA n'est pas une API officielle de WhatsApp : on vérifie le destinataire et on espace les envois.
 */
const conf = () => ({
  url: (process.env.WAHA_URL ?? '').replace(/\/+$/, ''),
  cle: process.env.WAHA_API_KEY ?? '',
  session: process.env.WAHA_SESSION || 'default',
})
const entetes = () => ({ 'X-Api-Key': conf().cle })

export const wahaActif = (): boolean => !!conf().url

/** Codes d'échec propres à WAHA (négatifs : aucun conflit avec les codes Meta). */
export const WAHA_DECONNECTE = -2
export const WAHA_NUMERO_SANS_WHATSAPP = -3
/** Trop de nouveaux destinataires aujourd'hui : à renvoyer demain, sans compter une tentative. */
export const WAHA_REPORTE = -4

/** true seulement si le téléphone est relié (session WORKING). */
export async function wahaConnecte(): Promise<boolean> {
  const { url, session } = conf()
  try {
    const r = await axios.get(`${url}/api/sessions/${session}`, { headers: entetes(), timeout: 5_000 })
    return r.data?.status === 'WORKING'
  } catch {
    return false
  }
}

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms))
let prochainEnvoi = 0

/** Pause de 1,5 à 3,5 s entre deux messages : une rafale fait bloquer le numéro. */
async function attendreSonTour(): Promise<void> {
  const maintenant = Date.now()
  const depart = Math.max(maintenant, prochainEnvoi)
  prochainEnvoi = depart + 1_500 + Math.random() * 2_000
  if (depart > maintenant) await attendre(depart - maintenant)
}

/** Carte illustrée : l'image et sa courte légende remplacent le texte complet. */
export interface Carte { image: Buffer; legende: string }

/** Envoie un texte, ou la carte si elle est fournie (WAHA la refuse : le texte part à la place). Renvoie null si l'envoi est accepté, sinon un code d'échec. `priorite` : sans pause (code de connexion). */
export async function envoyerParWaha(numero: string, message: string, priorite = false, carte?: Carte | null): Promise<number | null> {
  const { url, cle, session } = conf()
  if (!cle) { logger.error('WhatsApp : WAHA_API_KEY absent'); return -1 }
  if (!priorite) await attendreSonTour()
  try {
    // Numéro sans WhatsApp : refusé ici (écrire à des numéros inexistants fait aussi bloquer le compte)
    const existe = await axios.get(`${url}/api/contacts/check-exists`, { params: { phone: numero, session }, headers: entetes(), timeout: 15_000 })
    if (existe.data?.numberExists === false) return WAHA_NUMERO_SANS_WHATSAPP
    const chatId = existe.data?.chatId ?? `${numero}@c.us`
    if (carte) {
      try {
        await axios.post(
          `${url}/api/sendImage`,
          { session, chatId, caption: carte.legende, file: { mimetype: 'image/jpeg', filename: 'malafipro.jpg', data: carte.image.toString('base64') } },
          { headers: entetes(), timeout: 40_000 }
        )
        return null
      } catch (error: any) {
        const http = error?.response?.status
        // Sans réponse, l'image est peut-être partie : renvoyer le texte ferait un doublon
        if (!http || http === 401 || http === 422) throw error
        logger.warn(`WhatsApp : carte refusée par WAHA (HTTP ${http}), envoi du texte`)
      }
    }
    await axios.post(
      `${url}/api/sendText`,
      { session, chatId, text: message, linkPreview: false },
      { headers: entetes(), timeout: 20_000 }
    )
    return null
  } catch (error: any) {
    const http = error?.response?.status
    // Jamais le numéro ni le texte dans les journaux
    logger.error(`WhatsApp refusé par WAHA : HTTP ${http ?? '?'} — ${error?.response?.data?.status ?? error?.code ?? 'erreur'}`)
    if (http === 401) return -1
    return http === 422 || !http ? WAHA_DECONNECTE : 0
  }
}
