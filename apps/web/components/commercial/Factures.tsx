'use client'
import Link from 'next/link'
import { Calculator, Receipt } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { EtatVide, TitreCarte } from '@/components/ui/Visuels'
import { Chiffre } from '@/components/admin/commun'
import { PLANS, PRIX } from '@/lib/prix'
import { t as tr } from '@/lib/langue'
import { CarteFacture, Dh, PageCommercial, type Facture } from './commun'

type Reponse = { factures: Facture[]; coordonnees: { rib?: string } | null; taux: { premiereAnnee: number; renouvellement: number } }
const somme = (l: Facture[]) => l.reduce((s, f) => s + f.total, 0)

export function FacturesCommercial() {
  const { data, error, refetch } = useApi<Reponse>('/commercial/factures')
  const pc = (t: number) => `${Math.round(t * 100)}\u00A0%`
  return (
    <PageCommercial Icon={Receipt} titre="Mes factures" sous="Chaque paiement d’un client ajoute votre commission à la facture du mois, automatiquement.">
      {error && !data ? <ErreurChargement quoi="Vos factures" onReessayer={refetch} /> : !data ? <SqueletteListe n={4} /> : <>
        <div className="ad-g">
          <Chiffre t="Non payé" v={<Dh c={somme(data.factures.filter((f) => f.statut === 'NON_PAYEE'))} />} />
          <Chiffre t="Payé" v={<Dh c={somme(data.factures.filter((f) => f.statut === 'PAYEE'))} />} />
          <Chiffre t="Total depuis le début" v={<Dh c={somme(data.factures)} />} />
        </div>
        {!data.coordonnees?.rib && <p style={{ margin: 0, background: '#F1F8F5', border: '1px solid #CDE5DD', borderRadius: 12, padding: '12px 14px', fontSize: 14, lineHeight: 1.6 }}>Ajoutez votre RIB et votre adresse dans <Link href="/commercial/compte" style={{ fontWeight: 600 }}>Mon compte</Link> : ils s’impriment sur vos factures.</p>}
        {data.factures.length === 0 ? <div className="ad-card"><EtatVide Icon={Receipt} texte="Pas encore de facture. La première apparaît au premier paiement d’un de vos clients." /></div>
          : data.factures.map((f, i) => <CarteFacture key={f.ref} f={f} ouvert={i === 0} pdf={`/api/commercial/factures/${f.ref}/pdf`} />)}
        <section className="ad-card">
          <TitreCarte Icon={Calculator}>Ce que rapporte chaque client</TitreCarte>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.8, color: '#3B4A47' }}><strong className="num">{pc(data.taux.premiereAnnee)}</strong> de ce que le client paie pour ses 12 premiers mois, puis <strong className="num">{pc(data.taux.renouvellement)}</strong> à chaque renouvellement.</p>
          <div className="ad-tblw"><table className="ad-tbl">
            <thead><tr><th>Offre</th><th>Prix par mois</th><th>Commission par mois</th><th>Prix par an</th><th>Commission si paiement annuel</th></tr></thead>
            <tbody>{PLANS.filter((p) => p.prix).map((p) => { const mois = p.prix! * 100, an = mois * PRIX.moisPayesParAn; return <tr key={p.code}><td style={{ fontWeight: 600 }}>{tr(p.nom)}</td><td><Dh c={mois} /></td><td><Dh c={mois * data.taux.premiereAnnee} /></td><td><Dh c={an} /></td><td style={{ fontWeight: 600 }}><Dh c={an * data.taux.premiereAnnee} /></td></tr> })}</tbody>
          </table></div>
        </section>
      </>}
    </PageCommercial>
  )
}
