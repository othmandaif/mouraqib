'use client'
import { useCallback, useEffect, useState } from 'react'
// Chevrons écrits pour l'arabe : globals.css les retourne en français
import { ChevronLeft, ChevronRight, Contact, Lock, Search } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useAuth } from '@/hooks/useAuth'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { EtatVide } from '@/components/ui/Visuels'
import { fmtDate } from '@/components/legal/DeadlineCard'
import { t as tr } from '@/lib/langue'
import { BadgeProspect, CODES_ETAT, ETATS, ETATS_AU_CHOIX, Initiales, Joindre, PageCommercial, local, useMiseAJour, type Etat, type Prospect } from './commun'
import { Fiche, messageAccroche } from './Fiche'

type Vue = 'tous' | 'a_contacter' | 'miens' | 'rappels'
type Page = { total: number; page: number; taille: number; prospects: Prospect[] }
type Filtres = { villes: { ville: string; n: number }[]; equipe: { id: string; nom: string; moi: boolean }[]; vues: Record<Vue, number> }
const VUES: [Vue, string][] = [['tous', 'Tous les avocats'], ['a_contacter', 'Libres'], ['miens', 'Mes avocats'], ['rappels', 'À rappeler aujourd’hui']]
const VIDE: Record<Vue, string> = { tous: 'Aucun avocat pour ces filtres.', a_contacter: 'Aucun avocat libre pour ces filtres.', miens: 'Vous ne suivez encore aucun avocat. Changez le statut d’un avocat libre : il devient le vôtre.', rappels: 'Personne à rappeler aujourd’hui.' }

export function AvocatsCommercial() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [vue, setVue] = useState<Vue>('tous')
  const [q, setQ] = useState('')
  const [f, setF] = useState({ q: '', ville: '', etat: '', commercial: '' })
  const [page, setPage] = useState(1)
  const [pret, setPret] = useState(false)
  const [ouvert, setOuvert] = useState<{ id: string; etat?: Etat } | null>(null)
  const [enCours, setEnCours] = useState<string | null>(null)
  useEffect(() => { // lien depuis le tableau de bord : ?vue=rappels
    const v = new URLSearchParams(window.location.search).get('vue') as Vue | null
    if (v && VUES.some(([k]) => k === v)) setVue(v)
    setPret(true)
  }, [])
  const filtrer = (x: Partial<typeof f>) => { setF((a) => ({ ...a, ...x })); setPage(1) }
  useEffect(() => { const m = setTimeout(() => filtrer({ q: q.trim() }), 300); return () => clearTimeout(m) }, [q])
  const params = new URLSearchParams({ vue, page: String(page), ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)) })
  const { data, error, refetch } = useApi<Page>(pret ? `/commercial/prospects?${params}` : null)
  const { data: filtres, refetch: relireFiltres } = useApi<Filtres>('/commercial/filtres')
  const relire = useCallback(() => { refetch(); relireFiltres() }, [refetch, relireFiltres])
  useMiseAJour(relire)
  const nbPages = Math.max(1, Math.ceil((data?.total ?? 0) / (data?.taille ?? 25)))
  const choisirVue = (v: Vue) => { setVue(v); filtrer({ etat: '', commercial: '' }) }

  const changer = async (p: Prospect, e: Etat) => {
    if (e === p.etat) return
    if (e === 'A_RAPPELER' || e === 'RENDEZ_VOUS') { setOuvert({ id: p.id, etat: e }); return } // il faut une date
    setEnCours(p.id)
    try {
      await apiFetch(`/commercial/prospects/${p.id}`, { method: 'PATCH', body: JSON.stringify({ etat: e }) })
      toast(e === 'A_APPELER' ? `${p.nom} est de nouveau libre.` : p.responsable ? 'Statut enregistré.' : `Vous suivez maintenant ${p.nom}.`, 'success')
    } catch (err: any) { toast(erreurAr(err?.message), 'error') } finally { setEnCours(null); relire() }
  }

  return (
    <PageCommercial Icon={Contact} titre="Avocats" sous="La liste commune de l’équipe. Le premier qui change le statut d’un avocat devient son commercial.">
      <section className="ad-card" style={{ padding: '6px 18px 18px' }}>
        <div className="co-onglets" role="group" aria-label="Vues">
          {VUES.map(([k, l]) => <button key={k} type="button" aria-pressed={vue === k} onClick={() => choisirVue(k)}>{l}{filtres && <b className="num">{filtres.vues[k]}</b>}</button>)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <label style={{ flex: '2 1 240px', display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #8C877C', borderRadius: 10, padding: '0 12px' }}>
            <Search size={18} color="#5E6B67" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" placeholder="Nom ou téléphone" style={{ flex: 1, minWidth: 0, border: 0, outline: 0, minHeight: 44, fontSize: 15, background: 'transparent', boxShadow: 'none' }} />
          </label>
          <select className="ad-in" style={{ flex: '1 1 150px', width: 'auto' }} aria-label="Ville" value={f.ville} onChange={(e) => filtrer({ ville: e.target.value })}>
            <option value="">Toutes les villes</option>
            {filtres?.villes.map((v) => <option key={v.ville} value={v.ville}>{v.ville} ({v.n})</option>)}
          </select>
          {vue !== 'rappels' && <select className="ad-in" style={{ flex: '1 1 150px', width: 'auto' }} aria-label="Statut" value={f.etat} onChange={(e) => filtrer({ etat: e.target.value })}>
            <option value="">Tous les statuts</option>
            {CODES_ETAT.map((e) => <option key={e} value={e}>{tr(ETATS[e].t)}</option>)}
          </select>}
          {vue === 'tous' && !!filtres?.equipe.length && <select className="ad-in" style={{ flex: '1 1 150px', width: 'auto' }} aria-label="Commercial" value={f.commercial} onChange={(e) => filtrer({ commercial: e.target.value })}>
            <option value="">Toute l’équipe</option>
            {filtres.equipe.map((c) => <option key={c.id} value={c.id}>{c.nom}{c.moi ? ' (vous)' : ''}</option>)}
          </select>}
        </div>

        {error && !data ? <ErreurChargement quoi="La liste" onReessayer={relire} /> : !data ? <SqueletteListe n={6} /> : data.prospects.length === 0
          ? <EtatVide Icon={Contact} texte={VIDE[vue]} action={vue !== 'a_contacter' ? <button type="button" className="ad-btn" onClick={() => choisirVue('a_contacter')}>Voir les avocats libres</button> : undefined} />
          : <table className="co-tbl court">
            <thead><tr><th>Avocat</th><th>Ville</th><th>Téléphone</th><th>Statut</th><th>Commercial</th><th>{vue === 'rappels' ? 'À rappeler le' : 'Dernier contact'}</th></tr></thead>
            <tbody>{data.prospects.map((p) => (
              <tr key={p.id}>
                <td className="titre"><button type="button" className="co-nom" onClick={() => setOuvert({ id: p.id })}><bdi>{p.nom}</bdi></button></td>
                <td data-l="Ville"><bdi>{p.ville}</bdi></td>
                <td data-l="Téléphone"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><span className="num co-tel" style={{ whiteSpace: 'nowrap' }}>{local(p.telephone)}</span><Joindre telephone={p.telephone} nom={p.nom} message={messageAccroche(user?.prenom)} /></span></td>
                <td data-l="Statut">{!p.modifiable || p.compteOuvert ? <BadgeProspect etat={p.etat} /> : (
                  <select aria-label={`Statut de ${p.nom}`} value={p.etat} disabled={enCours === p.id} onChange={(e) => changer(p, e.target.value as Etat)}
                    style={{ minHeight: 44, borderRadius: 999, border: '1px solid #8C877C', padding: '0 12px', fontSize: 13, fontWeight: 600, background: ETATS[p.etat].bg, color: ETATS[p.etat].fg, cursor: 'pointer' }}>
                    {(p.etat === 'CLIENT' ? CODES_ETAT : ETATS_AU_CHOIX).map((e) => <option key={e} value={e} style={{ background: '#FFFFFF', color: '#15201E' }}>{tr(ETATS[e].t)}</option>)}
                  </select>)}</td>
                <td data-l="Commercial">{p.responsable ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }} title={p.modifiable ? undefined : 'Seul son commercial peut changer ce statut'}><Initiales nom={p.responsable.nom} />{p.responsable.moi ? 'Vous' : p.responsable.nom}{!p.modifiable && <Lock size={14} color="#5E6B67" aria-label="Seul son commercial peut changer ce statut" />}</span> : <span style={{ color: '#5E6B67' }}>Libre</span>}</td>
                <td data-l={vue === 'rappels' ? 'À rappeler le' : 'Dernier contact'}>{(() => { const d = vue === 'rappels' ? p.rappelAt : p.contacteAt; return d ? <span className="num">{fmtDate(d)}</span> : <span style={{ color: '#5E6B67' }}>Jamais</span> })()}</td>
              </tr>))}</tbody>
          </table>}

        {!!data?.total && <nav aria-label="Pages de la liste" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: 14, color: '#3B4A47' }}>
          <span><span className="num">{data.total}</span> avocat{data.total > 1 ? 's' : ''}</span>
          <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button type="button" className="ad-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronRight size={16} aria-hidden />Précédent</button>
            <span className="num">{page} / {nbPages}</span>
            <button type="button" className="ad-btn" disabled={page >= nbPages} onClick={() => setPage(page + 1)}>Suivant<ChevronLeft size={16} aria-hidden /></button>
          </span>
        </nav>}
      </section>
      {ouvert && <Fiche key={ouvert.id} {...ouvert} onFermer={() => setOuvert(null)} onChange={relire} />}
    </PageCommercial>
  )
}
