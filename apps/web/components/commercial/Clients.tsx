'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Search, Users } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useAuth } from '@/hooks/useAuth'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { EtatVide } from '@/components/ui/Visuels'
import { BadgeEtat } from '@/components/admin/commun'
import { fmtDate } from '@/components/legal/DeadlineCard'
import type { EtatAbonnement } from '@/lib/abonnement'
import { nomOffre } from '@/lib/prix'
import { t as tr } from '@/lib/langue'
import { Badge, Dh, Initiales, Joindre, PageCommercial, local } from './commun'

type Client = {
  id: string; prenom: string; nom: string; telephone: string | null; statut: 'EN_ATTENTE' | 'ACTIF' | 'DESACTIVE'; valide: boolean; ville: string | null; offreVoulue: string | null; createdAt: string; gagne: number
  abonnement: null | { plan: string; prix: number | null; etat: EtatAbonnement; fin: string | null }
}
/** Ce que le commercial peut faire pour ce client aujourd'hui. */
const CONSEIL: Partial<Record<EtatAbonnement, string>> = {
  GRATUIT: 'Proposez une offre payante', ATTENTE_PAIEMENT: 'Relancez pour le premier paiement', A_RENOUVELER: 'Rappelez le renouvellement',
  GRACE: 'Proposez de s’abonner', EXPIRE: 'Proposez de s’abonner', BLOQUE: 'Compte bloqué : proposez de s’abonner ou de renouveler',
}

export function ClientsCommercial() {
  const { user } = useAuth()
  const { data, error, refetch } = useApi<Client[]>('/commercial/clients')
  const [q, setQ] = useState('')
  const liste = (data ?? []).filter((c) => `${c.prenom} ${c.nom} ${c.ville ?? ''} ${c.telephone ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))
  const moi = `${user?.prenom ?? ''} ${user?.nom ?? ''}`
  return (
    <PageCommercial Icon={Users} titre="Mes clients" sous="Les avocats inscrits grâce à vous et leur abonnement. Leurs dossiers sont confidentiels et n’apparaissent pas ici.">
      {error && !data ? <ErreurChargement quoi="Vos clients" onReessayer={refetch} /> : !data ? <SqueletteListe n={4} /> : data.length === 0
        ? <div className="ad-card"><EtatVide Icon={Users} texte="Pas encore de client. Montrez à l’avocat comment s’inscrire sur malafipro.ma : il choisit votre nom, puis l’administrateur valide." action={<Link className="ad-btn" href="/commercial/avocats?vue=miens">Mes avocats</Link>} /></div>
        : <section className="ad-card">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #8C877C', borderRadius: 10, padding: '0 12px', maxWidth: 420 }}>
            <Search size={18} color="#5E6B67" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un client" placeholder="Nom, ville ou téléphone" style={{ flex: 1, minWidth: 0, border: 0, outline: 0, minHeight: 44, fontSize: 15, background: 'transparent', boxShadow: 'none' }} />
          </label>
          <table className="co-tbl">
            <thead><tr><th>Client</th><th>Offre</th><th>Abonnement</th><th>Valable jusqu’au</th><th>Commercial</th><th>Commissions</th><th>Contact</th></tr></thead>
            <tbody>{liste.map((c) => { const a = c.statut === 'ACTIF' ? c.abonnement : null; const conseil = a && CONSEIL[a.etat]; return (
              <tr key={c.id}>
                <td className="titre"><span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><strong style={{ fontSize: 15, fontWeight: 600 }}>Me <bdi>{c.prenom} {c.nom}</bdi></strong><span style={{ fontSize: 13, color: '#5E6B67' }}>{c.ville && <><bdi>{c.ville}</bdi> · </>}inscrit le <span className="num">{fmtDate(c.createdAt)}</span></span></span></td>
                <td data-l="Offre">{a ? tr(nomOffre(a.plan)) : c.offreVoulue ? tr(nomOffre(c.offreVoulue)) : '—'}{!!a?.prix && <span style={{ color: '#5E6B67', display: 'block', fontSize: 13, whiteSpace: 'nowrap' }}><span className="num">{a.prix}</span> DH/mois</span>}</td>
                <td data-l="Abonnement"><span style={{ display: 'inline-flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>{a ? <BadgeEtat a={a} /> : c.statut === 'EN_ATTENTE' ? <Badge bg="#FDF1DC" fg="#7A4E06">En attente d’activation</Badge> : <Badge bg="#F1EFEA" fg="#4D5B57">Désactivé</Badge>}{conseil && <span style={{ fontSize: 13, color: '#3B4A47' }}>{conseil}</span>}</span></td>
                <td data-l="Valable jusqu’au">{a?.fin ? <span className="num">{fmtDate(a.fin)}</span> : '—'}</td>
                <td data-l="Commercial"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Initiales nom={moi} />{c.valide ? 'Vous' : 'Vous, à valider'}</span></td>
                <td data-l="Commissions" style={{ fontWeight: 600 }}><Dh c={c.gagne} /></td>
                <td data-l="Contact">{c.telephone && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><span className="num" style={{ whiteSpace: 'nowrap' }}>{local(c.telephone)}</span><Joindre telephone={c.telephone} nom={c.nom} message="Bonjour Maître, je vous contacte au sujet de votre compte MalafiPro. Avez-vous besoin d’aide ?" /></span>}</td>
              </tr>) })}</tbody>
          </table>
          {liste.length === 0 && <p style={{ margin: 0, color: '#5E6B67' }}>Aucun client pour cette recherche.</p>}
        </section>}
    </PageCommercial>
  )
}
