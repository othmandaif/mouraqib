'use client'
import { useState } from 'react'
import { KeyRound, Languages, UserRound } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { apiFetch } from '@/lib/api'
import { TitreCarte } from '@/components/ui/Visuels'
import { useEnvoi } from '@/components/admin/commun'
import { changerLangue, langueCourante, t as tr, type Langue } from '@/lib/langue'
import { PageCommercial } from './commun'

export function CompteCommercial() {
  const { user } = useAuth()
  const { enCours, envoyer } = useEnvoi()
  const [f, setF] = useState({ actuel: '', nouveau: '' })
  const langue = langueCourante()
  const choisir = (l: Langue) => { if (l !== langue) envoyer(async () => { await apiFetch('/auth/me', { method: 'PATCH', body: JSON.stringify({ langue: l }) }); changerLangue(l); window.location.reload() }, tr('حُفظت اللغة.')) }
  const soumettre = (e: React.FormEvent) => { e.preventDefault(); envoyer(async () => { await apiFetch('/auth/mot-de-passe', { method: 'POST', body: JSON.stringify(f) }); setF({ actuel: '', nouveau: '' }) }, tr('غُيّرت كلمة المرور، وأُغلقت الجلسات الأخرى.')) }
  return (
    <PageCommercial Icon={UserRound} titre="حسابي" sous="لغة الواجهة وكلمة المرور.">
      <section className="ad-card">
        <strong style={{ fontSize: 17, fontWeight: 600 }}>{user?.prenom} {user?.nom}</strong>
        <span dir="ltr" style={{ textAlign: 'start', color: '#5E6B67' }}>{user?.email}</span>
        <TitreCarte Icon={Languages}>{tr('اللغة')}</TitreCarte>
        <div className="ad-seg" role="group" aria-label={tr('اللغة')} style={{ alignSelf: 'flex-start' }}>
          {([['ar', 'العربية'], ['fr', 'Français']] as const).map(([l, n]) => <button key={l} type="button" lang={l} aria-pressed={langue === l} style={{ minHeight: 44 }} disabled={enCours} onClick={() => choisir(l)}>{n}</button>)}
        </div>
      </section>
      <form className="ad-card" onSubmit={soumettre}>
        <TitreCarte Icon={KeyRound}>{tr('تغيير كلمة المرور')}</TitreCarte>
        <div className="ad-g">
          <label className="ad-l">{tr('كلمة المرور الحالية')}<input className="ad-in" type="password" dir="ltr" autoComplete="current-password" required value={f.actuel} onChange={(e) => setF({ ...f, actuel: e.target.value })} /></label>
          <label className="ad-l">{tr('كلمة المرور الجديدة')}<input className="ad-in" type="password" dir="ltr" autoComplete="new-password" required minLength={8} value={f.nouveau} onChange={(e) => setF({ ...f, nouveau: e.target.value })} /></label>
        </div>
        <button type="submit" className="ad-btn p mp-action" style={{ minHeight: 46, alignSelf: 'flex-start' }} disabled={enCours} aria-busy={enCours}>{tr('حفظ')}</button>
      </form>
    </PageCommercial>
  )
}
