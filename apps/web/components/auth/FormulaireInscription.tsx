'use client'
// Inscription en deux étapes (modèle avocatpro, palette MalafiPro) :
//   1. Vous : nom, téléphone, e-mail, mot de passe ;
//   2. Votre cabinet : nom du cabinet, ville, spécialités, nombre de dossiers, jours et moment pour l'appel de bienvenue.
// La demande est ensuite validée par l'équipe : l'avocat arrive sur /demande (suivi en direct, components/auth/SuiviDemande.tsx).
// Membre invité par un cabinet (?invitation=) : une seule étape, compte ouvert tout de suite.
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Check, CalendarClock } from 'lucide-react'
import { apiFetch, marquerConnecte } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { normaliserMaroc } from '@/components/legal/VerifWhatsApp'
import { PasswordInput, FormAlert, submitStyle } from '@/components/auth/AuthSplit'
import { EnCours } from '@/components/ui/Chargement'
import { useLangue } from '@/lib/langue'

import { CLE_DEMANDE, SPECIALITES, JOURS, MOMENTS } from '@/lib/inscription'
import { PLANS, PRIX } from '@/lib/prix'
import { VILLES_ANNUAIRE, villeSaisie } from '@/lib/annuaire'

const VOLUMES: [string, string][] = [['MOINS_50', 'أقل من 50'], ['50_200', '50 إلى 200'], ['200_500', '200 إلى 500'], ['PLUS_500', 'أكثر من 500']]

const CSS = `
.ins-etapes{display:flex;align-items:center;gap:10px}
.ins-etape{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:#5E6B67;white-space:nowrap}
.ins-etape b{width:30px;height:30px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:14px;background:#EEEAE1;color:#5E6B67}
.ins-etape.actif{color:#15201E}.ins-etape.actif b{background:#0E5A4E;color:#FFFFFF}
.ins-etape.fait b{background:#0E5A4E;color:#FFFFFF}
.ins-trait{flex:1;height:2px;border-radius:2px;background:#E4E0D6}.ins-trait.plein{background:#0E5A4E}
.ins-puces{display:flex;flex-wrap:wrap;gap:8px}
.ins-puce{font-family:inherit;font-size:14px;font-weight:500;min-height:42px;padding:0 14px;border-radius:999px;border:1px solid #CFCAC0;background:#FFFFFF;color:#15201E;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.ins-puce:hover{border-color:#0E5A4E}
.ins-groupe{border:0;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;min-width:0}
.ins-groupe legend{font-size:14px;font-weight:600;padding:0;margin-bottom:8px}
.ins-aide{font-size:13px;font-weight:400;color:#5E6B67}
.ins-gratuit{margin:6px auto 0;max-width:440px;font-size:14px;line-height:1.6;color:#0B4A40;background:#E3F0EC;border-radius:10px;padding:8px 12px}
.ins-info{display:flex;gap:10px;align-items:flex-start;background:#F1F8F5;border:1px solid #CDE5DD;border-radius:12px;padding:12px 14px;font-size:14px;line-height:1.7;color:#0B4A40}
.ins-info svg{flex:none;margin-top:3px}
.ins-actions{display:flex;gap:10px}
.ins-retour{font-family:inherit;font-size:15px;font-weight:600;min-height:52px;padding:0 18px;border-radius:999px;border:1px solid #CFCAC0;background:#FFFFFF;color:#15201E;cursor:pointer;display:inline-flex;align-items:center;gap:8px}
`

function Puces({ options, valeur, multiple, onChange, t }: { options: [string, string][]; valeur: string[]; multiple?: boolean; onChange: (v: string[]) => void; t: (s: string) => string }) {
  return (
    <div className="ins-puces">
      {options.map(([code, libelle]) => {
        const choisi = valeur.includes(code)
        return (
          <button key={code} type="button" className="ins-puce mp-choix" aria-pressed={choisi}
            onClick={() => onChange(multiple ? (choisi ? valeur.filter((x) => x !== code) : [...valeur, code]) : [code])}>
            {choisi && <Check size={15} strokeWidth={3} aria-hidden />}{t(libelle)}
          </button>
        )
      })}
    </div>
  )
}

export function FormulaireInscription({ invitation = '', titre = 'h1' }: { invitation?: string; titre?: 'h1' | 'h2' }) {
  const Titre = titre
  const [etape, setEtape] = useState<1 | 2>(1)
  const [form, setForm] = useState({ email: '', password: '', confirmation: '', nomComplet: '', telephone: '', cabinet: '', ville: '' })
  const [specialites, setSpecialites] = useState<string[]>([])
  const [volume, setVolume] = useState<string[]>([])
  const [jours, setJours] = useState<string[]>([])
  const [moment, setMoment] = useState<string[]>([])
  const [error, setError] = useState('')
  const [erreurEmail, setErreurEmail] = useState('')
  const champEmail = useRef<HTMLInputElement>(null)
  const haut = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(false)
  const [accepte, setAccepte] = useState(false)
  const [annuaire, setAnnuaire] = useState(false)
  // Offre choisie sur la page des tarifs (?offre=), lue après l'affichage : la page est générée d'avance
  const [offre, setOffre] = useState<(typeof PLANS)[number]>()
  // « Qui vous a accompagné ? » : question posée seulement s'il y a des commerciaux ; l'équipe valide ensuite la réponse
  const [commerciaux, setCommerciaux] = useState<{ id: string; nom: string }[]>([])
  const [commercial, setCommercial] = useState('')
  useEffect(() => { if (!invitation) apiFetch<{ id: string; nom: string }[]>('/auth/commerciaux').then(setCommerciaux).catch(() => {}) }, [invitation])
  useEffect(() => { const code = new URLSearchParams(window.location.search).get('offre'); setOffre(PLANS.find((p) => p.code === code)) }, [])
  const router = useRouter()
  const { t, tx, langue } = useLangue()
  const fr = langue === 'fr'

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const mots = form.nomComplet.trim().split(/\s+/).filter(Boolean)

  // Étape 1 : contrôles en arabe (les bulles du navigateur s'affichent dans sa langue)
  const erreurEtape1 = () =>
    mots.length < 2 || mots.some((m) => m.length < 2) ? t('اكتبوا الاسم الشخصي والعائلي، مثلاً: سعيد العلوي.')
      : !/^\+212[5-8]\d{8}$/.test(normaliserMaroc(form.telephone)) ? t('اكتبوا رقم هاتف صحيحاً من 10 أرقام، مثلاً 06 61 23 45 67.')
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) ? t('اكتبوا بريداً إلكترونياً صحيحاً.')
      : form.password.length < 8 ? t('كلمة المرور يجب أن تتضمن 8 أحرف على الأقل.')
      : form.confirmation !== form.password ? t('كلمتا المرور غير متطابقتين.') : ''
  const erreurEtape2 = () =>
    form.cabinet.trim().length < 2 ? t('اكتبوا اسم مكتبكم.')
      : specialites.length === 0 ? t('اختاروا تخصصاً واحداً على الأقل.')
      : jours.length === 0 ? t('اختاروا يوماً واحداً على الأقل للاتصال بكم.')
      : moment.length === 0 ? t('اختاروا الوقت المناسب للاتصال.')
      : annuaire && !villeSaisie(form.ville) ? t('اختاروا مدينتكم من القائمة لإنشاء بطاقتكم في الدليل.')
      : !accepte ? t('وافقوا على شروط الاستعمال وسياسة الخصوصية للمتابعة.') : ''

  const envoyer = async () => {
    setLoading(true)
    try {
      const body = {
        email: form.email.trim(), password: form.password, prenom: mots[0], nom: mots.slice(1).join(' '), telephone: normaliserMaroc(form.telephone), langue,
        ...(invitation ? { invitation } : {
          cabinet: form.cabinet.trim(), ville: form.ville.trim() || undefined, specialites, jours, moment: moment[0],
          nbDossiers: volume[0], offre: offre?.code, annuaire: annuaire ? { ville: villeSaisie(form.ville)!.code } : undefined,
          commercialId: commercial || undefined,
          parrain: new URLSearchParams(window.location.search).get('parrain')?.slice(0, 20) || undefined, // lien d'invitation d'un confrère
        }),
      }
      const r = await apiFetch<{ enAttente?: boolean; suivi?: string }>('/auth/register', { method: 'POST', body: JSON.stringify(body) })
      if (r.enAttente) {
        try { if (r.suivi) localStorage.setItem(CLE_DEMANDE, r.suivi) } catch {}
        router.push(fr ? '/fr/demande' : '/demande')
        return
      }
      marquerConnecte()
      router.push('/onboarding')
    } catch (err: any) {
      const msg = erreurAr(err?.message)
      if (/Email|e-mail/i.test(err?.message ?? '')) { setEtape(1); setErreurEmail(msg); setTimeout(() => champEmail.current?.focus(), 0) } else setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const suivant = (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setErreurEmail('')
    const err = erreurEtape1()
    if (err) { setError(err); return }
    if (invitation) { if (!accepte) { setError(t('وافقوا على شروط الاستعمال وسياسة الخصوصية للمتابعة.')); return } envoyer(); return }
    setEtape(2)
    haut.current?.scrollIntoView({ block: 'start' })
  }
  const creer = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const err = erreurEtape2()
    if (err) { setError(err); return }
    envoyer()
  }

  const consentement = (
    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 14, lineHeight: 1.7, color: '#3B4A47' }}>
      <input type="checkbox" checked={accepte} onChange={(e) => setAccepte(e.target.checked)} style={{ flex: 'none', width: 22, height: 22, marginTop: 3 }} />
      <span>{tx('أوافق على {cgu} و{conf}، بما فيها معالجة المعطيات وفق القانون {loi}.', {
        cgu: <a href={fr ? '/fr/cgu' : '/cgu'} target="_blank" rel="noopener" style={{ fontWeight: 600 }}>{t('شروط الاستعمال')}</a>,
        conf: <a href={fr ? '/fr/confidentialite' : '/confidentialite'} target="_blank" rel="noopener" style={{ fontWeight: 600 }}>{t('سياسة الخصوصية')}</a>,
        loi: <span className="num">09.08</span>,
      })}</span>
    </label>
  )

  return (
    <div ref={haut} style={{ display: 'flex', flexDirection: 'column', gap: 20, scrollMarginTop: 16 }}>
      <style>{CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, textAlign: 'center' }}>
        <Titre style={{ margin: 0, fontSize: 26, fontWeight: 600 }}>{t(invitation ? 'إنشاء حساب' : 'أنشئوا حساب مكتبكم')}</Titre>
        <p style={{ margin: 0, fontSize: 15, color: '#5E6B67' }}>{t(invitation ? 'تمت دعوتكم للانضمام إلى مكتب على ملفاتي.' : 'أقل من دقيقتين · مخصص للمحامين')}</p>
        {!invitation && <p className="ins-gratuit">{offre && offre.code !== 'GRATUIT'
          ? tx('العرض المختار: {offre}. لا دفع الآن: يتصل بكم فريقنا للاتفاق على الأداء.', { offre: <strong>{t(offre.nom)}{offre.prix ? <> · <span className="num">{offre.prix}</span> {t('درهم/شهر')}</> : null}</strong> })
          : tx('حساب مجاني: {n} ملفات، دون بطاقة بنكية ودون مدة محددة. تنتقلون إلى عرض مدفوع متى شئتم.', { n: <span className="num">{PRIX.gratuit.dossiers}</span> })}</p>}
      </div>

      {!invitation && (
        <div className="ins-etapes" aria-label={t('مراحل التسجيل')}>
          <span className={`ins-etape ${etape === 1 ? 'actif' : 'fait'}`} aria-current={etape === 1 ? 'step' : undefined}><b className="num">{etape === 1 ? '1' : <Check size={16} strokeWidth={3} aria-hidden />}</b>{t('معلوماتكم')}</span>
          <span className={`ins-trait ${etape === 2 ? 'plein' : ''}`} aria-hidden />
          <span className={`ins-etape ${etape === 2 ? 'actif' : ''}`} aria-current={etape === 2 ? 'step' : undefined}><b className="num">2</b>{t('مكتبكم')}</span>
        </div>
      )}

      {etape === 1 && (
        <form onSubmit={suivant} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <label className="mp-field">{t('الاسم الكامل')}<input className="mp-input" autoComplete="name" value={form.nomComplet} onChange={set('nomComplet')} required maxLength={160} placeholder={t('مثلاً: سعيد العلوي')} /></label>
          <label className="mp-field">{t('رقم الهاتف (واتساب)')}
            <input className="mp-input num" type="tel" dir="ltr" inputMode="tel" autoComplete="tel-national" value={form.telephone} onChange={set('telephone')} required maxLength={16} placeholder="06 61 23 45 67" style={{ textAlign: fr ? 'left' : 'right' }} />
            <span style={{ fontSize: 13, fontWeight: 400, color: '#5E6B67', lineHeight: 1.6 }}>{t('تصلكم تنبيهات الآجال والجلسات على هذا الرقم عبر واتساب، ويمكن تعديلها من الإعدادات.')}</span>
          </label>
          <label className="mp-field">{t('البريد الإلكتروني المهني')}
            <input ref={champEmail} className="mp-input" type="email" autoComplete="email" value={form.email} onChange={(e) => { setErreurEmail(''); set('email')(e) }} required dir="ltr"
              placeholder="maitre@cabinet.ma" aria-invalid={!!erreurEmail} aria-describedby={erreurEmail ? 'err-email' : undefined} style={{ textAlign: fr ? 'left' : 'right', ...(erreurEmail ? { borderColor: '#C0392B' } : {}) }} />
            {erreurEmail && <span id="err-email" role="alert" style={{ fontSize: 13, fontWeight: 600, color: '#9B2C20' }}>{erreurEmail}</span>}
          </label>
          <label className="mp-field">{t('كلمة المرور')}
            <PasswordInput autoComplete="new-password" value={form.password} onChange={set('password')} required minLength={8} aria-describedby="pw-hint" />
            <Robustesse mdp={form.password} t={t} tx={tx} />
          </label>
          <label className="mp-field">{t('تأكيد كلمة المرور')}
            <PasswordInput autoComplete="new-password" value={form.confirmation} onChange={set('confirmation')} required minLength={8}
              aria-invalid={!!form.confirmation && form.confirmation !== form.password} />
            {form.confirmation && form.confirmation !== form.password && <span className="ins-aide" style={{ color: '#9B2C20' }}>{t('كلمتا المرور غير متطابقتين.')}</span>}
          </label>
          {invitation && consentement}
          {error && <FormAlert>{error}</FormAlert>}
          <button type="submit" disabled={loading} aria-busy={loading} className="mp-action" style={submitStyle(loading)}>
            {loading ? <EnCours texte="جارٍ الإرسال…" /> : <>{t(invitation ? 'إنشاء الحساب' : 'متابعة')}{!invitation && <ArrowLeft size={18} aria-hidden />}</>}
          </button>
        </form>
      )}

      {etape === 2 && (
        <form onSubmit={creer} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 12 }}>
            <label className="mp-field">{t('اسم المكتب')}<input className="mp-input" autoComplete="organization" value={form.cabinet} onChange={set('cabinet')} required maxLength={160} placeholder={t('مثلاً: مكتب الأستاذ العلوي')} /></label>
            <label className="mp-field">{t('المدينة')}<input className="mp-input" autoComplete="address-level2" value={form.ville} onChange={set('ville')} maxLength={80} list="ins-villes" placeholder={t('مثلاً: الدار البيضاء')} /></label>
            <datalist id="ins-villes">{VILLES_ANNUAIRE.map((v) => <option key={v.code} value={fr ? v.fr : v.ar} />)}</datalist>
          </div>
          <fieldset className="ins-groupe"><legend>{t('تخصصاتكم')}</legend><Puces options={SPECIALITES} valeur={specialites} multiple onChange={setSpecialites} t={t} /></fieldset>
          <fieldset className="ins-groupe"><legend>{t('عدد الملفات الجارية')} <span className="ins-aide">({t('اختياري')})</span></legend><Puces options={VOLUMES} valeur={volume} onChange={setVolume} t={t} /></fieldset>
          {commerciaux.length > 0 && <label className="mp-field"><span>{t('من رافقكم في التسجيل؟')} <span className="ins-aide">({t('اختياري')})</span></span>
            <select className="mp-input" value={commercial} onChange={(e) => setCommercial(e.target.value)}>
              <option value="">{t('لا أحد، سجّلت بنفسي')}</option>
              {commerciaux.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </select>
          </label>}
          <div className="ins-info"><CalendarClock size={18} aria-hidden /><span><strong>{t('متى نتصل بكم؟')}</strong><br />{t('يراجع فريقنا كل حساب قبل تفعيله، ويتصل بكم في الوقت الذي تختارونه لتقديم البرنامج وإضافة ملفاتكم الأولى معكم.')}</span></div>
          <fieldset className="ins-groupe"><legend>{t('الأيام المناسبة')}</legend><Puces options={JOURS} valeur={jours} multiple onChange={setJours} t={t} /></fieldset>
          <fieldset className="ins-groupe"><legend>{t('الوقت المفضل')}</legend><Puces options={MOMENTS} valeur={moment} onChange={setMoment} t={t} /></fieldset>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 14, lineHeight: 1.7, color: '#3B4A47' }}>
            <input type="checkbox" checked={annuaire} onChange={(e) => setAnnuaire(e.target.checked)} style={{ flex: 'none', width: 22, height: 22, marginTop: 3 }} />
            <span>{t('أريد بطاقة مجانية باسمي في دليل المحامين، تظهر في Google، وأصرّح أنني حاصل على ترخيص النقيب.')} <span className="ins-aide">{t('(اختياري، ويمكن تعديلها أو حذفها في أي وقت)')}</span></span>
          </label>
          {consentement}
          {error && <FormAlert>{error}</FormAlert>}
          <div className="ins-actions">
            <button type="button" className="ins-retour" onClick={() => { setError(''); setEtape(1) }}>{t('رجوع')}</button>
            <button type="submit" disabled={loading} aria-busy={loading} className="mp-action" style={{ ...submitStyle(loading), flex: 1 }}>{loading ? <EnCours texte="جارٍ الإرسال…" /> : t('إنشاء حسابي')}</button>
          </div>
        </form>
      )}

      <p style={{ margin: 0, textAlign: 'center', fontSize: 15, color: '#3B4A47' }}>
        {t('لديكم حساب؟')} <Link href={fr ? '/fr/login' : '/login'} style={{ fontWeight: 600, padding: '8px 4px', display: 'inline-block', textDecoration: 'none' }}>{t('الدخول')}</Link>
      </p>
    </div>
  )
}

/** Robustesse du mot de passe : longueur, chiffres, majuscules, symboles (indication, jamais bloquante au-delà de 8 caractères). */
function Robustesse({ mdp, t, tx }: { mdp: string; t: (s: string) => string; tx: (s: string, v: Record<string, React.ReactNode>) => React.ReactNode }) {
  if (!mdp) return <span id="pw-hint" className="ins-aide">{tx('{a} أحرف على الأقل', { a: <span className="num">8</span> })}</span>
  const score = mdp.length < 8 ? 0 : [mdp.length >= 12, /\d/.test(mdp), /[A-Z]/.test(mdp) && /[a-z]/.test(mdp), /[^\w\s]/.test(mdp)].filter(Boolean).length
  const niv = score <= 1 ? { l: t('ضعيفة'), c: '#9B2C20', w: '33%' } : score <= 2 ? { l: t('متوسطة'), c: '#8A5A00', w: '66%' } : { l: t('قوية'), c: '#0E5A4E', w: '100%' }
  return (
    <span id="pw-hint" className="ins-aide" style={{ display: 'flex', alignItems: 'center', gap: 10 }} aria-live="polite">
      <span aria-hidden style={{ flex: 1, height: 4, borderRadius: 2, background: '#EEEAE1', overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', width: mdp.length < 8 ? '12%' : niv.w, background: niv.c }} /></span>
      <span style={{ color: niv.c, fontWeight: 600 }}>{mdp.length < 8 ? tx('{a} أحرف على الأقل', { a: <span className="num">8</span> }) : <>{t('قوة كلمة المرور:')} {niv.l}</>}</span>
    </span>
  )
}
