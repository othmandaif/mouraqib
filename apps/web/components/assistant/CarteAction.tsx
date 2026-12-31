'use client'
// Action préparée par l'assistant : l'avocat lit, puis approuve ou refuse. Rien n'est fait avant son accord.
import { useState } from 'react'
import Link from 'next/link'
import { Bell, CalendarPlus, Check, CheckCircle2, FilePlus2, FileText, FolderPen, FolderPlus, Gavel, ListTodo, MessageCircle, RefreshCw, Send, Settings2, StickyNote, UserPlus, Wallet, X, XCircle, type LucideIcon } from 'lucide-react'
import { apiFetch, viderCache } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { Attente, useEnvoi } from '@/components/ui/Chargement'
import { IconeRonde } from '@/components/ui/Visuels'
import { BTN } from '@/components/legal/DeadlineCard'
import { texteRefus } from '@/lib/facturation'
import { t as tr } from '@/lib/langue'

export interface Action {
  id: string; type: string; statut: 'PROPOSEE' | 'EN_COURS' | 'EXECUTEE' | 'ECHEC' | 'REFUSEE'; expireAt: string
  apercu: { titre: string; lignes: [string, string][]; note?: string }; resultat: { message: string; lien?: string; ouvrir?: string } | null
}
const ICONES: Record<string, LucideIcon> = {
  creer_facture: FilePlus2, emettre_facture: Send, envoyer_facture: Send, relancer_client: Bell, enregistrer_reglement: Wallet, creer_client: UserPlus,
  ajouter_rendez_vous: CalendarPlus, deplacer_rendez_vous: CalendarPlus, completer_client: UserPlus, ajouter_dossier: FolderPlus, modifier_dossier: FolderPen, actualiser_dossier: RefreshCw,
  enregistrer_notification: Gavel, terminer_delai: CheckCircle2, terminer_tache: CheckCircle2, ajouter_note: StickyNote, rediger_document: FileText, ajouter_tache: ListTodo, regler_relances: Settings2, regler_rapport: Settings2, regler_notifications: Settings2,
}

export function CarteAction({ action, onChange }: { action: Action; onChange: (a: Action) => void }) {
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  const [expiree] = useState(() => new Date(action.expireAt).getTime() < Date.now())
  const approuver = () => lancer('oui', async () => {
    try {
      const r = await apiFetch<{ statut: Action['statut']; resultat: Action['resultat'] }>(`/assistant/actions/${action.id}/approuver`, { method: 'POST' })
      viderCache() // les autres écrans montreront le nouvel état
      onChange({ ...action, statut: r.statut, resultat: r.resultat })
    } catch (e) { toast(texteRefus((e as Error).message, erreurAr((e as Error).message)), 'error') }
  })
  const refuser = () => lancer('non', async () => {
    try { await apiFetch(`/assistant/actions/${action.id}/refuser`, { method: 'POST' }); onChange({ ...action, statut: 'REFUSEE' }) } catch (e) { toast(texteRefus((e as Error).message, erreurAr((e as Error).message)), 'error') }
  })
  const { statut, resultat, apercu } = action
  const attente = statut === 'PROPOSEE' && !expiree
  return (
    <section aria-label={apercu.titre} style={{ background: '#FFFFFF', border: `1px solid ${attente ? '#C9BBE3' : '#E4E0D6'}`, borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 15, lineHeight: 1.6, opacity: statut === 'REFUSEE' ? 0.7 : 1 }}>
      <strong style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 16, fontWeight: 600 }}><IconeRonde Icon={ICONES[action.type] ?? Check} ton={statut === 'EXECUTEE' ? 'menthe' : 'violet'} taille={36} />{apercu.titre}</strong>
      <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'fit-content(42%) minmax(0, 1fr)', gap: '6px 16px' }}>
        {apercu.lignes.map(([k, v], i) => <div key={i} style={{ display: 'contents' }}><dt style={{ color: '#5E6B67', fontSize: 14 }}>{k}</dt><dd style={{ margin: 0, fontWeight: 600, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}><bdi>{v}</bdi></dd></div>)}
      </dl>
      {apercu.note && attente && <p style={{ margin: 0, fontSize: 13.5, color: '#5E6B67' }}>{apercu.note}</p>}
      {attente ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="mp-action" disabled={occupe} aria-busy={cle === 'oui'} onClick={approuver} style={{ ...BTN, gap: 8, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><Attente actif={cle === 'oui'} texte={tr('جارٍ التنفيذ…')}><Check size={17} aria-hidden />{tr('موافقة')}</Attente></button>
          <button type="button" disabled={occupe} aria-busy={cle === 'non'} onClick={refuser} style={{ ...BTN, gap: 6 }}><X size={16} aria-hidden />{tr('رفض')}</button>
        </div>
      ) : statut === 'EXECUTEE' ? (
        <div role="status" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, background: '#F1F8F5', border: '1px solid #CDE5DD', borderRadius: 12, padding: '10px 12px' }}>
          <CheckCircle2 size={19} color="#0E5A4E" aria-hidden style={{ flex: 'none' }} /><span style={{ flex: '1 1 180px' }}>{resultat?.message}</span>
          {resultat?.ouvrir && <a className="mp-action" href={resultat.ouvrir} target="_blank" rel="noopener noreferrer" style={{ ...BTN, gap: 8, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><MessageCircle size={17} aria-hidden />{tr('فتح واتساب')}</a>}
          {resultat?.lien && <Link href={resultat.lien} style={BTN}>{tr('عرض')}</Link>}
        </div>
      ) : (
        <span role="status" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: statut === 'ECHEC' ? '#9B2C20' : '#5E6B67' }}>
          <XCircle size={17} aria-hidden style={{ flex: 'none' }} />{statut === 'ECHEC' ? texteRefus(resultat?.message, tr('تعذّر التنفيذ. أعيدوا الطلب من المساعد.')) : statut === 'REFUSEE' ? tr('رُفض. لم يتغيّر أي شيء.') : statut === 'EN_COURS' ? tr('جارٍ التنفيذ…') : tr('انتهت صلاحية هذا الاقتراح. أعيدوا الطلب.')}
        </span>
      )}
    </section>
  )
}
