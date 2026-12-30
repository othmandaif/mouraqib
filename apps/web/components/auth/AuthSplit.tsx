'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Eye, EyeOff, AlertCircle, Languages, ShieldCheck } from 'lucide-react'
import { useLangue } from '@/lib/langue'

const CSS = `
.mp-auth{min-height:100vh;min-height:100dvh;background:radial-gradient(900px 420px at 50% -10%,#E3F0EC 0%,#F5F3EE 60%);color:#15201E;display:flex;flex-direction:column;align-items:center;padding:20px 16px 28px;box-sizing:border-box}
.mp-auth *{box-sizing:border-box}
.mp-auth-haut{width:100%;max-width:1100px;display:flex;justify-content:flex-end}
.mp-auth-langue{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid #E4E0D6;background:#FFFFFF;color:#15201E;font-size:14px;font-weight:600;text-decoration:none}
.mp-auth-carte{width:100%;max-width:500px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:20px;box-shadow:0 30px 60px -44px rgba(8,59,52,.45);overflow:hidden}
.mp-auth-corps{padding:30px 32px;display:flex;flex-direction:column;gap:20px}
.mp-auth-pied{background:#F7F5F0;border-top:1px solid #EEEAE1;padding:16px 28px;font-size:13px;line-height:1.7;color:#5E6B67;text-align:center;display:flex;flex-direction:column;gap:8px;align-items:center}
.mp-auth-pied a{color:#0E5A4E;font-weight:600}
.mp-auth label.mp-field{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600}
.mp-auth .mp-input:focus-visible{border-color:#0E5A4E;outline:none;box-shadow:0 0 0 4px #CDE5DD}
.mp-auth .mp-input{font-family:inherit;font-size:16px;color:#15201E;background:#FFFFFF;border:1px solid #CFCAC0;border-radius:10px;min-height:48px;padding:0 14px;width:100%;outline:none}
@media (max-width:520px){.mp-auth-corps{padding:24px 18px}.mp-auth-pied{padding:14px 18px}}
`

/** Écrans d'accès (connexion, inscription, suivi de demande, activation) : carte centrée, logo au-dessus, pied facultatif dans la carte. */
export function AuthSplit({ children, pied, large }: { children: React.ReactNode; pied?: React.ReactNode; large?: boolean }) {
  const { t, langue } = useLangue()
  // Logo cliquable : retour à la landing dans la langue affichée
  const accueil = langue === 'fr' ? '/fr' : '/'
  const [autre, setAutre] = useState<ReturnType<typeof autreLangue>>(null)
  useEffect(() => { setAutre(autreLangue(window.location.pathname, langue)) }, [langue])
  return (
    <div className="mp-auth">
      <style>{CSS}</style>
      <div className="mp-auth-haut">
        {autre && <a href={autre.href} className="mp-auth-langue" hrefLang={autre.lang}><Languages size={16} aria-hidden />{autre.label}</a>}
      </div>
      <Link href={accueil} aria-label="MalafiPro" style={{ textDecoration: 'none', margin: '8px 0 22px' }}><Logo /></Link>
      <main className="mp-auth-carte" style={large ? { maxWidth: 560 } : undefined}>
        <div className="mp-auth-corps">{children}</div>
        {pied && <div className="mp-auth-pied">{pied}</div>}
      </main>
      <p style={{ margin: '18px 0 0', fontSize: 13, color: '#5E6B67', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <ShieldCheck size={15} aria-hidden />{t('بياناتكم مشفّرة وسرّية')}
      </p>
    </div>
  )
}

/** Même écran dans l'autre langue : /login ↔ /fr/login, /register ↔ /fr/register, /demande ↔ /fr/demande. */
function autreLangue(chemin: string, langue: 'ar' | 'fr') {
  const base = chemin.replace(/^\/fr(?=\/)/, '')
  if (!/^\/(login|register|demande)$/.test(base)) return null
  return langue === 'fr' ? { href: base + window.location.search, label: 'العربية', lang: 'ar' } : { href: '/fr' + base + window.location.search, label: 'Français', lang: 'fr' }
}

export function Logo({ dark }: { dark?: boolean }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={dark ? '/brand/logo-symbol-white.svg' : '/brand/malafipro-symbol.svg'} alt="" width={40} height={40} />
      <span dir="ltr" style={{ fontFamily: "var(--font-plex),sans-serif", fontSize: 22, fontWeight: 600, color: dark ? '#FFFFFF' : '#15201E' }}>
        Malafi<span style={{ fontWeight: 400 }}>Pro</span>
      </span>
    </span>
  )
}

export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false)
  const { t, langue } = useLangue()
  const rtl = langue === 'ar' // champ en dir="ltr" : le bouton œil suit le sens de la page
  return (
    <span style={{ position: 'relative', display: 'block' }}>
      <input {...props} type={show ? 'text' : 'password'} dir="ltr" className="mp-input" style={rtl ? { paddingLeft: 52, textAlign: 'right' } : { paddingRight: 52 }} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={t(show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور')}
        style={{ position: 'absolute', [rtl ? 'left' : 'right']: 3, top: 3, width: 44, height: 44, border: 0, background: 'transparent', color: '#3B4A47', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
        {show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
      </button>
    </span>
  )
}

export function FormAlert({ children, tone = 'error' }: { children: React.ReactNode; tone?: 'error' | 'success' }) {
  const s = tone === 'error'
    ? { background: '#FBF1EF', border: '1px solid #F0C9C2', color: '#6E1D14' }
    : { background: '#E3F0EC', border: '1px solid #CDE5DD', color: '#0B4A40' }
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} style={{ ...s, display: 'flex', gap: 10, alignItems: 'flex-start', borderRadius: 12, padding: '12px 14px', fontSize: 14, lineHeight: 1.6 }}>
      <AlertCircle size={18} aria-hidden style={{ flex: 'none', marginTop: 3 }} />
      <span>{children}</span>
    </div>
  )
}

/** Bouton principal des écrans d'accès : à utiliser avec className="mp-action" (survol, appui). */
export const submitStyle = (loading: boolean): React.CSSProperties => ({
  fontFamily: 'inherit', fontSize: 16, fontWeight: 600, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0,
  borderRadius: 999, minHeight: 52, cursor: loading ? 'progress' : 'pointer', width: '100%',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10,
})
