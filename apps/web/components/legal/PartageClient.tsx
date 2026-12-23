'use client'
// Lien de suivi du client : une page simple (état du dossier, prochaine audience, pièces choisies), sans compte ni mot de passe.
import { useEffect, useState } from 'react'
import { Copy, ExternalLink, Link2, MessageCircle } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { confirmer } from '@/components/ui/confirmer'
import { Attente, useEnvoi } from '@/components/ui/Chargement'
import { BTN, fmtDate } from '@/components/legal/DeadlineCard'
import { lienWhatsApp } from '@/components/dashboard/Journee'
import { langueCourante, t as tr } from '@/lib/langue'

interface Partage { lien: string; langue: 'ar' | 'fr'; message: string | null; expireAt: string; expire: boolean; vues: number; derniereVue: string | null }

// Message envoyé dans la langue choisie pour le CLIENT, pas dans celle de l'interface
const MESSAGE = {
  ar: (lien: string) => `السلام عليكم، يمكنكم متابعة ملفكم وموعد الجلسة المقبلة عبر هذا الرابط الخاص بكم: ${lien}\nلا تشاركوه مع غيركم.`,
  fr: (lien: string) => `Bonjour, vous pouvez suivre votre dossier et la date de la prochaine audience avec ce lien personnel : ${lien}\nMerci de ne pas le partager.`,
}

export function PartageClient({ dossierId, telephone }: { dossierId: string; telephone?: string | null }) {
  const { data, refetch } = useApi<{ partage: Partage | null }>(`/partages/${dossierId}`)
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  const [ouvert, setOuvert] = useState(false)
  const [form, setForm] = useState<{ langue: 'ar' | 'fr'; message: string; mois: 1 | 6 | 12 }>({ langue: 'ar', message: '', mois: 12 })
  const p = data?.partage
  useEffect(() => { setForm({ langue: p?.langue ?? langueCourante(), message: p?.message ?? '', mois: 12 }) }, [p?.langue, p?.message])

  const action = (k: string, fn: () => Promise<unknown>, ok: string) => lancer(k, async () => {
    try { await fn(); toast(ok, 'success'); await refetch(); setOuvert(false) } catch (e) { toast(erreurAr((e as Error).message), 'error') }
  })
  const enregistrer = (e: React.FormEvent) => { e.preventDefault(); void action('lien', () => apiFetch(`/partages/${dossierId}`, { method: 'PUT', body: JSON.stringify({ ...form, message: form.message.trim() || null }) }), tr('رابط الموكل جاهز.')) }
  const couper = async () => {
    if (await confirmer({ message: tr('إيقاف الرابط؟ لن يتمكن الموكل من فتح صفحته بعد الآن.'), action: tr('إيقاف الرابط'), danger: true })) await action('couper', () => apiFetch(`/partages/${dossierId}`, { method: 'DELETE' }), tr('أُوقف الرابط.'))
  }
  const copier = async (lien: string) => { try { await navigator.clipboard.writeText(lien); toast(tr('نُسخ الرابط.'), 'success') } catch { toast(tr('تعذّر النسخ.'), 'error') } }
  if (!data) return <div className="mp-skeleton" style={{ minHeight: 60 }} />

  return (
    <>
      {!p && !ouvert && <p style={{ margin: 0, fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>{tr('أرسلوا للموكل رابطاً خاصاً: حالة الملف والجلسة المقبلة والمستندات التي تختارونها. لا تظهر الآجال ولا الملاحظات ولا الأتعاب.')}</p>}
      {p && !ouvert && (
        <>
          <span style={{ fontSize: 13, color: p.expire ? '#9B2C20' : '#5E6B67' }}>
            {p.expire ? tr('انتهت صلاحية الرابط يوم {date}.', { date: fmtDate(p.expireAt) }) : tr('صالح إلى غاية {date}.', { date: fmtDate(p.expireAt) })}{' '}
            {p.derniereVue ? tr('آخر اطلاع للموكل: {date}.', { date: fmtDate(p.derniereVue) }) : tr('لم يفتحه الموكل بعد.')}
          </span>
          {!p.expire && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <a className="mp-action" href={lienWhatsApp(MESSAGE[p.langue](p.lien), telephone)} target="_blank" rel="noopener noreferrer" style={{ ...BTN, gap: 6, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><MessageCircle size={16} aria-hidden />{tr('إرسال عبر واتساب')}</a>
              <button type="button" onClick={() => copier(p.lien)} style={{ ...BTN, gap: 6 }}><Copy size={15} aria-hidden />{tr('نسخ')}</button>
              <a href={p.lien} target="_blank" rel="noopener noreferrer" style={{ ...BTN, gap: 6 }}><ExternalLink size={15} aria-hidden />{tr('معاينة')}</a>
            </div>
          )}
        </>
      )}
      {!ouvert ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" onClick={() => setOuvert(true)} className={p ? undefined : 'mp-action'} style={p ? BTN : { ...BTN, gap: 6, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}>{!p && <Link2 size={16} aria-hidden />}{p ? (p.expire ? tr('تجديد الرابط') : tr('تعديل')) : tr('إنشاء رابط الموكل')}</button>
          {p && <button type="button" disabled={occupe} aria-busy={cle === 'couper'} onClick={couper} style={{ ...BTN, color: '#9B2C20' }}><Attente actif={cle === 'couper'} sombre>{tr('إيقاف الرابط')}</Attente></button>}
        </div>
      ) : (
        <form onSubmit={enregistrer} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div role="group" aria-label={tr('لغة صفحة الموكل')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{tr('لغة صفحة الموكل')}</span>
            {(['ar', 'fr'] as const).map((l) => <button key={l} type="button" className="mp-choix" aria-pressed={form.langue === l} onClick={() => setForm((f) => ({ ...f, langue: l }))} style={BTN}><span aria-hidden className="mp-radio" />{l === 'ar' ? 'العربية' : 'Français'}</button>)}
          </div>
          <div role="group" aria-label={tr('مدة الصلاحية')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{tr('مدة الصلاحية')}</span>
            {([[1, tr('شهر واحد')], [6, tr('6 أشهر')], [12, tr('سنة')]] as const).map(([m, l]) => <button key={m} type="button" className="mp-choix" aria-pressed={form.mois === m} onClick={() => setForm((f) => ({ ...f, mois: m }))} style={BTN}><span aria-hidden className="mp-radio" />{l}</button>)}
          </div>
          <label className="mp-field">{tr('كلمة للموكل (اختياري)')}
            <textarea className="mp-input" dir="auto" rows={3} maxLength={600} value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} placeholder={tr('تظهر أعلى الصفحة. مثلاً: أحضروا أصل العقد قبل الجلسة.')} />
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="mp-action" disabled={occupe} aria-busy={cle === 'lien'} style={{ ...BTN, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><Attente actif={cle === 'lien'} texte={tr('جارٍ الحفظ…')}>{tr('حفظ')}</Attente></button>
            <button type="button" onClick={() => setOuvert(false)} style={BTN}>{tr('إلغاء')}</button>
          </div>
        </form>
      )}
    </>
  )
}
