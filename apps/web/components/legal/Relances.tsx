'use client'
// Relances des honoraires impayés : le message est proposé, l'avocat le relit, puis il part de SON WhatsApp. Rien n'est envoyé tout seul.
import { useState } from 'react'
import Link from 'next/link'
import { BellRing, MessageCircle, PartyPopper } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/components/Toast'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { EtatVide } from '@/components/ui/Visuels'
import { BTN, fmtDate } from '@/components/legal/DeadlineCard'
import { CARTE, dh } from '@/lib/facturation'
import { lienWhatsApp } from '@/components/dashboard/Journee'
import { langueCourante, pluriel, t as tr } from '@/lib/langue'

interface Impayee {
  id: string; numero: string; client: { id: string; nom: string; telephone: string | null }; dossier: { id: string; numeroDossier: string } | null
  dateEmission: string; resteCentimes: number; joursRetard: number; derniereRelance: { niveau: number; date: string } | null; niveauPropose: 1 | 2 | 3
}
const NIVEAUX: [1 | 2 | 3, () => string][] = [[1, () => tr('تذكير ودي')], [2, () => tr('تذكير ثانٍ')], [3, () => tr('تذكير أخير')]]
// Isolés de gauche à droite : dans une phrase arabe, « 4 000,00 » et « 2026-0001 » s'afficheraient à l'envers
const ltr = (s: string) => `\u2066${s}\u2069`
const montant = (c: number, fr: boolean) => `${(fr ? (x: string) => x : ltr)((c / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2 }).replace(/\s/g, ' '))} ${fr ? 'DH' : 'درهم'}`

// Écrits dans la langue du CLIENT, pas celle de l'interface
function message(f: Impayee, niveau: 1 | 2 | 3, langue: 'ar' | 'fr', signature: string): string {
  const d = fmtDate(f.dateEmission), m = montant(f.resteCentimes, langue === 'fr')
  if (langue === 'fr') {
    return [
      `Bonjour ${f.client.nom},\n\nSauf erreur de notre part, il reste ${m} à régler sur la facture ${f.numero} du ${d}. Si le paiement est déjà parti, merci de ne pas tenir compte de ce message.`,
      `Bonjour ${f.client.nom},\n\nNous revenons vers vous au sujet de la facture ${f.numero} du ${d} : ${m} restent à régler. Pouvez-vous nous indiquer la date prévue du paiement ? Si vous avez une difficulté, nous pouvons convenir d’un échéancier.`,
      `Bonjour ${f.client.nom},\n\nMalgré nos rappels, la facture ${f.numero} du ${d} n’est pas soldée : ${m} restent dus. Merci de procéder au règlement ou de nous appeler sous 8 jours.`,
    ][niveau - 1] + `\n\nCordialement,\n${signature}`
  }
  return [
    `السلام عليكم ${f.client.nom}،\n\nنذكركم، ما لم يكن هناك خطأ من جانبنا، بأن مبلغ ${m} ما زال مستحقاً من الفاتورة ${ltr(f.numero)} المؤرخة في ${ltr(d)}. إذا تم الأداء، فلا تأخذوا هذه الرسالة بعين الاعتبار.`,
    `السلام عليكم ${f.client.nom}،\n\nنعود إليكم بخصوص الفاتورة ${ltr(f.numero)} المؤرخة في ${ltr(d)}، حيث ما زال مبلغ ${m} مستحقاً. نرجو إخبارنا بالتاريخ المتوقع للأداء. وإذا كانت لديكم صعوبة، يمكن الاتفاق على أداء مجزأ.`,
    `السلام عليكم ${f.client.nom}،\n\nرغم تذكيراتنا السابقة، ما زال مبلغ ${m} مستحقاً من الفاتورة ${ltr(f.numero)} المؤرخة في ${ltr(d)}. نرجو الأداء أو الاتصال بنا خلال 8 أيام.`,
  ][niveau - 1] + `\n\nمع التحية،\n${signature}`
}

export function Relances() {
  const { data, error, refetch } = useApi<Impayee[]>('/facturation/relances')
  const { user } = useAuth()
  const [ouverte, setOuverte] = useState<string | null>(null)
  if (error && !data) return <ErreurChargement quoi={tr('التذكيرات')} onReessayer={refetch} />
  if (!data) return <SqueletteListe n={4} />
  if (!data.length) return <EtatVide Icon={PartyPopper} texte={tr('لا فواتير غير مؤداة. كل شيء على ما يرام.')} />
  const total = data.reduce((s, f) => s + f.resteCentimes, 0)
  const signature = user?.cabinet?.nom ?? `${user?.prenom ?? ''} ${user?.nom ?? ''}`.trim()
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <p style={{ margin: 0, fontSize: 15, color: '#3B4A47', lineHeight: 1.7 }}>{tr('المبلغ المستحق: {m}. تُفتح الرسالة في واتساب من رقمكم، ولا يُرسل أي شيء دون موافقتكم.', { m: dh(total) })}</p>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {data.map((f) => (
          <li key={f.id} style={{ ...CARTE, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <div style={{ flex: '1 1 240px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Link href={`/clients/${f.client.id}`} style={{ fontWeight: 600, fontSize: 16, color: '#15201E', textDecoration: 'none' }}><bdi>{f.client.nom}</bdi></Link>
                <span style={{ fontSize: 14, color: '#5E6B67' }}><Link href={`/facturation/${f.id}`} className="num" style={{ color: '#0E5A4E' }}>{f.numero}</Link> · {tr('صدرت منذ')} <span className="num">{f.joursRetard}</span> {pluriel(f.joursRetard, { un: 'يوم', deux: 'يومين', pl: 'أيام', acc: 'يوماً' }, { un: 'jour', pl: 'jours' })}</span>
                {f.derniereRelance && <span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('آخر تذكير:')} <span className="num">{fmtDate(f.derniereRelance.date)}</span> ({NIVEAUX[f.derniereRelance.niveau - 1]?.[1]()})</span>}
              </div>
              <strong className="num" style={{ fontSize: 18, color: '#9B2C20' }}>{dh(f.resteCentimes)}</strong>
              {ouverte !== f.id && <button type="button" className="mp-action" onClick={() => setOuverte(f.id)} style={{ ...BTN, gap: 8, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><BellRing size={16} aria-hidden />{tr('إعداد تذكير')}</button>}
            </div>
            {ouverte === f.id && <Preparation f={f} signature={signature} onFin={(envoye) => { setOuverte(null); if (envoye) void refetch() }} />}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Preparation({ f, signature, onFin }: { f: Impayee; signature: string; onFin: (envoye: boolean) => void }) {
  const { toast } = useToast()
  const [niveau, setNiveau] = useState(f.niveauPropose)
  const [langue, setLangue] = useState<'ar' | 'fr'>(/[\u0600-\u06ff]/.test(f.client.nom) ? 'ar' : langueCourante())
  const [texte, setTexte] = useState(() => message(f, f.niveauPropose, langue, signature))
  const changer = (n: 1 | 2 | 3, l: 'ar' | 'fr') => { setNiveau(n); setLangue(l); setTexte(message(f, n, l, signature)) }
  const noter = async () => {
    try { await apiFetch(`/facturation/factures/${f.id}/relances`, { method: 'POST', body: JSON.stringify({ niveau }) }); toast(tr('سُجّل التذكير في الفاتورة.'), 'success'); onFin(true) } catch (e) { toast(erreurAr((e as Error).message), 'error') }
  }
  return (
    <div style={{ borderTop: '1px solid #EEEAE1', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {NIVEAUX.map(([n, l]) => <button key={n} type="button" className="mp-choix" aria-pressed={niveau === n} onClick={() => changer(n, langue)} style={BTN}>{l()}</button>)}
        <span style={{ flex: 1 }} />
        {(['ar', 'fr'] as const).map((l) => <button key={l} type="button" className="mp-choix" aria-pressed={langue === l} onClick={() => changer(niveau, l)} style={BTN}>{l === 'ar' ? 'العربية' : 'Français'}</button>)}
      </div>
      <label className="mp-field">{tr('الرسالة (يمكنكم تعديلها)')}
        <textarea className="mp-input" dir={langue === 'ar' ? 'rtl' : 'ltr'} lang={langue} rows={9} maxLength={1500} value={texte} onChange={(e) => setTexte(e.target.value)} style={{ lineHeight: 1.8 }} />
      </label>
      {!f.client.telephone && <span style={{ fontSize: 13, fontWeight: 600, color: '#7A4E06' }}>{tr('لا رقم هاتف لهذا الموكل: ستختارون جهة الاتصال في واتساب.')}</span>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <a className="mp-action" href={lienWhatsApp(texte, f.client.telephone)} target="_blank" rel="noopener noreferrer" onClick={() => { void noter() }} style={{ ...BTN, gap: 8, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><MessageCircle size={16} aria-hidden />{tr('موافق، فتح واتساب')}</a>
        <button type="button" onClick={() => onFin(false)} style={BTN}>{tr('إلغاء')}</button>
      </div>
    </div>
  )
}
