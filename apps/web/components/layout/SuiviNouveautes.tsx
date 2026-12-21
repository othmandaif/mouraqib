'use client'

// Mises à jour en direct, sans rechargement de la page : les compteurs du menu sont relus toutes les 30 s
// (onglet visible seulement) et au retour sur l'onglet. Quand le serveur signale du nouveau (alerte, dossier
// resynchronisé, délai), les données de l'écran se mettent à jour sur place (« mp:maj », voir useApi),
// et une nouvelle alerte s'annonce par un bandeau discret, comme une notification.
import { useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useToast } from '@/components/Toast'
import { t } from '@/lib/langue'

export interface Compteurs { dossiers: number; critiques: number; nonLues: number; demandes?: number; maj?: string }

const INTERVALLE_MS = 30_000

export function SuiviNouveautes({ compteurs, recompter }: { compteurs: Compteurs | null; recompter: () => Promise<void> }) {
  const { toast } = useToast()
  const router = useRouter()
  const pathname = usePathname()
  const precedent = useRef<Compteurs | null>(null)
  const ici = useRef(pathname)
  ici.current = pathname

  // Relecture périodique (onglet visible) et au retour sur l'onglet / sur le réseau
  useEffect(() => {
    let derniere = Date.now()
    const relire = () => { derniere = Date.now(); recompter().catch(() => {}) }
    const id = setInterval(() => { if (document.visibilityState === 'visible') relire() }, INTERVALLE_MS)
    // Retour sur l'onglet : relecture immédiate, sauf si la dernière date de quelques secondes
    const retour = () => { if (document.visibilityState === 'visible' && Date.now() - derniere > 5_000) relire() }
    document.addEventListener('visibilitychange', retour)
    window.addEventListener('focus', retour)
    window.addEventListener('online', relire)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', retour)
      window.removeEventListener('focus', retour)
      window.removeEventListener('online', relire)
    }
  }, [recompter])

  // Du nouveau ? (une alerte lue ici ne fait que baisser « nonLues » : rien à relire)
  useEffect(() => {
    if (!compteurs) return
    const p = precedent.current
    precedent.current = compteurs
    if (!p) return
    const nouvelles = compteurs.nonLues - p.nonLues
    const change = compteurs.maj !== p.maj || nouvelles > 0 || compteurs.critiques !== p.critiques
      || compteurs.dossiers !== p.dossiers || (compteurs.demandes ?? 0) !== (p.demandes ?? 0)
    if (!change) return
    window.dispatchEvent(new Event('mp:maj'))
    if (nouvelles > 0 && ici.current !== '/alertes') {
      toast(nouvelles === 1 ? t('تنبيه جديد في ملفاتكم.') : t('{n} تنبيهات جديدة في ملفاتكم.', { n: nouvelles }), 'info', { label: t('عرض'), onClick: () => router.push('/alertes') })
    }
  }, [compteurs, toast, router])

  return null
}
