'use client'
// Page de l'assistant ouverte avec l'offre gratuite : ce que l'offre payante ajoute, et comment y passer.
import Link from 'next/link'
import { Check, Sparkles } from 'lucide-react'
import { IconeRonde } from './Visuels'
import { useLangue } from '@/lib/langue'
import { PRIX } from '@/lib/prix'

export function OffreRequise() {
  const { t, tx } = useLangue()
  const points = ['أسئلة قانونية بأجوبة من النصوص المغربية ومصادرها', 'تحرير المقالات والمذكرات والمراسلات من ملفاتكم', 'تقرير نهاية اليوم أو الأسبوع', 'تلخيص كل ملف والخطوة التالية']
  return (
    <section aria-labelledby="offre-requise" style={{ maxWidth: 620, margin: '32px auto', background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 16, padding: 'clamp(20px, 4vw, 32px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <IconeRonde Icon={Sparkles} taille={48} />
        <h1 id="offre-requise" style={{ margin: 0, fontSize: 22, fontWeight: 600, lineHeight: 1.4 }}>{t('المساعد القانوني غير متاح في العرض المجاني')}</h1>
      </div>
      <p style={{ margin: 0, fontSize: 16, color: '#3B4A47', lineHeight: 1.8 }}>{tx('ابتداءً من عرض «أساسي» بـ {prix} درهماً في الشهر، تحصلون على:', { prix: <span className="num">{PRIX.solo.mois}</span> })}</p>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {points.map((p) => <li key={p} style={{ display: 'flex', gap: 10, fontSize: 15, lineHeight: 1.7 }}><Check size={18} color="#0E5A4E" style={{ flex: 'none', marginTop: 4 }} aria-hidden />{t(p)}</li>)}
      </ul>
      <Link href="/abonnement" className="mp-action" style={{ alignSelf: 'flex-start', background: 'var(--mp-action)', color: 'var(--mp-action-texte)', borderRadius: 999, padding: '0 22px', minHeight: 48, display: 'inline-flex', alignItems: 'center', fontWeight: 600, textDecoration: 'none' }}>{t('مقارنة العروض')}</Link>
    </section>
  )
}
