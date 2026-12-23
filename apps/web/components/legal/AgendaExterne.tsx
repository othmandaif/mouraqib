'use client'
// Agenda de l'avocat dans Google Agenda, Outlook ou iPhone : un lien d'abonnement privé, en lecture seule.
import { useState } from 'react'
import { CalendarPlus, Copy, X } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { confirmer } from '@/components/ui/confirmer'
import { Attente, useEnvoi } from '@/components/ui/Chargement'
import { BTN } from '@/components/legal/DeadlineCard'
import { t as tr } from '@/lib/langue'

export function AgendaExterne({ onFermer }: { onFermer: () => void }) {
  const { data, refetch } = useApi<{ lien: string | null }>('/agenda/lien')
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  const [app, setApp] = useState<'google' | 'iphone' | 'outlook'>('google')
  const lien = data?.lien
  const action = (k: string, methode: 'POST' | 'DELETE', ok: string) => lancer(k, async () => { try { await apiFetch('/agenda/lien', { method: methode }); toast(ok, 'success'); await refetch() } catch (e) { toast(erreurAr((e as Error).message), 'error') } })
  const couper = async () => { if (await confirmer({ message: tr('إيقاف الربط؟ ستتوقف مواعيدكم عن الظهور في تقويمكم الخارجي.'), action: tr('إيقاف الربط'), danger: true })) await action('couper', 'DELETE', tr('أُوقف الربط.')) }
  const copier = async () => { try { await navigator.clipboard.writeText(lien!); toast(tr('نُسخ الرابط.'), 'success') } catch { toast(tr('تعذّر النسخ.'), 'error') } }
  const webcal = lien?.replace(/^https?:/, 'webcal:')

  return (
    <section aria-labelledby="ag-ext" style={{ background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
        <div>
          <h2 id="ag-ext" style={{ margin: 0, fontSize: 18, fontWeight: 600, color: '#0B4A40' }}>{tr('مواعيدكم في Google Agenda أو Outlook أو الآيفون')}</h2>
          <p style={{ margin: '4px 0 0', fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>{tr('تظهر الجلسات والآجال والمواعيد في تقويمكم المعتاد، للقراءة فقط. الرابط خاص بكم: من يملكه يرى مواعيدكم.')}</p>
        </div>
        <button type="button" onClick={onFermer} aria-label={tr('إغلاق')} style={{ ...BTN, border: 0, background: 'transparent', padding: 0, width: 44, flex: 'none', justifyContent: 'center' }}><X size={18} aria-hidden /></button>
      </div>
      {!data ? <div className="mp-skeleton" style={{ minHeight: 48 }} /> : !lien ? (
        <button type="button" className="mp-action" disabled={occupe} aria-busy={cle === 'creer'} onClick={() => action('creer', 'POST', tr('الرابط جاهز.'))} style={{ ...BTN, alignSelf: 'flex-start', gap: 8, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><Attente actif={cle === 'creer'} texte={tr('جارٍ الإنشاء…')}><CalendarPlus size={17} aria-hidden />{tr('إنشاء رابط التقويم')}</Attente></button>
      ) : (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <input className="mp-input" readOnly dir="ltr" aria-label={tr('رابط التقويم')} value={lien} onFocus={(e) => e.target.select()} style={{ flex: '1 1 260px', fontSize: 13 }} />
            <button type="button" className="mp-action" onClick={copier} style={{ ...BTN, gap: 6, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><Copy size={15} aria-hidden />{tr('نسخ الرابط')}</button>
          </div>
          <div role="group" aria-label={tr('التطبيق')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {([['google', 'Google Agenda'], ['iphone', tr('آيفون / ماك')], ['outlook', 'Outlook']] as const).map(([k, l]) => <button key={k} type="button" className="mp-choix" aria-pressed={app === k} onClick={() => setApp(k)} style={BTN}>{l}</button>)}
          </div>
          <ol style={{ margin: 0, paddingInlineStart: 22, listStyle: 'decimal', fontSize: 14, lineHeight: 2, color: '#15201E' }}>
            {app === 'google' && <><li>{tr('من الحاسوب، افتحوا')} <a href="https://calendar.google.com/calendar/r/settings/addbyurl" target="_blank" rel="noopener noreferrer" style={{ color: '#0E5A4E' }}>{tr('إضافة تقويم عبر رابط في Google')}</a>.</li><li>{tr('ألصقوا الرابط ثم أكّدوا الإضافة. يظهر التقويم في هاتفكم أيضاً.')}</li></>}
            {app === 'iphone' && <><li><a href={webcal} style={{ color: '#0E5A4E' }}>{tr('افتحوا هذا الرابط من الآيفون')}</a>.</li><li>{tr('اضغطوا «اشتراك» ثم «إضافة».')}</li></>}
            {app === 'outlook' && <><li>{tr('في Outlook على الويب: التقويم، ثم «إضافة تقويم»، ثم «اشتراك من الويب».')}</li><li>{tr('ألصقوا الرابط ثم اضغطوا «استيراد».')}</li></>}
          </ol>
          <p style={{ margin: 0, fontSize: 13, color: '#7A4E06', lineHeight: 1.7 }}>{tr('تنبيه: Google وOutlook يحدّثان التقويم كل بضع ساعات، وأحياناً بعد يوم. لموعد استجد اليوم، اعتمدوا أجندة ملفاتي وتنبيهات واتساب.')}</p>
          <button type="button" disabled={occupe} aria-busy={cle === 'couper'} onClick={couper} style={{ ...BTN, alignSelf: 'flex-start', color: '#9B2C20' }}><Attente actif={cle === 'couper'} sombre>{tr('إيقاف الربط')}</Attente></button>
        </>
      )}
    </section>
  )
}
