'use client'
// Page « demande en cours » (après l'inscription, modèle avocatpro) : l'avocat voit où en est sa demande,
// étape par étape, jusqu'à l'activation par l'équipe. Elle reste accessible tant que le compte n'est pas activé
// (jeton de suivi gardé dans le navigateur, valable 90 jours) et se met à jour seule toutes les 30 secondes.
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Check, PhoneCall, ShieldCheck, KeyRound, ArrowLeft } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { useLangue } from '@/lib/langue'
import { CLE_DEMANDE, JOURS, MOMENTS } from '@/lib/inscription'
import { submitStyle } from '@/components/auth/AuthSplit'

type Etat = { statut: 'EN_ATTENTE' | 'ACTIF' | 'DESACTIVE'; prenom: string; nom: string; cabinet: string | null; jours: string[]; moment: string | null; creeLe: string }

const CONTACT_TEL = process.env.NEXT_PUBLIC_CONTACT_TEL || '+212708829841'

const CSS = `
.dm-etapes{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.dm-etape{display:grid;grid-template-columns:36px 1fr;gap:14px;position:relative;padding-bottom:22px}
.dm-etape:last-child{padding-bottom:0}
.dm-etape:not(:last-child)::after{content:"";position:absolute;inset-inline-start:17px;top:38px;bottom:2px;width:2px;background:#E4E0D6}
.dm-etape.fait:not(:last-child)::after{background:#0E5A4E}
.dm-rond{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#F1EFEA;color:#5E6B67;border:2px solid #E4E0D6}
.dm-etape.fait .dm-rond{background:#0E5A4E;border-color:#0E5A4E;color:#FFFFFF}
.dm-etape.encours .dm-rond{background:#FFFFFF;border-color:#0E5A4E;color:#0E5A4E;box-shadow:0 0 0 4px #E3F0EC}
.dm-etape h2{margin:6px 0 2px;font-size:16px;font-weight:600}
.dm-etape p{margin:0;font-size:14px;line-height:1.7;color:#5E6B67}
.dm-etiq{display:inline-block;margin-top:6px;font-size:13px;font-weight:600;padding:3px 10px;border-radius:999px;background:#E3F0EC;color:#0B4A40}
.dm-wa{display:flex;gap:14px;align-items:center;background:#F1F8F5;border:1px solid #CDE5DD;border-radius:14px;padding:16px}
.dm-wa strong{display:block;font-size:15px}
.dm-wa span{font-size:14px;color:#3B4A47;line-height:1.6}
.dm-wa a{margin-inline-start:auto;flex:none}
.dm-direct{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:#5E6B67}
.dm-direct i{width:8px;height:8px;border-radius:50%;background:#2E8B6E;animation:dm-pouls 2s ease-in-out infinite}
@keyframes dm-pouls{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.dm-direct i{animation:none}}
@media (max-width:520px){.dm-wa{flex-direction:column;align-items:stretch}.dm-wa a{margin:0}}
`

export function SuiviDemande() {
  const { t, tx, langue } = useLangue()
  const fr = langue === 'fr'
  const [etat, setEtat] = useState<Etat | null>(null)
  const [erreur, setErreur] = useState<'aucune' | 'invalide' | null>(null)

  const charger = useCallback(async () => {
    const jeton = localStorage.getItem(CLE_DEMANDE)
    if (!jeton) { setErreur('aucune'); return }
    try {
      const e = await apiFetch<Etat>(`/auth/demande?jeton=${encodeURIComponent(jeton)}`)
      setEtat(e)
      setErreur(null)
    } catch (e) {
      const s = (e as { status?: number }).status
      if (s === 401 || s === 404 || (e as Error).message === 'Non authentifié') { localStorage.removeItem(CLE_DEMANDE); setErreur('invalide') }
      // autre erreur (réseau) : on garde le dernier état connu et on réessaie au prochain tour
    }
  }, [])

  useEffect(() => {
    charger()
    const id = setInterval(() => { if (document.visibilityState === 'visible') charger() }, 30_000)
    const vis = () => { if (document.visibilityState === 'visible') charger() }
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis) }
  }, [charger])

  const login = fr ? '/fr/login' : '/login'
  const register = fr ? '/fr/register' : '/register'

  if (erreur) {
    return (
      <>
        <style>{CSS}</style>
        <h1 style={{ margin: 0, fontSize: 24 }}>{t('لا يوجد طلب تسجيل على هذا المتصفح')}</h1>
        <p style={{ margin: 0, color: '#3B4A47', lineHeight: 1.8 }}>{t('إن كنتم قد سجّلتم من جهاز آخر، فسنتصل بكم كما هو متفق. يمكنكم أيضاً الدخول إن كان حسابكم مفعّلاً، أو إنشاء طلب جديد.')}</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href={login} className="mp-action" style={{ ...submitStyle(false), flex: 1, textDecoration: 'none' }}>{t('الدخول')}</Link>
          <Link href={register} style={{ flex: 1, minHeight: 52, borderRadius: 999, border: '1px solid #CFCAC0', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#15201E', fontWeight: 600, textDecoration: 'none' }}>{t('طلب جديد')}</Link>
        </div>
      </>
    )
  }

  if (!etat) {
    return <p role="status" aria-busy="true" style={{ margin: '40px 0', textAlign: 'center', color: '#5E6B67' }}>{t('جارٍ التحميل…')}</p>
  }

  const actif = etat.statut === 'ACTIF'
  const jours = etat.jours.map((j) => t(JOURS.find(([c]) => c === j)?.[1] ?? j)).join(' · ')
  const moment = etat.moment ? t(MOMENTS.find(([c]) => c === etat.moment)?.[1] ?? '') : ''
  const creneau = [jours, moment].filter(Boolean).join(' · ')
  const waTexte = fr
    ? `Bonjour, je viens de créer mon compte MalafiPro (${etat.prenom} ${etat.nom}). Je souhaite démarrer tout de suite.`
    : `السلام عليكم، أنشأت حسابي على ملفاتي (${etat.prenom} ${etat.nom}). أودّ البدء الآن.`

  const etapes: { cle: string; Icone: typeof Check; titre: string; texte: string; etiquette?: string; fait: boolean; encours: boolean }[] = [
    { cle: 'cree', Icone: Check, titre: t('تم إنشاء الحساب'), texte: t('توصّلنا بطلبكم ومعلومات مكتبكم.'), fait: true, encours: false },
    { cle: 'valid', Icone: ShieldCheck, titre: t('التحقق من طرف فريقنا'), texte: t('نتأكد من صفة المحامي ونجهّز حسابكم، عادة خلال يوم عمل.'), fait: actif, encours: !actif },
    { cle: 'appel', Icone: PhoneCall, titre: t('مكالمة الترحيب'), texte: t('نتصل بكم لتفعيل متابعة ملفاتكم على محاكم وضبط تنبيهات واتساب.'), etiquette: creneau ? tx('في الموعد الذي اخترتم: {c}', { c: creneau }) as string : undefined, fait: actif, encours: false },
    { cle: 'acces', Icone: KeyRound, titre: t('الولوج الكامل'), texte: t('ملفاتكم، آجالكم وجلساتكم في مكان واحد.'), fait: actif, encours: false },
  ]

  return (
    <>
      <style>{CSS}</style>
      <div>
        <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>{actif ? t('حسابكم مفعّل') : tx('شكراً {n}، طلبكم قيد المعالجة', { n: etat.prenom }) as string}</h1>
        <p style={{ margin: 0, color: '#3B4A47', lineHeight: 1.8 }}>
          {actif ? t('يمكنكم الآن الدخول بالبريد الإلكتروني وكلمة المرور اللذين اخترتم.') : t('هذه الصفحة تبقى متاحة إلى أن يُفعَّل حسابكم. احفظوها أو عودوا إليها متى شئتم.')}
        </p>
      </div>

      <ol className="dm-etapes" aria-label={t('مراحل تفعيل الحساب')}>
        {etapes.map(({ cle, Icone, titre, texte, etiquette, fait, encours }) => (
          <li key={cle} className={`dm-etape${fait ? ' fait' : ''}${encours ? ' encours' : ''}`} aria-current={encours ? 'step' : undefined}>
            <span className="dm-rond">{fait ? <Check size={18} strokeWidth={3} aria-hidden /> : <Icone size={17} aria-hidden />}</span>
            <div>
              <h2>{titre}</h2>
              <p>{texte}</p>
              {etiquette && <span className="dm-etiq">{etiquette}</span>}
            </div>
          </li>
        ))}
      </ol>

      {actif ? (
        <Link href={login} className="mp-action" onClick={() => localStorage.removeItem(CLE_DEMANDE)} style={{ ...submitStyle(false), textDecoration: 'none' }}>
          {t('الدخول إلى حسابي')}<ArrowLeft size={18} aria-hidden />
        </Link>
      ) : (
        <>
          <div className="dm-wa">
            <div>
              <strong>{t('تريدون البدء الآن؟')}</strong>
              <span>{t('راسلونا على واتساب ونفعّل حسابكم في الحين.')}</span>
            </div>
            <a href={`https://wa.me/${CONTACT_TEL.replace(/[^\d]/g, '')}?text=${encodeURIComponent(waTexte)}`} target="_blank" rel="noopener noreferrer" className="mp-action"
              style={{ ...submitStyle(false), width: 'auto', padding: '0 20px', textDecoration: 'none' }}>{t('واتساب')}</a>
          </div>
          <p className="dm-direct" role="status"><i aria-hidden />{t('تتحدّث هذه الصفحة تلقائياً')}</p>
        </>
      )}
    </>
  )
}
