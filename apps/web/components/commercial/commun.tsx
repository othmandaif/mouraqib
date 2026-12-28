'use client'
// Espace commercial (interface en français seulement). États, montants et factures sont aussi affichés par l'administration : eux passent par t().
import { useEffect } from 'react'
import { Download, MessageCircle, Phone, type LucideIcon } from 'lucide-react'
import { CSS } from '@/components/admin/commun'
import { lienWhatsapp } from '@/lib/abonnement'
import { fmtDate } from '@/components/legal/DeadlineCard'
import { nomOffre } from '@/lib/prix'
import { TitrePage } from '@/components/ui/Visuels'
import { langueCourante, t as tr } from '@/lib/langue'

export type Etat = 'A_APPELER' | 'CONTACTE' | 'SANS_REPONSE' | 'A_RAPPELER' | 'INTERESSE' | 'RENDEZ_VOUS' | 'INSCRIT' | 'CLIENT' | 'REFUSE' | 'NUMERO_FAUX'
export const ETATS: Record<Etat, { t: string; bg: string; fg: string }> = {
  A_APPELER: { t: 'للاتصال', bg: '#F1EFEA', fg: '#4D5B57' },
  CONTACTE: { t: 'تم الاتصال', bg: '#EAF0F5', fg: '#22476A' },
  SANS_REPONSE: { t: 'لم يجب', bg: '#F1EFEA', fg: '#4D5B57' },
  A_RAPPELER: { t: 'إعادة الاتصال', bg: '#FDF1DC', fg: '#7A4E06' },
  INTERESSE: { t: 'مهتم', bg: '#E3F0EC', fg: '#0B4A40' },
  RENDEZ_VOUS: { t: 'موعد محدد', bg: '#EAF0F5', fg: '#22476A' },
  INSCRIT: { t: 'مسجّل', bg: '#CDE5DD', fg: '#083B34' },
  CLIENT: { t: 'زبون', bg: '#0E5A4E', fg: '#FFFFFF' },
  REFUSE: { t: 'غير مهتم', bg: '#F1EFEA', fg: '#4D5B57' },
  NUMERO_FAUX: { t: 'رقم خاطئ', bg: '#FBEAE7', fg: '#9B2C20' },
}
export const CODES_ETAT = Object.keys(ETATS) as Etat[]
/** « Client » est automatique (premier paiement) : il ne se choisit pas. */
export const ETATS_AU_CHOIX = CODES_ETAT.filter((e) => e !== 'CLIENT')

export type Prospect = {
  id: string; nom: string; telephone: string; telephone2: string | null; ville: string; etat: Etat; contacteAt: string | null; rappelAt: string | null
  compteOuvert: boolean; modifiable: boolean; responsable: { id: string; nom: string; moi: boolean } | null; note?: string | null
}

/** Centimes → « 1 047 » ou « 44,70 ». */
export function montant(centimes: number): string {
  const [e, d] = (Math.abs(centimes) / 100).toFixed(2).split('.')
  return `${centimes < 0 ? '-' : ''}${e.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F')}${d === '00' ? '' : `,${d}`}`
}
export const Dh = ({ c }: { c: number }) => <span style={{ whiteSpace: 'nowrap' }}><span className="num">{montant(c)}</span> {tr('درهم')}</span>

export const libelleMois = (m: string) => new Intl.DateTimeFormat(langueCourante() === 'fr' ? 'fr-MA' : 'ar-MA-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-15T00:00:00Z`))
export const jourLocal = (j = 0) => { const d = new Date(Date.now() + j * 86_400_000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

const CSS_CRM = `
.co{display:flex;flex-direction:column;gap:18px}
.co-tete{display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px}
.co-tete>div:first-child{flex:1 1 320px;display:flex;flex-direction:column;gap:6px}
.co-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px}
.co-kpi{display:flex;align-items:center;gap:14px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:14px;padding:16px;color:#15201E;text-decoration:none}
a.co-kpi:hover{border-color:#0E5A4E}
.co-kpi>span:last-child{display:flex;flex-direction:column;min-width:0}
.co-kpi small{font-size:13px;color:#5E6B67}.co-kpi strong{font-size:26px;font-weight:600;line-height:1.25}
.co-onglets{display:flex;gap:4px;overflow-x:auto;border-bottom:1px solid #E4E0D6}
.co-onglets button{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 14px;border:0;border-bottom:3px solid transparent;background:transparent;font-size:15px;font-weight:600;color:#5E6B67;white-space:nowrap;cursor:pointer}
.co-onglets button[aria-pressed="true"]{color:#0E5A4E;border-color:#0E5A4E}
.co-onglets b{font-size:12px;font-weight:600;border-radius:999px;padding:2px 8px;background:#F1EFEA;color:#4D5B57}
.co-onglets button[aria-pressed="true"] b{background:#E3F0EC;color:#0B4A40}
.co-tbl{width:100%;border-collapse:collapse;font-size:14px}
.co-tbl th{font-size:12px;font-weight:600;color:#5E6B67;text-align:start;padding:10px 12px;background:#FAF8F4;border-bottom:1px solid #E4E0D6;white-space:nowrap}
.co-tbl td{padding:9px 12px;border-bottom:1px solid #EEEAE1;vertical-align:middle}
.co-tbl tbody tr:hover{background:#FAF8F4}
.co-tbl .fin{text-align:end}
.co-nom{all:unset;cursor:pointer;font-weight:600;font-size:15px;min-height:44px;display:inline-flex;align-items:center}
.co-nom:hover{color:#0E5A4E;text-decoration:underline}
.co-nom:focus-visible{box-shadow:0 0 0 4px #CDE5DD;border-radius:8px}
.co-rond{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;border:1px solid #CFCAC0;background:#FFFFFF;color:#0E5A4E;flex:none}
.co-rond:hover{border-color:#0E5A4E;background:#F1F8F5}
.co-initiales{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#E3F0EC;color:#0B4A40;font-size:11px;font-weight:700;flex:none}
/* Téléphone : chaque ligne du tableau devient une carte */
@media (max-width: 860px){
.co-tbl thead{display:none}.co-tbl,.co-tbl tbody{display:block}
.co-tbl tr{display:block;padding:12px 0;border-bottom:1px solid #E4E0D6}
.co-tbl td{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 0;border:0;text-align:end}
.co-tbl td::before{content:attr(data-l);font-size:13px;color:#5E6B67;text-align:start;flex:none}
.co-tbl td.titre{justify-content:flex-start;text-align:start}.co-tbl td.titre::before,.co-tbl td.sans::before{content:none}
.co-tbl td:empty{display:none}
/* Liste des avocats : trois lignes par avocat (nom et ville ; appeler et statut ; commercial et date) */
.co-tbl.court tr{display:grid;grid-template-columns:1fr auto;align-items:center;gap:0 12px}
.co-tbl.court td{padding:3px 0}.co-tbl.court td:nth-child(odd){justify-content:flex-start;text-align:start}
.co-tbl.court td::before,.co-tbl.court .co-tel{content:none;display:none}
}`

export function PageCommercial({ Icon, titre, sous, action, children }: { Icon: LucideIcon; titre: string; sous: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="ad-racine co">
      <style>{CSS + CSS_CRM}</style>
      <div className="co-tete">
        <div><TitrePage Icon={Icon}>{titre}</TitrePage><p style={{ margin: 0, fontSize: 15, color: '#3B4A47', lineHeight: 1.6 }}>{sous}</p></div>
        {action}
      </div>
      {children}
    </div>
  )
}

export const Badge = ({ bg, fg, children }: { bg: string; fg: string; children: React.ReactNode }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 600, borderRadius: 999, padding: '4px 12px', background: bg, color: fg, whiteSpace: 'nowrap' }}>{children}</span>
)
export const BadgeProspect = ({ etat }: { etat: Etat }) => <Badge bg={ETATS[etat].bg} fg={ETATS[etat].fg}>{tr(ETATS[etat].t)}</Badge>

export const Initiales = ({ nom }: { nom: string }) => <span className="co-initiales" aria-hidden>{nom.split(' ').filter(Boolean).slice(0, 2).map((m) => m[0]).join('').toUpperCase()}</span>

export const local = (telephone: string) => `0${telephone.replace(/^(\+212|0)/, '')}`.replace(/(\d{2})(?=\d)/g, '$1 ')

/** Appeler, et écrire sur WhatsApp si c'est un mobile. */
export function Joindre({ telephone, message, nom }: { telephone: string; message: string; nom: string }) {
  return (
    <span style={{ display: 'inline-flex', gap: 6 }}>
      <a className="co-rond" href={`tel:${telephone}`} aria-label={`Appeler ${nom}`} title="Appeler"><Phone size={17} aria-hidden /></a>
      {/^(\+212|0)[67]/.test(telephone) && <a className="co-rond" target="_blank" rel="noopener noreferrer" href={lienWhatsapp(telephone, message)} aria-label={`WhatsApp ${nom}`} title="WhatsApp"><MessageCircle size={17} aria-hidden /></a>}
    </span>
  )
}

/** Liste commune : relue chaque minute et au retour sur l'onglet, pour voir l'état changé par un autre commercial. */
export function useMiseAJour(relire: () => void) {
  useEffect(() => {
    const f = () => { if (document.visibilityState === 'visible') relire() }
    const m = setInterval(f, 60_000)
    window.addEventListener('focus', f)
    return () => { clearInterval(m); window.removeEventListener('focus', f) }
  }, [relire])
}

// ─── Factures de commission : espace du commercial et administration ───
export type Facture = {
  ref: string; numero: string; mois: string; statut: 'PAYEE' | 'NON_PAYEE'; enCours: boolean; payeeAt: string | null; total: number
  lignes: { id: string; client: string | null; plan: string; base: number; montant: number; date: string }[]
}
export const StatutFacture = ({ f }: { f: Facture }) => (f.statut === 'PAYEE' ? <Badge bg="#E3F0EC" fg="#0B4A40">{tr('مؤدّاة')}</Badge> : <Badge bg="#FDF1DC" fg="#7A4E06">{tr('غير مدفوعة')}</Badge>)

/** Une facture : mois, montant, statut, PDF, et le détail par client. */
export function CarteFacture({ f, pdf, action, ouvert }: { f: Facture; pdf: string; action?: React.ReactNode; ouvert?: boolean }) {
  return (
    <article className="ad-card" style={{ gap: 10 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 14px', alignItems: 'center' }}>
        <span style={{ flex: '1 1 180px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <strong style={{ fontSize: 17, fontWeight: 600 }}>{libelleMois(f.mois)}</strong>
          <span className="num" style={{ fontSize: 13, color: '#5E6B67', textAlign: 'start' }}>{f.numero}</span>
        </span>
        <strong style={{ fontSize: 20, fontWeight: 600 }}><Dh c={f.total} /></strong>
        <StatutFacture f={f} />
        <a className="ad-btn" href={pdf} download><Download size={16} aria-hidden />PDF</a>
        {action}
      </div>
      {(f.payeeAt || f.enCours) && <span style={{ fontSize: 13, color: '#5E6B67' }}>{f.payeeAt ? <>{tr('أُديت يوم')}{' '}<span className="num">{fmtDate(f.payeeAt)}</span></> : tr('الشهر جارٍ: يمكن أن يرتفع المبلغ.')}</span>}
      <details open={ouvert}>
        <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', fontSize: 14, fontWeight: 600, color: '#0E5A4E' }}>{tr('التفاصيل حسب الزبون')} (<span className="num">{f.lignes.length}</span>)</summary>
        <div className="ad-tblw"><table className="ad-tbl">
          <thead><tr><th>{tr('التاريخ')}</th><th>{tr('الزبون')}</th><th>{tr('العرض')}</th><th>{tr('أدّى')}</th><th>{tr('المكافأة')}</th></tr></thead>
          <tbody>{f.lignes.map((l) => <tr key={l.id}><td className="num">{fmtDate(l.date)}</td><td style={{ minWidth: 120 }}><bdi>{l.client ?? tr('حساب محذوف')}</bdi></td><td style={{ whiteSpace: 'nowrap' }}>{tr(nomOffre(l.plan))}</td><td><Dh c={l.base} /></td><td style={{ fontWeight: 600 }}><Dh c={l.montant} /> <span style={{ fontWeight: 400, color: '#5E6B67', whiteSpace: 'nowrap' }}>(<span className="num">{l.base ? Math.round((l.montant / l.base) * 100) : 0} %</span>)</span></td></tr>)}</tbody>
        </table></div>
      </details>
    </article>
  )
}
