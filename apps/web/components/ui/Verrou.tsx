'use client'
// Fonctions non comprises dans l'offre : la page reste dans le menu et montre un aperçu (exemple fictif), ce qu'elle apporte
// et l'offre qui l'ouvre. L'API refuse de toute façon les demandes (middleware/subscription.ts).
import Link from 'next/link'
import { Bell, Check, FileText, Lock, Newspaper, Sparkles, type LucideIcon } from 'lucide-react'
import { IconeRonde } from './Visuels'
import { useLangue } from '@/lib/langue'
import { PRIX, nomOffre, type Plan } from '@/lib/prix'

export type RubriqueVerrouillee = 'assistant' | 'rapports' | 'documents'
const VIOLET = '#5B3F8C'
const RUBRIQUES: Record<RubriqueVerrouillee, { Icon: LucideIcon; titre: string; gain: string; points: string[] }> = {
  assistant: {
    Icon: Sparkles, titre: 'المساعد القانوني', gain: 'اسألوا عن نص أو ملف، واطلبوا عملاً: يحضّره المساعد وأنتم توافقون.',
    points: ['أسئلة قانونية بأجوبة من النصوص المغربية ومصادرها', 'تلخيص كل ملف والخطوة التالية', 'فواتير وتذكيرات ومواعيد جاهزة للموافقة'],
  },
  rapports: {
    Icon: Newspaper, titre: 'تقارير المساعد', gain: 'تقرير واحد يجمع ما تغيّر في كل ملفاتكم وما يجب فعله أولاً.',
    points: ['تقرير نهاية اليوم أو الأسبوع', 'الأولويات والجلسات والآجال المقبلة', 'يصلكم عبر البريد أو واتساب'],
  },
  documents: {
    Icon: FileText, titre: 'محرّر الوثائق', gain: 'مسودة أولى من معطيات الملف، تراجعونها وتحمّلونها بصيغة Word.',
    points: ['تحرير المقالات والمذكرات والمراسلات من ملفاتكم', 'الأطراف والتواريخ تُملأ من الملف', 'نماذج مكتبكم وأسلوبكم'],
  },
}

const CSS = `
.vr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,400px);gap:24px;align-items:start;max-width:1120px}
.vr-apercu{position:relative;max-height:520px;overflow:hidden;background:#FAF8F4;border:1px solid #E4E0D6;border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:14px;user-select:none}
.vr-apercu::after{content:'';position:absolute;inset:auto 0 0;height:120px;background:linear-gradient(to top,#F5F3EE,rgba(245,243,238,0))}
.vr-bloc{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:8px;font-size:15px;line-height:1.8}
@media (max-width:1100px){.vr{grid-template-columns:minmax(0,1fr)}.vr-carte{order:-1}}
`

/** Page d'une rubrique non comprise dans l'offre. */
export function PageVerrouillee({ rubrique }: { rubrique: RubriqueVerrouillee }) {
  const { t, tx } = useLangue()
  const { Icon, titre, gain, points } = RUBRIQUES[rubrique]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{CSS}</style>
      <h1 style={{ margin: 0, fontSize: 30, fontWeight: 600, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14, lineHeight: 1.3 }}>
        <IconeRonde Icon={Icon} ton="violet" />{t(titre)}
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: '#4D5B57', background: '#F1EFEA', border: '1px solid #E4E0D6', borderRadius: 999, padding: '3px 12px' }}><Lock size={14} aria-hidden />{t('مقفل في عرضكم')}</span>
      </h1>
      <div className="vr">
        <div className="vr-apercu" aria-hidden>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#5E6B67' }}>{t('مثال توضيحي')}</span>
          {rubrique === 'assistant' ? <ApercuAssistant /> : rubrique === 'rapports' ? <ApercuRapport /> : <ApercuDocument />}
        </div>
        <section className="vr-carte" aria-label={t('ما يضيفه العرض')} style={{ background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 16, padding: 'clamp(18px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ margin: 0, fontSize: 18, fontWeight: 600, lineHeight: 1.6 }}>{t(gain)}</p>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {points.map((p) => <li key={p} style={{ display: 'flex', gap: 10, fontSize: 15, lineHeight: 1.7 }}><Check size={18} color="#0E5A4E" style={{ flex: 'none', marginTop: 4 }} aria-hidden />{t(p)}</li>)}
          </ul>
          <p style={{ margin: 0, fontSize: 15, color: '#3B4A47', lineHeight: 1.7 }}>{tx('متاح ابتداءً من عرض «أساسي»: {prix} درهماً في الشهر.', { prix: <strong className="num" style={{ color: '#15201E' }}>{PRIX.solo.mois}</strong> })}</p>
          <Link href="/abonnement" className="mp-action" style={{ background: 'var(--mp-action)', color: 'var(--mp-action-texte)', borderRadius: 999, padding: '0 22px', minHeight: 48, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, textDecoration: 'none' }}>{t('فتح هذه الصفحة')}</Link>
        </section>
      </div>
    </div>
  )
}

function ApercuAssistant() {
  const { t } = useLangue()
  return <>
    <div style={{ alignSelf: 'flex-start', maxWidth: '80%', background: '#0E5A4E', color: '#FFFFFF', borderRadius: 18, borderEndEndRadius: 4, padding: '12px 16px', fontSize: 15, lineHeight: 1.7 }}>{t('لخّص ملف شركة النور وذكّر الموكل بجلسة الخميس.')}</div>
    <div className="vr-bloc">
      <strong style={{ color: VIOLET, display: 'inline-flex', gap: 8, alignItems: 'center' }}><Sparkles size={17} />{t('ملخص الملف')}</strong>
      <span>{t('نزاع تجاري حول أداء فواتير توريد. أُدرج الملف في جلسة الخميس لجواب المدعى عليها.')}</span>
      <span><strong>{t('الخطوة التالية:')}</strong> {t('تحضير أصول الفواتير ووصولات التسليم.')}</span>
    </div>
    <div className="vr-bloc" style={{ borderColor: '#C9BBE3' }}>
      <strong style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><Bell size={17} color={VIOLET} />{t('تذكير جاهز للإرسال عبر واتساب')}</strong>
      <span>{t('السلام عليكم، نذكّركم بجلسة يوم الخميس على الساعة التاسعة. المرجو إحضار أصول الوثائق.')}</span>
      <span style={{ display: 'flex', gap: 8 }}><Faux plein>{t('موافقة')}</Faux><Faux>{t('رفض')}</Faux></span>
    </div>
  </>
}

function ApercuRapport() {
  const { t } = useLangue()
  const chiffres: [string, string][] = [['3', 'ملفات تغيّرت'], ['2', 'جلسات هذا الأسبوع'], ['1', 'أجل قريب']]
  return <>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
      {chiffres.map(([n, l]) => <div key={l} className="vr-bloc" style={{ gap: 2, padding: '12px 14px' }}><span className="num" style={{ fontSize: 26, fontWeight: 700 }}>{n}</span><span style={{ fontSize: 13, color: '#3B4A47', lineHeight: 1.5 }}>{t(l)}</span></div>)}
    </div>
    <div className="vr-bloc">
      <strong style={{ color: VIOLET }}>{t('خلاصة اليوم')}</strong>
      <span>{t('صدر حكم في ملف شركة النور، وتأجلت جلسة ملف العمراني، ولا جديد في باقي الملفات.')}</span>
    </div>
    <div className="vr-bloc">
      <strong>{t('الأولويات')}</strong>
      {['مراجعة الحكم الجديد مع الموكل', 'تحضير جواب ملف العمراني', 'تذكير موكل بأداء فاتورة متأخرة'].map((x, i) => <span key={x} style={{ display: 'flex', gap: 10 }}><span className="num" style={{ fontWeight: 700, color: VIOLET }}>{i + 1}</span>{t(x)}</span>)}
    </div>
  </>
}

function ApercuDocument() {
  const { t } = useLangue()
  return (
    <div className="vr-bloc" style={{ padding: '26px 28px', gap: 12 }}>
      <span style={{ textAlign: 'center', fontWeight: 600 }}>{t('إلى السيد رئيس المحكمة التجارية بالدار البيضاء')}</span>
      <strong style={{ textAlign: 'center', fontSize: 19 }}>{t('مذكرة جوابية')}</strong>
      <span><strong>{t('لفائدة:')}</strong> {t('شركة النور، في شخص ممثلها القانوني')}</span>
      <span><strong>{t('ضد:')}</strong> {t('شركة الأطلس للتوريد')}</span>
      <strong>{t('أولاً: الوقائع')}</strong>
      <span>{t('حيث إن العارضة تسلمت جزءاً فقط من البضاعة موضوع الفواتير، كما تثبت ذلك وصولات التسليم المرفقة.')}</span>
      <strong>{t('ثانياً: المناقشة')}</strong>
      <span>{t('حيث إن المبالغ المطالب بها لا تطابق الكميات المسلّمة فعلاً، مما يتعين معه إجراء خبرة حسابية.')}</span>
    </div>
  )
}

const Faux = ({ plein, children }: { plein?: boolean; children: React.ReactNode }) => (
  <span style={{ borderRadius: 999, padding: '6px 16px', fontSize: 14, fontWeight: 600, border: `1px solid ${plein ? '#0E5A4E' : '#CFCAC0'}`, background: plein ? '#0E5A4E' : '#FFFFFF', color: plein ? '#FFFFFF' : '#15201E' }}>{children}</span>
)

/** Fonction verrouillée au milieu d'une page ouverte : cadenas, nom, offre qui l'ouvre. */
export function LienVerrou({ children, offre = 'SOLO', style }: { children: React.ReactNode; offre?: Plan; style?: React.CSSProperties }) {
  const { t } = useLangue()
  return (
    <Link href="/abonnement" title={t('مقارنة العروض')} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, boxSizing: 'border-box', padding: '4px 14px', borderRadius: 999, border: '1px dashed #8C877C', background: '#FFFFFF', color: '#3B4A47', fontSize: 14, fontWeight: 600, lineHeight: 1.5, textDecoration: 'none', ...style }}>
      <Lock size={15} style={{ flex: 'none' }} aria-hidden /><span>{children} · {t('عرض «{offre}»', { offre: t(nomOffre(offre)) })}</span>
    </Link>
  )
}
