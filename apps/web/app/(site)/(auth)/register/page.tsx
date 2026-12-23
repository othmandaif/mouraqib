'use client'

import { useEffect, useState } from 'react'
import { AuthSplit } from '@/components/auth/AuthSplit'
import { FormulaireInscription } from '@/components/auth/FormulaireInscription'
import { useLangue } from '@/lib/langue'

// Inscription en deux étapes (components/auth/FormulaireInscription.tsx), puis page « demande en cours » (/demande).
const CONTACT_TEL = process.env.NEXT_PUBLIC_CONTACT_TEL || '+212607167594'

export default function RegisterPage() {
  const [invitation, setInvitation] = useState('')
  const { t } = useLangue()
  useEffect(() => { setInvitation(new URLSearchParams(window.location.search).get('invitation') ?? '') }, [])

  return (
    <AuthSplit large pied={<>
      <span>{t('معطياتكم (الاسم، البريد، الهاتف، المكتب) تُستعمل فقط لإنشاء حسابكم والتواصل معكم، وفق القانون 09.08. ملفات موكليكم تبقى تحت مسؤوليتكم.')}</span>
      <a href={`https://wa.me/${CONTACT_TEL.replace(/[^\d]/g, '')}`} target="_blank" rel="noopener noreferrer">{t('تحتاجون مساعدة؟ راسلونا على واتساب')}</a>
    </>}>
      <FormulaireInscription invitation={invitation} />
    </AuthSplit>
  )
}
