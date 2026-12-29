'use client'

import { SlidersHorizontal as SlidersHorizontalTitre } from 'lucide-react'
import { TitrePage } from '@/components/ui/Visuels'
import { confirmer } from '@/components/ui/confirmer'
import { useEffect, useState } from 'react'
import { JOURS } from '@/components/legal/DeadlineCard'
import { IconeRonde } from '@/components/ui/Visuels'
import { Gift, UserRound, Bell, RefreshCw, Users, ShieldCheck, Database, Languages, Brain } from 'lucide-react'
import { useLangue, type Langue, t as tr, motDossiers } from '@/lib/langue'
import Link from 'next/link'
import { Lock, X } from 'lucide-react'
import { useAuth, aDroit } from '@/hooks/useAuth'
import { Parrainage } from '@/components/legal/Parrainage'
import { LienVerrou } from '@/components/ui/Verrou'
import { useOffre } from '@/hooks/useOffre'
import { MemoireAssistant } from '@/components/legal/MemoireAssistant'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { BARREAUX } from '@/lib/barreaux'
import { erreurAr } from '@/lib/erreurs'
import { telechargerExport } from '@/lib/export'
import { useToast } from '@/components/Toast'
import { useEnvoi, Attente } from '@/components/ui/Chargement'
import type { Preferences } from '@/components/legal/preferences'

// `texte` : libellé en clair pour les lecteurs d'écran (« واتساب، بداية أجل جديد »)
const LIGNES: { k: keyof Preferences['matrice']; label: React.ReactNode; texte: string; verrou?: boolean }[] = [
  { k: 'delai48h', label: <>{tr('أجل عليكم خلال')}{' '}<span className="num">48</span>{' '}{tr('ساعة')}</>, texte: tr('أجل عليكم خلال 48 ساعة'), verrou: true },
  { k: 'nouveauDelai', label: tr('بداية أجل جديد'), texte: tr('بداية أجل جديد') },
  { k: 'jugement', label: tr('صدور حكم أو قرار'), texte: tr('صدور حكم أو قرار') },
  { k: 'audience', label: tr('جلسة جديدة أو تأجيل'), texte: tr('جلسة جديدة أو تأجيل') },
  { k: 'surveiller', label: tr('آجال الخصم (مراقبة)'), texte: tr('آجال الخصم (مراقبة)') },
]
const CANAUX: ['whatsapp' | 'app' | 'email', string][] = [['whatsapp', tr('واتساب')], ['app', tr('داخل التطبيق')], ['email', tr('البريد')]]
const RAPPELS: [number, React.ReactNode][] = [[7, <><span className="num">7</span>{' '}{tr('أيام')}</>], [3, <><span className="num">3</span>{' '}{tr('أيام')}</>], [1, tr('يوم واحد')], [0, tr('صباح اليوم الأخير')], [14, <><span className="num">14</span>{' '}{tr('يوماً')}</>]]
const CALME: [string, string][] = [['20:00', '07:00'], ['21:00', '07:00'], ['22:00', '07:00'], ['22:00', '06:00'], ['23:00', '07:00'], ['00:00', '00:00']]
const HEURES = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`)
// Droits que le responsable accorde ou retire à chaque membre (même liste que l'API)
const DROITS: [string, string][] = [['SUPPRESSION_DOSSIERS', tr('أرشفة وحذف الملفات')], ['CRM', tr('الموكلون')], ['FACTURATION', tr('الفوترة')], ['IA', tr('المساعد الذكي والوثائق')]]
const ROLE_AR: Record<string, string> = { ASSOCIE_GERANT: tr('مسؤول المكتب'), AVOCAT: tr('محامٍ'), SECRETAIRE: tr('كاتب'), ADMIN: tr('مسؤول') }

const CSS = `
.pr-admin #notif,.pr-admin #mah,.pr-admin #team,.pr-admin #data{display:none}
.pr-big{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-family:inherit;font-size:16px;font-weight:700;background:var(--mp-action);color:var(--mp-action-texte);border:0;border-radius:999px;padding:0 22px;min-height:50px;text-decoration:none;cursor:pointer}
.pr-sub a{display:flex;align-items:center;min-height:44px;padding:0 14px;border-radius:12px;color:#3B4A47;font-size:15px;text-decoration:none}
.pr-sub a:hover{background:#EEEAE1;color:#15201E}
.pr-sub a[aria-current]{background:#FFFFFF;color:#0B4A40;font-weight:600;box-shadow:inset -3px 0 0 #0E5A4E}
html[dir=ltr] .pr-sub a[aria-current]{box-shadow:inset 3px 0 0 #0E5A4E}
.pr-card{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;padding:22px 24px;display:flex;flex-direction:column;gap:16px;scroll-margin-top:24px}
.pr-card h2{margin:0;font-size:19px;font-weight:600}
.pr-g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
.pr-card label.pr-l{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600}
.pr-in{font-family:inherit;font-size:15px;color:#15201E;background:#FFFFFF;border:1px solid #8C877C;border-radius:10px;min-height:48px;padding:0 12px;box-sizing:border-box;width:100%;min-width:0}
.pr-in[readonly]{background:#F5F3EE;color:#3B4A47}
.pr-btn{display:inline-flex;align-items:center;gap:6px;font-family:inherit;font-size:14px;font-weight:600;background:#FFFFFF;color:#15201E;border:1px solid #8C877C;border-radius:999px;padding:0 16px;min-height:44px;cursor:pointer;text-decoration:none}
.pr-btn.p{background:var(--mp-action);color:var(--mp-action-texte);border-color:var(--mp-action)}
.pr-btn.danger{color:#9B2C20;border-color:#E3B1A9}
.pr-ok{font-size:13px;font-weight:600;color:#0B4A40;background:#E3F0EC;border-radius:999px;padding:3px 10px;white-space:nowrap}
.pr-warn{font-size:13px;font-weight:600;color:#7A4E06;background:#FDF1DC;border-radius:999px;padding:3px 10px;white-space:nowrap}
.pr-mx{width:100%;border-collapse:collapse;font-size:14px}
.pr-mx th,.pr-mx td{padding:6px 8px;border-bottom:1px solid #EEEAE1}
.pr-mx thead th{font-size:13px;color:#3B4A47;font-weight:600}
.pr-mx tbody th{text-align:start;font-weight:500}
.pr-mx td,.pr-mx thead th:not(:first-child){text-align:center}
.pr-sw{display:inline-block;width:46px;height:28px;box-sizing:content-box;border-radius:999px;background:#8C877C;position:relative;border:8px solid transparent;background-clip:padding-box;cursor:pointer;vertical-align:middle;padding:0}
.pr-sw::after{content:'';position:absolute;top:3px;inset-inline-start:3px;width:22px;height:22px;border-radius:50%;background:#FFFFFF;box-shadow:0 1px 2px rgba(0,0,0,.25)}
.pr-sw[aria-checked="true"]{background-color:var(--mp-action)}
.pr-sw[aria-checked="true"]::after{inset-inline-start:auto;inset-inline-end:3px}
.pr-sw:disabled{opacity:.55;cursor:not-allowed}
.pr-sw-attente[aria-checked="true"]{background-color:#C9C4B8;background-image:repeating-linear-gradient(45deg,transparent 0 4px,rgba(255,255,255,.55) 4px 8px)}
.pr-chip{font-family:inherit;font-size:14px;font-weight:600;background:#FFFFFF;color:#3B4A47;border:1px solid #8C877C;border-radius:999px;padding:0 14px;min-height:44px;cursor:pointer}
.pr-chip[aria-pressed="true"]{background:var(--mp-choix-fond);color:var(--mp-choix-texte);border-color:var(--mp-choix-bord);box-shadow:inset 0 0 0 1px var(--mp-choix-bord)}
.pr-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #EEEAE1}
.pr-sessions{flex:1 1 100%;list-style:none;margin:4px 0 0;padding:0;display:flex;flex-direction:column;gap:8px}.pr-sessions li{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;background:#F5F3EE;border-radius:12px;padding:10px 14px}.pr-sessions li>div{display:flex;flex-direction:column;gap:2px;font-size:14px}.pr-sessions li span{font-size:13px;color:#5E6B67}.pr-ici{margin-inline-start:8px;font-size:12px!important;font-weight:600;color:#0B4A40!important;background:#E3F0EC;border-radius:999px;padding:2px 8px}
.pr-row:last-child{border-bottom:0}
.pr-row>div{flex:1 1 260px;display:flex;flex-direction:column;gap:3px;min-width:0}
.pr-row strong{font-size:15px;font-weight:600}
.pr-row>div span{font-size:13px;color:#5E6B67}
.pr-av{flex:none;width:40px;height:40px;border-radius:50%;background:#E3F0EC;color:#083B34;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:13px}
@media (max-width: 760px){.pr-sub{flex:1 1 100% !important;position:static !important;flex-direction:row !important;overflow-x:auto;gap:6px !important;padding-bottom:4px}.pr-sub a{white-space:nowrap;border:1px solid #E4E0D6;background:#FFFFFF}.pr-card{padding:18px 14px !important}.pr-mx th,.pr-mx td{padding:4px 2px !important}.pr-sw{border-width:8px 2px !important}}
`

export default function ParametresPage() {
  const { user, logout, refresh } = useAuth()
  const { toast } = useToast()
  const { t, langue, changerLangue } = useLangue()
  const { data: prefsData } = useApi<{ whatsappNumero: string | null; whatsappVerifie: boolean; whatsappActif: boolean; preferences: Preferences }>('/alertes/preferences')
  const { data: sync, refetch: refetchSync } = useApi<{ actifs: number; derniereVerif: string | null; prochaineVerif: string | null }>('/dossiers/sync-statut')
  const { data: equipe, refetch: refetchEquipe } = useApi<{ membres: { id: string; nom: string; prenom: string; email: string; role: string; droitsRetires?: string[]; doitChangerMdp?: boolean }[]; invitations: { id: string; email: string; role: string; token: string }[]; places?: { secretaireSeulement?: boolean; max: number; utilisees: number } | null; peutInviter?: boolean }>('/auth/equipe')
  const { data: sessions, refetch: refetchSessions } = useApi<{ id: string; userAgent: string | null; createdAt: string; ip?: string | null; actuelle: boolean }[]>('/auth/sessions')
  const [section, setSection] = useState('acc')
  const [prefs, setPrefs] = useState<Preferences | null>(null)
  const [prefsOrigine, setPrefsOrigine] = useState('')
  const [profil, setProfil] = useState({ nom: '', prenom: '', barreau: '' })
  const [invite, setInvite] = useState({ prenom: '', nom: '', email: '', role: 'AVOCAT', droitsRetires: [] as string[] })
  // Accès d'un membre créé ou réinitialisé : affiché une fois, à transmettre au membre
  const [acces, setAcces] = useState<{ nom: string; email: string; lien: string; emailEnvoye: boolean } | null>(null)
  // Ré-authentification (export, arrêt de la double vérification, suppression) : mot de passe demandé dans une fenêtre
  const [reauth, setReauth] = useState<{ titre: string; texte: string; resoudre: (mdp: string | null) => void } | null>(null)
  const [reauthMdp, setReauthMdp] = useState('')
  const demanderMotDePasse = (titre: string, texte: string) => new Promise<string | null>((resoudre) => { setReauthMdp(''); setReauth({ titre, texte, resoudre }) })
  const [mdp, setMdp] = useState({ actuel: '', nouveau: '' })
  const [apercu, setApercu] = useState(false)
  const [formInvite, setFormInvite] = useState(false)
  const [formMdp, setFormMdp] = useState(false)

  useEffect(() => { if (prefsData) { setPrefs(prefsData.preferences); setPrefsOrigine(JSON.stringify(prefsData.preferences)) } }, [prefsData])
  useEffect(() => { if (user) setProfil({ nom: user.nom, prenom: user.prenom, barreau: user.barreau ?? '' }) }, [user])
  useEffect(() => {
    const h = new URLSearchParams(window.location.search).get('section') || window.location.hash.slice(1)
    if (h) setSection(h)
  }, [])

  const modifie = !!prefs && JSON.stringify(prefs) !== prefsOrigine
  const profilModifie = !!user && (profil.nom !== user.nom || profil.prenom !== user.prenom || profil.barreau !== (user.barreau ?? ''))
  // Une action à la fois ; `k` désigne le bouton qui affiche l'attente (useEnvoi)
  const { cle, occupe, lancer } = useEnvoi()
  const run = async (fn: () => Promise<unknown>, ok: string, k = 'action') => (await lancer(k, async () => {
    try { await fn(); toast(ok, 'success'); return true } catch (e: any) { toast(erreurAr(e?.message), 'error'); return false }
  })) ?? false
  const att = (k: string, label: React.ReactNode, texte = tr('جارٍ الحفظ…'), sombre = true) => <Attente actif={cle === k} texte={texte} sombre={sombre}>{label}</Attente>

  const enregistrerPrefs = () => run(async () => { const r = await apiFetch<{ preferences: Preferences }>('/alertes/preferences', { method: 'PUT', body: JSON.stringify(prefs) }); setPrefs(r.preferences); setPrefsOrigine(JSON.stringify(r.preferences)) }, tr('حُفظت إعدادات التنبيهات.'), 'prefs')
  // Photo réduite à 192 px (JPEG) dans le navigateur : quelques dizaines de Ko, stockée sur le compte
  const changerAvatar = (fichier: File) => run(async () => {
    if (!fichier.type.startsWith('image/')) throw new Error('Choisissez une image')
    const img = await createImageBitmap(fichier)
    const cote = Math.min(img.width, img.height), T = 192
    const c = document.createElement('canvas'); c.width = T; c.height = T
    c.getContext('2d')!.drawImage(img, (img.width - cote) / 2, (img.height - cote) / 2, cote, cote, 0, 0, T, T) // recadrage carré centré
    await apiFetch('/auth/me', { method: 'PATCH', body: JSON.stringify({ avatar: c.toDataURL('image/jpeg', 0.85) }) })
    await refresh()
  }, tr('حُفظت الصورة.'), 'avatar')
  // Réglage du compte : enregistré sur le serveur (tous les appareils), puis rechargement dans la nouvelle langue
  const choisirLangue = (l: Langue) => { if (l !== langue) run(async () => { await apiFetch('/auth/me', { method: 'PATCH', body: JSON.stringify({ langue: l }) }); changerLangue(l); window.location.reload() }, l === 'fr' ? 'Langue enregistrée.' : tr('حُفظت اللغة.'), 'langue') }
  const enregistrerProfil = () => run(async () => { await apiFetch('/auth/me', { method: 'PATCH', body: JSON.stringify(profil) }); await refresh() }, tr('حُفظ الملف الشخصي.'), 'profil')
  const setCanal = (k: keyof Preferences['matrice'], c: 'whatsapp' | 'app' | 'email') => prefs && setPrefs({ ...prefs, matrice: { ...prefs.matrice, [k]: { ...prefs.matrice[k], [c]: !prefs.matrice[k][c] } } })
  const basculerRappel = (n: number) => prefs && setPrefs({ ...prefs, rappels: prefs.rappels.includes(n) ? prefs.rappels.filter((x) => x !== n) : [...prefs.rappels, n].sort((a, b) => b - a) })

  const inviter = async (e: React.FormEvent) => {
    e.preventDefault()
    let r = { lienActivation: '', emailEnvoye: false }
    if (await run(async () => { r = await apiFetch<{ lienActivation: string; emailEnvoye: boolean }>('/auth/equipe/membres', { method: 'POST', body: JSON.stringify(invite) }) }, tr('أُنشئ حساب العضو.'), 'invite')) {
      setAcces({ nom: `${invite.prenom} ${invite.nom}`, email: invite.email, lien: r.lienActivation, emailEnvoye: r.emailEnvoye })
      setInvite({ prenom: '', nom: '', email: '', role: 'AVOCAT', droitsRetires: [] }); setFormInvite(false); refetchEquipe()
    }
  }
  const basculerDroit = (m: { id: string; droitsRetires?: string[] }, d: string) => {
    const retires = m.droitsRetires ?? []
    const nouv = retires.includes(d) ? retires.filter((x) => x !== d) : [...retires, d]
    run(async () => { await apiFetch(`/auth/equipe/membres/${m.id}`, { method: 'PATCH', body: JSON.stringify({ droitsRetires: nouv }) }); await refetchEquipe() }, tr('حُفظت الصلاحيات.'), `droit:${m.id}:${d}`)
  }
  const reinitialiserMembre = async (m: { id: string; prenom: string; nom: string; email: string }) => {
    if (!(await confirmer({ message: tr('إرسال رابط جديد لـ {prenom} {nom} ليختار كلمة مرور جديدة؟ ستُغلق جلساته الحالية.', { prenom: m.prenom, nom: m.nom }), action: tr('إرسال الرابط') }))) return
    let r = { lienActivation: '', emailEnvoye: false }
    run(async () => { r = await apiFetch<{ lienActivation: string; emailEnvoye: boolean }>(`/auth/equipe/membres/${m.id}/reinitialiser-mdp`, { method: 'POST' }) }, tr('أُنشئ رابط جديد.'), `mdp:${m.id}`)
      .then((ok) => { if (ok) setAcces({ nom: `${m.prenom} ${m.nom}`, email: m.email, lien: r.lienActivation, emailEnvoye: r.emailEnvoye }) })
  }
  const retirerMembre = async (m: { id: string; prenom: string; nom: string }) => {
    if (!(await confirmer({ message: tr('حذف حساب {prenom} {nom}؟ تنتقل ملفاته ومواعيده إليكم، ويُغلق دخوله فوراً.', { prenom: m.prenom, nom: m.nom }), action: tr('حذف الحساب'), danger: true }))) return
    run(async () => { await apiFetch(`/auth/equipe/membres/${m.id}`, { method: 'DELETE' }); await refetchEquipe() }, tr('حُذف العضو، وانتقلت ملفاته إليكم.'), `del:${m.id}`)
  }

  const lienInvitation = (t: string) => `${window.location.origin}/register?invitation=${t}`
  const changerMdp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (await run(() => apiFetch('/auth/mot-de-passe', { method: 'POST', body: JSON.stringify(mdp) }), tr('غُيّرت كلمة المرور، وأُغلقت الجلسات الأخرى.'), 'mdp')) { setMdp({ actuel: '', nouveau: '' }); setFormMdp(false); refetchSessions(); refresh() }
  }
  const exporter = async () => {
    const motDePasse = await demanderMotDePasse(tr('تصدير بياناتي'), tr('لحماية بيانات مكتبكم، أكّدوا كلمة المرور قبل التصدير.'))
    if (!motDePasse) return
    lancer('export', async () => {
    try {
      if (await telechargerExport(motDePasse) > 1) toast(tr('بياناتكم كثيرة: تُحمَّل في عدة أجزاء. اقبلوا التنزيلات المتعددة إن سألكم المتصفح.'), 'info')
    } catch (e: any) { toast(/Mot de passe/.test(e?.message ?? '') ? tr('كلمة المرور غير صحيحة.') : tr('تعذّر تصدير البيانات.'), 'error') }
  })
  }
  const supprimerCompte = async () => {
    const motDePasse = await demanderMotDePasse(tr('حذف الحساب'), tr('سيُحذف حسابكم وكل بياناته نهائياً بعد 30 يوماً. يمكنكم الإلغاء بتسجيل الدخول قبل ذلك. أكّدوا بكلمة المرور.'))
    if (!motDePasse) return
    // Déconnexion seulement si la demande est enregistrée (sinon l'avocat croirait son compte supprimé)
    if (await run(() => apiFetch('/auth/suppression', { method: 'POST', body: JSON.stringify({ motDePasse }) }), tr('سُجّل طلب حذف الحساب.'), 'suppression')) logout()
  }
  const ilYa = (d: string) => { const m = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 60000)); return m < 60 ? <>{tr('قبل')}{' '}<span className="num">{m}</span>{' '}{tr('دقيقة')}</> : <>{tr('قبل')}{' '}<span className="num">{Math.round(m / 60)}</span>{' '}{tr('ساعة')}</> }
  const dans = (d: string) => { const m = Math.max(0, Math.round((new Date(d).getTime() - Date.now()) / 60000)); return <>{tr('بعد')}{' '}<span className="num">{Math.floor(m / 60)}</span>{' '}{tr('ساعات و')}<span className="num">{m % 60}</span>{' '}{tr('دقيقة')}</> }
  const appareil = (ua: string | null) => !ua ? tr('جهاز غير معروف') : /iPhone|Android|Mobile/i.test(ua) ? tr('هاتف') : /iPad|Tablet/i.test(ua) ? tr('لوحي') : tr('حاسوب')
  // « Chrome sur Windows » : de quoi reconnaître sa propre session dans la liste
  const navigateur = (ua: string | null) => {
    if (!ua) return ''
    const n = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : ''
    const os = /Windows/.test(ua) ? 'Windows' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' : /Android/.test(ua) ? 'Android' : /Linux/.test(ua) ? 'Linux' : ''
    return [n, os].filter(Boolean).join(' · ')
  }
  const fermerSession = (id: string) => run(async () => { await apiFetch(`/auth/sessions/${id}`, { method: 'DELETE' }); await refetchSessions() }, tr('أُنهيت الجلسة.'), `s:${id}`)
  const moisDepuis = user?.motDePasseChangeAt ?? user?.createdAt
  const mois = moisDepuis ? Math.floor((Date.now() - new Date(moisDepuis).getTime()) / (30 * 86_400_000)) : null
  const calme = CALME.some(([a, b]) => a === prefs?.calmeDebut && b === prefs?.calmeFin) ? CALME : prefs ? [...CALME, [prefs.calmeDebut, prefs.calmeFin] as [string, string]] : CALME
  const responsable = user?.role === 'ASSOCIE_GERANT'
  const offre = useOffre()

  const admin = user?.role === 'ADMIN' // compte de gestion : seulement le compte et la sécurité
  const NAV: [string, string][] = ([['acc', tr('الحساب')], ['lang', tr('اللغة')], ['notif', tr('التنبيهات')], ['mem', tr('ذاكرة المساعد')], ['mah', tr('الربط بمحاكم')], ['team', tr('الفريق')], ['sec', tr('الأمان')], ['invit', tr('دعوة زميل')], ['data', tr('البيانات والخصوصية')]] as [string, string][])
    .filter(([id]) => (!admin || id === 'acc' || id === 'lang' || id === 'sec') && (id !== 'mem' || aDroit(user, 'IA')))
  // Onglets (M-09) : une seule section affichée à la fois ; sur mobile, la liste des sections défile en haut (M-37)
  const actif = NAV.some(([id]) => id === section) ? section : (NAV[0]?.[0] ?? 'acc')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <style>{CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <TitrePage Icon={SlidersHorizontalTitre} ton="ardoise">{tr('الإعدادات')}</TitrePage>
        <p style={{ margin: 0, fontSize: 16, color: '#3B4A47' }}>{tr('الحساب، التنبيهات، الربط بمحاكم، الفريق والأمان.')}</p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, alignItems: 'flex-start' }}>
        <nav className="pr-sub" aria-label={tr('أقسام الإعدادات')} style={{ flex: '0 0 220px', position: 'sticky', top: 24, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {NAV.map(([id, l]) => <a key={id} href={`#${id}`} aria-current={actif === id ? 'true' : undefined} onClick={(e) => { e.preventDefault(); setSection(id); history.replaceState(null, '', `#${id}`) }}>{t(l)}</a>)}
        </nav>

        <style>{`.pr-contenu > section[id]:not(#${actif}){display:none}`}</style>
        <div className={`pr-contenu${admin ? ' pr-admin' : ''}`} style={{ flex: '1 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 860 }}>
          <section id="acc" className="pr-card">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={UserRound} taille={40} />{tr('الحساب')}</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
              {user?.avatar
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={user.avatar} alt={tr('صورة الحساب')} width={64} height={64} style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }} />
                : <span aria-hidden style={{ width: 64, height: 64, borderRadius: '50%', background: '#E3F0EC', color: '#083B34', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 20 }}>{`${user?.prenom?.[0] ?? ''} ${user?.nom?.[0] ?? ''}`.trim()}</span>}
              <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <label className="pr-btn" style={{ cursor: 'pointer' }}>{att('avatar', user?.avatar ? tr('تغيير الصورة') : tr('إضافة صورة'), tr('جارٍ الحفظ…'))}
                  <input type="file" accept="image/*" hidden disabled={occupe} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) changerAvatar(f) }} />
                </label>
                {user?.avatar && <button type="button" className="pr-btn" disabled={occupe} onClick={() => run(async () => { await apiFetch('/auth/me', { method: 'PATCH', body: JSON.stringify({ avatar: null }) }); await refresh() }, tr('حُذفت الصورة.'), 'avatar')}>{tr('حذف')}</button>}
              </span>
              <span style={{ fontSize: 14, color: '#3B4A47' }}>{user?.cabinet?.nom ?? tr('حساب فردي')}</span>
            </div>
            <div className="pr-g2">
              <label className="pr-l">{tr('الاسم الشخصي')}<input className="pr-in" value={profil.prenom} onChange={(e) => setProfil({ ...profil, prenom: e.target.value })} /></label>
              <label className="pr-l">{tr('الاسم العائلي')}<input className="pr-in" value={profil.nom} onChange={(e) => setProfil({ ...profil, nom: e.target.value })} /></label>
              <label className="pr-l">{tr('هيئة المحامين')}<select className="pr-in" value={profil.barreau} onChange={(e) => setProfil({ ...profil, barreau: e.target.value })}><option value="">{tr('اختاروا الهيئة')}</option>{[...BARREAUX, ...(profil.barreau && !BARREAUX.includes(profil.barreau) ? [profil.barreau] : [])].sort((a, b) => tr(a).localeCompare(tr(b), langue)).map((b) => <option key={b} value={b}>{tr(b)}</option>)}</select></label>
              <label className="pr-l">{tr('البريد الإلكتروني')}<input className="pr-in" readOnly dir="ltr" value={user?.email ?? ''} style={{ textAlign: 'start' }} /></label>
              <label className="pr-l" style={{ gridColumn: '1 / -1' }}>{tr('الهاتف (واتساب)')}
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input className="pr-in num" readOnly value={prefsData?.whatsappNumero ?? user?.telephone ?? ''} style={{ textAlign: 'start' }} />
                  {prefsData?.whatsappVerifie ? <span className="pr-ok">{tr('تم التحقق')}</span> : null}
                </span>
              </label>
            </div>
            {prefsData && !prefsData.whatsappVerifie && (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14, background: '#FDF1DC', border: '1px solid #F2A93B', borderRadius: 14, padding: '14px 16px' }}>
                <span style={{ flex: '1 1 240px', fontSize: 14, color: '#5C3A04', lineHeight: 1.6 }}>{prefsData.whatsappActif ? tr('التنبيهات مفعّلة على هذا الرقم. أكّدوه لاستقبال رموز الدخول واسترجاع كلمة المرور على واتساب.') : tr('لا رقم واتساب صالح في حسابكم: لن تصلكم تنبيهات الآجال على هاتفكم.')}</span>
                <Link href="/parametres/whatsapp" className="pr-big mp-action">{tr('تأكيد رقم واتساب')}</Link>
              </div>
            )}
            <div className="pr-row" style={{ borderTop: '1px solid #EEEAE1', borderBottom: 0, paddingBottom: 0 }}>
              <div><strong>{tr('الاشتراك')}</strong><span>{tr('العرض، مدة الصلاحية والتواصل مع مستشارنا.')}</span></div>
              <Link href="/abonnement" className="pr-btn">{tr('اشتراكي')}</Link>
            </div>
          </section>

          <section id="lang" className="pr-card">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={Languages} taille={40} />{t('اللغة')}</h2>
            <p style={{ margin: 0, fontSize: 14, color: '#3B4A47', lineHeight: 1.6 }}>{t('لغة الواجهة والوثائق وأجوبة المساعد. تُحفظ في حسابكم وتُطبَّق على كل أجهزتكم. نصوص محاكم (الإجراءات، المحاكم، الأطراف) تبقى بالعربية.')}</p>
            <div role="radiogroup" aria-label={t('لغة الواجهة')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {([['ar', 'العربية', t('العربية')], ['fr', 'Français', t('الفرنسية')]] as [Langue, string, string][]).map(([l, nom, traduit]) => (
                <button key={l} type="button" role="radio" aria-checked={langue === l} aria-pressed={langue === l} className="pr-chip" disabled={occupe} onClick={() => choisirLangue(l)}>
                  {cle === 'langue' && langue !== l ? att('langue', nom, tr('جارٍ الحفظ…'), false) : <><span lang={l}>{nom}</span>{traduit !== nom ? <span style={{ fontWeight: 400, color: '#5E6B67' }}>{' · '}{traduit}</span> : null}</>}
                </button>
              ))}
            </div>
          </section>

          <section id="notif" className="pr-card">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={Bell} taille={40} />{tr('التنبيهات')}</h2>
            <p style={{ margin: 0, fontSize: 14, color: '#3B4A47', lineHeight: 1.6 }}>{tr('اختاروا ما يصلكم وأين. الآجال القريبة تصل دائماً على واتساب.')}</p>
            {prefs && <>
              {/* Même vérité que la page Alertes : sans numéro utilisable, le canal WhatsApp est inactif (interrupteurs hachurés) */}
              {prefsData && !prefsData.whatsappActif && <div role="status" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, background: '#FDF1DC', border: '1px solid #E8C27A', borderRadius: 12, padding: '10px 14px', fontSize: 14, color: '#5C3A04' }}>
                <strong>{tr('واتساب غير مفعّل: لا رقم صالح.')}</strong><span>{tr('الاختيارات أسفله محفوظة، وتبدأ الرسائل فور التأكيد.')}</span>
                <Link href="/parametres/whatsapp" className="pr-btn p mp-action" style={{ textDecoration: 'none' }}>{tr('تأكيد رقمي')}</Link>
              </div>}
              <table className="pr-mx">
                <thead><tr><th scope="col" style={{ textAlign: 'start' }}>{tr('الحدث')}</th>{CANAUX.map(([c, l]) => <th key={c} scope="col">{l}</th>)}</tr></thead>
                <tbody>
                  {LIGNES.map((l) => (
                    <tr key={l.k}>
                      <th scope="row">{l.label}</th>
                      {CANAUX.map(([c, nomCanal]) => (
                        <td key={c}><button type="button" className={`pr-sw${c === 'whatsapp' && !prefsData?.whatsappActif ? ' pr-sw-attente' : ''}`} title={c === 'whatsapp' && !prefsData?.whatsappActif ? tr('مفعّل، لكن لن يُرسل قبل تأكيد رقمكم') : undefined} role="switch" aria-checked={!!prefs.matrice[l.k][c]} disabled={l.verrou} aria-label={`${nomCanal}${langue === 'fr' ? ', ' : '، '}${l.texte}${l.verrou ? tr('، دائماً مفعّل') : ''}`} onClick={() => setCanal(l.k, c)} /></td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ background: '#F1F8F5', border: '1px solid #CDE5DD', borderRadius: 12, padding: '12px 14px', fontSize: 14, lineHeight: 1.7, color: '#23443C' }}>
                <strong style={{ fontWeight: 600 }}>{tr('لا جديد، لا رسالة.')}</strong>{' '}{tr('نجمع المستجدات في رسالة واتساب واحدة، بفاصل 3 ساعات على الأقل. الأجل الذي ينتهي خلال 48 ساعة يصل فوراً.')}
              </div>
              <div className="pr-g2">
                <label className="pr-l">{tr('مستجدات الليل')}
                  <select className="pr-in" value={prefs.digestActif ? prefs.digestHeure : ''} onChange={(e) => setPrefs({ ...prefs, digestActif: !!e.target.value, digestHeure: e.target.value || prefs.digestHeure })}>
                    <option value="">{tr('فور انتهاء ساعات الهدوء')}</option>
                    {HEURES.slice(5, 12).map((h) => <option key={h} value={h}>{tr('في رسالة واحدة على')}{' '}{h}</option>)}
                  </select>
                </label>
                <label className="pr-l">{tr('ساعات الهدوء')}
                  <select className="pr-in" value={`${prefs.calmeDebut}-${prefs.calmeFin}`} onChange={(e) => { const [calmeDebut, calmeFin] = e.target.value.split('-'); setPrefs({ ...prefs, calmeDebut, calmeFin }) }}>
                    {calme.map(([a, b]) => <option key={`${a}-${b}`} value={`${a}-${b}`}>{a === b ? tr('بدون ساعات هدوء') : tr('من {a} إلى {b}', { a, b })}</option>)}
                  </select>
                </label>
              </div>
              <fieldset style={{ border: 0, margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <legend style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>{tr('التذكير قبل آخر أجل')}</legend>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {RAPPELS.map(([n, l]) => <button key={n} type="button" className="pr-chip" aria-pressed={prefs.rappels.includes(n)} onClick={() => basculerRappel(n)}>{l}</button>)}
                </div>
              </fieldset>
              <fieldset style={{ border: 0, borderTop: '1px solid #EEEAE1', margin: 0, padding: '16px 0 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <legend style={{ fontSize: 15, fontWeight: 600, padding: 0, float: 'left', width: '100%', color: '#5B3F8C' }}>{tr('تقرير المساعد')}</legend>
                <p style={{ margin: 0, fontSize: 14, color: '#3B4A47', lineHeight: 1.6 }}>{tr('خلاصة لكل ملفاتكم: ما تغيّر، والأولويات، والجلسات والآجال المقبلة.')}{' '}<Link href="/rapports">{tr('عرض التقارير')}</Link></p>
                {!offre.ia ? <LienVerrou style={{ alignSelf: 'flex-start' }}>{tr('تقرير المساعد')}</LienVerrou> : <><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {([['JOUR', tr('نهاية كل يوم عمل')], ['SEMAINE', tr('نهاية كل أسبوع')], ['JAMAIS', tr('متوقف')]] as const).map(([v, l]) => <button key={v} type="button" className="pr-chip" aria-pressed={prefs.rapport.frequence === v} onClick={() => setPrefs({ ...prefs, rapport: { ...prefs.rapport, frequence: v } })}>{l}</button>)}
                </div>
                <div><button type="button" className="pr-chip" aria-pressed={!!prefs.rapport.mensuel} onClick={() => setPrefs({ ...prefs, rapport: { ...prefs.rapport, mensuel: !prefs.rapport.mensuel } })}>{tr('حصيلة الشهر، في أول كل شهر')}</button></div>
                {(prefs.rapport.frequence !== 'JAMAIS' || prefs.rapport.mensuel) && <>
                  <div className="pr-g2">
                    {prefs.rapport.frequence === 'SEMAINE' && <label className="pr-l">{tr('يوم الإرسال')}
                      <select className="pr-in" value={prefs.rapport.jour} onChange={(e) => setPrefs({ ...prefs, rapport: { ...prefs.rapport, jour: Number(e.target.value) } })}>{[1, 2, 3, 4, 5, 6, 0].map((j) => <option key={j} value={j}>{JOURS[j]}</option>)}</select>
                    </label>}
                    <label className="pr-l">{tr('الساعة')}
                      <select className="pr-in" value={prefs.rapport.heure} onChange={(e) => setPrefs({ ...prefs, rapport: { ...prefs.rapport, heure: e.target.value } })}>{HEURES.slice(15, 23).map((h) => <option key={h} value={h}>{h}</option>)}</select>
                    </label>
                  </div>
                  <div role="group" aria-label={tr('إرسال التقرير عبر')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 14 }}>{tr('إرسال التقرير عبر')}</span>
                    {([['email', tr('البريد')], ['whatsapp', tr('واتساب')]] as const).map(([k, l]) => <button key={k} type="button" className="pr-chip" aria-pressed={prefs.rapport[k]} onClick={() => setPrefs({ ...prefs, rapport: { ...prefs.rapport, [k]: !prefs.rapport[k] } })}>{l}</button>)}
                    <span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('ويبقى دائماً في «تقارير المساعد».')}</span>
                  </div>
                </>}</>}
              </fieldset>
              <button type="button" onClick={() => setApercu(true)} style={{ alignSelf: 'flex-start', fontFamily: 'inherit', fontSize: 14, fontWeight: 600, background: 'transparent', color: '#0E5A4E', border: 0, minHeight: 44, cursor: 'pointer', padding: 0 }}>{tr('معاينة رسائل واتساب')}</button>
            </>}
          </section>

          <section id="mah" className="pr-card">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={RefreshCw} taille={40} />{tr('الربط بمحاكم')}</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', background: '#E3F0EC', borderRadius: 12, padding: '14px 16px' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: sync?.derniereVerif ? '#2E8B6E' : '#8C877C' }} />
              <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                <strong style={{ fontSize: 15, fontWeight: 600, color: '#0B4A40' }}>{sync?.derniereVerif ? tr('متصل') : tr('في انتظار أول مزامنة')} · <span className="num">{sync?.actifs ?? 0}</span>{' '}{motDossiers(sync?.actifs ?? 0)}{' '}{tr('تحت المتابعة')}</strong>
                {sync?.derniereVerif && <span style={{ fontSize: 13, color: '#23443C' }}>{tr('آخر مزامنة')}{' '}{ilYa(sync.derniereVerif)}{sync.prochaineVerif && new Date(sync.prochaineVerif).getTime() > Date.now() ? <>{' '}{tr('· التالية')}{' '}{dans(sync.prochaineVerif)}</> : null}</span>}
              </div>
              <button type="button" className="pr-btn" disabled={occupe} aria-busy={cle === 'sync'} onClick={() => run(async () => { await apiFetch('/dossiers/scraper-lot', { method: 'POST', body: JSON.stringify({}) }); await refetchSync() }, tr('بدأت المزامنة لكل الملفات.'), 'sync')}>{att('sync', tr('مزامنة الآن'), tr('جارٍ الطلب…'))}</button>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>
              <Lock size={18} color="#0E5A4E" style={{ flex: 'none', marginTop: 3 }} aria-hidden />
              <span>{tr('نقرأ المعطيات العمومية لملفاتكم على بوابة محاكم برقم الملف فقط، دون حسابكم على البوابة.')}</span>
            </div>
          </section>

          <section id="team" className="pr-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={Users} taille={40} />{tr('الفريق')}</h2>
              {equipe?.peutInviter && <button type="button" className="pr-btn p mp-action" aria-expanded={formInvite} onClick={() => { if (equipe.places?.secretaireSeulement) setInvite((i) => ({ ...i, role: 'SECRETAIRE', droitsRetires: ['SUPPRESSION_DOSSIERS'] })); setFormInvite((v) => !v) }}>{tr('إضافة عضو')}</button>}
            </div>
            {equipe && !equipe.places && <p style={{ margin: 0, fontSize: 14, color: '#3B4A47' }}>{tr('العرض المجاني لمحامٍ واحد. يضيف عرض «أساسي» حساباً لكاتبكم، وعرض «مكتب» حسابات لمحامين وكتّاب يتابعون نفس الملفات.')}</p>}
            {equipe && !equipe.places && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}><LienVerrou>{tr('حساب للكاتب')}</LienVerrou><LienVerrou offre="CABINET">{tr('فريق من عدة محامين')}</LienVerrou></div>}
            {equipe?.places && equipe.places.max > 0 && <p style={{ margin: 0, fontSize: 14, color: '#5E6B67' }}>{tr('المستخدمون:')}{' '}<span className="num">{equipe.places.utilisees}</span>{' '}{tr('من')}{' '}<span className="num">{equipe.places.max}</span>{' '}{tr('(مع الدعوات المعلّقة) · يتشارك الفريق نفس الملفات والآجال والمفكرة.')}</p>}
            {acces && (
              // Fenêtre au premier plan : avant, l'encadré s'affichait en haut de la section, hors de l'écran après le formulaire
              <div role="dialog" aria-modal="true" aria-labelledby="acces-titre" style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(21,32,30,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, background: '#FFFFFF', borderRadius: 18, padding: 22, width: 'min(480px, 100%)', boxShadow: '0 30px 60px -20px rgba(8,59,52,.45)' }}>
                <strong id="acces-titre" style={{ fontSize: 17 }}>{tr('دخول')}{' '}{acces.nom}</strong>
                <span style={{ fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>{acces.emailEnvoye
                  ? tr('أرسلنا إليه رابطاً على بريده ليختار كلمة مروره بنفسه. يمكنكم أيضاً إرسال الرابط على واتساب.')
                  : tr('أرسلوا إليه هذا الرابط ليختار كلمة مروره بنفسه (صالح 14 يوماً). لا تمرّ أي كلمة مرور عبركم.')}</span>
                <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 12px', background: '#F1F8F5', border: '1px solid #CDE5DD', borderRadius: 12, padding: 14, fontSize: 14 }}>
                  <dt style={{ color: '#5E6B67' }}>{tr('البريد الإلكتروني')}</dt><dd dir="ltr" style={{ margin: 0, textAlign: 'start' }}>{acces.email}</dd>
                  <dt style={{ color: '#5E6B67' }}>{tr('رابط التفعيل')}</dt><dd dir="ltr" style={{ margin: 0, textAlign: 'start', overflowWrap: 'anywhere', fontSize: 13 }}>{acces.lien}</dd>
                </dl>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="pr-btn" onClick={async () => { await navigator.clipboard?.writeText(acces.lien).catch(() => {}); toast(tr('نُسخ الرابط.'), 'success') }}>{tr('نسخ الرابط')}</button>
                  <a className="pr-btn" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(tr('مرحباً، أضفتك إلى مكتبنا على ملفاتي. اختر كلمة مرورك من هذا الرابط (صالح 14 يوماً):\n{url}', { url: acces.lien }))}`}>{tr('إرسال عبر واتساب')}</a>
                  <button type="button" className="pr-btn p mp-action" onClick={() => setAcces(null)}>{tr('تم')}</button>
                </div>
              </div>
              </div>
            )}
            {(equipe?.membres ?? []).map((m) => {
              const gerable = responsable && m.id !== user?.id && m.role !== 'ASSOCIE_GERANT'
              return (
              <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '12px 0', borderBottom: '1px solid #EEEAE1' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
                  <span className="pr-av">{`${m.prenom[0] ?? ''} ${m.nom[0] ?? ''}`}</span>
                  <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                    <strong style={{ fontSize: 15, fontWeight: 600 }}>{m.prenom} {m.nom}</strong>
                    <span dir="ltr" style={{ fontSize: 13, color: '#5E6B67', textAlign: 'start' }}>{m.email}</span>
                    {gerable && m.doitChangerMdp && <span style={{ fontSize: 12, color: '#7A4E06' }}>{tr('لم يفعّل حسابه بعد')}</span>}
                  </div>
                  {gerable ? (
                    <select aria-label={tr('دور {prenom} {nom}', { prenom: m.prenom, nom: m.nom })} aria-busy={cle === `role:${m.id}`} disabled={occupe} className="pr-in" style={{ width: 'auto', minHeight: 44 }} value={m.role} onChange={(e) => run(async () => { await apiFetch(`/auth/equipe/membres/${m.id}`, { method: 'PATCH', body: JSON.stringify({ role: e.target.value }) }); await refetchEquipe() }, tr('غُيّر الدور.'), `role:${m.id}`)}>
                      <option value="AVOCAT">{tr('محامٍ')}</option><option value="SECRETAIRE">{tr('كاتب')}</option>
                    </select>
                  ) : <span style={{ fontSize: 13, fontWeight: 600, color: '#3B4A47', background: '#F1EFEA', borderRadius: 999, padding: '4px 12px' }}>{ROLE_AR[m.role] ?? m.role}</span>}
                </div>
                {gerable && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingInlineStart: 52 }}>
                    <span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('الصلاحيات:')}</span>
                    {DROITS.map(([d, l]) => (
                      <button key={d} type="button" className="pr-chip mp-choix" aria-pressed={!(m.droitsRetires ?? []).includes(d)} disabled={occupe} aria-busy={cle === `droit:${m.id}:${d}`} onClick={() => basculerDroit(m, d)}>{l}</button>
                    ))}
                    <span style={{ flex: 1 }} />
                    <button type="button" className="pr-btn" disabled={occupe} aria-busy={cle === `mdp:${m.id}`} onClick={() => reinitialiserMembre(m)}>{att(`mdp:${m.id}`, tr('رابط كلمة مرور جديدة'), tr('جارٍ الإنشاء…'))}</button>
                    <button type="button" className="pr-btn danger" disabled={occupe} aria-busy={cle === `del:${m.id}`} onClick={() => retirerMembre(m)}>{att(`del:${m.id}`, tr('حذف'), tr('جارٍ الحذف…'))}</button>
                  </div>
                )}
              </div>
              )
            })}
            {(equipe?.invitations ?? []).map((i) => (
              <div key={i.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #EEEAE1' }}>
                <span className="pr-av" style={{ background: '#F1EFEA', color: '#3B4A47' }}>@</span>
                <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}><strong dir="ltr" style={{ fontSize: 15, fontWeight: 600, textAlign: 'start' }}>{i.email}</strong><span style={{ fontSize: 13, color: '#5E6B67' }}>{ROLE_AR[i.role]}{' '}{tr('· دعوة قديمة تنتظر القبول')}</span></div>
                <button type="button" className="pr-btn" onClick={async () => { await navigator.clipboard?.writeText(lienInvitation(i.token)).catch(() => {}); toast(tr('نُسخ رابط الدعوة.'), 'success') }}>{tr('نسخ الرابط')}</button>
                <button type="button" className="pr-btn" aria-label={tr('إلغاء دعوة {email}', { email: i.email })} disabled={occupe} aria-busy={cle === `inv:${i.id}`} onClick={() => run(async () => { await apiFetch(`/auth/equipe/invitations/${i.id}`, { method: 'DELETE' }); await refetchEquipe() }, tr('أُلغيت الدعوة.'), `inv:${i.id}`)} style={{ padding: 0, width: 44, justifyContent: 'center' }}><Attente actif={cle === `inv:${i.id}`} sombre><X size={16} aria-hidden /></Attente></button>
              </div>
            ))}
            {formInvite && equipe?.peutInviter && <form onSubmit={inviter} style={{ display: 'flex', flexDirection: 'column', gap: 12, background: '#F5F3EE', borderRadius: 12, padding: 14 }}>
              <span style={{ fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>{tr('يُنشأ الحساب فوراً ويصل العضو رابط ليختار كلمة مروره. يرى ملفات المكتب حسب الصلاحيات التي تختارونها.')}</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <label className="pr-l" style={{ flex: '1 1 160px' }}>{tr('الاسم الشخصي')}<input autoFocus required minLength={2} className="pr-in" value={invite.prenom} onChange={(e) => setInvite({ ...invite, prenom: e.target.value })} /></label>
                <label className="pr-l" style={{ flex: '1 1 160px' }}>{tr('الاسم العائلي')}<input required minLength={2} className="pr-in" value={invite.nom} onChange={(e) => setInvite({ ...invite, nom: e.target.value })} /></label>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <label className="pr-l" style={{ flex: '2 1 220px' }}>{tr('البريد الإلكتروني')}<input className="pr-in" type="email" required dir="ltr" placeholder="nom@gmail.com" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} style={{ textAlign: 'start' }} />
                  <span style={{ fontSize: 12, fontWeight: 400, color: '#5E6B67' }}>{tr('هو معرّف الدخول. بريد Gmail أو Outlook أو ما شابه.')}</span></label>
                <label className="pr-l" style={{ flex: '1 1 140px' }}>{tr('الدور')}<select className="pr-in" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value, droitsRetires: e.target.value === 'SECRETAIRE' ? ['SUPPRESSION_DOSSIERS'] : [] })}>{!equipe?.places?.secretaireSeulement && <option value="AVOCAT">{tr('محامٍ')}</option>}<option value="SECRETAIRE">{tr('كاتب')}</option></select>
                  {equipe?.places?.secretaireSeulement && <span style={{ fontSize: 12, fontWeight: 400, color: '#5E6B67' }}>{tr('عرضكم يشمل حساباً لكاتب. لإضافة محامٍ، اختاروا عرض «مكتب».')}</span>}</label>
              </div>
              <fieldset style={{ border: 0, margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <legend style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{tr('الصلاحيات')}{' '}<span style={{ fontWeight: 400, color: '#5E6B67' }}>{tr('(اضغطوا لمنح أو سحب صلاحية؛ يمكن تعديلها لاحقاً)')}</span></legend>
                {DROITS.map(([d, l]) => (
                  <button key={d} type="button" className="pr-chip mp-choix" aria-pressed={!invite.droitsRetires.includes(d)} onClick={() => setInvite({ ...invite, droitsRetires: invite.droitsRetires.includes(d) ? invite.droitsRetires.filter((x) => x !== d) : [...invite.droitsRetires, d] })}>{l}</button>
                ))}
              </fieldset>
              <div><button type="submit" className="pr-btn p mp-action" style={{ minHeight: 48 }} disabled={occupe} aria-busy={cle === 'invite'}>{att('invite', tr('إنشاء الحساب'), tr('جارٍ الإنشاء…'), false)}</button></div>
            </form>}
          </section>

          {!admin && aDroit(user, 'IA') && (offre.ia ? <MemoireAssistant /> : (
            <section id="mem" className="pr-card">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={Brain} taille={40} />{tr('ذاكرة المساعد')}</h2>
              <p style={{ margin: 0, fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>{tr('يتذكّر المساعد أسلوبكم وتفضيلاتكم وتصحيحاتكم ليجيبكم كما تريدون.')}</p>
              <LienVerrou style={{ alignSelf: 'flex-start' }}>{tr('ذاكرة المساعد')}</LienVerrou>
            </section>
          ))}

          <section id="sec" className="pr-card">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={ShieldCheck} taille={40} />{tr('الأمان')}</h2>
            <div className="pr-row">
              <div><strong>{tr('التحقق بخطوتين')}</strong><span>{tr('رمز على واتساب عند كل دخول.')}{!prefsData?.whatsappVerifie ? tr(' يتطلب تأكيد رقم واتساب.') : ''}</span></div>
              <button type="button" className="pr-sw" role="switch" aria-checked={!!user?.deuxFacteurs} aria-label={tr('التحقق بخطوتين')} disabled={!prefsData?.whatsappVerifie || occupe} aria-busy={cle === '2fa'}
                onClick={async () => {
                  const actif = !user?.deuxFacteurs
                  const motDePasse = actif ? undefined : await demanderMotDePasse(tr('إيقاف التحقق بخطوتين'), tr('إيقافه يُضعف حماية حسابكم. أكّدوا بكلمة المرور.'))
                  if (!actif && !motDePasse) return
                  run(async () => { await apiFetch('/auth/deux-facteurs', { method: 'PATCH', body: JSON.stringify({ actif, motDePasse }) }); await refresh() }, actif ? tr('فُعّل التحقق بخطوتين.') : tr('أُوقف التحقق بخطوتين.'), '2fa')
                }} />
            </div>
            <div className="pr-row">
              <div><strong>{tr('كلمة المرور')}</strong><span>{mois === null ? '' : mois < 1 ? tr('غُيّرت هذا الشهر.') : <>{tr('غُيّرت قبل')}{' '}<span className="num">{mois}</span> {mois === 1 ? tr('شهر') : mois === 2 ? tr('شهرين') : tr('أشهر')}.</>}</span></div>
              <button type="button" className="pr-btn" aria-expanded={formMdp} onClick={() => setFormMdp((v) => !v)}>{tr('تغيير')}</button>
              {formMdp && (
                <form onSubmit={changerMdp} style={{ flex: '1 1 100%', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end', background: '#F5F3EE', borderRadius: 12, padding: 14 }}>
                  <label className="pr-l" style={{ flex: '1 1 180px' }}>{tr('كلمة المرور الحالية')}<input className="pr-in" type="password" autoComplete="current-password" autoFocus value={mdp.actuel} onChange={(e) => setMdp({ ...mdp, actuel: e.target.value })} /></label>
                  <label className="pr-l" style={{ flex: '1 1 180px' }}>{tr('الجديدة (')}<span className="num">8</span>{' '}{tr('أحرف على الأقل)')}<input className="pr-in" type="password" autoComplete="new-password" minLength={8} value={mdp.nouveau} onChange={(e) => setMdp({ ...mdp, nouveau: e.target.value })} /></label>
                  <button type="submit" className="pr-btn p mp-action" style={{ minHeight: 48 }} disabled={!mdp.actuel || mdp.nouveau.length < 8 || occupe} aria-busy={cle === 'mdp'}>{att('mdp', tr('حفظ'), undefined, false)}</button>
                </form>
              )}
            </div>
            <div className="pr-row">
              <div><strong>{tr('الأجهزة المتصلة')}</strong><span><span className="num">{sessions?.length ?? 0}</span>{' '}{tr('جلسات نشطة')}</span></div>
              <button type="button" className="pr-btn" disabled={(sessions?.length ?? 0) < 2 || occupe} aria-busy={cle === 'sessions'} onClick={() => run(async () => { await apiFetch('/auth/sessions/autres', { method: 'DELETE' }); await refetchSessions() }, tr('أُنهيت الجلسات الأخرى.'), 'sessions')}>{att('sessions', tr('إنهاء الجلسات الأخرى'), tr('جارٍ الإنهاء…'))}</button>
              <ul className="pr-sessions" aria-label={tr('الجلسات النشطة')}>
                {(sessions ?? []).map((x) => (
                  <li key={x.id}>
                    <div>
                      <strong>{appareil(x.userAgent)}{navigateur(x.userAgent) ? <span className="num"> · {navigateur(x.userAgent)}</span> : null}{x.actuelle && <span className="pr-ici">{tr('هذا الجهاز')}</span>}</strong>
                      <span>{tr('فُتحت يوم')}{' '}<span className="num">{new Date(x.createdAt).toLocaleString(langue === 'fr' ? 'fr-MA' : 'ar-MA', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>{x.ip ? <> · IP <span className="num" dir="ltr">{x.ip}</span></> : null}</span>
                    </div>
                    {!x.actuelle && <button type="button" className="pr-btn" disabled={occupe} aria-busy={cle === `s:${x.id}`} onClick={() => fermerSession(x.id)}>{att(`s:${x.id}`, tr('إنهاء'), tr('جارٍ الإنهاء…'))}</button>}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section id="invit" className="pr-card">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={Gift} ton="violet" taille={40} />{tr('دعوة زميل')}</h2>
            {actif === 'invit' && <Parrainage />}
          </section>

          <section id="data" className="pr-card">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={Database} taille={40} />{tr('البيانات والخصوصية')}</h2>
            <div className="pr-row"><div><strong>{tr('تصدير بياناتي')}</strong><span>{tr('كل الملفات والآجال والموكلين والفواتير (Excel) والمستندات، في ملف مضغوط.')}</span></div><button type="button" className="pr-btn" onClick={exporter} disabled={occupe} aria-busy={cle === 'export'}>{att('export', tr('تصدير'), tr('جارٍ التحضير…'))}</button></div>
            <div className="pr-row"><div><strong>{tr('حماية المعطيات الشخصية')}</strong><span>{tr('معالجة المعطيات وفق القانون')}{' '}<span className="num">09.08</span>{tr('. لا نبيعها ولا نستعملها للإشهار. التفاصيل في')}{' '}<a href={langue === 'fr' ? '/fr/confidentialite' : '/confidentialite'} target="_blank" rel="noopener">{tr('سياسة الخصوصية')}</a>.</span></div></div>
            <div className="pr-row"><div><strong style={{ color: '#9B2C20' }}>{tr('حذف الحساب')}</strong><span>{tr('يُحذف كل شيء نهائياً بعد')}{' '}<span className="num">30</span>{' '}{tr('يوماً.')}</span></div><button type="button" className="pr-btn danger" onClick={supprimerCompte} disabled={occupe} aria-busy={cle === 'suppression'}>{att('suppression', tr('حذف الحساب'), tr('جارٍ الإرسال…'))}</button></div>
          </section>

          {(modifie || profilModifie) && (
            <div role="status" style={{ position: 'sticky', bottom: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, background: '#15201E', color: '#FFFFFF', borderRadius: 14, padding: '10px 10px 10px 18px', boxShadow: '0 20px 40px -20px rgba(0,0,0,.6)', zIndex: 5 }}>
              <span style={{ flex: '1 1 200px', fontSize: 14, paddingInlineStart: 8 }}>{tr('لديكم تغييرات غير محفوظة.')}</span>
              <button type="button" onClick={() => { if (modifie) setPrefs(JSON.parse(prefsOrigine)); if (user) setProfil({ nom: user.nom, prenom: user.prenom, barreau: user.barreau ?? '' }) }} style={{ fontFamily: 'inherit', fontSize: 14, fontWeight: 600, background: 'transparent', color: '#FFFFFF', border: '1px solid #5E6B67', borderRadius: 999, padding: '0 16px', minHeight: 44, cursor: 'pointer' }}>{tr('إلغاء')}</button>
              <button type="button" onClick={async () => { if (profilModifie) await enregistrerProfil(); if (modifie) await enregistrerPrefs() }} disabled={occupe} aria-busy={cle === 'prefs' || cle === 'profil'} style={{ fontFamily: 'inherit', fontSize: 14, fontWeight: 600, background: '#FFFFFF', color: '#15201E', border: 0, borderRadius: 999, padding: '0 18px', minHeight: 44, cursor: 'pointer' }}><Attente actif={cle === 'prefs' || cle === 'profil'} texte={tr('جارٍ الحفظ…')} sombre>{tr('حفظ')}</Attente></button>
            </div>
          )}
        </div>
      </div>

      {reauth && (
        <div role="dialog" aria-modal="true" aria-labelledby="reauth-titre" style={{ position: 'fixed', inset: 0, zIndex: 95, background: 'rgba(21,32,30,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form onSubmit={(e) => { e.preventDefault(); if (reauthMdp) { reauth.resoudre(reauthMdp); setReauth(null) } }} style={{ display: 'flex', flexDirection: 'column', gap: 14, background: '#FFFFFF', borderRadius: 18, padding: 22, width: 'min(440px, 100%)' }}>
            <strong id="reauth-titre" style={{ fontSize: 18 }}>{reauth.titre}</strong>
            <span style={{ fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>{reauth.texte}</span>
            <label className="pr-l">{tr('كلمة المرور')}<input className="pr-in" type="password" autoComplete="current-password" autoFocus required value={reauthMdp} onChange={(e) => setReauthMdp(e.target.value)} /></label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="submit" className="pr-btn p mp-action" style={{ minHeight: 48 }} disabled={!reauthMdp}>{tr('تأكيد')}</button>
              <button type="button" className="pr-btn" style={{ minHeight: 48 }} onClick={() => { reauth.resoudre(null); setReauth(null) }}>{tr('إلغاء')}</button>
            </div>
          </form>
        </div>
      )}
      {apercu && (
        <div role="dialog" aria-modal="true" aria-label={tr('معاينة رسائل واتساب')} style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div onClick={() => setApercu(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(21,32,30,.45)' }} />
          <div style={{ position: 'relative', background: '#FFFFFF', borderRadius: 20, padding: 22, width: 'min(520px, 100%)', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{tr('هكذا تصلكم الرسائل')}</h2><button type="button" onClick={() => setApercu(false)} aria-label={tr('إغلاق')} style={{ width: 44, height: 44, borderRadius: '50%', border: '1px solid #E4E0D6', background: '#FFFFFF', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} aria-hidden /></button></div>
            <span style={{ fontSize: 14, color: '#3B4A47' }}>{tr('رسالة واحدة تجمع كل المستجدات، فقط عندما يوجد جديد. دون أسماء الأطراف، ورقم الملف مختصر.')}</span>
            {/* Vraies cartes, dessinées par services/alerts/bulletin.ts (données fictives) */}
            {([['nouvelles', tr('مستجدات في ملفاتكم'), tr('عند ظهور جديد'), 1118], ['urgent', tr('أجل ينتهي خلال 48 ساعة'), tr('فوراً، ولو في ساعات الهدوء'), 566]] as const).map(([k, titre, quand, h]) => (
              <figure key={k} style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <figcaption style={{ fontSize: 14 }}><strong style={{ fontWeight: 600 }}>{titre}</strong> <span style={{ color: '#5E6B67' }}>· {quand}</span></figcaption>
                <div style={{ background: '#EFEBE3', borderRadius: 14, padding: 14 }}>
                  <div style={{ background: '#FFFFFF', borderRadius: '4px 14px 14px 14px', padding: 5, boxShadow: '0 1px 1px rgba(0,0,0,.08)', maxWidth: 340 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/aide/whatsapp-${k}-${langue === 'fr' ? 'fr' : 'ar'}.webp`} width={1080} height={h} alt={`${titre} · ${quand}`} style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 10 }} />
                    <div style={{ padding: '8px 8px 6px', fontSize: 14, color: '#22476A', fontWeight: 600 }}>{k === 'urgent' ? tr('فتح الملف') : tr('عرض التفاصيل')}</div>
                  </div>
                </div>
              </figure>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
