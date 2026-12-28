'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { BarChart3, BellRing, CalendarCheck, LayoutDashboard, PhoneCall, Search, Users, Wallet, type LucideIcon } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useAuth } from '@/hooks/useAuth'
import { ErreurChargement, SqueletteKpis } from '@/components/ui/Chargement'
import { EtatVide, IconeRonde, TitreCarte, type Ton } from '@/components/ui/Visuels'
import { fmtDate } from '@/components/legal/DeadlineCard'
import { BadgeProspect, CODES_ETAT, Dh, Joindre, PageCommercial, libelleMois, useMiseAJour, type Etat } from './commun'
import { Fiche, messageAccroche } from './Fiche'

type Accueil = {
  mois: string; recompense: number; aRecevoir: number; totalGagne: number; rappels: number; libres: number
  aRappeler: { id: string; nom: string; ville: string; telephone: string; etat: Etat; rappelAt: string }[]
  contacts: { aujourdhui: number; mois: number }; parJour: { jour: string; n: number }[]; parEtat: Partial<Record<Etat, number>>
  clients: { total: number; enAttente: number; payants: number; aRelancer: number }
}

const CSS_ACCUEIL = `
.ac-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:14px;align-items:start}
.ac-jours{display:flex;align-items:flex-end;gap:6px;height:130px}
.ac-jours>span{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%;font-size:12px;color:#5E6B67}
.ac-jours i{width:100%;max-width:26px;border-radius:5px 5px 0 0;background:#0E5A4E}
`

function Kpi({ href, Icon, ton, titre, v, note }: { href: string; Icon: LucideIcon; ton?: Ton; titre: string; v: React.ReactNode; note: React.ReactNode }) {
  return <Link href={href} className="co-kpi"><IconeRonde Icon={Icon} ton={ton} taille={44} /><span><small>{titre}</small><strong>{v}</strong><small>{note}</small></span></Link>
}

export function AccueilCommercial() {
  const { user } = useAuth()
  const { data: d, error, refetch } = useApi<Accueil>('/commercial/accueil')
  const [ouvert, setOuvert] = useState<string | null>(null)
  const relire = useCallback(() => { refetch() }, [refetch])
  useMiseAJour(relire)
  const suivis = Object.values(d?.parEtat ?? {}).reduce((s, n) => s + n, 0)
  const maxJour = Math.max(1, ...(d?.parJour ?? []).map((j) => j.n))
  const maxEtat = Math.max(1, ...Object.values(d?.parEtat ?? {}))
  const inscrits = (d?.parEtat.INSCRIT ?? 0) + (d?.parEtat.CLIENT ?? 0)
  return (
    <PageCommercial Icon={LayoutDashboard} titre={`Bonjour ${user?.prenom ?? ''}`} sous="Vos rappels du jour, vos résultats et votre commission."
      action={<Link href="/commercial/avocats?vue=a_contacter" className="ad-btn p mp-action" style={{ minHeight: 48 }}><Search size={17} aria-hidden />Trouver un avocat à appeler</Link>}>
      <style>{CSS_ACCUEIL}</style>
      {error && !d ? <ErreurChargement quoi="Le tableau de bord" onReessayer={refetch} /> : !d ? <SqueletteKpis n={4} /> : <>
        <div className="co-kpis">
          <Kpi href="/commercial/factures" Icon={Wallet} titre={`Commission de ${libelleMois(d.mois)}`} v={<Dh c={d.recompense} />} note={<>Reste à recevoir : <Dh c={d.aRecevoir} /></>} />
          <Kpi href="/commercial/avocats?vue=rappels" Icon={BellRing} ton={d.rappels ? 'ambre' : 'ardoise'} titre="À rappeler aujourd’hui" v={<span className="num">{d.rappels}</span>} note={d.rappels ? 'Commencez par eux' : 'Personne n’attend'} />
          <Kpi href="/commercial/pipeline" Icon={PhoneCall} titre="Avocats contactés ce mois" v={<span className="num">{d.contacts.mois}</span>} note={<>Aujourd’hui : <span className="num">{d.contacts.aujourdhui}</span></>} />
          <Kpi href="/commercial/clients" Icon={Users} titre="Clients payants" v={<span className="num">{d.clients.payants}</span>} note={<><span className="num">{d.clients.enAttente}</span> en attente d’activation · <span className="num">{d.clients.aRelancer}</span> à relancer</>} />
        </div>

        <div className="ac-2">
          <section className="ad-card">
            <TitreCarte Icon={CalendarCheck}>Rappels du jour</TitreCarte>
            {d.aRappeler.length === 0 ? <EtatVide Icon={CalendarCheck} texte="Aucun rappel aujourd’hui." action={<Link className="ad-btn" href="/commercial/avocats?vue=a_contacter"><span className="num">{d.libres}</span> avocats libres</Link>} />
              : <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{d.aRappeler.map((p) => (
                <li key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: '1px solid #EEEAE1' }}>
                  <span style={{ flex: 1, minWidth: 0 }}><button type="button" className="co-nom" onClick={() => setOuvert(p.id)}><bdi>{p.nom}</bdi></button><span style={{ display: 'block', fontSize: 13, color: '#5E6B67' }}><bdi>{p.ville}</bdi> · <span className="num">{fmtDate(p.rappelAt)}</span></span></span>
                  <Joindre telephone={p.telephone} nom={p.nom} message={messageAccroche(user?.prenom)} />
                </li>))}</ul>}
            {d.rappels > d.aRappeler.length && <Link className="ad-btn" style={{ alignSelf: 'flex-start' }} href="/commercial/avocats?vue=rappels">Voir les {d.rappels} rappels</Link>}
          </section>

          <div style={{ display: 'grid', gap: 14 }}>
          <section className="ad-card">
            <TitreCarte Icon={BarChart3}>Votre pipeline</TitreCarte>
            {suivis === 0 ? <p style={{ margin: 0, fontSize: 15, color: '#5E6B67', lineHeight: 1.7 }}>Vous n’avez encore contacté personne.</p>
              : <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: '10px 12px', alignItems: 'center' }}>
                {CODES_ETAT.filter((e) => d.parEtat[e]).map((e) => <div key={e} style={{ display: 'contents' }}>
                  <BadgeProspect etat={e} />
                  <span aria-hidden style={{ height: 10, borderRadius: 5, background: '#0E5A4E', width: `${(d.parEtat[e]! / maxEtat) * 100}%` }} />
                  <strong className="num" style={{ fontWeight: 600 }}>{d.parEtat[e]}</strong>
                </div>)}
              </div>}
            {inscrits > 0 && <p style={{ margin: 0, fontSize: 14, color: '#3B4A47' }}>Taux de réussite : <strong className="num">{Math.round((inscrits / suivis) * 100)} %</strong> de vos avocats se sont inscrits.</p>}
          </section>

          <section className="ad-card">
            <TitreCarte Icon={PhoneCall}>Vos contacts sur 14 jours</TitreCarte>
            <div className="ac-jours" role="img" aria-label={`Avocats contactés chaque jour : ${d.parJour.map((j) => j.n).join(', ')}`}>
              {d.parJour.map((j) => <span key={j.jour} title={j.jour}><b className="num" style={{ fontWeight: 600, color: '#15201E' }}>{j.n || ''}</b><i style={{ height: j.n ? `${(j.n / maxJour) * 75}%` : 3, background: j.n ? undefined : '#E4E0D6' }} /><span className="num">{Number(j.jour.slice(8))}</span></span>)}
            </div>
          </section>
          </div>
        </div>
      </>}
      {ouvert && <Fiche key={ouvert} id={ouvert} onFermer={() => setOuvert(null)} onChange={relire} />}
    </PageCommercial>
  )
}
