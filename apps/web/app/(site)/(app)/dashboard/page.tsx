'use client'
// Tableau de bord (déc. 2026, version « pro ») : dire en trois secondes ce qui est urgent, avec des chiffres qui
// appellent une action. Une ligne de compteurs, puis « À faire » (délais à votre charge, notifications à saisir,
// qualité du client manquante), les audiences des 14 prochains jours et les derniers actes publiés sur mahakim.
// Pas de graphique décoratif : chaque chiffre est un lien vers la liste qui le détaille.
import { useMemo } from 'react'
import Link from 'next/link'
import { Check, FileText, Plus, Clock, Gavel, Scale, Bell, FolderOpen, Moon, ChevronLeft, Wallet, type LucideIcon } from 'lucide-react'
import { IconeRonde } from '@/components/ui/Visuels'
import { useAuth, aDroit } from '@/hooks/useAuth'
import { dh } from '@/lib/facturation'
import { useApi } from '@/hooks/useApi'
import { useTribunaux } from '@/hooks/useTribunaux'
import {
  EcheanceItem, joursRestants, tone, fmtDate, fmtJM, jourSemaine, heure, titreDelai,
  useCompleteWithUndo, lienRediger, adversaire, BTN,
} from '@/components/legal/DeadlineCard'
import { StatsCabinet } from '@/components/legal/StatsCabinet'
import { SquelettePage, ErreurChargement } from '@/components/ui/Chargement'
import { useLangue, motDossiers, pluriel, partiesLisibles } from '@/lib/langue'

type RefDossier = { id: string; numeroDossier: string; tribunal: string; titreAffaire: string | null }
interface Overview {
  kpi: {
    dossiersActifs: number; nouveauxCeMois: number; audiencesSemaine: number; alertesNonLues: number; dossiersNonLus: number
    dossiersDormants: number; notificationsASaisir?: number; qualitesManquantes?: number
  }
  aFaire?: { notifications: { evenementId: string; date: string; dossier: RefDossier }[]; qualites: RefDossier[] }
}
interface Dossier { id: string; numeroDossier: string; tribunal: string; titreAffaire?: string | null; updatedAt: string; dernierEvenement?: { texteArabe: string; datePublicationGreffe: string | null } | null }
interface Semaine { items: { id: string; type: 'audience' | 'echeance'; date: string; titre: string; numeroDossier: string; tribunal: string; titreAffaire: string | null; dossierId: string }[] }
interface Sync { derniereVerif: string | null }

const CSS = `
.tb{display:flex;flex-direction:column;gap:20px}
.tb-tete{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:12px}
.tb-tete h1{margin:0;font-size:30px;font-weight:600;line-height:1.3}
.tb-meta{font-size:13px;color:#5E6B67;display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.tb-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}
.tb-kpi{position:relative;display:flex;flex-direction:column;gap:6px;padding:16px 16px 14px;text-decoration:none;color:#15201E;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;min-width:0;transition:border-color .15s,box-shadow .15s,transform .15s}
.tb-kpi:hover{border-color:#CDE5DD;box-shadow:0 10px 24px -18px rgba(8,59,52,.45);transform:translateY(-1px)}
.tb-kpi-h{display:flex;align-items:center;justify-content:space-between;gap:8px}
.tb-kpi-h svg.chev{color:#8C877C;flex:none}
.tb-kpi .v{font-size:30px;font-weight:600;line-height:1.1;align-self:flex-start}
.tb-kpi .l{font-size:13px;color:#3B4A47;line-height:1.4}
.tb-kpi .n{font-size:12px;color:#5E6B67;line-height:1.4}
.tb-kpi.alerte{border-color:#F0C9C2}
.tb-kpi.alerte .v{color:#B03A2E}
.tb-kpi.attention{border-color:#F6D9A6}
.tb-kpi.attention .v{color:#8A5A00}
.tb-grille{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:20px;align-items:start}
.tb-carte{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px -26px rgba(8,59,52,.35)}
.tb-carte>header{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:16px 18px;border-bottom:1px solid #EEEAE1}
.tb-carte h2{margin:0;font-size:17px;font-weight:600;display:flex;align-items:center;gap:10px}
.tb-compta{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0}
.tb-compta>div{padding:14px 18px;border-inline-start:1px solid #EEEAE1;display:flex;flex-direction:column;gap:4px;min-width:0}
.tb-compta>div:first-child{border-inline-start:0}
.tb-compta span{font-size:13px;color:#5E6B67}
.tb-compta strong{font-size:20px;font-weight:600;text-align:start;align-self:flex-start}
.tb-barres{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;align-items:end;height:84px;padding:4px 18px 0}
.tb-barres>div{display:flex;gap:2px;align-items:flex-end;height:100%}
.tb-barres i{flex:1;border-radius:3px 3px 0 0;display:block}
.tb-mois{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;padding:4px 18px 14px;font-size:11px;color:#5E6B67;text-align:center}
.tb-carte>header a{font-size:13.5px;font-weight:600;text-decoration:none;color:#0E5A4E}
.tb-t{width:100%;border-collapse:collapse;font-size:14px;table-layout:fixed}
.tb-t th:nth-child(1){width:96px}.tb-t th:nth-child(2){width:24%}.tb-t th:nth-child(4){width:124px}
.tb-t th{font-size:12px;font-weight:600;color:#5E6B67;text-align:start;padding:8px 12px;background:#FBFAF7;border-bottom:1px solid #EEEAE1;white-space:nowrap}
.tb-t td{padding:10px 12px;border-bottom:1px solid #F1EFEA;vertical-align:middle}
.tb-t tr:last-child td{border-bottom:0}
.tb-t tbody tr:hover{background:#FAF8F3}
.tb-j{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:56px;height:26px;padding:0 8px;border-radius:999px;font-size:12.5px;font-weight:700;white-space:nowrap}
.tb-dos{display:flex;flex-direction:column;gap:2px;min-width:0}
.tb-dos a{font-weight:600;color:#15201E;text-decoration:none}
.tb-dos a:hover{text-decoration:underline}
.tb-partie{font-size:12.5px;color:#5E6B67;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;unicode-bidi:plaintext;text-align:start}
.tb-ac{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap}
.tb-btn{display:inline-flex;align-items:center;gap:6px;font-family:inherit;font-size:13px;font-weight:600;min-height:34px;padding:0 12px;border-radius:999px;border:1px solid #CFCAC0;background:#FFFFFF;color:#15201E;cursor:pointer;text-decoration:none;white-space:nowrap}
.tb-btn:hover{border-color:#0E5A4E;color:#0B4A40}
.tb-btn.p{background:var(--mp-action);color:var(--mp-action-texte);border-color:var(--mp-action)}
.tb-type{display:inline-block;font-size:11.5px;font-weight:700;border-radius:6px;padding:2px 7px;white-space:nowrap}
.tb-vide{padding:18px 16px;font-size:14px;color:#3B4A47;display:flex;align-items:center;gap:10px}
.tb-liste{list-style:none;margin:0;padding:0}
.tb-liste li{display:flex;gap:12px;align-items:flex-start;padding:10px 16px;border-bottom:1px solid #F1EFEA}
.tb-liste li:last-child{border-bottom:0}
.tb-date{flex:none;width:52px;text-align:center;font-size:11.5px;color:#5E6B67;line-height:1.3}
.tb-date b{display:block;font-size:17px;color:#15201E}
/* Date façon page de calendrier : bandeau coloré (mois), jour en grand, jour de la semaine dessous */
.tb-cal{flex:none;width:50px;border-radius:10px;overflow:hidden;background:#FFFFFF;border:1px solid #E4E0D6;text-align:center;line-height:1.2;box-shadow:0 2px 0 rgba(21,32,30,.04)}
.tb-cal i{display:block;font-style:normal;font-size:10.5px;font-weight:700;color:#FFFFFF;padding:2px 0;letter-spacing:.02em}
.tb-cal b{display:block;font-size:18px;font-weight:700;color:#15201E;padding-top:3px}
.tb-cal small{display:block;font-size:10.5px;color:#5E6B67;padding-bottom:4px}
.tb-acte{font-size:14px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;unicode-bidi:plaintext;text-align:start}
html[dir=ltr] .tb-partie,html[dir=ltr] .tb-acte{text-align:left}
.tb-quoi{font-weight:600}
.tb-quoi small{display:block;font-size:12.5px;font-weight:400;color:#5E6B67;line-height:1.45;margin-top:2px}
@media (max-width: 1280px){.tb-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width: 760px){.tb-compta{grid-template-columns:repeat(2,minmax(0,1fr))}.tb-compta>div:nth-child(3){border-inline-start:0}.tb-compta>div:nth-child(n+3){border-top:1px solid #EEEAE1}}
@media (max-width: 980px){.tb-grille{grid-template-columns:minmax(0,1fr)}}
@media (max-width: 640px){
  .tb-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tb-kpis{gap:10px}
  .tb-kpi{padding:14px}
  .tb-kpi .v{font-size:24px}
  .tb-t thead{display:none}
  .tb-t tr{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;padding:10px 12px;border-bottom:1px solid #F1EFEA}
  .tb-t td{padding:0;border:0}
  .tb-t{table-layout:auto}
  .tb-t tbody{display:block}
  .tb-t td:nth-child(2){align-self:center;min-width:0}
  .tb-t td:nth-child(3),.tb-t td.col-ac{grid-column:1/-1}
  .tb-ac{justify-content:flex-start}
  .tb-partie{max-width:none}
}
`

export default function DashboardPage() {
  const { t, tx, locale, langue } = useLangue()
  const { tribunalAr, map: tribunauxMap } = useTribunaux()
  const { data: ov, error: erreurOv } = useApi<Overview>('/dashboard/overview')
  const { data: echeances, loading: loadingEch, error: erreurEch, refetch } = useApi<EcheanceItem[]>('/echeances')
  const { data: semaine } = useApi<Semaine>('/calendrier/semaine?offset=0')
  const { data: semaineSuiv } = useApi<Semaine>('/calendrier/semaine?offset=1')
  const { data: recentsPage } = useApi<{ items: Dossier[] }>('/dossiers/liste?tri=recent&taille=6&avecActe=1')
  const { data: sync } = useApi<Sync>('/dossiers/sync-statut')
  const { hidden, complete } = useCompleteWithUndo(refetch)
  const { user } = useAuth()
  const facturation = !!user && aDroit(user, 'FACTURATION')
  const tribunauxLabels = useMemo(() => Object.fromEntries(Object.entries(tribunauxMap || {}).map(([c, i]: any) => [c, i.nomAr])), [tribunauxMap])

  if (!ov && !erreurOv && loadingEch) return <SquelettePage />

  const tous = (echeances ?? []).filter((e) => !hidden.has(e.id) && joursRestants(e.dateLimite) >= 0)
  const aAgir = tous.filter((e) => e.camp !== 'SURVEILLER')
  const aSurveiller = tous.filter((e) => e.camp === 'SURVEILLER')
  const sous7 = aAgir.filter((e) => joursRestants(e.dateLimite) <= 7).length
  const sous30 = aAgir.filter((e) => joursRestants(e.dateLimite) <= 30).length
  const audiences = [...(semaine?.items ?? []), ...(semaineSuiv?.items ?? [])]
    .filter((i) => i.type === 'audience' && joursRestants(i.date) >= 0)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  const notifs = ov?.aFaire?.notifications ?? []
  const qualites = ov?.aFaire?.qualites ?? []
  const derniers = (recentsPage?.items ?? []).filter((d) => d.dernierEvenement)
  const minutes = sync?.derniereVerif ? Math.max(0, Math.round((Date.now() - new Date(sync.derniereVerif).getTime()) / 60000)) : null
  const n = (v?: number) => (v === undefined ? '—' : v)

  const nonLus = ov?.kpi.dossiersNonLus ?? 0
  const dansDossiers = langue === 'fr' ? tx('dans {n} {m}', { n: <span className="num">{nonLus}</span>, m: motDossiers(nonLus) })
    : nonLus === 1 ? 'في ملف واحد' : nonLus === 2 ? 'في ملفين' : tx('في {n} {m}', { n: <span className="num">{nonLus}</span>, m: motDossiers(nonLus) })
  const kpis: { href: string; v: number | string; l: string; note: React.ReactNode; ton?: 'alerte' | 'attention'; Icon: LucideIcon; teinte: 'menthe' | 'bleu' | 'ardoise' }[] = [
    { href: '/echeances', v: echeances ? sous7 : '—', l: t('آجال عليكم خلال 7 أيام'), note: echeances ? tx('و{n} خلال 30 يوماً', { n: <span className="num">{sous30}</span> }) : '', ton: sous7 > 0 ? 'alerte' : undefined, Icon: Clock, teinte: 'menthe' },
    { href: '/dossiers?onglet=notification', v: n(ov?.kpi.notificationsASaisir), l: t('تبليغات يجب تسجيلها'), note: t('أحكام صدرت دون تاريخ تبليغ'), ton: (ov?.kpi.notificationsASaisir ?? 0) > 0 ? 'attention' : undefined, Icon: Gavel, teinte: 'menthe' },
    { href: '/calendrier', v: n(ov?.kpi.audiencesSemaine), l: t('جلسات خلال 7 أيام'), note: audiences[0] ? <>{t('الأقرب')} {jourSemaine(audiences[0].date)} <span className="num">{fmtJM(audiences[0].date)}</span></> : t('لا جلسة قريبة'), Icon: Scale, teinte: 'bleu' },
    { href: '/alertes', v: n(ov?.kpi.alertesNonLues), l: t('مستجدات غير مقروءة'), note: ov ? dansDossiers : '', Icon: Bell, teinte: 'menthe' },
    { href: '/dossiers', v: n(ov?.kpi.dossiersActifs), l: ov ? pluriel(ov.kpi.dossiersActifs, { un: 'ملف قيد المتابعة', deux: 'ملفان قيد المتابعة', pl: 'ملفات قيد المتابعة', acc: 'ملفاً قيد المتابعة' }, { un: 'Dossier suivi', pl: 'Dossiers suivis' }) : t('ملفات قيد المتابعة'), note: ov ? tx('أُضيف {n} هذا الشهر', { n: <span className="num">{ov.kpi.nouveauxCeMois}</span> }) : '', Icon: FolderOpen, teinte: 'menthe' },
    { href: '/dossiers?onglet=dormants', v: n(ov?.kpi.dossiersDormants), l: t('ملفات بلا حركة'), note: t('لا إجراء منذ 90 يوماً'), Icon: Moon, teinte: 'ardoise' },
  ]

  return (
    <div className="tb">
      <style>{CSS}</style>
      <div className="tb-tete">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h1>{t('لوحة القيادة')}</h1>
          <span className="tb-meta">
            <span>{jourSemaine(new Date())} <span className="num">{fmtDate(new Date())}</span></span>
            {minutes !== null && <><span aria-hidden>·</span><span style={{ width: 8, height: 8, borderRadius: '50%', background: minutes < 360 ? '#2E8B6E' : '#C0392B' }} aria-hidden />
              <span>{minutes < 60 ? tx('مزامنة محاكم قبل {n} دقيقة', { n: <span className="num">{minutes}</span> }) : tx('مزامنة محاكم قبل {n} ساعة', { n: <span className="num">{Math.round(minutes / 60)}</span> })}</span></>}
          </span>
        </div>
        <Link className="mp-action" href="/dossiers?ajouter=1" style={{ ...BTN, gap: 8, fontSize: 15, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, padding: '0 18px', minHeight: 44 }}><Plus size={18} aria-hidden />{t('إضافة ملف')}</Link>
      </div>

      <nav className="tb-kpis" aria-label={t('المؤشرات')}>
        {kpis.map((k) => (
          <Link key={k.l} href={k.href} className={`tb-kpi${k.ton ? ` ${k.ton}` : ''}`}>
            <span className="tb-kpi-h"><IconeRonde Icon={k.Icon} ton={k.teinte} taille={38} /><ChevronLeft size={16} className="chev" aria-hidden /></span>
            <span className="num v">{k.v}</span>
            <span className="l">{k.l}</span>
            {k.note && <span className="n">{k.note}</span>}
          </Link>
        ))}
      </nav>

      <div className="tb-grille">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <section className="tb-carte" aria-labelledby="tb-afaire">
            <header><h2 id="tb-afaire">{t('للإنجاز')}</h2><Link href="/echeances">{t('كل الآجال')}</Link></header>
            {!echeances && erreurEch ? <ErreurChargement quoi={t('آجالكم')} onReessayer={refetch} />
              : aAgir.length === 0 && notifs.length === 0 && qualites.length === 0 ? (
                <div className="tb-vide"><Check size={18} color="#0E5A4E" aria-hidden />{loadingEch ? t('جارٍ تحميل آجالكم…') : t('لا شيء ينتظركم: لا أجل عليكم، وكل الأحكام مسجلة التبليغ.')}</div>
              ) : (
                <table className="tb-t">
                  <thead><tr><th>{t('الأجل')}</th><th>{t('ما يجب فعله')}</th><th>{t('الملف')}</th><th><span className="sr-only">{t('إجراءات')}</span></th></tr></thead>
                  <tbody>
                    {aAgir.slice(0, 8).map((e) => {
                      const j = joursRestants(e.dateLimite)
                      const c = j <= 7 ? tone(j) : { bg: '#EEF5F2', fg: '#0B4A40' }
                      return (
                        <tr key={e.id}>
                          <td><span className="tb-j" style={{ background: c.bg, color: c.fg }}>{j === 0 ? t('اليوم') : j === 1 ? t('غداً') : j === 2 && langue !== 'fr' ? 'يومان' : <><span className="num">{j}</span>{' '}{pluriel(j, { un: 'يوم', deux: 'يومان', pl: 'أيام', acc: 'يوماً' }, { un: 'jour', pl: 'jours' })}</>}</span><div className="num" style={{ fontSize: 12, color: '#5E6B67', marginTop: 3 }}>{fmtDate(e.dateLimite)}</div></td>
                          <td style={{ fontWeight: 600 }}>{titreDelai(e)}</td>
                          <td><Dossier d={e.dossier} tribunalAr={tribunalAr} /></td>
                          <td className="col-ac"><span className="tb-ac">
                            <Link href={lienRediger(e)} className="tb-btn"><FileText size={14} aria-hidden />{t('تحرير')}</Link>
                            <button type="button" className="tb-btn" onClick={() => complete(e)}><Check size={14} aria-hidden />{t('أُنجز')}</button>
                          </span></td>
                        </tr>
                      )
                    })}
                    {notifs.map((x) => (
                      <tr key={x.evenementId}>
                        <td><span className="tb-type" style={{ background: '#FDF1DC', color: '#7A4E06' }}>{t('تبليغ')}</span></td>
                        <td className="tb-quoi">{t('تبليغ يجب تسجيله')}<small>{t('حكم صادر يوم')} <span className="num">{fmtDate(x.date)}</span>{t('، آجال الطعن تُحسب من تاريخ التبليغ')}</small></td>
                        <td><Dossier d={x.dossier} tribunalAr={tribunalAr} /></td>
                        <td className="col-ac"><span className="tb-ac"><Link href={`/dossiers/${x.dossier.id}#jug-${x.evenementId}`} className="tb-btn p mp-action">{t('تسجيل التبليغ')}</Link></span></td>
                      </tr>
                    ))}
                    {qualites.map((d) => (
                      <tr key={`q${d.id}`}>
                        <td><span className="tb-type" style={{ background: '#EAF0F5', color: '#22476A' }}>{t('صفة الموكل')}</span></td>
                        <td className="tb-quoi">{t('صفة الموكل غير محددة')}<small>{t('حدّدوا هل موكلكم مدعٍ أو مدعى عليه: بدونها لا نفرّق آجالكم عن آجال الخصم')}</small></td>
                        <td><Dossier d={d} tribunalAr={tribunalAr} /></td>
                        <td className="col-ac"><span className="tb-ac"><Link href={`/dossiers/${d.id}`} className="tb-btn">{t('تحديد')}</Link></span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            {aAgir.length > 8 && <div style={{ padding: '10px 16px', borderTop: '1px solid #EEEAE1', fontSize: 13.5 }}><Link href="/echeances" style={{ fontWeight: 600, textDecoration: 'none' }}>{tx('و{n} آجال أخرى', { n: <span className="num">{aAgir.length - 8}</span> })}</Link></div>}
          </section>

          <section className="tb-carte" aria-labelledby="tb-actes">
            <header><h2 id="tb-actes">{t('آخر الإجراءات المنشورة على محاكم')}</h2><Link href="/dossiers?tri=recent">{t('كل الملفات')}</Link></header>
            {derniers.length === 0 ? <div className="tb-vide">{t('لا مستجدات بعد. أضيفوا ملفاً لبدء المتابعة.')}</div> : (
              <ul className="tb-liste">
                {derniers.map((d) => {
                  const date = d.dernierEvenement!.datePublicationGreffe ?? d.updatedAt
                  return (
                    <li key={d.id}>
                      <Cal date={date} couleur="#0E5A4E" locale={locale} />
                      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <Link href={`/dossiers/${d.id}`} className="num" style={{ fontWeight: 600, fontSize: 13.5, color: '#15201E', textDecoration: 'none' }}>{d.numeroDossier} <span style={{ fontWeight: 400, color: '#5E6B67' }}>· {tribunalAr(d.tribunal)}</span></Link>
                        <span className="tb-acte" lang="ar" dir="rtl" title={d.dernierEvenement!.texteArabe}>{d.dernierEvenement!.texteArabe}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <section className="tb-carte" aria-labelledby="tb-aud">
            <header><h2 id="tb-aud">{t('الجلسات · 14 يوماً')}</h2><Link href="/calendrier">{t('الأجندة')}</Link></header>
            {audiences.length === 0 ? <div className="tb-vide">{t('لا جلسة خلال الأسبوعين القادمين.')}</div> : (
              <ul className="tb-liste">
                {audiences.slice(0, 8).map((a) => (
                  <li key={a.id}>
                    <Cal date={a.date} couleur="#22476A" locale={locale} bas={jourSemaine(a.date)} />
                    <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <Link href={`/dossiers/${a.dossierId}`} style={{ fontWeight: 600, fontSize: 14, color: '#15201E', textDecoration: 'none' }}>
                        {heure(a.date) && <><bdi className="num">{heure(a.date)}</bdi>{' · '}</>}<bdi className="num">{a.numeroDossier}</bdi>
                      </Link>
                      <span style={{ fontSize: 12.5, color: '#5E6B67' }}>{tribunalAr(a.tribunal)}</span>
                      {a.titreAffaire && <span className="tb-partie" lang="ar">{partiesLisibles(a.titreAffaire)}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {aSurveiller.length > 0 && (
            <section className="tb-carte" aria-labelledby="tb-adv" style={{ borderStyle: 'dashed', borderColor: '#B9B4A9' }}>
              <header><h2 id="tb-adv">{t('آجال الخصم تحت المراقبة')}</h2><Link href="/echeances">{t('الكل')}</Link></header>
              <ul className="tb-liste">
                {aSurveiller.slice(0, 5).map((e) => {
                  const adv = adversaire(e.dossier.titreAffaire, e.dossier.roleClient)
                  return (
                    <li key={e.id}>
                      <span className="tb-date"><b className="num">{Math.max(0, joursRestants(e.dateLimite))}</b>{pluriel(Math.max(0, joursRestants(e.dateLimite)), { un: 'يوم', deux: 'يومان', pl: 'أيام', acc: 'يوماً' }, { un: 'jour', pl: 'jours' })}</span>
                      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontWeight: 600, fontSize: 14 }}>{titreDelai(e).split(' - ')[0]}{adv ? ` · ${adv}` : ''}</span>
                        <span style={{ fontSize: 12.5, color: '#5E6B67' }}><span className="num">{e.dossier.numeroDossier}</span> · {t('ينتهي')} <span className="num">{fmtDate(e.dateLimite)}</span></span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>
      </div>

      {facturation && <Comptabilite />}

      {/* Statistiques utiles seulement à partir de 5 dossiers (sinon des 0 % et des graphiques vides) */}
      {(ov?.kpi.dossiersActifs ?? 0) >= 5 && <StatsCabinet tribunauxLabels={tribunauxLabels} />}
    </div>
  )
}

/** Cellule « dossier » : numéro (repère commun aux deux langues), tribunal, puis les parties (arabe, isolé du sens de la page). */
function Dossier({ d, tribunalAr }: { d: { id?: string; numeroDossier: string; tribunal: string; titreAffaire?: string | null }; tribunalAr: (c: string) => string }) {
  return (
    <span className="tb-dos">
      {d.id ? <Link href={`/dossiers/${d.id}`} className="num">{d.numeroDossier}</Link> : <span className="num" style={{ fontWeight: 600 }}>{d.numeroDossier}</span>}
      <span style={{ fontSize: 12.5, color: '#5E6B67' }}>{tribunalAr(d.tribunal)}</span>
      {d.titreAffaire && <span className="tb-partie" lang="ar" title={d.titreAffaire}>{partiesLisibles(d.titreAffaire)}</span>}
    </span>
  )
}

interface Synthese { annee: number; encaisseCentimes: number; chargesCentimes?: number; beneficeCentimes?: number; impayesCentimes: number; factureTtcCentimes: number; mois: { mois: number; encaisseCentimes: number; chargesCentimes?: number }[] }

/** Comptabilité du cabinet sur l'année : encaissé, charges, bénéfice (encaissé − charges), impayés, puis les mois. */
function Comptabilite() {
  const { t, locale } = useLangue()
  const { data: s } = useApi<Synthese>('/facturation/synthese')
  if (!s) return null
  const charges = s.chargesCentimes ?? 0
  const benefice = s.beneficeCentimes ?? s.encaisseCentimes - charges
  const max = Math.max(1, ...s.mois.map((m) => Math.max(m.encaisseCentimes, m.chargesCentimes ?? 0)))
  const moisCourt = (i: number) => new Date(2026, i, 1).toLocaleDateString(locale, { month: 'short' })
  return (
    <section className="tb-carte" aria-labelledby="tb-compta">
      <header>
        <h2 id="tb-compta"><IconeRonde Icon={Wallet} taille={34} />{t('محاسبة المكتب')} · <span className="num">{s.annee}</span></h2>
        <Link href="/facturation?onglet=synthese">{t('الحصيلة الكاملة')}</Link>
      </header>
      <div className="tb-compta">
        <div><span>{t('مُحصّل')}</span><strong className="nb">{dh(s.encaisseCentimes)}</strong></div>
        <div><span>{t('المصاريف')}</span><strong className="nb">{dh(charges)}</strong>{charges === 0 && <Link href="/facturation?onglet=charges" style={{ fontSize: 12.5, fontWeight: 600, textDecoration: 'none' }}>{t('تسجيل المصاريف')}</Link>}</div>
        <div><span>{t('ربح المكتب')}</span><strong className="nb" style={{ color: benefice < 0 ? '#B03A2E' : '#0B4A40' }}>{dh(benefice)}</strong></div>
        <div><span>{t('غير مؤدى')}</span><strong className="nb" style={{ color: s.impayesCentimes > 0 ? '#8A5A00' : undefined }}>{dh(s.impayesCentimes)}</strong></div>
      </div>
      <div className="tb-barres" role="img" aria-label={t('المحصّل والمصاريف حسب الشهر')}>
        {s.mois.map((m) => (
          <div key={m.mois} title={`${moisCourt(m.mois - 1)} : ${dh(m.encaisseCentimes)} / ${dh(m.chargesCentimes ?? 0)}`}>
            <i style={{ height: `${(m.encaisseCentimes / max) * 100}%`, minHeight: m.encaisseCentimes ? 2 : 0, background: '#0E5A4E' }} />
            <i style={{ height: `${((m.chargesCentimes ?? 0) / max) * 100}%`, minHeight: m.chargesCentimes ? 2 : 0, background: '#C9A27A' }} />
          </div>
        ))}
      </div>
      <div className="tb-mois">{s.mois.map((m) => <span key={m.mois}>{moisCourt(m.mois - 1)}</span>)}</div>
    </section>
  )
}

/** Petite page de calendrier : mois en bandeau coloré, jour en grand (et le jour de la semaine si donné). */
function Cal({ date, couleur, locale, bas }: { date: string | Date; couleur: string; locale: string; bas?: string }) {
  const d = new Date(date)
  return (
    <span className="tb-cal" aria-label={d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}>
      <i style={{ background: couleur }} aria-hidden>{d.toLocaleDateString(locale, { month: 'short' })}</i>
      <b className="num" aria-hidden>{d.getDate()}</b>
      {bas && <small aria-hidden>{bas}</small>}
    </span>
  )
}
