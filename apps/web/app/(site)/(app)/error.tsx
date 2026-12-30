'use client'
// Erreur dans une page de l'espace connecté : jamais l'écran anglais « This page couldn't load ».
// - code d'une ancienne version introuvable (après un déploiement) : rechargement automatique, une fois ;
// - autre erreur : message clair, bouton « réessayer », et l'erreur part dans les journaux du serveur.
import { useEffect } from 'react'
import Link from 'next/link'
import { estErreurDeChargement, rechargerUneFois } from '@/lib/versionSkew'
import { signalerErreur } from '@/lib/signalerErreur'
import { useLangue } from '@/lib/langue'

export default function ErreurPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLangue()
  const chargement = estErreurDeChargement(error)
  useEffect(() => {
    if (chargement && rechargerUneFois()) return
    signalerErreur(error, 'page')
  }, [error, chargement])

  return (
    <div role="alert" style={{ background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 16, padding: '36px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center' }}>
      <strong style={{ fontSize: 20, fontWeight: 600 }}>{t(chargement ? 'صدرت نسخة جديدة من ملفاتي' : 'تعذّر عرض هذه الصفحة')}</strong>
      <span style={{ fontSize: 15, color: '#3B4A47', lineHeight: 1.7, maxWidth: 520 }}>
        {t(chargement ? 'أعيدوا تحميل الصفحة للحصول على آخر نسخة. معطياتكم محفوظة.' : 'وقع خطأ غير متوقع وأُبلغ فريقنا تلقائياً. معطياتكم محفوظة.')}
      </span>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button type="button" onClick={() => (chargement ? window.location.reload() : reset())} className="mp-action" style={{ fontFamily: 'inherit', fontSize: 15, fontWeight: 600, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, borderRadius: 999, padding: '0 22px', minHeight: 44, cursor: 'pointer' }}>
          {t(chargement ? 'إعادة تحميل الصفحة' : 'إعادة المحاولة')}
        </button>
        <Link href="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 16px', fontSize: 15, fontWeight: 600, textDecoration: 'none' }}>{t('العودة إلى الرئيسية')}</Link>
      </div>
      {error.digest && <span className="num" style={{ fontSize: 12, color: '#5E6B67' }}>ref. {error.digest}</span>}
    </div>
  )
}
