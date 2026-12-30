'use client'

import { useState } from 'react'
import { BellOff, Database, Download, Lock, LogOut, Mail, MessageCircle, Phone, RefreshCw, type LucideIcon } from 'lucide-react'
import { IconeRonde } from '@/components/ui/Visuels'
import { fmtDate } from '@/components/legal/DeadlineCard'
import { useToast } from '@/components/Toast'
import { useEnvoi, Attente } from '@/components/ui/Chargement'
import { lienWhatsapp, type AbonnementCourant } from '@/lib/abonnement'
import { telechargerExport } from '@/lib/export'
import { t as tr, tx } from '@/lib/langue'
import { nomOffre } from '@/lib/prix'

const BTN: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit', fontSize: 15, fontWeight: 600, borderRadius: 999, padding: '0 20px', minHeight: 48, textDecoration: 'none', border: '1px solid #8C877C', background: '#FFFFFF', color: '#15201E', cursor: 'pointer' }

/** Essai ou abonnement payé terminé : cet écran remplace toute l'application (l'API refuse aussi tout) jusqu'au déblocage par l'admin. */
export function CompteBloque({ abo, membre, onVerifier, onSortir }: { abo?: AbonnementCourant | null; membre: boolean; onVerifier: () => Promise<unknown>; onSortir: () => void }) {
  const { toast } = useToast()
  const { cle, lancer } = useEnvoi()
  const a = abo?.abonnement, tel = abo?.contact.telephone ?? null, email = abo?.contact.email
  const essai = !!a && !a.paye // jamais payé : on propose de s'abonner, pas de renouveler
  const message = essai ? tr('السلام عليكم، انتهت فترتي المجانية في ملفاتي وأريد الاشتراك.') : a ? tr('السلام عليكم، أريد تجديد اشتراكي في ملفاتي (عرض {offre}).', { offre: tr(nomOffre(a.plan)) }) : tr('السلام عليكم، أريد تجديد اشتراكي في ملفاتي.')
  // Débloqué : l'application remplace cet écran. Sinon, on le dit.
  const verifier = () => lancer('verif', async () => { await onVerifier().catch(() => {}); toast(tr('لم تُسجَّل الدفعة بعد. نفتح حسابكم فور تسجيلها.'), 'info') })
  return (
    <main style={{ minHeight: '100dvh', background: '#F5F3EE', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, padding: '28px 16px' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/malafipro-symbol.svg" alt="MalafiPro" width={44} height={44} />
      <section aria-labelledby="t-bloque" style={{ width: '100%', maxWidth: 560, background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 20, padding: 'clamp(20px, 5vw, 32px)', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
          <IconeRonde Icon={Lock} ton="vert" taille={56} />
          <h1 id="t-bloque" style={{ margin: 0, fontSize: 26, fontWeight: 600, lineHeight: 1.4 }}>{essai ? tr('حسابكم موقوف: انتهت الفترة المجانية') : tr('حسابكم موقوف: انتهى الاشتراك')}</h1>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.8, color: '#3B4A47' }}>
            {a?.fin && (essai ? <>{tx('انتهت فترتكم المجانية يوم {date}.', { date: <span className="num">{fmtDate(a.fin)}</span> })}{' '}</> : <>{tx('انتهى اشتراككم في عرض «{offre}» يوم {date}.', { offre: tr(nomOffre(a.plan)), date: <span className="num">{fmtDate(a.fin)}</span> })}{' '}</>)}
            {essai ? tr('اشتركوا لنعيد فتح الحساب بكل ما فيه.') : tr('جدّدوا الاشتراك لنعيد فتح الحساب بكل ما فيه.')}
          </p>
          {membre && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: '#3B4A47' }}>{tr('اشتراك المكتب بيد مسؤوله: أخبروه بهذا التوقف.')}</p>}
        </div>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Point Icon={BellOff} titre={tr('توقفت المتابعة والتنبيهات')} texte={tr('لا نراقب ملفاتكم على محاكم ولا نرسل أي تنبيه خلال التوقف: تابعوا آجالكم بأنفسكم. بعد إعادة الفتح نجلب لكم كل ما استجدّ.')} />
          <Point Icon={Database} titre={tr('بياناتكم محفوظة')} texte={tr('لم يُحذف شيء، ويمكنكم تحميل نسخة كاملة منها متى شئتم. لحذفها راسلونا.')} />
        </ul>
        <Exporter />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {tel && <a className="mp-action" href={lienWhatsapp(tel, message)} target="_blank" rel="noopener noreferrer" style={{ ...BTN, flex: '1 1 100%', background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><MessageCircle size={19} aria-hidden />{essai ? tr('اشتركوا عبر واتساب') : tr('جدّدوا عبر واتساب')}</a>}
          {tel && <a href={`tel:${tel}`} style={{ ...BTN, flex: '1 1 180px' }}><Phone size={18} aria-hidden /><span className="num">{tel}</span></a>}
          {email && <a href={`mailto:${email}?subject=${encodeURIComponent(tr('اشتراك ملفاتي'))}`} style={{ ...BTN, flex: '1 1 180px' }}><Mail size={18} aria-hidden />{tr('البريد')}</a>}
        </div>
      </section>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
        <button type="button" onClick={verifier} disabled={!!cle} aria-busy={!!cle} style={{ ...BTN, border: 0, background: 'transparent', color: '#0E5A4E' }}><Attente actif={!!cle} texte={tr('جارٍ التحقق…')} sombre><RefreshCw size={18} aria-hidden />{tr('أدّيتم؟ تحقّقوا الآن')}</Attente></button>
        <button type="button" onClick={onSortir} style={{ ...BTN, border: 0, background: 'transparent', color: '#3B4A47' }}><LogOut size={18} aria-hidden />{tr('خروج')}</button>
      </div>
    </main>
  )
}

/** Emporter ses données reste possible compte bloqué : rien ne doit retenir un avocat contre son gré. */
function Exporter() {
  const { toast } = useToast()
  const { cle, lancer } = useEnvoi()
  const [ouvert, setOuvert] = useState(false)
  const [motDePasse, setMotDePasse] = useState('')
  if (!ouvert) return <button type="button" onClick={() => setOuvert(true)} style={{ ...BTN, alignSelf: 'flex-start' }}><Download size={18} aria-hidden />{tr('تحميل نسخة من بياناتي')}</button>
  const envoyer = (e: React.FormEvent) => {
    e.preventDefault()
    lancer('export', async () => {
      try {
        await telechargerExport(motDePasse)
        setOuvert(false); setMotDePasse(''); toast(tr('بدأ تحميل نسختكم.'), 'success')
      } catch (err) { toast(/Mot de passe/.test((err as Error).message) ? tr('كلمة المرور غير صحيحة.') : tr('تعذّر تصدير البيانات.'), 'error') }
    })
  }
  return (
    <form onSubmit={envoyer} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
      <label className="mp-field" style={{ flex: '1 1 220px' }}>{tr('أكّدوا كلمة المرور')}
        <input className="mp-input" type="password" autoComplete="current-password" autoFocus required value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} />
      </label>
      <button type="submit" disabled={!motDePasse || !!cle} aria-busy={!!cle} style={BTN}><Attente actif={!!cle} texte={tr('جارٍ التحضير…')} sombre><Download size={18} aria-hidden />{tr('تحميل')}</Attente></button>
    </form>
  )
}

function Point({ Icon, titre, texte }: { Icon: LucideIcon; titre: string; texte: string }) {
  return (
    <li style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <IconeRonde Icon={Icon} taille={40} />
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><strong style={{ fontSize: 16, fontWeight: 600 }}>{titre}</strong><span style={{ fontSize: 15, lineHeight: 1.7, color: '#3B4A47' }}>{texte}</span></span>
    </li>
  )
}
