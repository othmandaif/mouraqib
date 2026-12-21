'use client'

import { useEffect, useState } from 'react'
import { AuthSplit } from '@/components/auth/AuthSplit'
import { FormulaireInscription } from '@/components/auth/FormulaireInscription'
import { useLangue } from '@/lib/langue'

// Inscription en 4 champs, essai ouvert tout de suite (T-03) : le reste (barreau, ville…) se complète dans le parcours de bienvenue.
// Le formulaire est partagé avec la fenêtre d'inscription du site public (components/auth/FormulaireInscription.tsx).
const ETAPES = ['أنشئوا حسابكم في دقيقة', 'أضيفوا ملفكم الأول برقمه', 'تصلكم الآجال والتنبيهات على واتساب']

export default function RegisterPage() {
  const [invitation, setInvitation] = useState('')
  const { t } = useLangue()
  useEffect(() => { setInvitation(new URLSearchParams(window.location.search).get('invitation') ?? '') }, [])

  return (
    <AuthSplit aside={<>
      <p style={{ margin: 0, fontSize: 38, fontWeight: 600, lineHeight: 1.35, color: '#FFFFFF' }}>{t(invitation ? 'دقيقتان، ثم يعمل ملفاتي من أجلكم.' : '14 يوماً مجاناً، دون بطاقة بنكية.')}</p>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14, fontSize: 16 }}>
        {ETAPES.map((e, i) => (
          <li key={e} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span className="num" style={{ flex: 'none', width: 32, height: 32, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, ...(i === 0 ? { background: '#F5F3EE', color: '#083B34' } : { border: '1.5px solid #6E9C90' }) }}>{i + 1}</span>{t(e)}
          </li>
        ))}
      </ol>
    </>}>
      <FormulaireInscription invitation={invitation} />
    </AuthSplit>
  )
}
