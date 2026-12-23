'use client'
// Relances : une ligne par facture non soldée, un seul bouton. La procédure dit quand ; l'avocat choisit WhatsApp ou e-mail.
import { useState } from 'react'
import Link from 'next/link'
import { BellRing, CalendarClock, ListOrdered, Mail, MessageCircle, PartyPopper, Pause, Play, Wallet } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { ErreurChargement, SqueletteListe, useEnvoi } from '@/components/ui/Chargement'
import { EtatVide } from '@/components/ui/Visuels'
import { BTN, fmtDate } from '@/components/legal/DeadlineCard'
import { FormulaireReglement } from '@/components/legal/FormulaireReglement'
import { EnvoiFacture } from '@/components/facturation/EnvoiFacture'
import { CARTE, NIVEAU_MESSAGE, dh, texteRefus, type Canal } from '@/lib/facturation'
import { pluriel, t as tr, tx } from '@/lib/langue'

interface Impayee {
  id: string; numero: string; client: { id: string; nom: string; telephone: string | null; email: string | null }; dossier: { id: string; numeroDossier: string } | null
  resteCentimes: number; echeance: string; sansEcheance: boolean; joursRetard: number; relancesPausees: boolean; envoyee: boolean; echec: string | null
  derniereRelance: { niveau: number; canal: Canal; automatique: boolean; date: string } | null
  prochaine: { rang: number; dansJours: number; canal: Canal; ton: number } | null
}
interface Procedure { relanceAuto: boolean; etapes: { jours: number }[]; reglee: boolean }

const jours = (n: number) => <><span className="num">{n}</span> {pluriel(n, { un: 'يوم', deux: 'يومين', pl: 'أيام', acc: 'يوماً' }, { un: 'jour', pl: 'jours' })}</>
const IconeCanal = ({ c }: { c: Canal }) => (c === 'EMAIL' ? <Mail size={14} aria-hidden /> : <MessageCircle size={14} aria-hidden />)

const CSS = `
.rl-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
.rl-i{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;padding:16px 18px;display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center}
.rl-i.pause{background:#FAF8F3;border-style:dashed;border-color:#B9B4A9}
.rl-frise{display:inline-flex;align-items:center;gap:4px}
.rl-frise i{width:22px;height:5px;border-radius:3px;background:#E4E0D6;display:block}
.rl-frise i.f{background:#2E8B6E}
.rl-frise i.s{background:#CDE5DD}
.rl-p{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#3B4A47;flex-wrap:wrap}
@media (max-width:640px){.rl-act{flex:1 1 100%}.rl-act>*{flex:1;justify-content:center}}
`

export function Relances({ onProcedure }: { onProcedure: () => void }) {
  const { data, error, refetch } = useApi<Impayee[]>('/facturation/relances')
  const { data: procedure } = useApi<Procedure>('/facturation/procedure')
  const { toast } = useToast()
  const { occupe, lancer } = useEnvoi()
  const [envoi, setEnvoi] = useState<Impayee | null>(null)
  const [reglement, setReglement] = useState<Impayee | null>(null)
  if (error && !data) return <ErreurChargement quoi={tr('التذكيرات')} onReessayer={refetch} />
  if (!data) return <SqueletteListe n={4} />
  if (!data.length) return <section style={CARTE}><EtatVide Icon={PartyPopper} texte={tr('لا فواتير غير مؤداة. كل شيء على ما يرام.')} /></section>
  const total = data.reduce((s, f) => s + f.resteCentimes, 0)
  const aRelancer = data.filter((f) => !f.relancesPausees && f.prochaine && f.prochaine.dansJours <= 0)
  const pause = (f: Impayee) => lancer(f.id, async () => {
    try { await apiFetch(`/facturation/factures/${f.id}/relances`, { method: 'PATCH', body: JSON.stringify({ pause: !f.relancesPausees }) }); toast(f.relancesPausees ? tr('استؤنفت التذكيرات.') : tr('أُوقفت تذكيرات هذه الفاتورة.'), 'success'); await refetch() } catch (e) { toast(erreurAr((e as Error).message), 'error') }
  })
  const fait = () => { setEnvoi(null); setReglement(null); void refetch() }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <style>{CSS}</style>
      <section style={{ ...CARTE, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', padding: '16px 18px', gap: 14 }}>
        <p style={{ margin: 0, flex: '1 1 280px', fontSize: 15, lineHeight: 1.7, color: '#3B4A47' }}>
          {tx('المبلغ المستحق: {m}.', { m: <strong className="nb" style={{ color: '#15201E' }}>{dh(total)}</strong> })}{' '}
          {aRelancer.length ? tx('حان وقت تذكير {n}.', { n: <strong style={{ color: '#7A4E06' }}><span className="num">{aRelancer.length}</span> {pluriel(aRelancer.length, { un: 'موكل', deux: 'موكلين', pl: 'موكلين', acc: 'موكلاً' }, { un: 'client', pl: 'clients' })}</strong> }) : tr('لا تذكير مستحق اليوم.')}<br />
          <span style={{ fontSize: 13.5, color: '#5E6B67' }}>{procedure?.relanceAuto ? tr('التذكير التلقائي مفعّل وفق مسطرتكم.') : tr('لا يُرسل أي شيء دون نقرة منكم. يمكنكم جعل التذكير تلقائياً في «مسطرة التذكير».')}</span>
        </p>
        <button type="button" onClick={onProcedure} style={{ ...BTN, gap: 8 }}><ListOrdered size={17} aria-hidden />{tr('مسطرة التذكير')}</button>
      </section>
      <ul className="rl-l">
        {data.map((f) => {
          const p = f.prochaine, maintenant = !f.relancesPausees && !!p && p.dansJours <= 0
          return (
            <li key={f.id} className={`rl-i${f.relancesPausees ? ' pause' : ''}`}>
              <div style={{ flex: '1 1 260px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
                <span style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 10px', alignItems: 'baseline' }}>
                  <Link href={`/clients/${f.client.id}`} style={{ fontWeight: 600, fontSize: 16, color: '#15201E', textDecoration: 'none' }}><bdi>{f.client.nom}</bdi></Link>
                  <Link href={`/facturation/${f.id}`} className="num" style={{ color: '#0E5A4E', fontSize: 14 }}>{f.numero}</Link>
                </span>
                <span style={{ fontSize: 14, color: f.joursRetard > 0 ? '#7A4E06' : '#5E6B67', fontWeight: f.joursRetard > 0 ? 600 : 400 }}>
                  {f.joursRetard > 0 ? <>{tr('متأخرة منذ')} {jours(f.joursRetard)}</> : f.joursRetard === 0 ? tr('أجلها اليوم') : <>{tr('أجلها بعد')} {jours(-f.joursRetard)}</>}
                  {' · '}<span className="num" style={{ fontWeight: 400 }}>{fmtDate(f.echeance)}</span>
                </span>
                {f.echec && <span role="status" style={{ fontSize: 13, color: '#9B2C20', fontWeight: 600 }}>{texteRefus(f.echec)}</span>}
              </div>
              <div style={{ flex: '1 1 240px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {procedure && <span className="rl-frise" role="img" aria-label={tr('مراحل مسطرة التذكير')}>{procedure.etapes.map((_, i) => <i key={i} className={i < (p?.rang ?? procedure.etapes.length) ? 'f' : i === p?.rang ? 's' : ''} />)}</span>}
                <span className="rl-p">
                  {f.relancesPausees ? <><Pause size={14} aria-hidden />{tr('التذكيرات موقوفة')}</>
                    : !p ? tr('انتهت مراحل المسطرة')
                      : maintenant ? <strong style={{ color: '#7A4E06', display: 'inline-flex', gap: 6, alignItems: 'center' }}><BellRing size={14} aria-hidden />{tr('حان وقت: {ton}', { ton: NIVEAU_MESSAGE[p.ton] })}</strong>
                        : <><CalendarClock size={14} aria-hidden /><span>{NIVEAU_MESSAGE[p.ton]} {tr('بعد')} {jours(p.dansJours)}</span></>}
                </span>
                {f.derniereRelance && <span className="rl-p" style={{ color: '#5E6B67' }}><IconeCanal c={f.derniereRelance.canal} /><span>{NIVEAU_MESSAGE[f.derniereRelance.niveau]} <span className="num">{fmtDate(f.derniereRelance.date)}</span>{f.derniereRelance.automatique && ` · ${tr('تلقائي')}`}</span></span>}
              </div>
              <strong className="nb" style={{ fontSize: 18, color: f.joursRetard > 0 ? '#9B2C20' : '#0B4A40' }}>{dh(f.resteCentimes)}</strong>
              <div className="rl-act" style={{ display: 'flex', gap: 6 }}>
                <button type="button" className={maintenant ? 'mp-action' : undefined} onClick={() => setEnvoi(f)} style={{ ...BTN, gap: 8, ...(maintenant ? { background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 } : {}) }}><BellRing size={16} aria-hidden />{tr('تذكير')}</button>
                <button type="button" onClick={() => setReglement(f)} style={{ ...BTN, gap: 6 }}><Wallet size={16} aria-hidden />{tr('تحصيل')}</button>
                <button type="button" disabled={occupe} onClick={() => pause(f)} aria-label={f.relancesPausees ? tr('استئناف التذكيرات') : tr('إيقاف تذكيرات هذه الفاتورة')} title={f.relancesPausees ? tr('استئناف التذكيرات') : tr('إيقاف تذكيرات هذه الفاتورة')} style={{ ...BTN, flex: 'none', width: 44, padding: 0, justifyContent: 'center' }}>{f.relancesPausees ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}</button>
              </div>
            </li>
          )
        })}
      </ul>
      {envoi && <EnvoiFacture facture={envoi} relance onFerme={() => setEnvoi(null)} onFait={fait} />}
      {reglement && <FormulaireReglement clientId={reglement.client.id} factureId={reglement.id} montantPropose={reglement.resteCentimes} factures={[{ id: reglement.id, numero: reglement.numero, resteCentimes: reglement.resteCentimes }]} onFerme={() => setReglement(null)} onFait={fait} />}
    </div>
  )
}
