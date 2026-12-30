import { t } from '@/lib/langue'

const API_BASE = '/api'

/** T-07 : messages humains, dans la langue de l'interface (jamais « Erreur serveur (500) » ni un objet brut). */
export function messageErreur(status: number): string {
  if (status === 502 || status === 503 || status === 504) return t('الخادم لم يجب في الوقت. أعيدوا المحاولة بعد لحظة.')
  if (status === 404) return t('العنصر المطلوب غير موجود أو حُذف.')
  if (status === 403) return t('ليست لديكم صلاحية القيام بهذا الإجراء.')
  if (status === 409) return t('هذا العنصر موجود مسبقاً.')
  if (status === 429) return t('طلبات كثيرة في وقت قصير. انتظروا دقيقة ثم أعيدوا المحاولة.')
  if (status === 400 || status === 422) return t('بعض المعلومات غير صحيحة. راجعوا الحقول.')
  return t('حدث خطأ غير متوقع. أعيدوا المحاولة؛ وقد أُبلغ فريقنا.')
}

// Session : cookie HttpOnly posé par l'API (illisible par un script, M-16). Le navigateur ne garde ici qu'un
// indicateur « connecté » (aucun secret) pour ne pas interroger /auth/me sur les pages d'un visiteur anonyme.
const CLE_CONNECTE = 'malafipro_connecte'
const CLE_SORTIE = 'malafipro_sortie'
const ANCIENNES_CLES = ['malafipro_token', 'mouraqib_token'] // anciens jetons en clair : échangés une fois contre le cookie

/** En-têtes à joindre à tout fetch direct vers l'API (hors apiFetch) : protège les écritures contre le CSRF. */
export const authHeaders = (): Record<string, string> => ({ 'X-Requested-With': 'malafipro' })

export function estConnecte(): boolean {
  if (typeof window === 'undefined') return false
  try { return localStorage.getItem(CLE_CONNECTE) === '1' || ANCIENNES_CLES.some((k) => !!localStorage.getItem(k)) } catch { return false }
}

/** Après une connexion réussie (le cookie est déjà posé par la réponse). */
export function marquerConnecte() {
  try { localStorage.setItem(CLE_CONNECTE, '1'); localStorage.removeItem(CLE_SORTIE); ANCIENNES_CLES.forEach((k) => localStorage.removeItem(k)) } catch { /* navigation privée */ }
  viderCache()
}

export function marquerDeconnecte() {
  try { localStorage.removeItem(CLE_CONNECTE); ANCIENNES_CLES.forEach((k) => localStorage.removeItem(k)) } catch { /* navigation privée */ }
  viderCache() // jamais de données d'un autre compte sur un poste partagé
}

/** Déconnexion voulue : /login ne rouvre pas la session, même si l'appel de déconnexion a échoué (coupure, poste partagé). */
export function marquerSortie() { try { localStorage.setItem(CLE_SORTIE, '1') } catch { /* navigation privée */ } }
export function estSorti(): boolean { try { return localStorage.getItem(CLE_SORTIE) === '1' } catch { return false } }

/** Ancien onglet connecté avec un jeton en localStorage : échange unique contre le cookie, sans déconnexion. */
let migration: Promise<void> | null = null
function migrerAncienJeton(): Promise<void> {
  if (migration) return migration
  let ancien: string | null = null
  try { ancien = ANCIENNES_CLES.map((k) => localStorage.getItem(k)).find(Boolean) ?? null } catch { /* rien */ }
  if (!ancien) return (migration = Promise.resolve())
  migration = fetch(`${API_BASE}/auth/cookie`, { method: 'POST', headers: { Authorization: `Bearer ${ancien}`, ...authHeaders() } })
    .then((r) => { if (r.ok) marquerConnecte(); else marquerDeconnecte() })
    .catch(() => { /* réseau : on réessaiera au prochain appel */ migration = null })
  return migration
}

/* ------------------------------------------------------------------ */
/* Cache des lectures (GET) : affichage instantané au retour sur une  */
/* page, puis mise à jour en arrière-plan. Requêtes identiques        */
/* simultanées regroupées en une seule.                               */
/* ------------------------------------------------------------------ */

const cache = new Map<string, unknown>()
const enCours = new Map<string, Promise<unknown>>()

export function lireCache<T>(path: string): T | undefined {
  return cache.get(path) as T | undefined
}

export function viderCache() {
  cache.clear()
  enCours.clear()
}

/** GET partagé : une seule requête réseau à la fois par chemin ; le résultat alimente le cache. */
export function apiGet<T>(path: string): Promise<T> {
  const deja = enCours.get(path)
  if (deja) return deja as Promise<T>
  const p = apiFetch<T>(path)
    .then((d) => { cache.set(path, d); return d })
    .finally(() => enCours.delete(path))
  enCours.set(path, p)
  return p
}

function signaler(evt: string) {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(evt))
}

/**
 * Écritures en cours (POST/PATCH/PUT/DELETE), tous écrans confondus : la barre du haut (BarreProgression)
 * les suit, ainsi toute action qui prend du temps montre qu'elle a été prise en compte.
 */
let ecrituresEnCours = 0
export const nbEcrituresEnCours = () => ecrituresEnCours
function compterEcriture(delta: 1 | -1) {
  ecrituresEnCours = Math.max(0, ecrituresEnCours + delta)
  signaler('mp:ecritures')
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const ecriture = !!options.method && options.method !== 'GET'
  if (!ecriture) return requete<T>(path, options)
  compterEcriture(1)
  try { return await requete<T>(path, options) } finally { compterEcriture(-1) }
}

async function requete<T>(path: string, options: RequestInit): Promise<T> {
  if (typeof window !== 'undefined') await migrerAncienJeton()
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), // fichier : le navigateur pose l'en-tête lui-même
    ...authHeaders(),
    ...(options.headers as Record<string, string>),
  }

  // Lecture sans réponse après 25 s (réseau faible au tribunal) = coupure : sinon l'écran attend indéfiniment.
  // Pas de délai sur les écritures : un envoi lent peut avoir abouti, on ne le relance pas.
  const lecture = !options.method || options.method === 'GET'
  const signal = options.signal ?? (lecture && typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(25_000) : undefined)

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers, signal, credentials: 'same-origin' })
  } catch (e) {
    if (options.signal?.aborted) throw e // annulation voulue par l'appelant : pas une coupure
    signaler('mp:api-erreur') // hors ligne / serveur injoignable : bandeau EtatConnexion
    if (typeof navigator !== 'undefined' && !navigator.onLine) throw new Error(t('لا اتصال بالإنترنت.'))
    if (e instanceof DOMException && e.name === 'TimeoutError') throw new Error(messageErreur(504))
    throw new Error(t('تعذّر الاتصال بالخادم. تحققوا من الشبكة ثم أعيدوا المحاولة.'))
  }
  signaler(res.status >= 500 ? 'mp:api-erreur' : 'mp:api-ok')

  // 401 sur la connexion = mauvais identifiants : on laisse le formulaire afficher l'erreur
  // Une seule redirection : sur la page de connexion elle-même, on ne boucle pas.
  if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/activ') && !path.startsWith('/auth/demande')) {
    marquerDeconnecte()
    const ici = window.location.pathname
    if (!/^\/(fr\/)?(login|register|activer|demande)/.test(ici)) window.location.href = `${ici.startsWith('/fr') ? '/fr' : ''}/login?suite=${encodeURIComponent(ici)}`
    throw new Error('Non authentifié')
  }

  // Parsing JSON robuste : si un proxy/timeout renvoie du HTML (502/504),
  // res.json() jetterait une SyntaxError trompeuse. On lit d'abord en texte.
  const raw = await res.text()
  let data: any = null
  if (raw) {
    try {
      data = JSON.parse(raw)
    } catch {
      // Réponse non-JSON (page d'erreur proxy, timeout gateway, etc.)
      if (!res.ok) {
        throw Object.assign(new Error(messageErreur(res.status)), { status: res.status, data: null })
      }
      throw new Error(messageErreur(500))
    }
  }

  // Mot de passe provisoire pas encore changé : page de changement obligatoire
  if (res.status === 403 && data?.error === 'Mot de passe provisoire à changer') {
    if (!window.location.pathname.startsWith('/mot-de-passe-provisoire')) window.location.href = '/mot-de-passe-provisoire'
    throw new Error('Mot de passe provisoire à changer')
  }

  // Abonnement terminé pendant la session : AppShell relit le compte et affiche l'écran « compte bloqué »
  if (res.status === 403 && data?.code === 'COMPTE_BLOQUE') signaler('mp:compte-bloque')

  // Compte désactivé par le commercial pendant la session : retour à la connexion avec le message
  if (res.status === 403 && data?.error === 'Compte désactivé' && !path.startsWith('/auth/login')) {
    marquerDeconnecte()
    window.location.href = '/login?desactive=1'
    throw new Error('Compte désactivé')
  }

  if (!res.ok) {
    // data.error peut être une string OU un objet (Zod/Prisma).
    // On garantit une string pour ne jamais rendre un objet dans l'UI.
    const e = data?.error
    // Message du serveur seulement s'il est court et lisible ; sinon un message humain selon le statut
    // Le message de l'API reste tel quel (lib/erreurs.ts le traduit pour l'écran) ; objet ou absent → message humain
    const msg = typeof e === 'string' ? e : e ? JSON.stringify(e) : messageErreur(res.status)
    // Le statut et le corps restent lisibles par l'écran (ex. 409 « déjà ajouté » → lien vers le dossier existant)
    throw Object.assign(new Error(msg), { status: res.status, data })
  }
  return data as T
}

/* ------------------------------------------------------------------ */
/* Recherche live asynchrone (job + polling)                          */
/* ------------------------------------------------------------------ */

export interface SearchResultPayload {
  trouve: boolean
  titreAffaire: string | null
  evenements: any[]
  infosCarte: Record<string, string> | null
  parties: any[]
  expertises: string[]
  recours: any[]
  dossiersLies: any[]
  lus?: { recours?: boolean; dossiersLies?: boolean }
  erreur?: boolean
  /** 'juridiction' : la juridiction n'existe pas dans le menu de mahakim (≠ panne) */
  cause?: string
}

interface PollOptions {
  intervalMs?: number       // intervalle entre deux vérifications (défaut 2s)
  timeoutMs?: number        // abandon après ce délai total (défaut 90s)
  signal?: AbortSignal      // pour annuler le polling (ex: l'utilisateur ferme le form)
}

/**
 * Lance une recherche live puis interroge l'API jusqu'à obtenir le résultat.
 * Ne dépend d'AUCUN timeout de requête unique : chaque appel est court,
 * on répète simplement jusqu'à ce que le job soit prêt.
 */
export async function rechercherDossier(
  body: {
    anneeDossier: string
    codeRole: string
    numeroDossier: string
    courAppel: string
    tribunalPrimaire?: string
  },
  options: PollOptions = {},
): Promise<SearchResultPayload> {
  const { intervalMs = 2000, timeoutMs = 90000, signal } = options

  // 1) Démarrer le job → on reçoit un jobId immédiatement (202)
  const { jobId } = await apiFetch<{ jobId: string; statut: string }>('/dossiers/rechercher', {
    method: 'POST',
    body: JSON.stringify(body),
  })

  // 2) Polling
  const start = Date.now()
  // petite pause initiale pour laisser le worker démarrer
  await sleep(Math.min(intervalMs, 1000))

  while (true) {
    if (signal?.aborted) throw new Error('Recherche annulée')
    if (Date.now() - start > timeoutMs) {
      throw new Error("La recherche a expiré. mahakim.ma est peut-être lent ou indisponible.")
    }

    const status = await apiFetch<{ statut: string; resultat?: SearchResultPayload; error?: string }>(
      `/dossiers/rechercher/${jobId}`,
    )

    if (status.statut === 'pret' && status.resultat) {
      return status.resultat
    }
    if (status.statut === 'echec') {
      throw new Error(status.error || 'La recherche a échoué sur mahakim.ma')
    }
    if (status.statut === 'introuvable') {
      throw new Error('Recherche introuvable (expirée). Relancez.')
    }
    // statut === 'en_cours' → on attend et on réessaie
    await sleep(intervalMs)
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}