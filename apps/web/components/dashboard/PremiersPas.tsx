'use client'
// Premier jour : au lieu d'un tableau de bord rempli de zéros, trois ou quatre pas concrets et un exemple animé de ce que fait MalafiPro.
// Ensuite, tant qu'il reste un pas, une version courte reste en haut de l'accueil (l'avocat peut la masquer).
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, ChevronLeft, Contact, FolderPlus, MessageCircle, PlayCircle, X, type LucideIcon } from 'lucide-react'
import { useLangue } from '@/lib/langue'
import { useApi } from '@/hooks/useApi'
import { useAuth, aDroit } from '@/hooks/useAuth'
import { ecrireReglage, useReglage } from '@/components/aide/confort'
import { feter } from '@/components/aide/confettis'

export const CSS_PAS = `
.pp{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:16px;box-shadow:0 10px 30px -26px rgba(8,59,52,.35)}
.pp-barre{height:10px;border-radius:99px;background:#EEEAE1;overflow:hidden}
.pp-barre>i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#2E8B6E,#0E5A4E);transition:width .8s cubic-bezier(.2,.8,.2,1)}
.pp ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.pp-l{display:flex;align-items:center;gap:14px;width:100%;min-height:68px;padding:12px 16px;box-sizing:border-box;border-radius:16px;border:1px solid #E4E0D6;background:#FFFFFF;color:#15201E;font-family:inherit;font-size:16px;text-align:start;text-decoration:none;cursor:pointer;transition:border-color .15s,transform .15s,box-shadow .15s}
a.pp-l:hover,button.pp-l:hover{border-color:#0E5A4E;color:#15201E;transform:translateY(-1px);box-shadow:0 12px 24px -18px rgba(8,59,52,.5)}
.pp-l.suivant{background:#FEF0DC;border-color:#C2620C}
.pp-l.fait{background:#F1F8F5;border-color:#CDE5DD;color:#3B4A47;cursor:default}
.pp-ic{flex:none;width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#E3F0EC;color:#0E5A4E}
.pp-l.fait .pp-ic{background:#0E5A4E;color:#FFFFFF}
.pp-l.suivant .pp-ic{background:var(--mp-action);color:var(--mp-action-texte)}
.pp-l small{display:block;font-size:14px;color:#5E6B67;line-height:1.5}
.pp-l>.f{margin-inline-start:auto;flex:none}
.ex{background:linear-gradient(150deg,#0E5A4E,#083B34);color:#E3F0EC;border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:16px;min-width:0}
.ex h2{margin:0;font-size:20px;font-weight:600;color:#FFFFFF}
.ex-s{background:#FFFFFF;color:#15201E;border-radius:16px;padding:18px;min-height:176px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:10px}
.ex-s>*{animation:ex-e .45s cubic-bezier(.2,.8,.2,1) both}
.ex-s>*:nth-child(2){animation-delay:.18s}.ex-s>*:nth-child(3){animation-delay:.36s}
@keyframes ex-e{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.ex-o{display:flex;gap:8px}
.ex-o button{flex:1;min-height:48px;padding:6px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#E3F0EC;font-family:inherit;font-size:14px;line-height:1.4;cursor:pointer}
.ex-o button[aria-pressed=true]{background:#FFFFFF;color:#083B34;font-weight:600}
.pp-grille{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:20px;align-items:start}
@media (max-width:980px){.pp-grille{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){.pp,.ex{padding:16px}}
`

type Pas = { cle: string; fait: boolean; Icon: LucideIcon; titre: string; note: string; href?: string; onClick?: () => void }

export function PremiersPas({ dossiers, court }: { dossiers: number; court?: boolean }) {
  const { t, tx } = useLangue()
  const { user } = useAuth()
  const crm = !!user && aDroit(user, 'CRM')
  const { data: clients, error } = useApi<{ id: string }[]>(crm ? '/clients' : null, [])
  const visite = useReglage('malafipro_visite_faite')
  const masque = useReglage('malafipro_premiers_pas_masques')
  const pret = !!user && (!crm || !!clients || !!error)

  const pas: Pas[] = [
    { cle: 'dossier', fait: dossiers > 0, Icon: FolderPlus, titre: 'أضيفوا أول ملف', note: 'يكفي رقم الملف والمحكمة', href: '/dossiers?ajouter=1' },
    { cle: 'whatsapp', fait: !!user?.whatsappVerifie, Icon: MessageCircle, titre: 'فعّلوا تنبيهات واتساب', note: 'رمز من 6 أرقام يصلكم على الهاتف', href: '/onboarding?etape=2' },
    ...(crm ? [{ cle: 'client', fait: !!clients?.length, Icon: Contact, titre: 'أضيفوا موكلاً', note: 'اسمه وهاتفه يكفيان', href: '/clients' }] : []),
    { cle: 'visite', fait: visite, Icon: PlayCircle, titre: 'خذوا جولة سريعة', note: 'أقل من دقيقة', onClick: () => window.dispatchEvent(new Event('mp:visite')) },
  ]
  const faits = pas.filter((p) => p.fait).length
  const suivant = pas.find((p) => !p.fait)

  // Le dernier pas vient d'être fait sous les yeux de l'avocat : on fête, une seule fois
  const avant = useRef<number | null>(null)
  useEffect(() => {
    if (!pret) return
    if (avant.current !== null && faits > avant.current && faits === pas.length) feter()
    avant.current = faits
  }, [pret, faits, pas.length])

  if (!pret || (court && (masque || !suivant))) return null

  const barre = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={{ fontSize: 14, color: '#3B4A47' }}>{tx('{n} من {total}', { n: <strong className="num">{faits}</strong>, total: <span className="num">{pas.length}</span> })}</span>
      <div className="pp-barre" role="progressbar" aria-valuemin={0} aria-valuemax={pas.length} aria-valuenow={faits} aria-label={t('خطواتكم الأولى')}><i style={{ width: `${Math.max(6, (faits / pas.length) * 100)}%` }} /></div>
    </div>
  )
  const ligne = (p: Pas) => {
    const contenu = (
      <>
        <span className="pp-ic" aria-hidden>{p.fait ? <Check size={22} strokeWidth={2.6} /> : <p.Icon size={22} />}</span>
        <span style={{ minWidth: 0 }}><strong style={{ fontWeight: 600 }}>{t(p.titre)}</strong>{p.fait ? <span className="sr-only"> {t('(تم)')}</span> : <small>{t(p.note)}</small>}</span>
        {!p.fait && <ChevronLeft size={20} className="f" aria-hidden />}
      </>
    )
    const c = `pp-l${p.fait ? ' fait' : p === suivant ? ' suivant' : ''}`
    return p.fait ? <div className={c}>{contenu}</div> : p.href ? <Link href={p.href} className={c} data-visite={p.cle === 'dossier' ? 'ajout' : undefined}>{contenu}</Link> : <button type="button" onClick={p.onClick} className={c}>{contenu}</button>
  }

  if (court) {
    return (
      <section className="pp" aria-label={t('خطواتكم الأولى')} style={{ padding: 16, gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1 }}>{barre}</div>
          <button type="button" className="mp-icon-btn" onClick={() => ecrireReglage('malafipro_premiers_pas_masques', true)} aria-label={t('إخفاء الخطوات')}><X size={16} aria-hidden /></button>
        </div>
        {ligne(suivant!)}
      </section>
    )
  }
  return (
    <div className="pp-grille">
      <section className="pp" aria-labelledby="pp-t">
        <h2 id="pp-t" style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>{t('خطواتكم الأولى')}</h2>
        {barre}
        <ol>{pas.map((p) => <li key={p.cle}>{ligne(p)}</li>)}</ol>
      </section>
      <Exemple />
    </div>
  )
}

/** Exemple fictif en trois scènes : ce qui se passe après l'ajout d'un dossier. Avance seul jusqu'au premier clic. */
export function Exemple() {
  const { t, tx } = useLangue()
  const [i, setI] = useState(0)
  const [auto, setAuto] = useState(true)
  useEffect(() => {
    if (!auto || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const m = setInterval(() => setI((x) => (x + 1) % 3), 4200)
    return () => clearInterval(m)
  }, [auto])
  const numero = <span className="num" style={{ fontSize: 22, fontWeight: 600, letterSpacing: '.04em' }}>2026/1201/845</span>
  const scenes = [
    <div key="0" className="ex-s" style={{ alignItems: 'center', textAlign: 'center' }}>
      <span style={{ fontSize: 15, color: '#5E6B67' }}>{t('تكتبون رقم الملف ومحكمته')}</span>
      <span style={{ border: '2px solid #0E5A4E', borderRadius: 12, padding: '12px 20px' }}>{numero}</span>
      <span style={{ fontSize: 15, color: '#0B4A40', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}><Check size={18} aria-hidden />{t('والباقي علينا.')}</span>
    </div>,
    <div key="1" className="ex-s">
      {['إدراج الملف بالجلسة', 'تأخير الملف للجواب', 'صدور الحكم'].map((x, n) => (
        <span key={x} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 16 }}>
          <i aria-hidden style={{ flex: 'none', width: 14, height: 14, borderRadius: '50%', background: n === 2 ? '#0E5A4E' : '#CDE5DD' }} />{n === 2 ? <strong style={{ fontWeight: 600 }}>{t(x)}</strong> : t(x)}
        </span>
      ))}
    </div>,
    <div key="2" className="ex-s">
      <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <span style={{ flex: 'none', width: 68, height: 68, borderRadius: 16, background: '#F2A93B', display: 'inline-flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: 1.1 }}><b className="num" style={{ fontSize: 28 }}>7</b><small style={{ fontSize: 13 }}>{t('أيام')}</small></span>
        <span style={{ fontSize: 17, fontWeight: 600 }}>{t('أجل الاستئناف')}</span>
      </span>
      <span style={{ background: '#E3F0EC', borderRadius: '4px 14px 14px 14px', padding: '10px 14px', fontSize: 15, lineHeight: 1.6, display: 'flex', gap: 8 }}><MessageCircle size={18} color="#0E5A4E" aria-hidden style={{ flex: 'none', marginTop: 3 }} />{tx('ملف {n}: بقيت 7 أيام للاستئناف.', { n: <bdi className="num">…/1201/845</bdi> })}</span>
    </div>,
  ]
  return (
    <section className="ex" data-fond="sombre" aria-labelledby="ex-t">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <h2 id="ex-t">{t('ماذا يفعل ملفاتي بعد ذلك؟')}</h2>
        <span style={{ fontSize: 13, color: '#9FE0C6' }}>{t('مثال توضيحي')}</span>
      </div>
      {scenes[i]}
      <div className="ex-o" role="group" aria-labelledby="ex-t">
        {['أنتم: رقم الملف', 'نحن: المسار كاملاً', 'نحن: الأجل والتنبيه'].map((x, n) => <button key={x} type="button" aria-pressed={i === n} onClick={() => { setAuto(false); setI(n) }}>{t(x)}</button>)}
      </div>
    </section>
  )
}
