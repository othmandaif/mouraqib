'use client'
// Tableau de bord, partie « journée » (déc. 2026) : ce que l'avocat doit FAIRE, en phrases, pas en compteurs.
// - AujourdHui : une ligne par action (délai, audience proche, notification à saisir, qualité manquante),
//   avec le délai expliqué (jours ouvrables, dernier jour un week-end) et la ligne de risque (« sinon : forclusion le … »).
// - CetteNuit : les actes trouvés sur mahakim depuis 24 h, chacun avec sa conséquence.
// - PhraseFinale (en tête, avant les chiffres) : « Vous êtes à jour. Rien ne court contre vous cette semaine. » (ou ce qui court encore).
// Le message au client part par WhatsApp (wa.me), texte prérempli : rien n'est envoyé sans l'avocat.
import { estChome, jourDepot } from '@/lib/feries'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, FileText, Scale, Gavel, UserRound, MessageCircle, CalendarClock, ChevronDown, ShieldCheck, AlertTriangle, Sparkles, type LucideIcon } from 'lucide-react'
import {
  EcheanceItem, joursRestants, fmtDate, fmtJM, jourSemaine, heure, titreDelai, lienRediger, adversaire, lireTitre, JOUR_MS, type RoleClient,
} from '@/components/legal/DeadlineCard'
import { useLangue, langueCourante } from '@/lib/langue'
import { IllusCalendrier } from '@/components/ui/Visuels'
import { feter } from '@/components/aide/confettis'
import { acteLisible, langueActe, partiesLisibles } from '@/lib/mahakimFr'

export type RefDossier = { id: string; numeroDossier: string; tribunal: string; titreAffaire: string | null; roleClient?: RoleClient }
export type Audience = { id: string; date: string; numeroDossier: string; tribunal: string; titreAffaire: string | null; dossierId: string; client?: { nom: string; telephone: string | null } | null }
export type ActeNuit = {
  id: string; typeEvenement: string | null; dateAudience: string | null; datePublicationGreffe: string; texteArabe: string
  dossier: RefDossier & { client?: { nom: string; telephone: string | null } | null }
}

export const CSS_JOURNEE = `
.jr-l{list-style:none;margin:0;padding:0}
.jr-l>li{display:flex;gap:14px;align-items:flex-start;padding:14px 18px;border-bottom:1px solid #F1EFEA}
.jr-l>li:last-child{border-bottom:0}
.jr-ic{flex:none;width:36px;height:36px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center}
.jr-c{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.jr-phr{font-size:15px;font-weight:600;line-height:1.5;color:#15201E}
.jr-ex{font-size:13px;color:#3B4A47;line-height:1.55}
.jr-ref bdi.num{color:#0E5A4E;font-weight:600}
.jr-ref{font-size:12.5px;color:#5E6B67;line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jr-risque{font-size:13px;font-weight:600;color:#9B2C20;line-height:1.5;display:flex;gap:6px;align-items:flex-start}
.jr-risque svg{flex:none;margin-top:3px}
.jr-acte{font-size:13px;color:#3B4A47;line-height:1.6;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;background:#FBFAF7;border-radius:8px;padding:6px 10px;margin-top:2px}
.jr-cons{font-size:13px;color:#0B4A40;font-weight:600;line-height:1.55}
.jr-ac{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.jr-l.court>li:nth-child(n+4){display:none}
.jr-l.court>li:nth-child(3){border-bottom:0}
.jr-tout{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:50px;border:0;border-top:1px solid #EEEAE1;background:#FBFAF7;color:#0B4A40;font-family:inherit;font-size:15px;font-weight:600;cursor:pointer}
.jr-tout:hover{background:#F1F8F5}
.jr-avance{display:flex;align-items:center;gap:14px;padding:12px 18px;background:#F1F8F5;border-bottom:1px solid #EEEAE1;font-size:14px;color:#0B4A40}
.jr-avance i{flex:1;height:8px;border-radius:99px;background:#CDE5DD;overflow:hidden}
.jr-avance b{display:block;height:100%;border-radius:99px;background:#0E5A4E;transition:width .8s cubic-bezier(.2,.8,.2,1)}
.jr-bravo{display:flex;align-items:center;gap:18px;padding:20px 22px;font-size:15px;line-height:1.7;color:#3B4A47}
.jr-bravo svg{flex:none}
.jr-bravo strong{display:block;font-size:19px;font-weight:600;color:#0B4A40}
.jr-plus{padding:10px 18px;border-top:1px solid #EEEAE1;font-size:13.5px}
.jr-plus a{font-weight:600;text-decoration:none;color:#0E5A4E}
.jr-fin{display:flex;gap:14px;align-items:center;border-radius:16px;padding:18px 20px;font-size:17px;font-weight:600;line-height:1.5}
.jr-fin small{display:block;font-size:13.5px;font-weight:400;margin-top:2px}
@media (max-width: 640px){.jr-l>li{padding:12px 14px;gap:10px}.jr-ic{width:32px;height:32px}.jr-fin{font-size:15.5px;padding:16px}}
`

/* ─── Calcul du délai expliqué ─── */

/** Jours ouvrables (lundi–vendredi) de demain jusqu'à `jusqua` inclus, hors jours fériés, comme les jours restants. */
export function joursOuvres(jusqua: Date): number {
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1)
  const fin = new Date(jusqua); fin.setHours(0, 0, 0, 0)
  let n = 0
  for (; d <= fin; d.setDate(d.getDate() + 1)) if (!estChome(d)) n++
  return n
}
const lendemain = (d: string | Date) => new Date(new Date(d).getTime() + JOUR_MS)

/** « 6 jours » / « 6 أيام » (et « يومان », « يوم واحد » sans chiffre en arabe). */
function NbJours({ n, ouvres }: { n: number; ouvres?: boolean }) {
  const { langue } = useLangue()
  if (langue === 'fr') return <><span className="num">{n}</span>{' '}{n <= 1 ? (ouvres ? 'jour ouvrable' : 'jour') : (ouvres ? 'jours ouvrables' : 'jours')}</>
  const s = ouvres ? ' عمل' : ''
  if (n === 1) return <>{`يوم${s} واحد`}</>
  if (n === 2) return <>{`يوما${ouvres ? ' عمل' : 'ن'}`}</>
  const r = n % 100
  return <><span className="num">{n}</span>{' '}{(r >= 3 && r <= 10 ? 'أيام' : 'يوماً') + s}</>
}

/** Jour + date : « الخميس 24/12 » */
function JourDate({ d }: { d: string | Date }) {
  const { langue } = useLangue()
  const j = jourSemaine(d)
  return <>{langue === 'fr' ? j.toLowerCase() : j}{' '}<span className="num">{fmtJM(d)}</span></>
}

/* ─── Message au client (WhatsApp, prérempli) ─── */

/** Lien wa.me : vers le numéro du client s'il est connu (06… → 2126…), sinon WhatsApp propose de choisir le contact. */
export function lienWhatsApp(texte: string, tel?: string | null) {
  let n = (tel ?? '').replace(/\D/g, '')
  if (n.startsWith('00')) n = n.slice(2)
  if (/^0[5-7]\d{8}$/.test(n)) n = `212${n.slice(1)}`
  return `https://wa.me/${n.length >= 11 ? n : ''}?text=${encodeURIComponent(texte)}`
}

/** « السلام عليكم{nom}… » : « ، » ou « , » selon la langue, avec ou sans le nom du client. */
const salut = (nom?: string | null) => { const v = langueCourante() === 'fr' ? ', ' : '، '; return nom ? ` ${nom}${v}` : v }

function BoutonClient({ texte, tel }: { texte: string; tel?: string | null }) {
  const { t } = useLangue()
  return (
    <a className="tb-btn" href={lienWhatsApp(texte, tel)} target="_blank" rel="noopener noreferrer" title={t('رسالة جاهزة على واتساب، تراجعونها قبل الإرسال')}>
      <MessageCircle size={14} aria-hidden />{t('إخبار الموكل')}
    </a>
  )
}

const Icone = ({ Icon, bg, fg }: { Icon: LucideIcon; bg: string; fg: string }) => <span className="jr-ic" style={{ background: bg, color: fg }} aria-hidden><Icon size={18} /></span>

/** Repère du dossier sous la phrase : numéro · tribunal · parties (arabe isolé). */
function Ref({ d, tribunalAr }: { d: { numeroDossier: string; tribunal: string; titreAffaire?: string | null }; tribunalAr: (c: string) => string }) {
  return (
    <span className="jr-ref"><bdi className="num">{d.numeroDossier}</bdi>{' · '}{tribunalAr(d.tribunal)}{d.titreAffaire && <>{' · '}<bdi lang="ar">{partiesLisibles(d.titreAffaire)}</bdi></>}</span>
  )
}

/** « dans l'affaire c/ X » : l'adversaire si la qualité du client est connue, sinon les parties, sinon le numéro. */
function useAffaire() {
  const { t, tx } = useLangue()
  return (d: { numeroDossier: string; titreAffaire?: string | null; roleClient?: RoleClient }): ReactNode => {
    const adv = adversaire(d.titreAffaire, d.roleClient)
    if (adv) return tx('في الملف ضد {x}', { x: <bdi lang="ar">{adv}</bdi> })
    const p = lireTitre(d.titreAffaire)
    if (p.demandeur && p.defendeur) return tx('في ملف {x}', { x: <bdi lang="ar">{partiesLisibles(`${p.demandeur} ضد ${p.defendeur}`)}</bdi> })
    return tx('في الملف {x}', { x: <bdi className="num">{d.numeroDossier}</bdi> })
  }
}

/* ─── Phrases par type de délai ─── */

const RECOURS = new Set(['APPEL', 'OPPOSITION', 'CASSATION', 'TIERCE_OPPOSITION', 'REQUETE_CIVILE'])
const ACTE: Record<string, string> = {
  APPEL: 'أودعوا مقال الاستئناف', OPPOSITION: 'أودعوا مقال التعرض', CASSATION: 'أودعوا مقال النقض',
  TIERCE_OPPOSITION: 'أودعوا تعرض الغير الخارج عن الخصومة', REQUETE_CIVILE: 'أودعوا طلب إعادة النظر',
  EXECUTION_JUGEMENT: 'اطلبوا تنفيذ الحكم', NOTIFICATION_JUGEMENT: 'بلّغوا الحكم',
}
const ACTE_CLIENT: Record<string, string> = {
  APPEL: 'مقال الاستئناف', OPPOSITION: 'مقال التعرض', CASSATION: 'مقال النقض', TIERCE_OPPOSITION: 'تعرض الغير الخارج عن الخصومة',
  REQUETE_CIVILE: 'طلب إعادة النظر', EXECUTION_JUGEMENT: 'طلب التنفيذ', NOTIFICATION_JUGEMENT: 'تبليغ الحكم',
}

interface PropsJour {
  aAgir: EcheanceItem[]
  audiences: Audience[]
  notifs: { evenementId: string; date: string; dossier: RefDossier }[]
  qualites: RefDossier[]
  tribunalAr: (c: string) => string
  complete: (e: EcheanceItem) => void
  peutRediger: boolean
  /** Délais marqués faits aujourd'hui */
  faits: number
}
const VISIBLES = 3

/** « Aujourd'hui » : une phrase = une action, un clic. */
export function AujourdHui({ aAgir, audiences, notifs, qualites, tribunalAr, complete, peutRediger, faits }: PropsJour) {
  const { t, tx } = useLangue()
  const affaire = useAffaire()
  const delais = aAgir.filter((e) => joursRestants(e.dateLimite) <= 14)
  const prochesAud = audiences.filter((a) => joursRestants(a.date) <= 1)
  const lignes = delais.length + prochesAud.length + notifs.length + qualites.length
  const plusTard = aAgir.length - delais.length
  // Trois lignes d'abord (les plus urgentes) : une longue liste décourage ; le reste s'ouvre d'un clic
  const [tout, setTout] = useState(false)
  const reste = lignes - VISIBLES
  // Dernière action de la liste terminée sous les yeux de l'avocat : petite fête
  const avant = useRef(lignes)
  useEffect(() => { if (avant.current > 0 && lignes === 0 && faits > 0) feter(); avant.current = lignes }, [lignes, faits])

  return (
    <section className="tb-carte" aria-labelledby="jr-auj">
      <header><h2 id="jr-auj" style={{ color: '#7A4E06' }}><Icone Icon={CalendarClock} bg="#FDF1DC" fg="#7A4E06" />{t('ما عليكم فعله')}</h2><Link href="/echeances">{t('كل الآجال')}</Link></header>
      {faits > 0 && lignes > 0 && (
        <div className="jr-avance">
          <span>{tx('أنجزتم اليوم {n} من {total}', { n: <strong className="num">{faits}</strong>, total: <span className="num">{faits + lignes}</span> })}</span>
          <i aria-hidden><b style={{ width: `${(faits / (faits + lignes)) * 100}%` }} /></i>
        </div>
      )}
      {lignes === 0 ? (
        <div className="jr-bravo">
          <IllusCalendrier taille={92} />
          <span><strong>{faits > 0 ? t('أحسنتم، أنهيتم كل شيء!') : t('يومكم هادئ')}</strong>{t('لا شيء مستعجل: لا أجل عليكم خلال 14 يوماً، ولا تبليغ ينتظر التسجيل.')}</span>
        </div>
      ) : (
        <ul className={`jr-l${tout ? '' : ' court'}`}>
          {delais.map((e) => {
            const j = joursRestants(e.dateLimite)
            const depot = jourDepot(e.dateLimite)
            const weekend = depot.getDate() !== new Date(e.dateLimite).getDate()
            const ouvres = joursOuvres(depot)
            const verbe = ACTE[e.typeDelai]
            const rouge = j <= 2
            const texteClient = t('السلام عليكم، نخبركم أننا نُعدّ {acte} في ملفكم رقم {num}، وسنودعه قبل {date}. لا شيء مطلوب منكم حالياً.', {
              acte: t(ACTE_CLIENT[e.typeDelai] ?? 'الإجراء اللازم'), num: e.dossier.numeroDossier, date: fmtDate(depot),
            })
            return (
              <li key={e.id}>
                <Icone Icon={Gavel} bg={rouge ? '#FBE3DF' : '#FDF1DC'} fg={rouge ? '#9B2C20' : '#7A4E06'} />
                <span className="jr-c">
                  <span className="jr-phr">
                    {verbe ? t(verbe) : titreDelai(e)}{' '}{affaire(e.dossier)}{t('،')}{' '}
                    {j === 0 ? t('اليوم قبل إغلاق الكتابة') : tx('في أجل أقصاه {d}', { d: <JourDate d={depot} /> })}
                  </span>
                  <span className="jr-ex">
                    {j === 0 ? t('آخر يوم هو اليوم.') : ouvres === j ? tx('يبقى {n}.', { n: <NbJours n={j} /> }) : ouvres === 0 ? tx('يبقى {n}، كلها أيام عطلة: أودعوا اليوم.', { n: <NbJours n={j} /> }) : tx('يبقى {n}، منها {o}.', { n: <NbJours n={j} />, o: <NbJours n={ouvres} ouvres /> })}
                    {weekend && <>{' '}{tx('آخر يوم {d} عطلة: أودعوا يوم {v}.', { d: <JourDate d={e.dateLimite} />, v: <JourDate d={depot} /> })}</>}
                  </span>
                  <span className="jr-risque"><AlertTriangle size={14} aria-hidden /><span>{RECOURS.has(e.typeDelai)
                    ? tx('إن لم تفعلوا شيئاً: يسقط حق الطعن يوم {d}.', { d: <span className="num">{fmtDate(lendemain(e.dateLimite))}</span> })
                    : tx('إن لم تفعلوا شيئاً: ينقضي الأجل يوم {d}.', { d: <span className="num">{fmtDate(lendemain(e.dateLimite))}</span> })}</span></span>
                  <Ref d={e.dossier} tribunalAr={tribunalAr} />
                  <span className="jr-ac">
                    {peutRediger && <Link href={lienRediger(e)} className="tb-btn p mp-action"><FileText size={14} aria-hidden />{t('تحرير الوثيقة')}</Link>}
                    <button type="button" className="tb-btn" onClick={() => complete(e)}><Check size={14} aria-hidden />{t('أُنجز')}</button>
                    <BoutonClient texte={texteClient} />
                  </span>
                </span>
              </li>
            )
          })}
          {prochesAud.map((a) => {
            const j = joursRestants(a.date)
            const h = heure(a.date)
            const nom = salut(a.client?.nom)
            const texteClient = t('السلام عليكم{nom}نخبركم أن جلسة ملفكم رقم {num} محددة يوم {date}{h}. لا شيء مطلوب منكم، وسنوافيكم بما يستجد.', {
              nom, num: a.numeroDossier, date: `${jourSemaine(a.date)} ${fmtDate(a.date)}`, h: h ? t(' على الساعة {h}', { h }) : '',
            })
            return (
              <li key={a.id}>
                <Icone Icon={Scale} bg="#EAF0F5" fg="#22476A" />
                <span className="jr-c">
                  <span className="jr-phr">{j === 0 ? t('حضّروا جلسة اليوم') : t('حضّروا جلسة الغد')}{h && <>{' '}{tx('على الساعة {h}', { h: <span className="num">{h}</span> })}</>}{' '}{affaire({ numeroDossier: a.numeroDossier, titreAffaire: a.titreAffaire })}</span>
                  <Ref d={a} tribunalAr={tribunalAr} />
                  <span className="jr-ac">
                    <Link href={`/dossiers/${a.dossierId}`} className="tb-btn p mp-action">{t('فتح الملف')}</Link>
                    <BoutonClient texte={texteClient} tel={a.client?.telephone} />
                  </span>
                </span>
              </li>
            )
          })}
          {notifs.map((x) => (
            <li key={x.evenementId}>
              <Icone Icon={FileText} bg="#FDF1DC" fg="#7A4E06" />
              <span className="jr-c">
                <span className="jr-phr">{tx('سجّلوا تاريخ تبليغ الحكم الصادر يوم {d}', { d: <span className="num">{fmtDate(x.date)}</span> })}{' '}{affaire(x.dossier)}</span>
                <span className="jr-ex">{t('بدون هذا التاريخ لا نحسب أي أجل طعن، وقد يكون الأجل جارياً.')}</span>
                <Ref d={x.dossier} tribunalAr={tribunalAr} />
                <span className="jr-ac"><Link href={`/dossiers/${x.dossier.id}#jug-${x.evenementId}`} className="tb-btn p mp-action">{t('تسجيل التبليغ')}</Link></span>
              </span>
            </li>
          ))}
          {qualites.map((d) => (
            <li key={`q${d.id}`}>
              <Icone Icon={UserRound} bg="#EAF0F5" fg="#22476A" />
              <span className="jr-c">
                <span className="jr-phr">{t('حدّدوا هل موكلكم مدعٍ أو مدعى عليه')}{' '}{affaire(d)}</span>
                <span className="jr-ex">{t('بدونها لا نفرّق آجالكم عن آجال الخصم.')}</span>
                <Ref d={d} tribunalAr={tribunalAr} />
                <span className="jr-ac"><Link href={`/dossiers/${d.id}`} className="tb-btn">{t('تحديد')}</Link></span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {reste > 0 && <button type="button" className="jr-tout" aria-expanded={tout} onClick={() => setTout(!tout)}>{tout ? t('إظهار الأهم فقط') : tx('إظهار الباقي ({n})', { n: <span className="num">{reste}</span> })}<ChevronDown size={18} aria-hidden style={{ transform: tout ? 'rotate(180deg)' : undefined }} /></button>}
      {plusTard > 0 && <div className="jr-plus"><Link href="/echeances">{tx('و{n} بعد 14 يوماً', { n: <NbJoursAjal n={plusTard} /> })}</Link></div>}
    </section>
  )
}

/** « 3 آجال » / « 3 délais » */
function NbJoursAjal({ n }: { n: number }) {
  const { langue } = useLangue()
  if (langue === 'fr') return <><span className="num">{n}</span>{n === 1 ? ' délai' : ' délais'}</>
  if (n === 1) return <>{'أجل واحد'}</>
  if (n === 2) return <>{'أجلان'}</>
  return <><span className="num">{n}</span>{' '}{n % 100 >= 3 && n % 100 <= 10 ? 'آجال' : 'أجلاً'}</>
}

/* ─── Cette nuit ─── */

const AUDIENCE = new Set(['RENVOI_SIMPLE', 'RENVOI_EXPERT', 'RENVOI_NOTIFICATION', 'INSCRIPTION_ROLE', 'MISE_EN_ETAT'])
function lectureActe(type: string | null): { titre: string; Icon: LucideIcon; bg: string; fg: string } {
  switch (type) {
    case 'JUGEMENT_RENDU': case 'ORDONNANCE_RENDUE': return { titre: 'صدر حكم', Icon: Gavel, bg: '#FBE3DF', fg: '#9B2C20' }
    case 'MISE_EN_DELIBERE': return { titre: 'حُجز الملف للمداولة', Icon: Gavel, bg: '#FDF1DC', fg: '#7A4E06' }
    case 'NOTIFICATION_PARTIE': case 'SIGNIFICATION': return { titre: 'سُجّل تبليغ', Icon: FileText, bg: '#FDF1DC', fg: '#7A4E06' }
    case 'EXPERTISE_ORDONNEE': return { titre: 'أُمر بخبرة', Icon: Sparkles, bg: '#EAF0F5', fg: '#22476A' }
    case 'EXPERTISE_DEPOSEE': return { titre: 'أُودع تقرير الخبرة', Icon: Sparkles, bg: '#EAF0F5', fg: '#22476A' }
    case 'APPEL_INTERJET': case 'POURVOI_CASSATION': return { titre: 'سُجّل طعن', Icon: Scale, bg: '#FBE3DF', fg: '#9B2C20' }
    case 'RADIATION': case 'PEREMPTION': case 'DESISTEMENT': return { titre: 'شُطب الملف أو انتهى', Icon: AlertTriangle, bg: '#FBE3DF', fg: '#9B2C20' }
    default: return type && AUDIENCE.has(type) ? { titre: 'حُدّدت جلسة', Icon: Scale, bg: '#EAF0F5', fg: '#22476A' } : { titre: 'إجراء جديد', Icon: FileText, bg: '#E3F0EC', fg: '#0B4A40' }
  }
}

export function CetteNuit({ actes, tribunalAr }: { actes: ActeNuit[]; tribunalAr: (c: string) => string }) {
  const { t, tx } = useLangue()
  const affaire = useAffaire()
  if (!actes.length) return null
  const consequence = (a: ActeNuit): ReactNode => {
    const aud = a.dateAudience && joursRestants(a.dateAudience) >= 0 ? <JourDate d={a.dateAudience} /> : null
    switch (a.typeEvenement) {
      case 'JUGEMENT_RENDU': case 'ORDONNANCE_RENDUE': return t('أجل الطعن يبدأ من تاريخ التبليغ: سجّلوه فور التوصل به، وسنحسب الأجل.')
      case 'MISE_EN_DELIBERE': return aud ? tx('قد يصدر الحكم يوم {d}.', { d: aud }) : t('قد يصدر الحكم قريباً: سننبهكم فور نشره.')
      case 'NOTIFICATION_PARTIE': case 'SIGNIFICATION': return t('آجال الطعن تجري الآن: راجعوها في صفحة الآجال.')
      case 'EXPERTISE_ORDONNEE': return t('تابعوا استدعاء الخبير وأداء أتعابه في الأجل.')
      case 'EXPERTISE_DEPOSEE': return t('حضّروا مذكرة تعقيبية على تقرير الخبرة.')
      case 'APPEL_INTERJET': case 'POURVOI_CASSATION': return t('ينتقل الملف إلى المحكمة الأعلى درجة: أضيفوا رقمه الجديد عند صدوره.')
      case 'RADIATION': case 'PEREMPTION': case 'DESISTEMENT': return t('تحققوا هل يجب إعادة إدراج الملف.')
      default: return aud ? tx('جلسة يوم {d}: أُضيفت إلى أجندتكم.', { d: aud }) : t('لا إجراء مطلوب منكم الآن.')
    }
  }
  const messageClient = (a: ActeNuit) => {
    const nom = salut(a.dossier.client?.nom)
    const num = a.dossier.numeroDossier
    if (a.typeEvenement === 'JUGEMENT_RENDU' || a.typeEvenement === 'ORDONNANCE_RENDUE')
      return t('السلام عليكم{nom}صدر حكم في ملفكم رقم {num}. سنطّلع على منطوقه ونتصل بكم لشرح الخطوات القادمة.', { nom, num })
    if (a.dateAudience && joursRestants(a.dateAudience) >= 0)
      return t('السلام عليكم{nom}نخبركم أن الجلسة المقبلة في ملفكم رقم {num} محددة يوم {date}. لا شيء مطلوب منكم، وسنوافيكم بما يستجد.', { nom, num, date: `${jourSemaine(a.dateAudience)} ${fmtDate(a.dateAudience)}` })
    return t('السلام عليكم{nom}جديد في ملفكم رقم {num}: نتابعه ونوافيكم بما يلزم. لا شيء مطلوب منكم حالياً.', { nom, num })
  }
  return (
    <section className="tb-carte" aria-labelledby="jr-nuit">
      <header><h2 id="jr-nuit"><Icone Icon={Sparkles} bg="#E3F0EC" fg="#0B4A40" />{t('جديد ملفاتكم منذ البارحة')}</h2><Link href="/alertes">{t('كل التنبيهات')}</Link></header>
      <ul className="jr-l">
        {actes.map((a) => {
          const l = lectureActe(a.typeEvenement)
          return (
            <li key={a.id}>
              <Icone Icon={l.Icon} bg={l.bg} fg={l.fg} />
              <span className="jr-c">
                <span className="jr-phr">{t(l.titre)}{' '}{affaire(a.dossier)}</span>
                <span className="jr-acte" {...langueActe()} title={a.texteArabe}>{acteLisible(a.texteArabe, a.typeEvenement)}</span>
                <span className="jr-cons">{consequence(a)}</span>
                <Ref d={a.dossier} tribunalAr={tribunalAr} />
                <span className="jr-ac">
                  <Link href={`/dossiers/${a.dossier.id}`} className="tb-btn">{t('فتح الملف')}</Link>
                  <BoutonClient texte={messageClient(a)} tel={a.dossier.client?.telephone} />
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ─── La phrase du bas ─── */

export function PhraseFinale({ aAgir, notifs, pret }: { aAgir: EcheanceItem[]; notifs: number; pret: boolean }) {
  const { t, tx } = useLangue()
  if (!pret) return null
  const semaine = aAgir.filter((e) => joursRestants(e.dateLimite) <= 7)
  if (semaine.length === 0 && notifs === 0) {
    return (
      <div className="jr-fin" style={{ background: '#E3F0EC', color: '#0B4A40' }} role="status">
        <ShieldCheck size={30} aria-hidden style={{ flex: 'none' }} />
        <span>{t('أنتم في الموعد. لا شيء يجري ضدكم هذا الأسبوع.')}<small>{t('لا أجل عليكم خلال 7 أيام، وكل الأحكام مسجلة التبليغ.')}</small></span>
      </div>
    )
  }
  const prochain = semaine[0]
  return (
    <div className="jr-fin" style={{ background: '#FDF1DC', color: '#6B4405' }} role="status">
      <AlertTriangle size={28} aria-hidden style={{ flex: 'none' }} />
      <span>
        {semaine.length > 0
          ? tx('هذا الأسبوع يجري ضدكم {n}: الأقرب {d}.', { n: <NbJoursAjal n={semaine.length} />, d: <JourDate d={jourDepot(prochain.dateLimite)} /> })
          : t('لا أجل عليكم هذا الأسبوع، لكن أحكاماً تنتظر تاريخ تبليغها.')}
        {semaine.length > 0 && notifs > 0 && <small>{t('وأحكام تنتظر تاريخ تبليغها: قد تكون آجالها جارية.')}</small>}
      </span>
    </div>
  )
}
