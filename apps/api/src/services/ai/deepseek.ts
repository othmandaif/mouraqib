import { logger } from '../../utils/logger'

const BASE_URL = (process.env.DEEPSEEK_URL || 'https://api.deepseek.com/v1').replace(/\/+$/, '')
// « deepseek-chat » et « deepseek-reasoner » sont retirés par DeepSeek depuis le 24/07/2026 (api-docs.deepseek.com/updates) :
// un ancien réglage est remplacé par le modèle actuel équivalent.
const DEMANDE = process.env.DEEPSEEK_MODEL || 'deepseek-flash'
const MODEL = ['deepseek-chat', 'deepseek-reasoner'].includes(DEMANDE) ? 'deepseek-flash' : DEMANDE
/** Réponse directe, comme « deepseek-chat » : sans ce réglage, les modèles actuels réfléchissent d'abord (lent, plus cher). */
const SANS_REFLEXION = { thinking: { type: 'disabled' } }
const API_KEY = process.env.DEEPSEEK_API_KEY
/** Offre Premium : modèle le plus puissant, qui raisonne avant de répondre (environ dix fois plus cher). */
const MODEL_PREMIUM = process.env.DEEPSEEK_MODEL_PREMIUM || 'deepseek-v4-pro'

/** Modèle et longueur d'un appel. Le raisonnement compte dans max_tokens : sans marge, la réponse serait coupée. */
function reglages(premium: boolean | undefined, maxTokens: number, raisonner = true) {
  if (!premium) return { model: MODEL, max_tokens: maxTokens, ...SANS_REFLEXION }
  return raisonner ? { model: MODEL_PREMIUM, max_tokens: maxTokens + 8000, thinking: { type: 'enabled' } } : { model: MODEL_PREMIUM, max_tokens: maxTokens * 2, ...SANS_REFLEXION }
}

/** Modèle Premium refusé ou saturé avant le premier mot : la demande repart avec le modèle habituel, l'avocat a sa réponse. */
async function avecRepli<T>(premium: boolean | undefined, signal: AbortSignal | undefined, fn: (premium: boolean) => Promise<T>): Promise<T> {
  if (!premium) return fn(false)
  try { return await fn(true) } catch (e) {
    if (signal?.aborted || e instanceof FluxInterrompu) throw e
    logger.warn(`Modèle Premium indisponible, modèle habituel: ${(e as Error).message}`)
    return fn(false)
  }
}
/** Le flux s'est coupé après le début de la réponse : la relancer l'écrirait deux fois. */
class FluxInterrompu extends Error {}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface AskOptions {
  json?: boolean        // force une réponse JSON parsable
  temperature?: number  // défaut 0.3 (analyse) ; chat → 0.6
  maxTokens?: number
  timeoutMs?: number    // défaut 60 s ; court pour les petites décisions (routage du chat)
  tentatives?: number   // défaut 2
  premium?: boolean     // offre Premium : modèle le plus puissant
}

function ensureKey() {
  if (!API_KEY) {
    throw new Error('DEEPSEEK_API_KEY manquante dans .env')
  }
}

/**
 * Appel simple (non-stream). Retourne le texte de la réponse.
 * Si options.json = true, parse et retourne l'objet (avec nettoyage des ```json).
 */
export async function askDeepseek<T = string>(system: string, user: string, options: AskOptions = {}): Promise<T> {
  return avecRepli(options.premium, undefined, (premium) => demander<T>(system, user, premium ? { ...options, premium, tentatives: 1, timeoutMs: 150_000 } : { ...options, premium }))
}

async function demander<T>(system: string, user: string, options: AskOptions): Promise<T> {
  ensureKey()
  const { json = false, temperature = 0.3, maxTokens = 1500, timeoutMs = 60_000, tentatives = 2 } = options

  const body: Record<string, unknown> = {
    ...reglages(options.premium, maxTokens),
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    temperature,
  }
  if (json) body.response_format = { type: 'json_object' }

  let lastErr: unknown
  for (let attempt = 1; attempt <= tentatives; attempt++) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), timeoutMs)
      const res = await fetch(`${BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      })
      clearTimeout(timer)

      if (!res.ok) {
        const txt = await res.text().catch(() => '')
        throw new Error(`DeepSeek ${res.status}: ${txt.slice(0, 200)}`)
      }

      const data = (await res.json()) as any
      const content: string = data?.choices?.[0]?.message?.content ?? ''

      if (!json) return content as T

      // Parsing JSON robuste (au cas où le modèle entoure de ```json)
      const cleaned = content.replace(/```json\s*|\s*```/g, '').trim()
      try {
        return JSON.parse(cleaned) as T
      } catch {
        // tentative : extraire le premier objet {...}
        const m = cleaned.match(/\{[\s\S]*\}/)
        if (m) return JSON.parse(m[0]) as T
        throw new Error('Réponse DeepSeek non parsable en JSON')
      }
    } catch (err) {
      lastErr = err
      logger.warn(`DeepSeek tentative ${attempt} échouée:`, err)
      if (attempt < tentatives) await new Promise((r) => setTimeout(r, 1200))
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Échec DeepSeek')
}

/**
 * Appel en streaming (pour le chat). Appelle onToken pour chaque fragment.
 * Retourne le texte complet à la fin.
 */
export async function streamDeepseek(messages: ChatMessage[], onToken: (chunk: string) => void, options: OptionsFlux = {}): Promise<string> {
  return avecRepli(options.premium, options.signal, (premium) => ecouter(messages, onToken, { ...options, premium }))
}
interface OptionsFlux { temperature?: number; maxTokens?: number; signal?: AbortSignal; premium?: boolean }

async function ecouter(messages: ChatMessage[], onToken: (chunk: string) => void, options: OptionsFlux): Promise<string> {
  ensureKey()
  const { temperature = 0.6, maxTokens = 1500, signal } = options

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({ ...reglages(options.premium, maxTokens), messages, temperature, stream: true }),
    signal, // l'avocat ferme la page : on arrête la génération (et la facturation)
  })

  if (!res.ok || !res.body) {
    const txt = await res.text().catch(() => '')
    throw new Error(`DeepSeek stream ${res.status}: ${txt.slice(0, 200)}`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let full = ''
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read().catch((e) => { throw full && !signal?.aborted ? new FluxInterrompu((e as Error).message) : e })
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      const payload = trimmed.slice(5).trim()
      if (payload === '[DONE]') continue
      try {
        const json = JSON.parse(payload) as any
        const delta: string = json?.choices?.[0]?.delta?.content ?? ''
        if (delta) { full += delta; onToken(delta) }
      } catch {
        // fragment incomplet, ignoré
      }
    }
  }
  if (!full.trim() && options.premium) throw new Error('réponse vide')
  return full
}

export interface AppelOutil { id: string; type: 'function'; function: { name: string; arguments: string } }
export type MessageOutils = ChatMessage | { role: 'assistant'; content: string | null; tool_calls: AppelOutil[] } | { role: 'tool'; tool_call_id: string; content: string }
export interface Outil { type: 'function'; function: { name: string; description: string; parameters: object } }

/** Un tour de conversation avec outils : le modèle répond, ou demande des outils (exécutés par l'appelant). */
export async function appelerOutils(messages: MessageOutils[], outils: Outil[], options: OptionsOutils = {}): Promise<{ texte: string; appels: AppelOutil[] }> {
  return avecRepli(options.premium, options.signal, (premium) => tourOutils(messages, outils, { ...options, premium }))
}
interface OptionsOutils { signal?: AbortSignal; timeoutMs?: number; premium?: boolean }

async function tourOutils(messages: MessageOutils[], outils: Outil[], options: OptionsOutils): Promise<{ texte: string; appels: AppelOutil[] }> {
  ensureKey()
  const delai = AbortSignal.timeout(options.timeoutMs ?? 40_000)
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${API_KEY}` },
    body: JSON.stringify({ ...reglages(options.premium, 1500, false), messages, tools: outils, tool_choice: 'auto', temperature: 0.1 }),
    signal: options.signal ? AbortSignal.any([options.signal, delai]) : delai,
  })
  if (!res.ok) throw new Error(`DeepSeek outils ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`)
  const m = ((await res.json()) as { choices?: { message?: { content?: string | null; tool_calls?: AppelOutil[] } }[] }).choices?.[0]?.message
  return { texte: m?.content ?? '', appels: (m?.tool_calls ?? []).filter((a) => a?.function?.name) }
}

/** Tronque une liste d'événements pour rester sous une limite de caractères. */
export function limiterTexte(textes: string[], maxChars = 6000): string {
  let out = ''
  for (const t of textes) {
    if (out.length + t.length > maxChars) break
    out += t + '\n'
  }
  return out.trim()
}