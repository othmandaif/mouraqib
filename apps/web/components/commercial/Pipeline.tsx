'use client'
import { useCallback, useState } from 'react'
import { CalendarClock, KanbanSquare } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { fmtDate } from '@/components/legal/DeadlineCard'
import { BadgeProspect, PageCommercial, useMiseAJour, type Etat, type Prospect } from './commun'
import { Fiche } from './Fiche'

type Colonne = { etat: Etat; total: number; prospects: Prospect[] }

const CSS_PIPELINE = `
.pi{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(230px,1fr);gap:12px;overflow-x:auto;padding-bottom:10px;align-items:start}
.pi-col{background:#EEEAE1;border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px;min-height:180px}
.pi-col.survol{outline:2px dashed #0E5A4E;outline-offset:-2px}
.pi-col header{display:flex;justify-content:space-between;align-items:center;padding:2px 2px 4px}
.pi-carte{font-family:inherit;text-align:start;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:4px;cursor:pointer;color:#15201E;min-height:44px}
.pi-carte:hover{border-color:#0E5A4E}
`

export function PipelineCommercial() {
  const { toast } = useToast()
  const { data, error, refetch } = useApi<Colonne[]>('/commercial/pipeline')
  const [ouvert, setOuvert] = useState<{ id: string; etat?: Etat } | null>(null)
  const [glisse, setGlisse] = useState<Prospect | null>(null)
  const [survol, setSurvol] = useState<Etat | null>(null)
  const relire = useCallback(() => { refetch() }, [refetch])
  useMiseAJour(relire)
  const deposer = async (etat: Etat) => {
    const p = glisse
    setGlisse(null); setSurvol(null)
    if (!p || p.etat === etat) return
    if (etat === 'CLIENT') { toast('Le statut « Client » se met tout seul au premier paiement.', 'error'); return }
    if (etat === 'A_RAPPELER' || etat === 'RENDEZ_VOUS') { setOuvert({ id: p.id, etat }); return } // il faut une date
    try { await apiFetch(`/commercial/prospects/${p.id}`, { method: 'PATCH', body: JSON.stringify({ etat }) }); toast('Statut enregistré.', 'success') } catch (e: any) { toast(erreurAr(e?.message), 'error') }
    relire()
  }
  return (
    <PageCommercial Icon={KanbanSquare} titre="Pipeline" sous="Vos avocats, étape par étape. Glissez une carte pour changer son statut, ou ouvrez-la.">
      <style>{CSS_PIPELINE}</style>
      {error && !data ? <ErreurChargement quoi="Le pipeline" onReessayer={refetch} /> : !data ? <SqueletteListe n={5} /> : (
        <div className="pi">{data.map((c) => (
          <section key={c.etat} className={`pi-col${survol === c.etat ? ' survol' : ''}`} onDragOver={(e) => { e.preventDefault(); if (survol !== c.etat) setSurvol(c.etat) }} onDrop={(e) => { e.preventDefault(); deposer(c.etat) }}>
            <header><BadgeProspect etat={c.etat} /><strong className="num" style={{ fontSize: 14 }}>{c.total}</strong></header>
            {c.prospects.map((p) => (
              <button key={p.id} type="button" className="pi-carte" draggable={!p.compteOuvert} onDragStart={(e) => { e.dataTransfer.setData('text/plain', p.id); setGlisse(p) }} onDragEnd={() => { setGlisse(null); setSurvol(null) }} onClick={() => setOuvert({ id: p.id })}>
                <strong style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.5 }}><bdi>{p.nom}</bdi></strong>
                <span style={{ fontSize: 13, color: '#5E6B67' }}><bdi>{p.ville}</bdi></span>
                {p.rappelAt && <span style={{ display: 'inline-flex', gap: 5, alignItems: 'center', fontSize: 13, color: '#7A4E06', fontWeight: 600 }}><CalendarClock size={14} aria-hidden /><span className="num">{fmtDate(p.rappelAt)}</span></span>}
              </button>))}
            {c.total > c.prospects.length && <span style={{ fontSize: 13, color: '#4D5B57', padding: 4 }}>Et {c.total - c.prospects.length} autres, dans « Avocats »</span>}
            {c.total === 0 && <span style={{ fontSize: 13, color: '#5E6B67', padding: 4 }}>Aucun avocat</span>}
          </section>))}
        </div>)}
      {ouvert && <Fiche key={ouvert.id} {...ouvert} onFermer={() => setOuvert(null)} onChange={relire} />}
    </PageCommercial>
  )
}
