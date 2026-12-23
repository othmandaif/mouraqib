'use client'
// Agenda de l'avocat dans Google Agenda, Outlook ou iPhone : un clic sur l'icône, puis l'accord dans l'écran du service.
// Techniquement : un lien d'abonnement privé, en lecture seule, créé au premier clic. MalafiPro ne reçoit aucun accès au compte.
import { useState } from 'react'
import { CheckCircle2, Copy } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { confirmer } from '@/components/ui/confirmer'
import { Attente, Indicateur, useEnvoi } from '@/components/ui/Chargement'
import { BTN } from '@/components/legal/DeadlineCard'
import { langueCourante, t as tr } from '@/lib/langue'

type Service = 'google' | 'outlook' | 'apple'
const NOM: Record<Service, string> = { google: 'Google Agenda', outlook: 'Outlook', apple: tr('آيفون / ماك') }
const adresse = (s: Service, lien: string) => {
  const webcal = lien.replace(/^https?:/, 'webcal:'), nom = langueCourante() === 'fr' ? 'MalafiPro' : 'ملفاتي'
  if (s === 'google') return `https://www.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`
  if (s === 'outlook') return `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(lien)}&name=${encodeURIComponent(nom)}`
  return webcal
}
const CLE = 'malafipro_agendas' // services déjà ouverts depuis cet appareil (repère visuel seulement)

function Icone({ s }: { s: Service }) {
  if (s === 'apple') return <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden><rect x="2" y="2" width="22" height="22" rx="5.5" fill="#FFFFFF" stroke="#CFCAC0" /><path d="M2 7.5A5.5 5.5 0 0 1 7.5 2h11A5.5 5.5 0 0 1 24 7.5V9H2z" fill="#E5493D" /><text x="13" y="20" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#15201E">31</text></svg>
  if (s === 'outlook') return <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden><rect x="8" y="3" width="16" height="20" rx="2.5" fill="#28A8EA" /><path d="M8 13h8v10h-5.500A2.500 2.500 0 0 1 8 20.500z" fill="#0364B8" /><path d="M16 13h8v7.500a2.500 2.500 0 0 1-2.500 2.500H16z" fill="#14447D" /><rect x="1" y="7" width="13" height="13" rx="2" fill="#0F6CBD" /><circle cx="7.500" cy="13.500" r="3.200" fill="none" stroke="#FFFFFF" strokeWidth="2" /></svg>
  return <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden><path d="M5 2h16a3 3 0 0 1 3 3v2H2V5a3 3 0 0 1 3-3z" fill="#4285F4" /><path d="M2 7h5v12H2z" fill="#4285F4" /><path d="M19 7h5v12h-5z" fill="#FBBC04" /><path d="M7 19h12v5H5a3 3 0 0 1-3-3v-2z" fill="#34A853" /><path d="M19 19h5l-5 5z" fill="#EA4335" /><path d="M7 7h12v12H7z" fill="#FFFFFF" /><text x="13" y="16.800" textAnchor="middle" fontSize="9.500" fontWeight="700" fill="#1967D2">31</text></svg>
}

const CSS = `
.ax{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;padding:12px 16px}
.ax-s{display:inline-flex;align-items:center;gap:10px;font-family:inherit;font-size:15px;font-weight:600;color:#15201E;background:#FFFFFF;border:1px solid #CFCAC0;border-radius:14px;min-height:48px;padding:0 14px;cursor:pointer;transition:border-color .15s,box-shadow .15s}
.ax-s:hover:not(:disabled){border-color:#0E5A4E;box-shadow:0 8px 18px -14px rgba(8,59,52,.6)}
@media (max-width:640px){.ax-s{flex:1 1 100%}}
`

export function AgendaExterne() {
  const { data, refetch } = useApi<{ lien: string | null }>('/agenda/lien')
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  const [ouverts, setOuverts] = useState<Service[]>(() => { try { return JSON.parse(localStorage.getItem(CLE) ?? '[]') } catch { return [] } })
  const [aide, setAide] = useState<{ s: Service; url: string } | null>(null)
  const lien = data?.lien

  const relier = (s: Service) => {
    // Fenêtre ouverte pendant le clic (sinon le navigateur la bloque), dirigée vers le service dès que le lien existe
    const onglet = s === 'apple' ? null : window.open('', '_blank')
    if (onglet) onglet.opener = null
    lancer(s, async () => {
      try {
        const l = lien ?? (await apiFetch<{ lien: string }>('/agenda/lien', { method: 'POST' })).lien
        const url = adresse(s, l)
        if (s === 'apple') window.location.href = url
        else if (onglet) onglet.location.href = url
        setAide({ s, url })
        setOuverts((o) => { const n = [...new Set([...o, s])]; try { localStorage.setItem(CLE, JSON.stringify(n)) } catch { /* navigation privée */ } return n })
        if (!lien) await refetch()
      } catch (e) { onglet?.close(); toast(erreurAr((e as Error).message), 'error') }
    })
  }
  const copier = async () => { try { await navigator.clipboard.writeText(lien!); toast(tr('نُسخ الرابط.'), 'success') } catch { toast(tr('تعذّر النسخ.'), 'error') } }
  const couper = async () => {
    if (!(await confirmer({ message: tr('إيقاف الربط؟ ستتوقف مواعيدكم عن الظهور في كل تقاويمكم الخارجية.'), action: tr('إيقاف الربط'), danger: true }))) return
    lancer('couper', async () => { try { await apiFetch('/agenda/lien', { method: 'DELETE' }); try { localStorage.removeItem(CLE) } catch { /* rien */ } setOuverts([]); setAide(null); toast(tr('أُوقف الربط.'), 'success'); await refetch() } catch (e) { toast(erreurAr((e as Error).message), 'error') } })
  }

  return (
    <section className="ax" aria-label={tr('ربط تقويمكم')}>
      <style>{CSS}</style>
      <span style={{ flex: '1 1 230px', fontSize: 14, lineHeight: 1.6, color: '#3B4A47' }}><strong style={{ display: 'block', fontSize: 15, color: '#0B4A40' }}>{tr('جلساتكم وآجالكم في تقويمكم')}</strong>{tr('اضغطوا على الأيقونة ثم وافقوا على الإضافة.')}</span>
      {(['google', 'outlook', 'apple'] as const).map((s) => (
        <button key={s} type="button" className="ax-s" disabled={occupe || !data} aria-busy={cle === s} onClick={() => relier(s)}>{cle === s ? <Indicateur taille={22} courant /> : <Icone s={s} />}{NOM[s]}{lien && ouverts.includes(s) && <CheckCircle2 size={17} color="#2E8B6E" aria-label={tr('فُتح من هذا الجهاز')} />}</button>
      ))}
      {aide && (
        <p role="status" style={{ flex: '1 1 100%', margin: 0, fontSize: 14, lineHeight: 1.8, background: '#F1F8F5', border: '1px solid #CDE5DD', borderRadius: 12, padding: '10px 14px' }}>
          {aide.s === 'google' ? tr('في Google: اضغطوا «إضافة». من الهاتف، قوموا بذلك مرة واحدة من حاسوب، ثم يظهر التقويم في التطبيق.') : aide.s === 'outlook' ? tr('في Outlook: اضغطوا «استيراد» أو «اشتراك» للتأكيد. لحساب المكتب (Microsoft 365)، انسخوا الرابط وألصقوه في «إضافة تقويم».') : tr('على جهازكم: اضغطوا «اشتراك» ثم «إضافة».')}{' '}
          <a href={aide.url} target={aide.s === 'apple' ? undefined : '_blank'} rel="noopener noreferrer" style={{ color: '#0E5A4E', fontWeight: 600 }}>{tr('إعادة الفتح')}</a>
        </p>
      )}
      {lien && (
        <div style={{ flex: '1 1 100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, borderTop: '1px solid #EEEAE1', paddingTop: 10 }}>
          <span style={{ flex: '1 1 260px', fontSize: 13, color: '#5E6B67', lineHeight: 1.6 }}>{tr('للقراءة فقط، والرابط خاص بكم. يحدّثه Google وOutlook كل بضع ساعات: لموعد استجد اليوم، اعتمدوا أجندة ملفاتي.')}</span>
          <button type="button" onClick={copier} style={{ ...BTN, gap: 6 }}><Copy size={15} aria-hidden />{tr('نسخ الرابط')}</button>
          <button type="button" disabled={occupe} aria-busy={cle === 'couper'} onClick={couper} style={{ ...BTN, color: '#9B2C20' }}><Attente actif={cle === 'couper'} sombre>{tr('إيقاف الربط')}</Attente></button>
        </div>
      )}
    </section>
  )
}
