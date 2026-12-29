'use client'

import { useState, useEffect, useCallback } from 'react'
import { apiFetch, apiGet, lireCache, marquerConnecte, marquerDeconnecte, marquerSortie, estConnecte } from '@/lib/api'
import { changerLangue, langueCourante, type Langue, pageConnexion } from '@/lib/langue'

export interface User {
  id: string
  email: string
  nom: string
  prenom: string
  telephone?: string | null
  whatsappNumero?: string | null
  whatsappVerifie: boolean
  role: string
  deuxFacteurs?: boolean
  motDePasseChangeAt?: string | null
  doitChangerMdp?: boolean // mot de passe provisoire : page de changement obligatoire
  suppressionDemandeeAt?: string | null
  createdAt?: string
  cabinet?: { id: string; nom: string } | null
  barreau?: string | null
  /** Abonnement payé terminé : AppShell n'affiche que l'écran « compte bloqué ». */
  bloque?: boolean
  /** Droits accordés par le responsable du cabinet (SUPPRESSION_DOSSIERS, CRM, FACTURATION, IA). */
  droits?: string[]
  /** Photo de profil (data URL 192 px) */
  avatar?: string | null
  /** Langue de l'interface (Paramètres) */
  langue?: Langue
}

/** Applique la langue du compte sur cet appareil. recharger : la page déjà affichée est dans l'autre langue. */
export function suivreLangue(u: User | null | undefined, recharger: boolean) {
  if (!u?.langue || u.langue === langueCourante()) return
  // Page dont la langue est fixée par l'adresse (/login, /fr/…, pages publiques) : on ne la change pas. Avant, un compte
  // français sur /login rechargeait la page en français, le script la remettait en arabe, et ainsi de suite (bascule sans fin).
  // (data-langue-adresse = chemin de la page chargée ; après une navigation interne vers l'app, il ne correspond plus.)
  const ici = decodeURIComponent(window.location.pathname).replace(/\/$/, '') || '/'
  if (recharger && document.documentElement.getAttribute('data-langue-adresse') === ici) return
  changerLangue(u.langue)
  if (recharger) window.location.reload()
}

/** Le compte a-t-il ce droit ? (absent = ancienne réponse de l'API : tout est permis, l'API contrôle de toute façon) */
export const aDroit = (user: User | null | undefined, droit: string) => !user?.droits || user.droits.includes(droit)

/** Comptes sans dossiers : administrateur et commercial. */
export const estEquipe = (role?: string) => role === 'ADMIN' || role === 'COMMERCIAL'
/** Première page selon le rôle. */
export const accueilDe = (role?: string) => (role === 'ADMIN' ? '/admin' : role === 'COMMERCIAL' ? '/commercial' : '/dashboard')

type LoginResult = { user: User } | { deuxFacteurs: true; ticket: string }

export function useAuth() {
  // Plusieurs composants appellent useAuth : /auth/me est partagé (une requête) et mis en cache
  const [user, setUser] = useState<User | null>(() => lireCache<User>('/auth/me') ?? null)
  const [loading, setLoading] = useState(() => lireCache('/auth/me') === undefined)

  const refresh = useCallback(() => apiGet<User>('/auth/me').then((u) => { suivreLangue(u, true); setUser(u) }), [])

  useEffect(() => {
    // Visiteur jamais connecté sur cet appareil : pas d'appel /auth/me (pas de 401 en boucle)
    if (!estConnecte()) { setLoading(false); return }
    // Coupure réseau ou serveur indisponible : on ne déconnecte jamais (un jeton invalide = 401, géré par
    // apiFetch). On réessaie au retour du réseau ou toutes les 10 s ; l'utilisateur en cache reste affiché.
    let fini = false
    let minuterie: ReturnType<typeof setTimeout> | undefined
    const essayer = () => {
      clearTimeout(minuterie)
      refresh()
        .then(() => { fini = true; setLoading(false) })
        .catch(() => { if (!fini && estConnecte()) minuterie = setTimeout(essayer, 10_000) })
    }
    essayer()
    const relancer = () => { if (!fini) essayer() } // « إعادة المحاولة » ou retour du réseau
    window.addEventListener('online', relancer)
    window.addEventListener('mp:reessayer', relancer)
    return () => { fini = true; clearTimeout(minuterie); window.removeEventListener('online', relancer); window.removeEventListener('mp:reessayer', relancer) }
  }, [refresh])

  /** Renvoie `{ deuxFacteurs, ticket }` quand un code WhatsApp est requis (voir `verifier2fa`). */
  const login = async (email: string, password: string, seSouvenir?: boolean) => {
    const data = await apiFetch<LoginResult>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, seSouvenir }),
    })
    if ('deuxFacteurs' in data) return data
    marquerConnecte()
    suivreLangue(data.user, false) // la page suivante s'affiche déjà dans la langue du compte
    setUser(data.user)
    return data.user
  }

  const verifier2fa = async (ticket: string, code: string) => {
    const data = await apiFetch<{ user: User }>('/auth/login/2fa', {
      method: 'POST',
      body: JSON.stringify({ ticket, code }),
    })
    marquerConnecte()
    suivreLangue(data.user, false)
    setUser(data.user)
    return data.user
  }

  const logout = async () => {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {})
    marquerDeconnecte()
    marquerSortie()
    setUser(null)
    window.location.href = pageConnexion()
  }

  return { user, loading, login, verifier2fa, logout, refresh }
}
