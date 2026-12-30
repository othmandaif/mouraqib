'use client'

import { langueCourante, t as tr } from '@/lib/langue'
import { lireActe } from '@/lib/mahakimFr'

/** Acte du greffe : tel quel en arabe ; en français, sa lecture française et, si elle est partielle, l'original à la demande. */
export function TexteMahakim({ texte, type }: { texte: string; type?: string | null }) {
  if (langueCourante() !== 'fr' || !/[\u0600-\u06FF]/.test(texte)) return <>{texte}</>
  const { fr, complet } = lireActe(texte, type)
  return (
    <>
      {fr}
      {!complet && (
        <details style={{ fontSize: 13, fontWeight: 400 }}>
          <summary style={{ cursor: 'pointer', color: '#0E5A4E', padding: '6px 0' }}>{tr('النص الأصلي')}</summary>
          <span lang="ar" dir="rtl" style={{ display: 'block', color: '#3B4A47', lineHeight: 1.8 }}>{texte}</span>
        </details>
      )}
    </>
  )
}
