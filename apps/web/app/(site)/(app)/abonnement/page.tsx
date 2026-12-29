'use client'

import { BadgeCheck, Check, Gauge, KeyRound, Lock, Mail, MessageCircle, Phone, Server, Tags } from 'lucide-react'
import { IconeRonde, TitrePage } from '@/components/ui/Visuels'
import { useApi } from '@/hooks/useApi'
import { AbonnementCourant, EtatAbonnement, lienWhatsapp } from '@/lib/abonnement'
import { fmtDate } from '@/components/legal/DeadlineCard'
import { t as tr, tx } from '@/lib/langue'
import { PLANS, PRIX, nomOffre, type Plan } from '@/lib/prix'

const CARTE: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 16, padding: 'clamp(16px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: 16 }
const BTN: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit', fontSize: 15, fontWeight: 600, borderRadius: 999, padding: '0 18px', minHeight: 48, textDecoration: 'none', border: '1px solid #8C877C', background: '#FFFFFF', color: '#15201E' }
const H2: React.CSSProperties = { margin: 0, fontSize: 19, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }
const ETAT: Record<EtatAbonnement, { texte: string; bg: string; fg: string }> = {
  GRATUIT: { texte: tr('بلا مدة محددة'), bg: '#E3F0EC', fg: '#0B4A40' },
  ESSAI: { texte: tr('فترة مهداة'), bg: '#E3F0EC', fg: '#0B4A40' },
  PAYE: { texte: tr('مُفعّل'), bg: '#E3F0EC', fg: '#0B4A40' },
  ATTENTE_PAIEMENT: { texte: tr('في انتظار الدفعة الأولى'), bg: '#FDF1DC', fg: '#7A4E06' },
  A_RENOUVELER: { texte: tr('ينتهي قريباً'), bg: '#FDF1DC', fg: '#7A4E06' },
  GRACE: { texte: tr('منتهٍ · التنبيهات مستمرة'), bg: '#FBEAE7', fg: '#9B2C20' },
  BLOQUE: { texte: tr('موقوف'), bg: '#FBEAE7', fg: '#9B2C20' },
  EXPIRE: { texte: tr('منتهٍ'), bg: '#FBEAE7', fg: '#9B2C20' },
}
/** Ce que chaque offre ajoute à la précédente (les textes complets sont sur la page publique des tarifs). */
const AJOUTS: Record<string, string[]> = {
  SOLO: [tr('محامٍ وكاتب'), tr('{n} ملف', { n: PRIX.solo.dossiers }), tr('المساعد القانوني والتقارير'), tr('فواتير لكل موكليكم'), tr('قراءة متقدمة للوثائق الممسوحة ضوئياً')],
  CABINET: [tr('حتى {n} مستخدمين، محامين وكتّاباً', { n: PRIX.cabinet.utilisateurs }), tr('ملفات بلا حد'), tr('المساعد لكل أعضاء المكتب'), tr('صلاحيات لكل عضو')],
  PREMIUM: [tr('مساعد أذكى، بلا حد شهري'), tr('حتى {n} مستخدماً', { n: PRIX.premium.utilisateurs }), tr('ملفات بلا حد')],
}
/** Fonctions ouvertes ou verrouillées, avec la première offre qui les ouvre. */
const acces = (d: AbonnementCourant['droits']): [string, boolean, Plan][] => [
  [tr('متابعة محاكم والآجال وتنبيهات واتساب'), true, 'GRATUIT'],
  [tr('الموكلون والفوترة'), true, 'GRATUIT'],
  [tr('بطاقتي في الدليل'), true, 'GRATUIT'],
  [tr('المساعد القانوني'), d.ia !== 0, 'SOLO'],
  [tr('محرّر الوثائق'), d.ia !== 0, 'SOLO'],
  [tr('تقارير المساعد'), d.ia !== 0, 'SOLO'],
  [tr('قراءة متقدمة للوثائق الممسوحة ضوئياً'), d.ocrAvance, 'SOLO'],
  [tr('حساب للكاتب'), d.utilisateurs !== 1, 'SOLO'],
  [tr('فريق من عدة محامين'), d.utilisateurs < 0 || d.utilisateurs > 2, 'CABINET'],
  [tr('المساعد بأذكى نموذج، بلا حد شهري'), d.iaPremium, 'PREMIUM'],
]
const ORDRE = ['GRATUIT', 'SOLO', 'PRO', 'CABINET', 'PREMIUM', 'SUR_MESURE']

export default function AbonnementPage() {
  const { data, loading } = useApi<AbonnementCourant>('/abonnements/current')
  if (loading || !data) return null
  const a = data.abonnement, d = data.droits, u = data.usage
  const e = a ? ETAT[a.etat] : null
  const tel = data.contact.telephone
  const ecrire = (demande: string) => tel
    ? lienWhatsapp(tel, tr('السلام عليكم، أنا مشترك في ملفاتي{v0} وأريد ', { v0: a ? tr(' (عرض {nomAr})', { nomAr: tr(nomOffre(a.plan)) }) : '' }) + demande)
    : `mailto:${data.contact.email}?subject=${encodeURIComponent(tr('اشتراك ملفاتي'))}`
  const suivantes = PLANS.filter((p) => AJOUTS[p.code] && (a?.etat === 'EXPIRE' ? p.code !== 'GRATUIT' : ORDRE.indexOf(p.code) > ORDRE.indexOf(a?.plan ?? 'GRATUIT')))
  const aPayer = a && a.plan !== 'GRATUIT'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 980 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <TitrePage Icon={BadgeCheck} ton="menthe">{tr('اشتراكي')}</TitrePage>
        <p style={{ margin: 0, fontSize: 16, color: '#3B4A47' }}>{tr('يُدار اشتراككم مباشرة مع مستشارنا: لا دفع عبر الإنترنت.')}</p>
      </div>

      <section style={CARTE}>
        {a ? <>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>{tr('العرض:')}{' '}{tr(nomOffre(a.plan))}</h2>
            {a.estFondateur && <span style={{ fontSize: 13, fontWeight: 700, color: '#15201E', background: '#F2A93B', borderRadius: 999, padding: '3px 12px' }}>{tr('عضو مؤسس · سعر ثابت مدى الحياة')}</span>}
            {e && <span style={{ fontSize: 13, fontWeight: 600, color: e.fg, background: e.bg, borderRadius: 999, padding: '3px 12px' }}>{e.texte}</span>}
          </div>
          {aPayer && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              <Info titre={tr('الثمن الشهري')} valeur={a.prixMensuel != null ? <><span className="num">{a.prixMensuel}</span>{' '}{tr('درهم')}</> : tr('حسب العرض')} />
              {a.etat !== 'ATTENTE_PAIEMENT' && <Info titre={a.etat === 'ESSAI' ? tr('الفترة المهداة حتى') : tr('الاشتراك صالح حتى')} valeur={a.fin ? <span className="num">{fmtDate(a.fin)}</span> : '—'} />}
            </div>
          )}
          {a.etat === 'ATTENTE_PAIEMENT' && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: '#3B4A47' }}>{tr('حسابكم مفتوح بكل مزايا العرض. تواصلوا معنا لأداء الدفعة الأولى بالتحويل البنكي أو الشيك.')}{' '}{tr('أول اشتراك سنوي يُسترد كاملاً إن طلبتم ذلك خلال {n} يوماً من الأداء.', { n: PRIX.joursRemboursement })}</p>}
          {a.etat === 'A_RENOUVELER' && a.bloqueALaFin && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: '#3B4A47' }}>{a.paye ? tr('جدّدوا قبل هذا التاريخ: بعده يُوقف الحساب، وتتوقف متابعة ملفاتكم وتنبيهات آجالكم حتى التجديد. تبقى بياناتكم محفوظة.') : tr('اشتركوا قبل هذا التاريخ: بعده يُوقف الحساب، وتتوقف متابعة ملفاتكم وتنبيهات آجالكم. تبقى بياناتكم محفوظة.')}</p>}
          {(a.etat === 'GRACE' || a.etat === 'EXPIRE') && (
            <p role="alert" style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: '#6E1D14', background: '#FBF1EF', border: '1px solid #F0C9C2', borderRadius: 12, padding: '12px 14px' }}>
              {tr('الملفات الحالية ما زالت تحت المتابعة والتنبيهات مستمرة، حتى لا يفوتكم أي أجل.')}{a.etat === 'EXPIRE' ? tr(' تُطبّق حدود العرض المجاني على الإضافات الجديدة والمساعد حتى التجديد.') : ''}
            </p>
          )}
        </> : <p style={{ margin: 0, color: '#3B4A47' }}>{tr('حسابكم مرتبط باشتراك مكتبكم.')}</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {tel && <a className={aPayer ? 'mp-action' : undefined} href={ecrire(aPayer ? tr('تجديد اشتراكي.') : tr('معلومات عن العروض.'))} target="_blank" rel="noopener noreferrer" style={aPayer ? { ...BTN, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 } : BTN}><MessageCircle size={18} aria-hidden />{tr('واتساب')}</a>}
          {tel && <a href={`tel:${tel}`} style={BTN}><Phone size={18} aria-hidden /><span className="num">{tel}</span></a>}
          <a href={`mailto:${data.contact.email}?subject=${encodeURIComponent(tr('اشتراك ملفاتي'))}`} style={BTN}><Mail size={18} aria-hidden />{tr('البريد')}</a>
        </div>
      </section>

      <section style={CARTE} aria-labelledby="conso">
        <h2 id="conso" style={H2}><IconeRonde Icon={Gauge} taille={36} />{tr('استعمالكم')}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '18px 28px' }}>
          <Jauge titre={tr('الملفات المتابعة')} v={u.dossiers} max={d.maxDossiers} />
          <Jauge titre={tr('الموكلون المفوترون')} v={u.clientsFactures} max={d.clientsFactures} />
          <Jauge titre={tr('المستخدمون')} v={u.utilisateurs} max={d.utilisateurs} calme />
        </div>
      </section>

      <section style={CARTE} aria-labelledby="acces">
        <h2 id="acces" style={H2}><IconeRonde Icon={KeyRound} taille={36} />{tr('ما يشمله حسابكم')}</h2>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '6px 28px' }}>
          {acces(d).map(([nom, ouvert, offre]) => (
            <li key={nom} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 40, fontSize: 15, color: ouvert ? '#15201E' : '#5E6B67' }}>
              {ouvert ? <Check size={18} color="#0E5A4E" style={{ flex: 'none' }} aria-label={tr('مشمول')} role="img" /> : <Lock size={16} style={{ flex: 'none', marginInline: 1 }} aria-label={tr('مقفل')} role="img" />}
              <span style={{ flex: 1 }}>{nom}</span>
              {!ouvert && <span style={{ fontSize: 13, fontWeight: 600, color: '#0B4A40', background: '#E3F0EC', borderRadius: 999, padding: '2px 10px', whiteSpace: 'nowrap' }}>{tr('عرض «{offre}»', { offre: tr(nomOffre(offre)) })}</span>}
            </li>
          ))}
        </ul>
      </section>

      {suivantes.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-labelledby="offres">
          <h2 id="offres" style={H2}><IconeRonde Icon={Tags} taille={36} />{tr(a?.etat === 'EXPIRE' ? 'جدّدوا أو غيّروا العرض' : 'تحتاجون أكثر؟')}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 14 }}>
            {suivantes.map((p, i) => (
              <article key={p.code} style={{ ...CARTE, gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 18, fontWeight: 600 }}>{tr(p.nom)}</strong>
                  <span style={{ color: '#3B4A47', fontSize: 14 }}><span className="num" style={{ fontSize: 24, fontWeight: 700, color: '#15201E' }}>{p.prix}</span> {tr('درهم/شهر')}</span>
                </div>
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {AJOUTS[p.code].map((x) => <li key={x} style={{ display: 'flex', gap: 8, fontSize: 14, lineHeight: 1.6 }}><Check size={16} color="#0E5A4E" style={{ flex: 'none', marginTop: 3 }} aria-hidden />{x}</li>)}
                </ul>
                <a className={i === 0 && !aPayer ? 'mp-action' : undefined} href={ecrire(tr('الانتقال إلى عرض «{offre}».', { offre: tr(p.nom) }))} target="_blank" rel="noopener noreferrer"
                  style={{ ...BTN, marginTop: 'auto', ...(i === 0 && !aPayer ? { background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 } : {}) }}>{tr('طلب هذا العرض')}</a>
              </article>
            ))}
          </div>
        </section>
      )}

      <section style={{ ...CARTE, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
        <IconeRonde Icon={Server} taille={40} />
        <span style={{ flex: '1 1 240px', display: 'flex', flexDirection: 'column', gap: 2 }}><strong style={{ fontSize: 15, fontWeight: 600 }}>{tr('تثبيت على خوادم مكتبكم')}</strong><span style={{ fontSize: 14, color: '#3B4A47', lineHeight: 1.6 }}>{tr('ملفاتي داخل مكتبكم، دون سحابة. عرض سعر حسب الحاجة.')}</span></span>
        <a href={ecrire(tr('عرض سعر لتثبيت ملفاتي على خوادم مكتبي.'))} target="_blank" rel="noopener noreferrer" style={BTN}>{tr('طلب عرض سعر')}</a>
      </section>
    </div>
  )
}

function Info({ titre, valeur }: { titre: string; valeur: React.ReactNode }) {
  return (
    <div style={{ background: '#F5F3EE', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 13, color: '#5E6B67' }}>{titre}</span>
      <strong style={{ fontSize: 18, fontWeight: 600 }}>{valeur}</strong>
    </div>
  )
}

/** Consommation d'une limite de l'offre. max : -1 = illimité. Ambre à partir de 90 %, sauf `calme` (être au complet est normal). */
function Jauge({ titre, v, max, calme }: { titre: string; v: number; max: number; calme?: boolean }) {
  const part = max > 0 ? Math.min(1, v / max) : 0
  const n = (x: number) => <span className="num">{x}</span>
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 14 }}>
        <span style={{ color: '#3B4A47' }}>{titre}</span>
        <strong style={{ fontWeight: 600 }}>{max < 0 ? <>{n(v)} · {tr('بلا حد')}</> : tx('{a} من {b}', { a: n(v), b: n(max) })}</strong>
      </span>
      {max > 0 && <span role="progressbar" aria-label={titre} aria-valuenow={v} aria-valuemin={0} aria-valuemax={max} style={{ height: 8, borderRadius: 999, background: '#EEEAE1', overflow: 'hidden' }}>
        <span style={{ display: 'block', height: '100%', width: `${part * 100}%`, minWidth: v ? 6 : 0, borderRadius: 999, background: part >= 0.9 && !calme ? '#F2A93B' : '#0E5A4E' }} />
      </span>}
    </div>
  )
}
