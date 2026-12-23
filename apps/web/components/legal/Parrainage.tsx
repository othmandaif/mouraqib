'use client'
// Parrainage : un mois offert au parrain pour chaque confrère dont le compte est activé.
import { Copy, Gift, MessageCircle } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useToast } from '@/components/Toast'
import { ErreurChargement } from '@/components/ui/Chargement'
import { BTN, fmtDate } from '@/components/legal/DeadlineCard'
import { lienWhatsApp } from '@/components/dashboard/Journee'
import { langueCourante, t as tr } from '@/lib/langue'

interface Donnees { code: string; lien: string; moisOfferts: number; filleuls: { nom: string; date: string; moisOffert: boolean }[] }

export function Parrainage() {
  const { data, error, refetch } = useApi<Donnees>('/parrainage')
  const { toast } = useToast()
  if (error && !data) return <ErreurChargement quoi={tr('الدعوات')} onReessayer={refetch} />
  if (!data) return <div className="mp-skeleton" style={{ minHeight: 120 }} />
  const copier = async () => { try { await navigator.clipboard.writeText(data.lien); toast(tr('نُسخ الرابط.'), 'success') } catch { toast(tr('تعذّر النسخ.'), 'error') } }
  const texte = langueCourante() === 'fr'
    ? `Bonjour, j’utilise MalafiPro pour suivre mes dossiers sur mahakim et mes délais. Vous pouvez demander votre compte ici : ${data.lien}`
    : `السلام عليكم، أستعمل ملفاتي لتتبع ملفاتي على محاكم وآجالي. يمكنكم طلب حسابكم من هنا: ${data.lien}`
  return (
    <>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.8, color: '#3B4A47' }}>{tr('أرسلوا رابطكم إلى زملائكم. عن كل زميل يُفعَّل حسابه، يُضاف شهر مجاني إلى اشتراككم (شهر من عرض «أساسي» إن كان حسابكم مجانياً).')}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <input className="mp-input" readOnly dir="ltr" aria-label={tr('رابط الدعوة')} value={data.lien} onFocus={(e) => e.target.select()} style={{ flex: '1 1 260px', fontSize: 14 }} />
        <button type="button" onClick={copier} style={{ ...BTN, gap: 6 }}><Copy size={15} aria-hidden />{tr('نسخ')}</button>
        <a className="mp-action" href={lienWhatsApp(texte)} target="_blank" rel="noopener noreferrer" style={{ ...BTN, gap: 6, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><MessageCircle size={16} aria-hidden />{tr('دعوة عبر واتساب')}</a>
      </div>
      {data.moisOfferts > 0 && <p style={{ margin: 0, display: 'flex', gap: 8, alignItems: 'center', fontSize: 15, fontWeight: 600, color: '#0B4A40' }}><Gift size={18} aria-hidden />{tr('الأشهر المجانية المحصّلة: {n}', { n: data.moisOfferts })}</p>}
      {data.filleuls.length > 0 && (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {data.filleuls.map((f, i) => (
            <li key={i} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, padding: '10px 0', borderTop: '1px solid #EEEAE1', fontSize: 14 }}>
              <span><bdi style={{ fontWeight: 600 }}>{f.nom}</bdi> · <span className="num" style={{ color: '#5E6B67' }}>{fmtDate(f.date)}</span></span>
              <span style={{ color: f.moisOffert ? '#0B4A40' : '#5E6B67', fontWeight: 600 }}>{f.moisOffert ? tr('شهر مجاني') : tr('في انتظار التفعيل')}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
