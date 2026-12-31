'use client'
// Tableau de bord (déc. 2026, version « pro ») : dire en trois secondes ce qui est urgent, avec des chiffres qui
// appellent une action. Une ligne de compteurs, puis « À faire » (délais à votre charge, notifications à saisir,
// qualité du client manquante), les audiences des 14 prochains jours et les derniers actes publiés sur mahakim.
// Vue simple par défaut (saluer, dire quoi faire, quatre gestes, quatre chiffres) ; « كل التفاصيل » ouvre la comptabilité, les
// statistiques et le reste, et ce choix est gardé. Sans dossier : premiers pas guidés au lieu de zéros partout.
// Une petite carte montre où sont les dossiers en cours ; chaque chiffre reste un lien vers la liste qui le détaille.
import { useMemo } from 'react'
import Link from 'next/link'
import { CalendarPlus, ChevronDown, FilePlus2, FolderPlus, ListChecks, Clock, Gavel, Scale, Bell, FolderOpen, Moon, ChevronLeft, Wallet, FileText, Eye, ArrowDownLeft, ArrowUpRight, PiggyBank, Hourglass, Receipt, TrendingUp, type LucideIcon } from 'lucide-react'
import { DEGRADES, IconeRonde } from '@/components/ui/Visuels'
import { useAuth, aDroit } from '@/hooks/useAuth'
import { dh } from '@/lib/facturation'
import { useApi } from '@/hooks/useApi'
import { useTribunaux } from '@/hooks/useTribunaux'
import {
  EcheanceItem, joursRestants, fmtDate, fmtJM, jourSemaine, heure, titreCourt,
  useCompleteWithUndo, adversaire, BTN,
} from '@/components/legal/DeadlineCard'
import { NonVerifies, type EtatNonVerifies } from '@/components/legal/NonVerifies'
import { NotesDossier } from '@/components/legal/NotesDossier'
import { StatsCabinet } from '@/components/legal/StatsCabinet'
import { SquelettePage, ErreurChargement } from '@/components/ui/Chargement'
import { CarteTribunaux } from '@/components/dashboard/CarteTribunaux'
import { DernierRapport } from '@/components/dashboard/DernierRapport'
import { useLangue, motDossiers, pluriel } from '@/lib/langue'
import { aFairePar, AujourdHui, CetteNuit, CSS_JOURNEE, type RefDossier, type ActeNuit, type Audience } from '@/components/dashboard/Journee'
import { Scene, CSS_SCENE } from '@/components/dashboard/Scene'
import { Compteur } from '@/components/ui/Anime'
import { EspaceIA, CSS_IA } from '@/components/dashboard/EspaceIA'
import { PremiersPas, CSS_PAS } from '@/components/dashboard/PremiersPas'
import { ecrireReglage, useReglage } from '@/components/aide/confort'
import { acteLisible, langueActe, partiesLisibles } from '@/lib/mahakimFr'

interface Overview {
  kpi: {
    dossiersActifs: number; nouveauxCeMois: number; audiencesSemaine: number; alertesNonLues: number; dossiersNonLus: number
    dossiersDormants: number; notificationsASaisir?: number; qualitesManquantes?: number
  }
  aFaire?: { notifications: { evenementId: string; date: string; dossier: RefDossier }[]; qualites: RefDossier[] }
  cetteNuit?: ActeNuit[]
}
interface Dossier { id: string; numeroDossier: string; tribunal: string; titreAffaire?: string | null; updatedAt: string; dernierEvenement?: { texteArabe: string; typeEvenement?: string | null; datePublicationGreffe: string | null } | null }
interface Semaine { items: (Audience & { type: 'audience' | 'echeance'; titre: string })[] }
interface Sync { derniereVerif: string | null; nonVerifies?: EtatNonVerifies }

// Couleur du chiffre d'une carte, la même que son icône (le rouge et l'ambre restent réservés à l'urgence)
const TEINTE = { menthe: '#0E5A4E', bleu: '#22476A', ardoise: '#4D5B57', violet: '#5B3F8C' } as const
const VOILE = { menthe: '#E9F4F0', bleu: '#E8F0F8', ardoise: '#F4F2ED', violet: '#F1ECF9' } as const // haut des cartes

const CSS = `
.tb{display:flex;flex-direction:column;gap:20px}
.tb-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}
.tb-kpis.simple{grid-template-columns:repeat(4,minmax(0,1fr))}
.tb-gestes{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.tb-geste{position:relative;overflow:hidden;display:flex;align-items:center;gap:14px;min-height:76px;padding:12px 18px;box-sizing:border-box;border-radius:18px;background:var(--g);color:#FFFFFF;font-size:16.5px;font-weight:600;text-decoration:none;box-shadow:0 16px 28px -20px var(--o);transition:box-shadow .2s,transform .2s}
.tb-geste::after{content:'';position:absolute;top:-46px;inset-inline-end:-34px;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.09);transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.tb-geste:hover{color:#FFFFFF;box-shadow:0 20px 32px -18px var(--o);transform:translateY(-3px)}
.tb-geste:hover::after{transform:scale(1.7)}
.tb-geste>span{position:relative;z-index:1}
.tb-geste>span:first-child{transition:transform .3s cubic-bezier(.2,1.6,.4,1)}
.tb-geste:hover>span:first-child{transform:scale(1.1) rotate(-6deg)}
.tb-details{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:68px;padding:12px 20px;box-sizing:border-box;border-radius:16px;border:1px dashed #B9B4A9;background:transparent;color:#15201E;font-family:inherit;font-size:16px;text-align:start;cursor:pointer}
.tb-details:hover{border-color:#0E5A4E;background:#FFFFFF}
.tb-details strong{font-weight:600}
.tb-details small{display:block;font-size:14px;color:#5E6B67}
.tb-kpi{position:relative;display:flex;flex-direction:column;gap:6px;padding:16px 16px 14px;text-decoration:none;color:#15201E;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;min-width:0;transition:border-color .15s,box-shadow .15s,transform .15s}
.tb-kpi{background:linear-gradient(180deg,var(--v),#FFFFFF 62%)}
.tb-kpi-h>span{transition:transform .3s cubic-bezier(.2,1.6,.4,1)}
.tb-kpi:hover{border-color:#8C877C;color:#15201E;box-shadow:0 16px 28px -20px rgba(8,59,52,.55);transform:translateY(-3px)}
.tb-kpi:hover .tb-kpi-h>span{transform:scale(1.12) rotate(-6deg)}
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
.tb-carte h2{margin:0;font-size:17px;font-weight:600;display:flex;align-items:center;gap:10px;color:#0B4A40}
.tb-compta{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0}
.tb-compta>div{padding:14px 18px;border-inline-start:1px solid #EEEAE1;display:flex;flex-direction:column;gap:4px;min-width:0}
.tb-compta>div:first-child{border-inline-start:0}
.tb-compta span{font-size:13px;color:#5E6B67;display:inline-flex;align-items:center;gap:6px}
.tb-compta strong{font-size:20px;font-weight:600;text-align:start;align-self:flex-start}
.tb-barres{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;align-items:end;height:84px;padding:4px 18px 0}
.tb-barres>div{display:flex;gap:2px;align-items:flex-end;height:100%}
.tb-barres i{flex:1;border-radius:3px 3px 0 0;display:block;transform-origin:bottom}
.tb-mois{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;padding:4px 18px 14px;font-size:11px;color:#5E6B67;text-align:center}
.tb-argent{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid #EEEAE1}
.tb-argent>div{padding:14px 18px;border-inline-start:1px solid #EEEAE1;min-width:0}
.tb-argent>div:first-child{border-inline-start:0}
.tb-argent h3{margin:0 0 8px;font-size:14px;font-weight:600;display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;justify-content:space-between}
.tb-argent h3 .ti{display:inline-flex;align-items:center;gap:6px;color:#0B4A40}
.tb-argent h3 small{font-size:12px;font-weight:400;color:#5E6B67}
.tb-argent p{margin:0;font-size:13px;color:#5E6B67}
.tb-argent ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.tb-argent li{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:13px;padding-bottom:6px}
.tb-argent li .q{flex:1 1 100%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#3B4A47;text-decoration:none}
.tb-argent li strong{font-weight:600;white-space:nowrap;margin-inline-end:auto}
.tb-argent li .tb-btn{min-height:30px;padding:0 10px;font-size:12.5px}
.tb-argent li .bar{position:absolute;bottom:0;inset-inline-start:0;height:3px;border-radius:2px;background:#22476A;opacity:.5}
@media (max-width: 980px){.tb-argent{grid-template-columns:minmax(0,1fr)}.tb-argent>div{border-inline-start:0;border-top:1px solid #EEEAE1}.tb-argent>div:first-child{border-top:0}}
.tb-carte>header a{font-size:13.5px;font-weight:600;text-decoration:none;color:#0E5A4E}
.tb-partie{font-size:12.5px;color:#5E6B67;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;unicode-bidi:plaintext;text-align:start}
.tb-ac{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap}
.tb-btn{display:inline-flex;align-items:center;gap:6px;font-family:inherit;font-size:13px;font-weight:600;min-height:34px;padding:0 12px;border-radius:999px;border:1px solid #CFCAC0;background:#FFFFFF;color:#15201E;cursor:pointer;text-decoration:none;white-space:nowrap}
.tb-btn:hover{border-color:#0E5A4E;color:#0B4A40}
.tb-btn.p{background:var(--mp-action);color:var(--mp-action-texte);border-color:var(--mp-action)}
.tb-vide{padding:18px 16px;font-size:14px;color:#3B4A47;display:flex;align-items:center;gap:10px}
.tb-liste{list-style:none;margin:0;padding:0}
.tb-liste li{display:flex;gap:12px;align-items:flex-start;padding:10px 16px;border-bottom:1px solid #F1EFEA}
.tb-liste li:last-child{border-bottom:0}
.tb-liste bdi.num{color:#0E5A4E}
.tb-date{flex:none;width:52px;text-align:center;font-size:11.5px;color:#5E6B67;line-height:1.3}
.tb-date b{display:block;font-size:17px;color:#15201E}
/* Date façon page de calendrier : bandeau coloré (mois), jour en grand, jour de la semaine dessous */
.tb-cal{flex:none;width:50px;border-radius:10px;overflow:hidden;background:#FFFFFF;border:1px solid #E4E0D6;text-align:center;line-height:1.2;box-shadow:0 2px 0 rgba(21,32,30,.04)}
.tb-cal i{display:block;font-style:normal;font-size:10.5px;font-weight:700;color:#FFFFFF;padding:2px 0;letter-spacing:.02em}
.tb-cal b{display:block;font-size:18px;font-weight:700;color:#15201E;padding-top:3px}
.tb-cal small{display:block;font-size:10.5px;color:#5E6B67;padding-bottom:4px}
.tb-acte{font-size:14px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;unicode-bidi:plaintext;text-align:start}
html[dir=ltr] .tb-partie,html[dir=ltr] .tb-acte{text-align:left}
@media (max-width: 1280px){.tb-kpis:not(.simple){grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width: 760px){.tb-compta{grid-template-columns:repeat(2,minmax(0,1fr))}.tb-compta>div:nth-child(3){border-inline-start:0}.tb-compta>div:nth-child(n+3){border-top:1px solid #EEEAE1}}
@media (max-width: 980px){.tb-grille{grid-template-columns:minmax(0,1fr)}}
@media (max-width: 640px){
  .tb-gestes{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .tb-kpis.simple{order:1}.tb-details{order:2} /* téléphone : « À faire » avant les chiffres */
  .tb-geste{flex-direction:column;align-items:flex-start;gap:10px;padding:14px;font-size:15.5px}
  .tb-kpis,.tb-kpis.simple{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tb-kpis{gap:10px}
  .tb-kpi{padding:14px}
  .tb-kpi .v{font-size:24px}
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
  const { data: termines, refetch: relireTermines } = useApi<{ completeAt: string | null; camp?: string }[]>('/echeances?statut=completees')
  const { data: sync } = useApi<Sync>('/dossiers/sync-statut')
  const { hidden, complete } = useCompleteWithUndo(() => { refetch(); relireTermines() })
  const { user } = useAuth()
  const complet = useReglage('malafipro_accueil_complet')
  const facturation = !!user && aDroit(user, 'FACTURATION')
  const tribunauxLabels = useMemo(() => Object.fromEntries(Object.keys(tribunauxMap || {}).map((c) => [c, tribunalAr(c)])), [tribunauxMap, tribunalAr])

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

  const debutJour = new Date().setHours(0, 0, 0, 0)
  const faits = (termines ?? []).filter((e) => e.camp !== 'SURVEILLER' && e.completeAt && new Date(e.completeAt).getTime() >= debutJour).length
    + (echeances ?? []).filter((e) => hidden.has(e.id)).length // coché à l'instant, enregistré dans 5 secondes
  const { delais, prochesAud } = aFairePar(aAgir, audiences)
  const restant = delais.length + prochesAud.length + notifs.length + qualites.length
  const vide = ov?.kpi.dossiersActifs === 0

  const nonLus = ov?.kpi.dossiersNonLus ?? 0
  const dansDossiers = langue === 'fr' ? tx('dans {n} {m}', { n: <span className="num">{nonLus}</span>, m: motDossiers(nonLus) })
    : nonLus === 1 ? 'في ملف واحد' : nonLus === 2 ? 'في ملفين' : tx('في {n} {m}', { n: <span className="num">{nonLus}</span>, m: motDossiers(nonLus) })
  const kpis: { href: string; v: number | string; l: string; note: React.ReactNode; ton?: 'alerte' | 'attention'; detail?: boolean; Icon: LucideIcon; teinte: keyof typeof TEINTE }[] = [
    { href: '/echeances', v: echeances ? sous7 : '—', l: t('آجال عليكم خلال 7 أيام'), note: echeances ? tx('و{n} خلال 30 يوماً', { n: <span className="num">{sous30}</span> }) : '', ton: sous7 > 0 ? 'alerte' : undefined, Icon: Clock, teinte: 'menthe' },
    { href: '/dossiers?onglet=notification', v: n(ov?.kpi.notificationsASaisir), l: t('تبليغات يجب تسجيلها'), note: t('أحكام صدرت دون تاريخ تبليغ'), ton: (ov?.kpi.notificationsASaisir ?? 0) > 0 ? 'attention' : undefined, Icon: Gavel, teinte: 'menthe', detail: true },
    { href: '/calendrier', v: n(ov?.kpi.audiencesSemaine), l: t('جلسات خلال 7 أيام'), note: audiences[0] ? <>{t('الأقرب')} {jourSemaine(audiences[0].date)} <span className="num">{fmtJM(audiences[0].date)}</span></> : t('لا جلسة قريبة'), Icon: Scale, teinte: 'bleu' },
    { href: '/alertes', v: n(ov?.kpi.alertesNonLues), l: t('مستجدات غير مقروءة'), note: ov ? dansDossiers : '', Icon: Bell, teinte: 'violet' },
    { href: '/dossiers', v: n(ov?.kpi.dossiersActifs), l: ov ? pluriel(ov.kpi.dossiersActifs, { un: 'ملف قيد المتابعة', deux: 'ملفان قيد المتابعة', pl: 'ملفات قيد المتابعة', acc: 'ملفاً قيد المتابعة' }, { un: 'Dossier suivi', pl: 'Dossiers suivis' }) : t('ملفات قيد المتابعة'), note: ov ? tx('أُضيف {n} هذا الشهر', { n: <span className="num">{ov.kpi.nouveauxCeMois}</span> }) : '', Icon: FolderOpen, teinte: 'menthe' },
    { href: '/dossiers?onglet=dormants', v: n(ov?.kpi.dossiersDormants), l: t('ملفات بلا حركة'), note: t('لا إجراء منذ 90 يوماً'), Icon: Moon, teinte: 'ardoise', detail: true },
  ]

  const gestes: { href: string; l: string; Icon: LucideIcon; ton: 'menthe' | 'bleu' | 'brun' }[] = [
    { href: '/dossiers?ajouter=1', l: 'إضافة ملف', Icon: FolderPlus, ton: 'menthe' },
    { href: '/calendrier?ajouter=1', l: 'إضافة موعد', Icon: CalendarPlus, ton: 'bleu' },
    ...(facturation ? [{ href: '/facturation/nouvelle', l: 'فاتورة جديدة', Icon: FilePlus2, ton: 'brun' as const }] : []),
  ]

  return (
    <div className="tb">
      <style>{CSS + CSS_SCENE + CSS_JOURNEE + CSS_PAS + CSS_IA}</style>
      {/* Salut, phrase qui dit tout, avancement et sept prochains jours, avant les chiffres */}
      <Scene prenom={user?.prenom} minutes={minutes} aAgir={aAgir} audiences={audiences} notifs={notifs.length} restant={restant} faits={faits} pret={!!echeances && !!ov} vide={vide} />

      {!!user && aDroit(user, 'IA') && <EspaceIA facturation={facturation} vide={vide} />}

      <NonVerifies etat={sync?.nonVerifies} />

      {vide ? <PremiersPas dossiers={0} /> : <>
      {ov && <PremiersPas dossiers={ov.kpi.dossiersActifs} court />}

      <nav className="tb-gestes" aria-label={t('ماذا تريدون أن تفعلوا؟')}>
        {gestes.map((g, i) => <Link key={g.href} href={g.href} className="tb-geste mp-monte" style={{ '--g': `linear-gradient(135deg,${DEGRADES[g.ton].join(',')})`, '--o': DEGRADES[g.ton][1], '--i': i } as React.CSSProperties} data-visite={i ? undefined : 'ajout'}><IconeRonde Icon={g.Icon} ton="clair" taille={46} /><span>{t(g.l)}</span></Link>)}
      </nav>

      <nav className={`tb-kpis${complet ? '' : ' simple'}`} aria-label={t('المؤشرات')}>
        {kpis.filter((k) => complet || !k.detail).map((k, i) => (
          <Link key={k.l} href={k.href} className={`tb-kpi mp-monte${k.ton ? ` ${k.ton}` : ''}`} style={{ '--i': i + 3, '--v': k.ton === 'alerte' ? '#FCEDEA' : k.ton === 'attention' ? '#FEF5E5' : VOILE[k.teinte] } as React.CSSProperties}>
            <span className="tb-kpi-h"><IconeRonde Icon={k.Icon} ton={k.ton === 'alerte' ? 'rouge' : k.ton === 'attention' ? 'ambre' : k.teinte} taille={38} /><ChevronLeft size={16} className="chev" aria-hidden /></span>
            <span className="num v" style={k.ton ? undefined : { color: TEINTE[k.teinte] }}>{typeof k.v === 'number' ? <Compteur v={k.v} /> : k.v}</span>
            <span className="l">{k.l}</span>
            {k.note && <span className="n">{k.note}</span>}
          </Link>
        ))}
      </nav>

      <div className="tb-grille">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {!echeances && erreurEch ? <section className="tb-carte"><ErreurChargement quoi={t('آجالكم')} onReessayer={refetch} /></section>
            : <AujourdHui aAgir={aAgir} audiences={audiences} notifs={notifs} qualites={qualites} tribunalAr={tribunalAr} complete={complete} faits={faits} peutRediger={!!user && aDroit(user, 'IA')} />}

          <CetteNuit actes={ov?.cetteNuit ?? []} tribunalAr={tribunalAr} />

          <section className="tb-carte" aria-labelledby="tb-aud">
            <header><h2 id="tb-aud" style={{ color: '#22476A' }}><IconeRonde Icon={Scale} ton="bleu" taille={34} />{t('الجلسات · 14 يوماً')}</h2><Link href="/calendrier">{t('الأجندة')}</Link></header>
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

          {complet && <section className="tb-carte" aria-labelledby="tb-actes">
            <header><h2 id="tb-actes"><IconeRonde Icon={FileText} taille={34} />{t('آخر الإجراءات المنشورة على محاكم')}</h2><Link href="/dossiers?tri=recent">{t('كل الملفات')}</Link></header>
            {derniers.length === 0 ? <div className="tb-vide">{t('لا مستجدات بعد. أضيفوا ملفاً لبدء المتابعة.')}</div> : (
              <ul className="tb-liste">
                {derniers.map((d) => {
                  const date = d.dernierEvenement!.datePublicationGreffe ?? d.updatedAt
                  return (
                    <li key={d.id}>
                      <Cal date={date} couleur="#0E5A4E" locale={locale} />
                      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <Link href={`/dossiers/${d.id}`} style={{ fontWeight: 600, fontSize: 13.5, color: '#15201E', textDecoration: 'none' }}><bdi className="num">{d.numeroDossier}</bdi> <span style={{ fontWeight: 400, color: '#5E6B67' }}>· {tribunalAr(d.tribunal)}</span></Link>
                        <span className="tb-acte" {...langueActe()} title={d.dernierEvenement!.texteArabe}>{acteLisible(d.dernierEvenement!.texteArabe, d.dernierEvenement!.typeEvenement)}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <CarteTribunaux />
          {!!user && aDroit(user, 'IA') && <DernierRapport />}

          <section className="tb-carte" aria-labelledby="tb-taches">
            <header><h2 id="tb-taches"><IconeRonde Icon={ListChecks} ton="violet" taille={34} />{t('مهام المكتب')}</h2></header>
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}><NotesDossier /></div>
          </section>

          {complet && aSurveiller.length > 0 && (
            <section className="tb-carte" aria-labelledby="tb-adv" style={{ borderStyle: 'dashed', borderColor: '#B9B4A9' }}>
              <header><h2 id="tb-adv" style={{ color: '#4D5B57' }}><IconeRonde Icon={Eye} ton="ardoise" taille={34} />{t('آجال الخصم تحت المراقبة')}</h2><Link href="/echeances">{t('الكل')}</Link></header>
              <ul className="tb-liste">
                {aSurveiller.slice(0, 5).map((e) => {
                  const adv = adversaire(e.dossier.titreAffaire, e.dossier.roleClient)
                  return (
                    <li key={e.id}>
                      <span className="tb-date"><b className="num">{Math.max(0, joursRestants(e.dateLimite))}</b>{pluriel(Math.max(0, joursRestants(e.dateLimite)), { un: 'يوم', deux: 'يومان', pl: 'أيام', acc: 'يوماً' }, { un: 'jour', pl: 'jours' })}</span>
                      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontWeight: 600, fontSize: 14 }}>{titreCourt(e)}{adv ? ` · ${adv}` : ''}</span>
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

      <button type="button" className="tb-details" aria-expanded={complet} onClick={() => ecrireReglage('malafipro_accueil_complet', !complet)}>
        <span><strong>{complet ? t('عرض مبسّط') : t('كل التفاصيل')}</strong><small>{complet ? t('إخفاء المحاسبة والإحصائيات') : facturation ? t('المحاسبة، الإحصائيات، وآخر الإجراءات') : t('الإحصائيات وآخر الإجراءات')}</small></span>
        <ChevronDown size={22} aria-hidden style={{ transform: complet ? 'rotate(180deg)' : undefined, transition: 'transform .25s' }} />
      </button>
      {complet && facturation && <Comptabilite />}

      {/* Statistiques utiles seulement à partir de 5 dossiers (sinon des 0 % et des graphiques vides) */}
      {complet && (ov?.kpi.dossiersActifs ?? 0) >= 5 && <StatsCabinet tribunauxLabels={tribunauxLabels} />}
      </>}
    </div>
  )
}


type RefFact = { id: string; numeroDossier: string; titreAffaire: string | null }
interface Synthese {
  annee: number; encaisseCentimes: number; chargesCentimes?: number; beneficeCentimes?: number; impayesCentimes: number; factureTtcCentimes: number
  mois: { mois: number; encaisseCentimes: number; chargesCentimes?: number }[]
  impayes?: { id: string; numero: string | null; resteCentimes: number; dateEmission: string | null; client: { nom: string } | null; dossier: { id: string; numeroDossier: string } | null }[]
  aFacturerCentimes?: number; aFacturer?: { dossier: RefFact; client: string | null; clientId: string | null; resteCentimes: number }[]
  parDossier?: { dossier: RefFact; encaisseCentimes: number }[]
}

/** Comptabilité du cabinet sur l'année : encaissé, charges, bénéfice (encaissé − charges), impayés, puis les mois. */
function Comptabilite() {
  const { t, tx, locale } = useLangue()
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
        <div><span><ArrowDownLeft size={15} color="#0E5A4E" aria-hidden />{t('مُحصّل')}</span><strong className="nb" style={{ color: '#0E5A4E' }}>{dh(s.encaisseCentimes)}</strong></div>
        <div><span><ArrowUpRight size={15} color="#9A6B3F" aria-hidden />{t('المصاريف')}</span><strong className="nb" style={{ color: '#8A5A2B' }}>{dh(charges)}</strong>{charges === 0 && <Link href="/facturation?onglet=charges" style={{ fontSize: 12.5, fontWeight: 600, textDecoration: 'none' }}>{t('تسجيل المصاريف')}</Link>}</div>
        <div><span><PiggyBank size={15} color="#0B4A40" aria-hidden />{t('ربح المكتب')}</span><strong className="nb" style={{ color: benefice < 0 ? '#B03A2E' : '#0B4A40' }}>{dh(benefice)}</strong></div>
        <div><span><Hourglass size={15} color="#8A5A00" aria-hidden />{t('غير مؤدى')}</span><strong className="nb" style={{ color: s.impayesCentimes > 0 ? '#8A5A00' : undefined }}>{dh(s.impayesCentimes)}</strong></div>
      </div>
      <div className="tb-barres" role="img" aria-label={t('المحصّل والمصاريف حسب الشهر')}>
        {s.mois.map((m) => (
          <div key={m.mois} className="mp-pousse" style={{ '--i': m.mois } as React.CSSProperties} title={`${moisCourt(m.mois - 1)} : ${dh(m.encaisseCentimes)} / ${dh(m.chargesCentimes ?? 0)}`}>
            <i style={{ height: `${(m.encaisseCentimes / max) * 100}%`, minHeight: m.encaisseCentimes ? 2 : 0, background: '#0E5A4E' }} />
            <i style={{ height: `${((m.chargesCentimes ?? 0) / max) * 100}%`, minHeight: m.chargesCentimes ? 2 : 0, background: '#C9A27A' }} />
          </div>
        ))}
      </div>
      <div className="tb-mois">{s.mois.map((m) => <span key={m.mois}>{moisCourt(m.mois - 1)}</span>)}</div>
      <div className="tb-argent">
        <div>
          <h3><span className="ti"><Receipt size={15} color="#0E5A4E" aria-hidden />{t('للفوترة')}</span> <strong className="nb" style={{ color: '#0E5A4E' }}>{dh(s.aFacturerCentimes ?? 0)}</strong></h3>
          {(s.aFacturer ?? []).length === 0 ? <p>{t('كل الأتعاب المتفق عليها مفوترة.')}</p> : (
            <ul>{s.aFacturer!.slice(0, 4).map((x) => (
              <li key={x.dossier.id}>
                <span className="q"><bdi className="num">{x.dossier.numeroDossier}</bdi>{x.client && <> · <bdi>{x.client}</bdi></>}</span>
                <strong className="nb">{dh(x.resteCentimes)}</strong>
                <Link className="tb-btn" href={`/facturation/nouvelle?${x.clientId ? `client=${x.clientId}&` : ''}dossier=${x.dossier.id}`}>{t('فوترة')}</Link>
              </li>
            ))}</ul>
          )}
        </div>
        <div>
          <h3><span className="ti"><Hourglass size={15} color="#8A5A00" aria-hidden />{t('فواتير غير مؤداة')}</span> <strong className="nb" style={{ color: s.impayesCentimes > 0 ? '#8A5A00' : undefined }}>{dh(s.impayesCentimes)}</strong></h3>
          {(s.impayes ?? []).length === 0 ? <p>{t('لا فاتورة تنتظر الأداء.')}</p> : (
            <ul>{s.impayes!.slice(0, 4).map((f) => (
              <li key={f.id}>
                <span className="q">{f.numero && <bdi className="num">{f.numero}</bdi>}{f.client && <> · <bdi>{f.client.nom}</bdi></>}{f.dateEmission && <> · {tx('منذ {n} يوماً', { n: <span className="num">{Math.max(0, -joursRestants(f.dateEmission))}</span> })}</>}</span>
                <strong className="nb">{dh(f.resteCentimes)}</strong>
                <Link className="tb-btn" href={`/facturation/${f.id}`}>{t('فتح')}</Link>
              </li>
            ))}</ul>
          )}
        </div>
        <div>
          <h3><span className="ti"><TrendingUp size={15} color="#22476A" aria-hidden />{t('ما يدرّه كل ملف')}</span> <small>{t('المحصّل هذه السنة')}</small></h3>
          {(s.parDossier ?? []).length === 0 ? <p>{t('لا أداء مرتبط بملف بعد.')}</p> : (
            <ul>{s.parDossier!.map((x) => (
              <li key={x.dossier.id}>
                <Link className="q" href={`/dossiers/${x.dossier.id}`}><bdi className="num">{x.dossier.numeroDossier}</bdi>{x.dossier.titreAffaire && <> · <bdi lang="ar">{partiesLisibles(x.dossier.titreAffaire)}</bdi></>}</Link>
                <strong className="nb" style={{ color: '#22476A' }}>{dh(x.encaisseCentimes)}</strong>
                <i className="bar" style={{ width: `${Math.round((x.encaisseCentimes / Math.max(1, s.parDossier![0].encaisseCentimes)) * 100)}%` }} aria-hidden />
              </li>
            ))}</ul>
          )}
        </div>
      </div>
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
