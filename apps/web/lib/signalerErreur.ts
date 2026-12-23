// Erreurs du navigateur → journaux du serveur (et compteur visible dans /admin/sante) : l'équipe est prévenue
// sans attendre qu'un avocat appelle. Jamais de données de dossier : message, adresse et version seulement.
export function signalerErreur(e: unknown, contexte: string) {
  if (typeof window === 'undefined') return
  try {
    const err = e as { name?: string; message?: string; digest?: string } | null
    const corps = JSON.stringify({
      contexte,
      nom: String(err?.name ?? 'Error').slice(0, 80),
      message: String(err?.message ?? e ?? '').slice(0, 500),
      digest: err?.digest ? String(err.digest).slice(0, 80) : undefined,
      page: location.pathname.replace(/\/[a-z0-9]{20,}(?=\/|$)/gi, '/:id').slice(0, 200), // identifiants retirés
      version: process.env.NEXT_PUBLIC_VERSION || '',
    })
    const url = '/api/erreurs-client'
    if (navigator.sendBeacon) navigator.sendBeacon(url, new Blob([corps], { type: 'application/json' }))
    else void fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corps, keepalive: true })
  } catch { /* jamais d'erreur dans le rapporteur d'erreurs */ }
}
