// Cartes des offres (landing et page Tarifs). Composant serveur, sans animation : prix au mois, paiement annuel en note.
// Prix : PRIX (components/landing/contenu.ts), copie de apps/api/src/services/abonnements/offres.ts.
// `restants` = places fondateurs restantes (null si l'API ne répond pas, 0 = offre fondateurs terminée).
import { Check, MessageCircle, Server } from 'lucide-react'
import { AR, FR, PRIX, type Langue } from '@/components/landing/contenu'
import { lienWa } from '@/components/landing/commun'
import { BoutonEssai } from './Site'

const num = (n: number) => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ')

export function Offres({ lang, restants, court = false }: { lang: Langue; restants: number | null; court?: boolean }) {
  const t = lang === 'ar' ? AR : FR
  const T = t.tarifs
  const ar = lang === 'ar'
  const fondateur = restants !== 0
  return (
    <>
      <div className="st-prix">
        {T.offres.map((o) => {
          const local = o.id === 'surMesure'
          const p = o.id === 'surMesure' ? null : PRIX[o.id]
          const inclus = court ? o.inclus.slice(0, 3) : o.inclus
          return (
            <article key={o.id} className={`st-offre ${o.populaire ? 'pop' : ''} ${local ? 'sombre' : ''}`} aria-labelledby={`offre-${o.id}`}>
              {o.populaire && <span className="st-ruban">{ar ? 'الأكثر اختياراً' : 'Le plus choisi'}</span>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <h3 id={`offre-${o.id}`} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{local && <Server size={20} aria-hidden />}{o.nom}</h3>
                <span className="pour">{o.pour}</span>
              </div>
              {p ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {fondateur && <span className="st-badge">{T.fondateurBadge(restants)}</span>}
                  <div className="st-montant"><b className="num">{num(fondateur ? p.fondateur : p.mois)}</b><span>{T.parMois}</span></div>
                  <span style={{ fontSize: 14, color: '#5E6B67' }}>
                    {fondateur ? <>{T.prixNormal} <s className="num">{num(p.mois)}</s> {T.dh} · {T.fondateurNote}</> : T.parJour(Math.round(p.mois / 30))}
                  </span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="st-montant"><b>{T.surDevis}</b></div>
                  <span style={{ fontSize: 14, color: '#CFE5DD', lineHeight: 1.6 }}>{T.surDevisNote}</span>
                </div>
              )}
              <ul className="st-coches">
                {inclus.map((x) => <li key={x}><Check size={16} strokeWidth={3} aria-hidden />{x}</li>)}
              </ul>
              {local ? (
                <a href={lienWa(t.wa.devis)} target="_blank" rel="noopener noreferrer" className="st-btn blanc"><MessageCircle size={18} aria-hidden />{o.cta}</a>
              ) : (
                <BoutonEssai lang={lang} className={`st-btn ${o.populaire ? 'action' : 'blanc'}`}>{o.cta}</BoutonEssai>
              )}
            </article>
          )
        })}
      </div>
      <p className="st-note">
        {ar ? `الأداء السنوي: ${PRIX.moisPayesParAn} أشهر بدل 12 · بالتحويل أو الشيك · بدون التزام` : `Paiement annuel : ${PRIX.moisPayesParAn} mois payés sur 12 · par virement ou chèque · sans engagement`}
      </p>
    </>
  )
}
