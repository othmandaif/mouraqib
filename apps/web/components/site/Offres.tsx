// Cartes des offres (landing et page Tarifs), puis l'hébergement chez le client (prix sur mesure). Composant serveur : prix au mois, paiement annuel en note.
// Prix et limites : lib/prix.ts, copie de apps/api/src/services/abonnements/offres.ts.
import { Check, MessageCircle, Minus, Phone } from 'lucide-react'
import { AR, FR, PRIX, type Langue } from '@/components/landing/contenu'
import { TEL, lienWa } from '@/components/landing/commun'
import { BoutonEssai } from './Site'

const num = (n: number) => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ')
const CODE = { gratuit: 'GRATUIT', solo: 'SOLO', cabinet: 'CABINET', premium: 'PREMIUM' } as const

export function Offres({ lang }: { lang: Langue }) {
  const t = lang === 'ar' ? AR : FR
  const T = t.tarifs
  const ar = lang === 'ar'
  return (
    <>
      <div className="st-prix">
        {T.offres.map((o) => {
          const mois = PRIX[o.id].mois
          return (
            <article key={o.id} className={`st-offre ${o.populaire ? 'pop sombre' : ''}`} aria-labelledby={`offre-${o.id}`}>
              {o.populaire && <span className="st-ruban">{ar ? 'ننصح به' : 'Recommandé'}</span>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <h3 id={`offre-${o.id}`}>{o.nom}</h3>
                <span className="pour">{o.pour}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="st-montant"><b className="num">{num(mois)}</b><span>{T.parMois}</span></div>
                {/* Montant réellement facturé : le prix est affiché au mois, le paiement peut être annuel */}
                <span className="st-an">
                  {!mois ? (ar ? 'بلا مدة محددة' : 'Sans limite de durée')
                    : ar ? <>أو <span className="num">{num(mois * PRIX.moisPayesParAn)}</span> درهماً في السنة</> : <>ou <span className="num">{num(mois * PRIX.moisPayesParAn)}</span> DH par an</>}
                </span>
              </div>
              <BoutonEssai lang={lang} offre={CODE[o.id]} className={`st-btn ${o.populaire ? 'action' : 'blanc'}`}>{o.cta}</BoutonEssai>
              {o.avant && <strong className="st-avant">{o.avant}</strong>}
              <ul className="st-coches">
                {o.inclus.map((x) => <li key={x}><Check size={16} strokeWidth={3} aria-hidden />{x}</li>)}
                {o.sans && <li className="sans"><Minus size={16} strokeWidth={3} aria-hidden />{o.sans}</li>}
              </ul>
            </article>
          )
        })}
      </div>
      <ChezVous lang={lang} />
      <p className="st-note">
        {ar ? `الأداء السنوي: ${PRIX.moisPayesParAn} أشهر بدل 12 · بالتحويل أو الشيك · بدون التزام` : `Paiement annuel : ${PRIX.moisPayesParAn} mois payés sur 12 · par virement ou chèque · sans engagement`}
        <br />
        <strong>{ar ? `أول اشتراك سنوي: نرجع لكم المبلغ كاملاً إن طلبتم ذلك خلال ${PRIX.joursRemboursement} يوماً من الأداء` : `Premier abonnement annuel : remboursé en totalité sur demande dans les ${PRIX.joursRemboursement} jours suivant le paiement`}</strong>
        <br />
        {ar ? 'لا نطلب أي بطاقة بنكية. نتصل بكم بعد التسجيل، نتحقق من صفتكم كمحامٍ ونفتح الحساب.' : 'Aucune carte bancaire demandée. Après l’inscription, nous vous appelons, vérifions votre qualité d’avocat et ouvrons le compte.'}
      </p>
    </>
  )
}

/** Sous les quatre offres : MalafiPro installé sur le serveur du cabinet, sur devis. */
function ChezVous({ lang }: { lang: Langue }) {
  const t = lang === 'ar' ? AR : FR
  const l = t.tarifs.surMesure
  return (
    <section className="st-chez" aria-labelledby="t-chez">
      <div className="st-chez-dessin" aria-hidden><Serveur /><span>{l.schema}</span></div>
      <div className="st-chez-texte">
        <span className="st-pastille" style={{ alignSelf: 'flex-start' }}>{l.pastille}</span>
        <h3 id="t-chez">{l.titre}</h3>
        <p>{l.texte}</p>
        <ul className="st-coches">{l.points.map((x) => <li key={x}><Check size={16} strokeWidth={3} aria-hidden />{x}</li>)}</ul>
      </div>
      <div className="st-chez-prix">
        <strong>{l.prix}</strong>
        <span>{l.prixNote}</span>
        <a href={lienWa(t.wa.devis)} target="_blank" rel="noopener noreferrer" className="st-btn vert"><MessageCircle size={18} aria-hidden />{l.cta}</a>
        <a href={`tel:${TEL.replace(/\s/g, '')}`} className="st-btn blanc"><Phone size={18} aria-hidden /><span className="num">{TEL}</span></a>
      </div>
    </section>
  )
}

/** Un cabinet (toit, murs) qui garde son serveur et ses dossiers à l'intérieur. */
const Serveur = () => (
  <svg viewBox="0 0 220 176" width="220" height="176" fill="none">
    <path d="M24 80 110 26l86 54v84a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8z" fill="#0E5A4E" />
    <path d="M10 84 110 20l100 64" stroke="#2E8B6E" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    {[78, 106, 134].map((y, i) => (
      <g key={y}>
        <rect x="46" y={y} width="78" height="23" rx="6" fill="#F5F3EE" />
        <circle cx="58" cy={y + 11.5} r="3.6" fill="#2E8B6E" /><circle cx="69" cy={y + 11.5} r="3.6" fill={i === 1 ? '#2E8B6E' : '#CDE5DD'} />
        <path d={`M86 ${y + 11.5}h28`} stroke="#8C877C" strokeWidth="3" strokeLinecap="round" />
      </g>
    ))}
    <path d="M134 115a5 5 0 0 1 5-5h10l5 6h15a5 5 0 0 1 5 5v31a5 5 0 0 1-5 5h-30a5 5 0 0 1-5-5z" fill="#9FE0C6" />
    <path d="m146 137 6 6 11-12" stroke="#083B34" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
