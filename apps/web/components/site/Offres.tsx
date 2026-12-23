// Cartes des offres (landing et page Tarifs), puis l'offre sur mesure. Composant serveur : prix au mois, paiement annuel en note.
// Prix et limites : lib/prix.ts, copie de apps/api/src/services/abonnements/offres.ts.
import { Check, MessageCircle, Minus, Phone } from 'lucide-react'
import { AR, FR, PRIX, type Langue } from '@/components/landing/contenu'
import { TEL, lienWa } from '@/components/landing/commun'
import { BoutonEssai } from './Site'

const num = (n: number) => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ')
const CODE = { gratuit: 'GRATUIT', solo: 'SOLO', cabinet: 'CABINET', premium: 'PREMIUM' } as const

/** `court` : sur l'accueil, sans l'offre sur mesure (elle a sa place sur la page Tarifs). */
export function Offres({ lang, court = false }: { lang: Langue; court?: boolean }) {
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
      <p className="st-note">
        {ar ? `الأداء السنوي: ${PRIX.moisPayesParAn} أشهر بدل 12 · بالتحويل أو الشيك · بدون التزام` : `Paiement annuel : ${PRIX.moisPayesParAn} mois payés sur 12 · par virement ou chèque · sans engagement`}
        <br />
        {ar ? 'لا نطلب أي بطاقة بنكية. نتصل بكم بعد التسجيل، نتحقق من صفتكم كمحامٍ ونفتح الحساب.' : 'Aucune carte bancaire demandée. Après l’inscription, nous vous appelons, vérifions votre qualité d’avocat et ouvrons le compte.'}
      </p>
      {!court && <SurMesure lang={lang} />}
    </>
  )
}

function SurMesure({ lang }: { lang: Langue }) {
  const t = lang === 'ar' ? AR : FR
  const l = t.tarifs.surMesure
  return (
    <section className="st-mesure" aria-labelledby="t-mesure">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="st-pastille" style={{ alignSelf: 'flex-start' }}>{l.pastille}</span>
        <h2 id="t-mesure">{l.titre}</h2>
        <p>{l.texte}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 4 }}>
          <a href={lienWa(t.wa.devis)} target="_blank" rel="noopener noreferrer" className="st-btn vert"><MessageCircle size={18} aria-hidden />{l.cta}</a>
          <a href={`tel:${TEL.replace(/\s/g, '')}`} className="st-btn blanc"><Phone size={18} aria-hidden /><span className="num">{TEL}</span></a>
        </div>
      </div>
      <ul className="st-coches">{l.points.map((x) => <li key={x}><Check size={18} strokeWidth={3} aria-hidden />{x}</li>)}</ul>
    </section>
  )
}
