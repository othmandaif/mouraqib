'use client'
// Tableau de bord (déc. 2026, version « pro ») : dire en trois secondes ce qui est urgent, avec des chiffres qui
// appellent une action. Une ligne de compteurs, puis « À faire » (délais à votre charge, notifications à saisir,
// qualité du client manquante), les audiences des 14 prochains jours et les derniers actes publiés sur mahakim.
// Pas de graphique décoratif : chaque chiffre est un lien vers la liste qui le détaille.
import { useMemo } from 'react'
import Link from 'next/link'
import { Check, FileText, Plus } from 'lucide-react'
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
.tb-tete h1{margin:0;font-size:26px;font-weight:600;line-height:1.3}
.tb-meta{font-size:13px;color:#5E6B67;display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.tb-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));background:#FFFFFF;border:1px solid #E4E0D6;border-radius:14px;overflow:hidden}
.tb-kpi{display:flex;flex-direction:column;gap:4px;padding:14px 16px;text-decoration:none;color:#15201E;border-inline-start:1px solid #EEEAE1;min-width:0;transition:background .15s}
.tb-kpi:first-child{border-inline-start:0}
.tb-kpi:hover{background:#FAF8F3}
.tb-kpi .v{font-size:28px;font-weight:600;line-height:1.1}
.tb-kpi .l{font-size:13px;color:#3B4A47;line-height:1.4}
.tb-kpi .n{font-size:12px;color:#5E6B67;line-height:1.4}
.tb-kpi.alerte .v{color:#B03A2E}
.tb-kpi.attention .v{color:#8A5A00}
.tb-grille{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:20px;align-items:start}
.tb-carte{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:14px;overflow:hidden}
.tb-carte>header{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #EEEAE1}
.tb-carte h2{margin:0;font-size:16px;font-weight:600}
.tb-carte>header a{font-size:13.5px;font-weight:600;text-decoration:none;color:#0E5A4E}
.tb-t{width:100%;border-collapse:collapse;font-size:14px;table-layout:fixed}
.tb-t th:nth-child(1){width:96px}.tb-t th:nth-child(2){width:24%}.tb-t th:nth-child(4){width:124px}
.tb-t th{font-size:12px;font-weight:600;color:#5E6B67;text-align:start;padding:8px 12px;background:#FBFAF7;border-bottom:1px solid #EEEAE1;white-space:nowrap}
.tb-t td{padding:10px 12px;border-bottom:1px solid #F1EFEA;vertical-align:middle}
.tb-t tr:last-child td{border-bottom:0}
.tb-t tbody tr:hover{background:#FAF8F3}
.tb-j{display:inline-flex;align-items:center;justify-content:center;min-width:56px;height:26px;padding:0 8px;border-radius:999px;font-size:12.5px;font-weight:700;white-space:nowrap}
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
.tb-acte{font-size:14px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;unicode-bidi:plaintext;text-align:start}
html[dir=ltr] .tb-partie,html[dir=ltr] .tb-acte{text-align:left}
.tb-quoi{font-weight:600}
.tb-quoi small{display:block;font-size:12.5px;font-weight:400;color:#5E6B67;line-height:1.45;margin-top:2px}
@media (max-width: 1180px){.tb-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}.tb-kpi:nth-child(4){border-inline-start:0}.tb-kpi:nth-child(n+4){border-top:1px solid #EEEAE1}}
@media (max-width: 980px){.tb-grille{grid-template-columns:minmax(0,1fr)}}
@media (max-width: 640px){
  .tb-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tb-kpi{border-inline-start:0;border-top:1px solid #EEEAE1}
  .tb-kpi:nth-child(even){border-inline-start:1px solid #EEEAE1}
  .tb-kpi:nth-child(-n+2){border-top:0}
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
  const { t, tx, locale } = useLangue()
  const { tribunalAr, map: tribunauxMap } = useTribunaux()
  const { data: ov, error: erreurOv } = useApi<Overview>('/dashboard/overview')
  const { data: echeances, loading: loadingEch, error: erreurEch, refetch } = useApi<EcheanceItem[]>('/echeances')
  const { data: semaine } = useApi<Semaine>('/calendrier/semaine?offset=0')
  const { data: semaineSuiv } = useApi<Semaine>('/calendrier/semaine?offset=1')
  const { data: recentsPage } = useApi<{ items: Dossier[] }>('/dossiers/liste?tri=recent&taille=6&avecActe=1')
  const { data: sync } = useApi<Sync>('/dossiers/sync-statut')
  const { hidden, complete } = useCompleteWithUndo(refetch)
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

  const kpis: { href: string; v: number | string; l: string; note: React.ReactNode; ton?: 'alerte' | 'attention' }[] = [
    { href: '/echeances', v: echeances ? sous7 : '—', l: t('آجال عليكم خلال 7 أيام'), note: echeances ? tx('و{n} خلال 30 يوماً', { n: <span className="num">{sous30}</span> }) : '', ton: sous7 > 0 ? 'alerte' : undefined },
    { href: '/dossiers?onglet=notification', v: n(ov?.kpi.notificationsASaisir), l: t('تبليغات يجب تسجيلها'), note: t('أحكام صدرت دون تاريخ تبليغ'), ton: (ov?.kpi.notificationsASaisir ?? 0) > 0 ? 'attention' : undefined },
    { href: '/calendrier', v: n(ov?.kpi.audiencesSemaine), l: t('جلسات خلال 7 أيام'), note: audiences[0] ? <>{t('الأقرب')} {jourSemaine(audiences[0].date)} <span className="num">{fmtJM(audiences[0].date)}</span></> : t('لا جلسة قريبة') },
    { href: '/alertes', v: n(ov?.kpi.alertesNonLues), l: t('مستجدات غير مقروءة'), note: ov ? tx('في {n} {m}', { n: <span className="num">{ov.kpi.dossiersNonLus}</span>, m: motDossiers(ov.kpi.dossiersNonLus) }) : '' },
    { href: '/dossiers', v: n(ov?.kpi.dossiersActifs), l: ov ? pluriel(ov.kpi.dossiersActifs, { un: 'ملف قيد المتابعة', deux: 'ملفان قيد المتابعة', pl: 'ملفات قيد المتابعة', acc: 'ملفاً قيد المتابعة' }, { un: 'Dossier suivi', pl: 'Dossiers suivis' }) : t('ملفات قيد المتابعة'), note: ov ? tx('+{n} هذا الشهر', { n: <span className="num">{ov.kpi.nouveauxCeMois}</span> }) : '' },
    { href: '/dossiers?onglet=dormants', v: n(ov?.kpi.dossiersDormants), l: t('ملفات بلا حركة'), note: t('لا إجراء منذ 90 يوماً') },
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
                          <td><span className="tb-j num" style={{ background: c.bg, color: c.fg }}>{j === 0 ? t('اليوم') : j === 1 ? t('غداً') : tx('{n} ي', { n: j })}</span><div className="num" style={{ fontSize: 12, color: '#5E6B67', marginTop: 3 }}>{fmtDate(e.dateLimite)}</div></td>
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
                      <span className="tb-date"><b className="num">{new Date(date).getDate()}</b>{new Date(date).toLocaleDateString(locale, { month: 'short' })}</span>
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
                    <span className="tb-date"><b className="num">{new Date(a.date).getDate()}</b>{jourSemaine(a.date)}</span>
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
                      <span className="tb-date"><b className="num">{Math.max(0, joursRestants(e.dateLimite))}</b>{t('يوماً')}</span>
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
