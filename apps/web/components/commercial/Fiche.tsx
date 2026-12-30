'use client'
import { useEffect, useState } from 'react'
import { History, Lock, MapPin, UserCheck, X } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useAuth } from '@/hooks/useAuth'
import { apiFetch } from '@/lib/api'
import { ChampDate } from '@/components/ui/ChampDate'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { useEnvoi } from '@/components/admin/commun'
import { fmtDate } from '@/components/legal/DeadlineCard'
import { t as tr } from '@/lib/langue'
import { BadgeProspect, ETATS, ETATS_AU_CHOIX, Initiales, Joindre, jourLocal, local, type Etat, type Prospect } from './commun'

type Detail = Prospect & { suivis: { id: string; etat: Etat; note: string | null; createdAt: string; auteur: string | null; moi: boolean }[] }

export const messageAccroche = (prenom = '') => `Bonjour Maître, je suis ${prenom} de MalafiPro. Nous aidons les avocats à suivre leurs dossiers sur mahakim et leurs délais, avec des alertes sur WhatsApp. Puis-je vous le montrer en 10 minutes ?`

/** Fiche d'un avocat, sur le côté : coordonnées, responsable, état, rappel, note et historique. `etat` : état choisi avant l'ouverture. */
export function Fiche({ id, etat, onFermer, onChange }: { id: string; etat?: Etat; onFermer: () => void; onChange: () => void }) {
  const { user } = useAuth()
  const { data: p, error, refetch } = useApi<Detail>(`/commercial/prospects/${id}`)
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onFermer() }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) }, [onFermer])
  return (
    <div role="dialog" aria-modal="true" aria-label={p?.nom ?? 'Fiche de l’avocat'} style={{ position: 'fixed', inset: 0, zIndex: 70, display: 'flex', justifyContent: 'flex-end' }}>
      <div onClick={onFermer} style={{ position: 'absolute', inset: 0, background: 'rgba(21,32,30,.45)' }} />
      <div style={{ position: 'relative', width: 'min(460px, 100%)', height: '100%', overflowY: 'auto', background: '#FFFFFF', padding: 22, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <h2 style={{ flex: 1, margin: 0, fontSize: 20, fontWeight: 600, lineHeight: 1.4 }}><bdi>{p?.nom ?? '…'}</bdi></h2>
          <button type="button" autoFocus onClick={onFermer} aria-label="Fermer" className="co-rond"><X size={18} aria-hidden /></button>
        </div>
        {error && !p ? <ErreurChargement quoi="La fiche" onReessayer={refetch} /> : !p ? <SqueletteListe n={3} /> : <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <BadgeProspect etat={p.etat} />
            <span style={{ display: 'inline-flex', gap: 5, alignItems: 'center', fontSize: 14, color: '#3B4A47' }}><MapPin size={15} aria-hidden /><bdi>{p.ville}</bdi></span>
          </div>
          <dl className="ad-dl" style={{ alignItems: 'center' }}>
            <dt>Téléphone</dt><dd style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}><span className="num">{local(p.telephone)}</span><Joindre telephone={p.telephone} nom={p.nom} message={messageAccroche(user?.prenom)} /></dd>
            {p.telephone2 && <><dt>Autre numéro</dt><dd><span className="num">{local(p.telephone2)}</span></dd></>}
            <dt>Commercial</dt><dd>{p.responsable ? <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><Initiales nom={p.responsable.nom} />{p.responsable.moi ? 'Vous' : p.responsable.nom}</span> : 'Personne pour l’instant'}</dd>
            {p.contacteAt && <><dt>Dernier contact</dt><dd><span className="num">{fmtDate(p.contacteAt)}</span></dd></>}
            {p.rappelAt && <><dt>À rappeler le</dt><dd><span className="num">{fmtDate(p.rappelAt)}</span></dd></>}
          </dl>
          {!p.modifiable ? <p style={{ margin: 0, display: 'flex', gap: 8, background: '#F1EFEA', borderRadius: 12, padding: '12px 14px', fontSize: 14, lineHeight: 1.6, color: '#3B4A47' }}><Lock size={16} aria-hidden style={{ flex: 'none', marginTop: 3 }} />{p.responsable?.nom} suit cet avocat. Personne d’autre ne peut changer son statut.</p>
            : p.compteOuvert && !p.responsable ? <p style={{ margin: 0, background: '#F1EFEA', borderRadius: 12, padding: '12px 14px', fontSize: 14, lineHeight: 1.6, color: '#3B4A47' }}>Cet avocat s’est inscrit. L’administrateur va lui attribuer son commercial.</p>
            : <Suivi key={`${p.etat}-${p.rappelAt}`} p={p} etat={etat} onOk={async () => { await refetch(); onChange() }} />}
          {p.modifiable && !p.compteOuvert && <div style={{ background: '#F1F8F5', border: '1px solid #CDE5DD', borderRadius: 12, padding: '12px 14px', fontSize: 14, lineHeight: 1.7 }}>
            <strong style={{ display: 'flex', gap: 8, alignItems: 'center' }}><UserCheck size={16} aria-hidden />Pour l’inscrire</strong>
            Montrez-lui comment créer son compte sur <strong>malafipro.ma</strong>. À la question « Qui vous a accompagné ? », il choisit votre nom. Son statut passe à « Inscrit », puis à « Client » dès qu’il paie.
          </div>}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, display: 'flex', gap: 8, alignItems: 'center' }}><History size={17} aria-hidden />Historique</h3>
            {p.suivis.length === 0 ? <span style={{ fontSize: 14, color: '#5E6B67' }}>Aucun contact pour l’instant.</span>
              : <ol style={{ listStyle: 'none', margin: 0, padding: '0 0 0 14px', borderInlineStart: '2px solid #E4E0D6', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {p.suivis.map((s) => <li key={s.id} style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start', fontSize: 14 }}>
                  <BadgeProspect etat={s.etat} />
                  <span style={{ fontSize: 13, color: '#5E6B67' }}><span className="num">{fmtDate(s.createdAt)}</span> · {s.moi ? 'Vous' : s.auteur ?? 'Automatique'}</span>
                  {s.note && <span dir="auto" style={{ lineHeight: 1.6 }}>{s.note}</span>}
                </li>)}
              </ol>}
          </section>
        </>}
      </div>
    </div>
  )
}

function Suivi({ p, etat: demande, onOk }: { p: Prospect; etat?: Etat; onOk: () => Promise<void> }) {
  const { enCours, envoyer } = useEnvoi()
  const [f, setF] = useState({ etat: p.compteOuvert ? p.etat : demande ?? (p.etat === 'A_APPELER' ? 'CONTACTE' : p.etat), note: '', rappel: p.rappelAt?.slice(0, 10) ?? '' })
  const fini = ['CLIENT', 'REFUSE', 'NUMERO_FAUX', 'A_APPELER'].includes(f.etat)
  const soumettre = (e: React.FormEvent) => {
    e.preventDefault()
    envoyer(async () => {
      await apiFetch(`/commercial/prospects/${p.id}`, { method: 'PATCH', body: JSON.stringify({ etat: f.etat, note: f.note || undefined, ...(fini ? {} : { rappelAt: f.rappel || null }) }) })
      await onOk()
    }, 'Suivi enregistré.')
  }
  return (
    <form onSubmit={soumettre} style={{ display: 'flex', flexDirection: 'column', gap: 12, borderTop: '1px solid #EEEAE1', paddingTop: 16 }}>
      {/* Compte ouvert : l'état suit la plateforme (inscrit, puis client au premier paiement) */}
      {!p.compteOuvert && <label className="ad-l">Statut<select className="ad-in" value={f.etat} onChange={(e) => setF({ ...f, etat: e.target.value as Etat })}>{ETATS_AU_CHOIX.map((e) => <option key={e} value={e}>{tr(ETATS[e].t)}</option>)}</select></label>}
      {!fini && <div className="ad-l">{f.etat === 'RENDEZ_VOUS' ? 'Jour du rendez-vous' : 'À rappeler le'}
        <ChampDate className="ad-in num" value={f.rappel} min={jourLocal()} required={f.etat === 'A_RAPPELER' || f.etat === 'RENDEZ_VOUS'} onChange={(v) => setF({ ...f, rappel: v })} aria-label="À rappeler le" />
        <span style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{([[1, 'Demain'], [3, 'Dans 3 jours'], [7, 'Dans 7 jours']] as const).map(([j, l]) => <button key={j} type="button" className="ad-btn" onClick={() => setF({ ...f, rappel: jourLocal(j) })}>{l}</button>)}</span>
      </div>}
      <label className="ad-l">Note (visible par vous seul)<textarea className="ad-in" rows={3} maxLength={1000} style={{ padding: 10, minHeight: 80 }} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Ex. : intéressé par les alertes WhatsApp, 60 dossiers" /></label>
      <button type="submit" className="ad-btn p mp-action" style={{ minHeight: 48, justifyContent: 'center' }} disabled={enCours} aria-busy={enCours}>Enregistrer</button>
    </form>
  )
}
