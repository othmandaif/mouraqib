'use client'
// Dernier filet (erreur dans un layout racine) : document complet, bilingue, sans dépendance.
import { useEffect } from 'react'
import { estErreurDeChargement, rechargerUneFois } from '@/lib/versionSkew'
import { signalerErreur } from '@/lib/signalerErreur'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    if (estErreurDeChargement(error) && rechargerUneFois()) return
    signalerErreur(error, 'global')
  }, [error])
  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#F5F3EE', color: '#15201E' }}>
        <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24, textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 24 }}>تعذّر عرض الصفحة</h1>
          <p lang="fr" dir="ltr" style={{ margin: 0, color: '#3B4A47' }}>La page n’a pas pu s’afficher. Vos données sont intactes.</p>
          <button type="button" onClick={() => { if (estErreurDeChargement(error)) window.location.reload(); else reset() }} style={{ fontFamily: 'inherit', fontSize: 16, fontWeight: 600, background: '#083B34', color: '#FFFFFF', border: 0, borderRadius: 999, padding: '12px 24px', cursor: 'pointer' }}>
            إعادة المحاولة · Réessayer
          </button>
        </main>
      </body>
    </html>
  )
}
