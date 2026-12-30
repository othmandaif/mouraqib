'use client'
// Aide toujours au même endroit (bouton « مساعدة ») : à quoi sert la page ouverte, les gestes les plus demandés, la visite
// guidée, un texte plus grand et une vraie personne sur WhatsApp. Pensée pour un avocat peu à l'aise avec l'informatique.
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ALargeSmall, ChevronLeft, HelpCircle, Leaf, Lightbulb, MessageCircle, PlayCircle, X } from 'lucide-react'
import { useLangue } from '@/lib/langue'
import { lienWhatsapp } from '@/lib/abonnement'
import { ecrireReglage, useReglage } from './confort'

/** Chaque page en trois phrases au plus : ce qu'on y voit, puis le geste principal. */
const PAGES: Record<string, { titre: string; points: string[] }> = {
  dashboard: { titre: 'الرئيسية', points: ['هنا ترون ما عليكم فعله اليوم، والأهم أولاً.', 'اضغطوا «أُنجز» عند الانتهاء من عمل، فيختفي من القائمة.'] },
  dossiers: { titre: 'الملفات', points: ['كل ملفاتكم في لائحة واحدة. اضغطوا على ملف لفتحه.', 'اكتبوا رقماً أو اسماً في خانة البحث لإيجاد ملف بسرعة.'] },
  dossier: { titre: 'بطاقة الملف', points: ['كل ما يخص هذا الملف: إجراءاته وآجاله وموكله ووثائقه.', 'عند التوصل بتبليغ حكم، سجّلوا تاريخه هنا: نحسب أجل الطعن.'] },
  echeances: { titre: 'الآجال', points: ['الرقم الكبير هو عدد الأيام المتبقية. الأحمر يعني: الآن.', 'اضغطوا «تم الإيداع» بعد الإيداع. أخطأتم؟ زر «تراجع» يعيده.'] },
  calendrier: { titre: 'الأجندة', points: ['جلسات محاكم تدخل هنا وحدها.', 'لإضافة موعد: زر «إضافة موعد»، ثم التاريخ والساعة.'] },
  suivis: { titre: 'المحاضر والتنفيذ', points: ['سجّلوا المحضر أو ملف التنفيذ مع المحكمة: نبحث عنه على محاكم كل يوم.', 'ما لا ينشره محاكم (تسليم المبلغ للموكل مثلاً) تسجّلونه بزر «تحديث المرحلة».', 'إذا فُتح ملف من المحضر، نضيفه إلى ملفاتكم ونبلغكم.'] },
  alertes: { titre: 'التنبيهات', points: ['كل جديد في ملفاتكم، مع ما يجب فعله.'] },
  clients: { titre: 'الموكلون', points: ['لكل موكل بطاقة: ملفاته وهاتفه وما بقي عليه.'] },
  facturation: { titre: 'الفوترة', points: ['زر «فاتورة جديدة»: اختاروا الموكل والمبلغ، والباقي يُملأ وحده.', 'زر «إرسال» يحضّر رسالة واتساب أو بريد مع الفاتورة.'] },
  documents: { titre: 'محرّر الوثائق', points: ['اختاروا الملف ونوع الوثيقة: نكتب مسودة أولى، وأنتم تراجعونها.'] },
  assistant: { titre: 'المساعد القانوني', points: ['اكتبوا سؤالكم كما تتكلمون، أو اضغطوا الميكروفون.', 'لا يُرسل أي شيء إلى موكليكم دون موافقتكم.'] },
  rapports: { titre: 'تقارير المساعد', points: ['ملخص ما تغيّر في ملفاتكم، كل يوم أو كل أسبوع.', 'حصيلة الشهر: الجلسات، والآجال التي أُنجزت، والمبالغ المحصّلة.'] },
  parametres: { titre: 'الإعدادات', points: ['حسابكم، اللغة، والتنبيهات التي تصلكم. لا شيء هنا إجباري.'] },
  'ma-fiche': { titre: 'بطاقتي في الدليل', points: ['صفحتكم في دليل المحامين. لا تظهر للعموم إلا إذا طلبتم ذلك.'] },
}

const GESTES: { q: string; href: string; page: string }[] = [
  { q: 'كيف أضيف ملفاً؟', href: '/dossiers?ajouter=1', page: 'dossiers' },
  { q: 'كيف تصلني التنبيهات على واتساب؟', href: '/onboarding?etape=2', page: 'alertes' },
  { q: 'كيف أضيف موعداً؟', href: '/calendrier?ajouter=1', page: 'calendrier' },
  { q: 'كيف أصدر فاتورة؟', href: '/facturation/nouvelle', page: 'facturation' },
  { q: 'عندي لائحة ملفات في Excel', href: '/dossiers?importer=1', page: 'dossiers' },
]

const CSS = `
.ad-voile{position:absolute;inset:0;background:rgba(21,32,30,.45);animation:mp-apparait .2s ease-out both}
.ad-p{--ad-x:-24px;position:absolute;top:0;bottom:0;inset-inline-end:0;width:min(420px,100vw);background:#F5F3EE;overflow-y:auto;padding:20px;box-sizing:border-box;display:flex;flex-direction:column;gap:18px;box-shadow:0 0 60px -20px rgba(8,59,52,.6);animation:ad-entre .26s cubic-bezier(.2,.8,.2,1) both}
html[dir=ltr] .ad-p{--ad-x:24px}
@keyframes ad-entre{from{transform:translateX(var(--ad-x));opacity:0}to{transform:none;opacity:1}}
.ad-l{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:8px 14px;box-sizing:border-box;border:0;border-bottom:1px solid #EEEAE1;background:#FFFFFF;font-family:inherit;font-size:16px;color:#15201E;text-decoration:none;text-align:start;cursor:pointer}
.ad-l:last-child{border-bottom:0}
.ad-l:hover{background:#F1F8F5;color:#0B4A40}
.ad-l>svg:first-child{flex:none;color:#0E5A4E}
.ad-l>.f{margin-inline-start:auto;flex:none;color:#8C877C}
.ad-g{border:1px solid #E4E0D6;border-radius:16px;overflow:hidden}
.ad-h{margin:0 0 8px;font-size:14px;font-weight:600;color:#5E6B67}
.ad-i{margin-inline-start:auto;flex:none;width:46px;height:28px;border-radius:999px;background:#8C877C;position:relative;transition:background .2s}
.ad-i::after{content:'';position:absolute;top:3px;inset-inline-start:3px;width:22px;height:22px;border-radius:50%;background:#FFFFFF;transition:inset-inline-start .2s}
[aria-checked=true]>.ad-i{background:#0E5A4E}
[aria-checked=true]>.ad-i::after{inset-inline-start:21px}
`

export function Aide({ telephone, interdites, onFermer, onVisite }: { telephone?: string | null; interdites: string[]; onFermer: () => void; onVisite: () => void }) {
  const { t } = useLangue()
  const pathname = usePathname()
  const grand = useReglage('malafipro_grand_texte')
  const calme = useReglage('malafipro_calme')
  const panneau = useRef<HTMLDivElement>(null)
  const [, racine, detail] = pathname.split('/')
  const page = PAGES[racine === 'dossiers' && detail ? 'dossier' : racine] ?? PAGES.dashboard

  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    const cibles = () => Array.from(panneau.current?.querySelectorAll<HTMLElement>('a[href],button') ?? [])
    cibles()[0]?.focus()
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFermer()
      if (e.key !== 'Tab') return
      const c = cibles(), premier = c[0], dernier = c[c.length - 1]
      if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier?.focus() }
      else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier?.focus() }
    }
    window.addEventListener('keydown', touche)
    return () => { window.removeEventListener('keydown', touche); avant?.focus?.() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Lien vers la page déjà ouverte : elle ne se remonte pas, on lui demande donc d'ouvrir son formulaire
  const suivre = (href: string) => {
    if (href.startsWith('/dossiers?ajouter')) window.dispatchEvent(new Event('mp:ajout-dossier'))
    if (href.startsWith('/dossiers?importer')) window.dispatchEvent(new Event('mp:import-dossiers'))
    if (href.startsWith('/calendrier')) window.dispatchEvent(new Event('mp:ajout-rdv'))
    onFermer()
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 70 }} role="dialog" aria-modal="true" aria-labelledby="ad-titre">
      <style>{CSS}</style>
      <div className="ad-voile" onClick={onFermer} />
      <div className="ad-p" ref={panneau}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <h2 id="ad-titre" style={{ margin: 0, fontSize: 24, fontWeight: 600 }}>{t('كيف نساعدكم؟')}</h2>
          <button type="button" onClick={onFermer} aria-label={t('إغلاق')} className="mp-icon-btn"><X size={18} aria-hidden /></button>
        </div>

        <section style={{ background: '#E3F0EC', border: '1px solid #CDE5DD', borderRadius: 16, padding: 16, display: 'flex', gap: 12 }}>
          <Lightbulb size={22} color="#0E5A4E" aria-hidden style={{ flex: 'none', marginTop: 3 }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 16, lineHeight: 1.7, color: '#0B4A40' }}>
            <strong style={{ fontWeight: 600 }}>{t('في هذه الصفحة: {page}', { page: t(page.titre) })}</strong>
            {page.points.map((p) => <span key={p} style={{ color: '#15201E' }}>{t(p)}</span>)}
          </div>
        </section>

        <section>
          <h3 className="ad-h">{t('أسئلة متكررة')}</h3>
          <div className="ad-g">
            {GESTES.filter((g) => !interdites.includes(g.page)).map((g) => (
              <Link key={g.q} href={g.href} className="ad-l" onClick={() => suivre(g.href)}><HelpCircle size={20} aria-hidden />{t(g.q)}<ChevronLeft size={18} className="f" aria-hidden /></Link>
            ))}
          </div>
        </section>

        <section>
          <h3 className="ad-h">{t('لراحتكم')}</h3>
          <div className="ad-g">
            <button type="button" className="ad-l" onClick={onVisite}><PlayCircle size={20} aria-hidden />{t('جولة سريعة في التطبيق')}<ChevronLeft size={18} className="f" aria-hidden /></button>
            <button type="button" className="ad-l" role="switch" aria-checked={grand} onClick={() => ecrireReglage('malafipro_grand_texte', !grand)}><ALargeSmall size={20} aria-hidden />{t('تكبير النص')}<span className="ad-i" aria-hidden /></button>
            <button type="button" className="ad-l" role="switch" aria-checked={calme} onClick={() => ecrireReglage('malafipro_calme', !calme)}><Leaf size={20} aria-hidden />{t('تقليل الحركة')}<span className="ad-i" aria-hidden /></button>
          </div>
        </section>

        {telephone && (
          <a href={lienWhatsapp(telephone, t('السلام عليكم، أحتاج مساعدة في ملفاتي (صفحة: {page}).', { page: t(page.titre) }))} target="_blank" rel="noopener noreferrer"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 54, borderRadius: 999, background: '#0E5A4E', color: '#FFFFFF', fontSize: 16, fontWeight: 600, textDecoration: 'none' }}>
            <MessageCircle size={20} aria-hidden />{t('تحدّثوا مع شخص على واتساب')}
          </a>
        )}
      </div>
    </div>
  )
}
