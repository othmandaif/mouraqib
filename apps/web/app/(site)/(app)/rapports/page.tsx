'use client'
// Rapports de l'assistant : fin de journée, de semaine ou de mois, ou à la demande. Les chiffres viennent des dossiers ; l'IA écrit le résumé.
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { CalendarClock, CalendarDays, FileText, FolderOpen, Gavel, ListChecks, RefreshCw, Scale, Settings2, Sparkles, Trash2, TrendingUp, Wallet, type LucideIcon } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useTribunaux } from '@/hooks/useTribunaux'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { confirmer } from '@/components/ui/confirmer'
import { Attente, ErreurChargement, SqueletteListe, useEnvoi } from '@/components/ui/Chargement'
import { EtatVide, TitreCarte, TitrePage, type Ton } from '@/components/ui/Visuels'
import { BTN, fmtDate, fmtJM, heure, jourSemaine } from '@/components/legal/DeadlineCard'
import { Ecouter } from '@/components/assistant/Ecouter'
import { CARTE, dh } from '@/lib/facturation'
import { acteLisible, langueActe, partiesLisibles } from '@/lib/mahakimFr'
import { nomFrancais } from '@/lib/juridictions/noms'
import { langueCourante, t as tr, type Langue } from '@/lib/langue'

interface Resume { id: string; periode: 'JOUR' | 'SEMAINE' | 'MOIS'; debut: string; fin: string; luAt: string | null; createdAt: string }
interface Ligne { dossierId: string; numero: string; titre: string | null; tribunal: string; date: string; detail: string | null }
interface Rapport extends Resume {
  langue: Langue
  contenu: {
    resume: string; priorites: string[]; parIA: boolean
    chiffres: { actifs: number; nouveaux: number; actes: number; jugements: number; renvois: number; audiencesAVenir: number; delaisAVenir: number; dormants: number }
    jugements: Ligne[]; audiences: Ligne[]; delais: Ligne[]; renvois: Ligne[]
    bilan?: { audiences: number; audiencesTrouvees: number; delaisFaits: number; delaisExpires: number }
    finances: { encaisse: number; facture: number; impaye: number; enRetard: number } | null
  }
}
const nomPeriode = (p: Resume['periode']) => (p === 'JOUR' ? tr('تقرير اليوم') : p === 'MOIS' ? tr('حصيلة الشهر') : tr('تقرير الأسبوع'))

const CSS = `
.rp{display:grid;grid-template-columns:260px minmax(0,1fr);gap:20px;align-items:start}
.rp-l{list-style:none;margin:0;padding:8px;display:flex;flex-direction:column;gap:4px;max-height:70vh;overflow-y:auto}
.rp-l button{width:100%;text-align:start;font-family:inherit;font-size:14.5px;color:#15201E;background:transparent;border:1px solid transparent;border-radius:12px;padding:10px 12px;min-height:44px;cursor:pointer;display:flex;align-items:center;gap:10px}
.rp-l button:hover{background:#FAF8F3}
.rp-l button[aria-current=true]{background:#F6F2FB;border-color:#C9BBE3}
.rp-l small{display:block;font-size:12.5px;color:#5E6B67}
.rp-nb{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));border:1px solid #E4E0D6;border-radius:16px;background:#FFFFFF;overflow:hidden}
.rp-nb>div{padding:14px 16px;border-inline-start:1px solid #EEEAE1;display:flex;flex-direction:column;gap:2px}
.rp-nb>div:first-child{border-inline-start:0}
.rp-nb b{font-size:24px;font-weight:600;align-self:flex-start;color:#0B4A40}
.rp-nb span.l{font-size:13px;color:#3B4A47}
.rp-d{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.rp-d ul{list-style:none;margin:0;padding:0}
.rp-d li a{display:flex;gap:12px;padding:10px 0;border-top:1px solid #F1EFEA;color:#15201E;text-decoration:none;font-size:14px;line-height:1.5;min-height:44px}
.rp-d li a:hover strong{color:#0E5A4E}
.rp-d li .d{flex:none;width:74px;color:#5E6B67;font-size:13px}
.rp-d li small{display:block;color:#5E6B67;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:980px){.rp{grid-template-columns:minmax(0,1fr)}.rp-l{flex-direction:row;max-height:none;overflow-x:auto}.rp-l li{flex:none}.rp-d{grid-template-columns:minmax(0,1fr)}.rp-nb{grid-template-columns:repeat(2,minmax(0,1fr))}.rp-nb>div{border-inline-start:0;border-top:1px solid #EEEAE1}}
`

export default function RapportsPage() {
  return <Suspense fallback={<SqueletteListe n={5} />}><Rapports /></Suspense>
}

function Rapports() {
  const params = useSearchParams()
  const router = useRouter()
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  const { data: liste, error, refetch } = useApi<Resume[]>('/rapports')
  const id = params.get('id') ?? liste?.[0]?.id ?? null
  const { data: r, error: erreurR, refetch: relire } = useApi<Rapport>(id ? `/rapports/${id}` : null)
  const [frais, setFrais] = useState<string | null>(null)
  useEffect(() => { if (r && !r.luAt) void refetch() }, [r, refetch])

  const creer = (periode: Resume['periode']) => lancer(periode, async () => {
    try {
      const n = await apiFetch<{ id: string }>('/rapports', { method: 'POST', body: JSON.stringify({ periode }) })
      setFrais(n.id); await refetch(); router.push(`/rapports?id=${n.id}`, { scroll: false })
    } catch (e) { toast(erreurAr((e as Error).message), 'error') }
  })
  const supprimer = async (x: Rapport) => {
    if (!(await confirmer({ message: tr('حذف هذا التقرير؟'), action: tr('حذف'), danger: true }))) return
    lancer('suppr', async () => { try { await apiFetch(`/rapports/${x.id}`, { method: 'DELETE' }); router.replace('/rapports'); await refetch() } catch (e) { toast(erreurAr((e as Error).message), 'error') } })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{CSS}</style>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14 }}>
        <div>
          <TitrePage Icon={Sparkles} ton="violet">{tr('تقارير المساعد')}</TitrePage>
          <p style={{ margin: '6px 0 0', fontSize: 15, color: '#3B4A47' }}>{tr('خلاصة ملفاتكم في نهاية اليوم أو الأسبوع أو الشهر: ما تغيّر، وما يجب فعله أولاً.')}</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="mp-action" disabled={occupe} aria-busy={cle === 'JOUR'} onClick={() => creer('JOUR')} style={{ ...BTN, gap: 8, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><Attente actif={cle === 'JOUR'} texte={tr('جارٍ التحرير…')}><RefreshCw size={16} aria-hidden />{tr('تقرير اليوم')}</Attente></button>
          <button type="button" disabled={occupe} aria-busy={cle === 'SEMAINE'} onClick={() => creer('SEMAINE')} style={{ ...BTN, gap: 8 }}><Attente actif={cle === 'SEMAINE'} texte={tr('جارٍ التحرير…')}><CalendarDays size={16} aria-hidden />{tr('تقرير الأسبوع')}</Attente></button>
          <button type="button" disabled={occupe} aria-busy={cle === 'MOIS'} onClick={() => creer('MOIS')} style={{ ...BTN, gap: 8 }}><Attente actif={cle === 'MOIS'} texte={tr('جارٍ التحرير…')}><TrendingUp size={16} aria-hidden />{tr('حصيلة الشهر')}</Attente></button>
          <Link href="/parametres?section=notif" style={{ ...BTN, gap: 8 }}><Settings2 size={16} aria-hidden />{tr('الوتيرة')}</Link>
        </div>
      </header>
      {error && !liste ? <ErreurChargement quoi={tr('التقارير')} onReessayer={refetch} /> : !liste ? <SqueletteListe n={5} />
        : !liste.length ? <section style={CARTE}><EtatVide Icon={FileText} texte={tr('لا تقرير بعد. يصلكم الأول تلقائياً حسب الوتيرة المختارة، أو أنشئوه الآن.')} /></section> : (
          <div className="rp">
            <nav aria-label={tr('التقارير السابقة')} style={{ ...CARTE, padding: 0, gap: 0 }}>
              <ul className="rp-l">{liste.map((x) => (
                <li key={x.id}><button type="button" aria-current={x.id === id} onClick={() => router.push(`/rapports?id=${x.id}`, { scroll: false })}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', flex: 'none', background: x.luAt || x.id === id ? '#E4E0D6' : '#5B3F8C' }} aria-hidden /><span><strong style={{ fontWeight: 600 }}>{nomPeriode(x.periode)}</strong><small>{jourSemaine(x.fin)} <span className="num">{fmtDate(x.fin)}</span></small></span>
                </button></li>
              ))}</ul>
            </nav>
            {erreurR && !r ? <ErreurChargement quoi={tr('التقرير')} onReessayer={relire} /> : !r ? <SqueletteListe n={6} /> : <Contenu key={r.id} r={r} neuf={r.id === frais} onSupprimer={() => supprimer(r)} />}
          </div>
        )}
    </div>
  )
}

function Contenu({ r, neuf, onSupprimer }: { r: Rapport; neuf: boolean; onSupprimer: () => void }) {
  const c = r.contenu, n = c.chiffres, b = c.bilan, sens = r.langue === 'fr' ? 'ltr' : 'rtl'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }} aria-live={neuf ? 'polite' : undefined}>
      <section style={{ ...CARTE, background: 'linear-gradient(160deg,#F6F2FB,#FFFFFF 60%)', borderColor: '#DDD2EE' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
          <TitreCarte Icon={Sparkles} ton="violet">{nomPeriode(r.periode)} · <span className="num">{r.periode === 'JOUR' ? fmtDate(r.fin) : `${fmtJM(r.debut)} – ${fmtDate(r.fin)}`}</span></TitreCarte>
          <span style={{ display: 'flex', gap: 6 }}><Ecouter texte={[c.resume, ...c.priorites].join('\n')} style={{ ...BTN, gap: 6 }} /><button type="button" onClick={onSupprimer} aria-label={tr('حذف التقرير')} style={{ ...BTN, width: 44, padding: 0, justifyContent: 'center' }}><Trash2 size={16} aria-hidden /></button></span>
        </div>
        <p dir={sens} lang={r.langue} style={{ margin: 0, fontSize: 17, lineHeight: 1.9, whiteSpace: 'pre-wrap' }}>{c.resume}</p>
        {c.priorites.length > 0 && (
          <div dir={sens} lang={r.langue} style={{ background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 14, padding: '14px 18px' }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: '#5B3F8C' }}><ListChecks size={18} aria-hidden />{r.langue === 'fr' ? 'À faire en priorité' : 'الأولويات'}</strong>
            <ol style={{ margin: '8px 0 0', paddingInlineStart: 22, listStyle: 'decimal', fontSize: 15.5, lineHeight: 1.9 }}>{c.priorites.map((p, i) => <li key={i}>{p}</li>)}</ol>
          </div>
        )}
        <span style={{ fontSize: 13, color: '#5E6B67' }}>{c.parIA ? tr('حرّر المساعد الخلاصة من معطيات ملفاتكم. تحقّقوا من التواريخ في الملف.') : tr('خلاصة آلية من معطيات ملفاتكم.')}</span>
      </section>
      <div className="rp-nb">
        {((b ? [[b.audiences, tr('جلسات خلال الشهر')], [b.audiencesTrouvees, tr('جلسات رصدناها لكم')], [n.jugements, tr('أحكام صدرت')], [b.delaisFaits, tr('آجال أُنجزت')], [b.delaisExpires, tr('آجال مرّت دون تأشير')]] :
          [[n.actifs, tr('ملفات قيد المتابعة')], [n.actes, tr('إجراءات جديدة')], [n.jugements, tr('أحكام صدرت')], [n.audiencesAVenir, tr('جلسات مقبلة')], [n.delaisAVenir, tr('آجال عليكم')]]) as [number, string][]).map(([v, l]) => <div key={l}><b className="num">{v}</b><span className="l">{l}</span></div>)}
      </div>
      {c.finances && (
        <section style={{ ...CARTE, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: '12px 28px', padding: '16px 18px' }}>
          <TitreCarte Icon={Wallet} taille={16}>{tr('الأتعاب')}</TitreCarte>
          {([[tr('مُحصّل'), c.finances.encaisse], [tr('مفوتر'), c.finances.facture], [tr('غير مؤدى'), c.finances.impaye]] as [string, number][]).map(([l, v]) => <span key={l} style={{ fontSize: 14, color: '#3B4A47' }}>{l} <strong className="nb" style={{ color: '#15201E' }}>{dh(v)}</strong></span>)}
          {c.finances.enRetard > 0 && <Link href="/facturation?onglet=relances" style={{ ...BTN, marginInlineStart: 'auto', color: '#7A4E06' }}>{tr('فواتير متأخرة: {n}', { n: c.finances.enRetard })}</Link>}
        </section>
      )}
      <div className="rp-d">
        <Bloc Icon={CalendarClock} ton="ambre" titre={tr('آجال عليكم')} lignes={c.delais} />
        <Bloc Icon={Scale} ton="bleu" titre={tr('جلسات مقبلة')} lignes={c.audiences} avecHeure />
        <Bloc Icon={Gavel} ton="menthe" titre={tr('أحكام صدرت')} lignes={c.jugements} acte />
        <Bloc Icon={FolderOpen} ton="ardoise" titre={tr('تأجيلات')} lignes={c.renvois} />
      </div>
    </div>
  )
}

function Bloc({ Icon, ton, titre, lignes, avecHeure, acte }: { Icon: LucideIcon; ton: Ton; titre: string; lignes: Ligne[]; avecHeure?: boolean; acte?: boolean }) {
  const { tribunalAr } = useTribunaux()
  if (!lignes.length) return null
  const nomTribunal = (t: string) => (langueCourante() === 'fr' ? nomFrancais(t) : null) ?? tribunalAr(t)
  return (
    <section style={{ ...CARTE, padding: 18, gap: 10, minWidth: 0 }}>
      <TitreCarte Icon={Icon} ton={ton} taille={16}>{titre}</TitreCarte>
      <ul>{lignes.map((l, i) => (
        <li key={i}><Link href={`/dossiers/${l.dossierId}`}>
          <span className="d">{jourSemaine(l.date)}<br /><span className="num">{fmtJM(l.date)}{avecHeure && heure(l.date) ? ` ${heure(l.date)}` : ''}</span></span>
          <span style={{ minWidth: 0, flex: 1 }}>
            <strong className="num" style={{ fontWeight: 600 }}>{l.numero}</strong>
            {l.detail && (acte ? <span {...langueActe()} style={{ display: 'block' }}>{acteLisible(l.detail)}</span> : <span dir="auto" style={{ display: 'block' }}>{l.detail}</span>)}
            <small>{nomTribunal(l.tribunal)}{l.titre && <> · <bdi>{partiesLisibles(l.titre)}</bdi></>}</small>
          </span>
        </Link></li>
      ))}</ul>
    </section>
  )
}
