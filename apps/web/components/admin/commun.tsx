'use client'
// Éléments partagés par l'administration et l'espace commercial : style, fenêtre, chiffres, identifiants provisoires.
import { useState } from 'react'
import { Copy, MessageCircle, X } from 'lucide-react'
import { useToast } from '@/components/Toast'
import { erreurAr } from '@/lib/erreurs'
import { lienWhatsapp, type EtatAbonnement } from '@/lib/abonnement'
import { t as tr } from '@/lib/langue'

export const CSS = `
/* Textes saisis par les avocats (nom, ville, message…) : un mot très long ne doit jamais élargir la page */
.ad-racine{min-width:0;overflow-wrap:anywhere}
.ad-card{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;padding:20px 22px;display:flex;flex-direction:column;gap:14px}
.ad-in{font-family:inherit;font-size:15px;color:#15201E;background:#FFFFFF;border:1px solid #8C877C;border-radius:10px;min-height:46px;padding:0 12px;box-sizing:border-box;width:100%;min-width:0}
.ad-l{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600}
.ad-btn{display:inline-flex;align-items:center;gap:6px;font-family:inherit;font-size:14px;font-weight:600;background:#FFFFFF;color:#15201E;border:1px solid #8C877C;border-radius:999px;padding:0 14px;min-height:44px;cursor:pointer;text-decoration:none;white-space:nowrap}
.ad-btn.p{background:var(--mp-action);color:var(--mp-action-texte);border-color:var(--mp-action)}
.ad-tbl{width:100%;border-collapse:collapse;font-size:14px}
.ad-tbl th{font-size:13px;font-weight:600;color:#5E6B67;text-align:start;padding:10px 12px;border-bottom:1px solid #E4E0D6;white-space:nowrap}
.ad-tbl td{padding:8px 10px;border-bottom:1px solid #EEEAE1;vertical-align:middle}
.ad-tbl td.num{white-space:nowrap}
.ad-plus{position:relative}
.ad-plus>summary{list-style:none;min-width:40px;justify-content:center;font-size:18px;line-height:1}
.ad-plus>summary::-webkit-details-marker{display:none}
.ad-plus>div{position:absolute;inset-inline-end:0;top:calc(100% + 4px);z-index:20;display:flex;flex-direction:column;gap:6px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:12px;padding:8px;box-shadow:0 14px 30px -18px rgba(8,59,52,.35);min-width:190px}
.ad-plus>div .ad-btn{justify-content:flex-start;width:100%}
.ad-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.ad-seg{display:inline-flex;background:#EEEAE1;border-radius:999px;padding:4px;gap:4px}
.ad-seg button{font-family:inherit;font-size:14px;font-weight:600;background:transparent;color:#3B4A47;border:0;border-radius:999px;padding:0 14px;min-height:36px;cursor:pointer}
.ad-seg button[aria-pressed="true"]{background:var(--mp-choix-fond);color:var(--mp-choix-texte);border-color:var(--mp-choix-bord);box-shadow:inset 0 0 0 1px var(--mp-choix-bord)}
.ad-demandes{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:14px}
.ad-dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0;font-size:14px}
.ad-dl dt{color:#5E6B67}
.ad-dl dd{margin:0;font-weight:600}
.ad-leg{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#3B4A47}
.ad-leg i{width:10px;height:10px;border-radius:3px}
.ad-btn:disabled{opacity:.5;cursor:not-allowed}
.ad-cartes{display:none;list-style:none;margin:0;padding:0;flex-direction:column;gap:12px}
.ad-carte-c{border:1px solid #E4E0D6;border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:12px}
.ad-tblw{overflow-x:auto}
/* Tableau compact sur ordinateur et tablette ; cartes seulement sur téléphone */
@media (max-width: 760px){.ad-tblw.ad-comptes{display:none}.ad-cartes{display:flex}}
`

export const ETAT: Record<EtatAbonnement, { t: string; bg: string; fg: string }> = {
  GRATUIT: { t: tr('مجاني'), bg: '#F1EFEA', fg: '#4D5B57' },
  ATTENTE_PAIEMENT: { t: tr('في انتظار الدفعة الأولى'), bg: '#FDF1DC', fg: '#7A4E06' },
  ESSAI: { t: tr('فترة مهداة'), bg: '#E3F0EC', fg: '#0B4A40' },
  PAYE: { t: tr('مدفوع'), bg: '#E3F0EC', fg: '#0B4A40' },
  A_RENOUVELER: { t: tr('ينتهي قريباً'), bg: '#FDF1DC', fg: '#7A4E06' },
  GRACE: { t: tr('منتهٍ (مهلة)'), bg: '#FBEAE7', fg: '#9B2C20' },
  BLOQUE: { t: tr('موقوف'), bg: '#FBEAE7', fg: '#9B2C20' },
  EXPIRE: { t: tr('منتهٍ'), bg: '#FBEAE7', fg: '#9B2C20' },
}
export const MOIS_AR = [tr('يناير'), tr('فبراير'), tr('مارس'), tr('أبريل'), tr('ماي'), tr('يونيو'), tr('يوليوز'), tr('غشت'), tr('شتنبر'), tr('أكتوبر'), tr('نونبر'), tr('دجنبر')]
// Espace comme séparateur de milliers (« 1.939 » se lisait comme un nombre décimal)
export const dh = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F')

export function Chiffre({ t, v, alerte }: { t: string; v: React.ReactNode; alerte?: boolean }) {
  return (
    <div style={{ background: '#FFFFFF', border: `1px solid ${alerte ? '#F0C9C2' : '#E4E0D6'}`, borderRadius: 14, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 13, color: '#5E6B67' }}>{t}</span>
      <strong className="num" style={{ fontSize: 24, fontWeight: 600, color: alerte ? '#9B2C20' : '#15201E', textAlign: 'start' }}>{v}</strong>
    </div>
  )
}

export function Panneau({ titre, onFermer, children }: { titre: string; onFermer: () => void; children: React.ReactNode }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={titre} onKeyDown={(e) => { if (e.key === 'Escape') onFermer() }} style={{ position: 'fixed', inset: 0, zIndex: 70, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '8vh 16px 16px', overflowY: 'auto' }}>
      <div onClick={onFermer} style={{ position: 'fixed', inset: 0, background: 'rgba(21,32,30,.45)' }} />
      <div style={{ position: 'relative', width: 'min(560px, 100%)', background: '#FFFFFF', borderRadius: 18, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>{titre}</h2>
          <button type="button" onClick={onFermer} aria-label={tr('إغلاق')} className="ad-btn" style={{ width: 40, padding: 0, justifyContent: 'center' }}><X size={16} aria-hidden /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function useEnvoi() {
  const { toast } = useToast()
  const [enCours, setEnCours] = useState(false)
  const envoyer = async (fn: () => Promise<void>, ok: string) => {
    setEnCours(true)
    try { await fn(); toast(ok, 'success') } catch (e: any) { toast(erreurAr(e?.message), 'error') } finally { setEnCours(false) }
  }
  return { enCours, envoyer }
}

export function BadgeEtat({ a }: { a: { etat: EtatAbonnement } | null }) {
  if (!a) return null
  const e = ETAT[a.etat]
  return <span style={{ fontSize: 12, fontWeight: 600, borderRadius: 999, padding: '3px 10px', background: e.bg, color: e.fg, whiteSpace: 'nowrap' }}>{e.t}</span>
}

export type Acces = { titre: string; prenom: string; telephone: string | null; email: string; mdp: string }

// Identifiants provisoires à transmettre : e-mail + mot de passe, à changer à la première connexion
export function PanneauAcces({ acces, onFermer, admin }: { acces: Acces; onFermer: () => void; admin?: boolean }) {
  const { toast } = useToast()
  const url = typeof window !== 'undefined' ? `${window.location.origin}/login` : '/login'
  const message = tr('مرحباً {v0}{prenom}، هذه معلومات الدخول إلى ملفاتي:\nالرابط: {url}\nالبريد: {email}\nكلمة المرور المؤقتة: {mdp}\nسيُطلب منكم اختيار كلمة مرور جديدة عند أول دخول.', { v0: admin ? '' : tr('ذ. '), prenom: acces.prenom, url, email: acces.email, mdp: acces.mdp })
  const copier = async (t: string) => { await navigator.clipboard?.writeText(t).catch(() => {}); toast(tr('نُسخ.'), 'success') }
  return (
    <Panneau titre={acces.titre} onFermer={onFermer}>
      <p style={{ margin: 0, fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>{tr('أرسلوا هذه المعلومات للمعني بالأمر. كلمة المرور مؤقتة:')}{' '}<strong>{tr('يجب تغييرها عند أول دخول')}</strong>{tr('، ولن تظهر هنا مرة أخرى.')}</p>
      <dl className="ad-dl" style={{ background: '#F7F5F0', borderRadius: 12, padding: '12px 14px' }}>
        <dt>{tr('البريد')}</dt><dd dir="ltr" style={{ textAlign: 'start' }}>{acces.email}</dd>
        <dt>{tr('كلمة المرور')}</dt><dd><span className="num" style={{ fontSize: 18, letterSpacing: 1 }}>{acces.mdp}</span></dd>
      </dl>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {acces.telephone && <a className="ad-btn p mp-action" target="_blank" rel="noopener noreferrer" href={lienWhatsapp(acces.telephone, message)}><MessageCircle size={16} aria-hidden />{' '}{tr('إرسال عبر واتساب')}</a>}
        <button type="button" className={acces.telephone ? 'ad-btn' : 'ad-btn p'} onClick={() => copier(message)}><Copy size={16} aria-hidden />{' '}{tr('نسخ الرسالة')}</button>
        <button type="button" className="ad-btn" onClick={() => copier(acces.mdp)}>{tr('نسخ كلمة المرور فقط')}</button>
      </div>
    </Panneau>
  )
}
