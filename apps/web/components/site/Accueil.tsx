// Landing (arabe sur /, français sur /fr), structure inspirée d'avocatpro.ma avec le style MalafiPro :
// héros centré (mot-clé « mahakim ») → parcours d'inscription → une section et une capture par fonctionnalité
// → offres → blog → FAQ → appel final. Composant serveur, sans JavaScript ; captures en lazy-loading sauf le héros.
// Textes : components/site/accueilContenu.ts. Pas de faux témoignages ni de chiffres inventés.
import Link from 'next/link'
import { ArrowLeft, Check, Plus } from 'lucide-react'
import { AR, FR, type Langue } from '@/components/landing/contenu'
import { WA, lienWa } from '@/components/landing/commun'
import { cheminPage } from '@/lib/pagesPubliques'
import { cheminGuide } from '@/lib/guidesPublics'
import { ARTICLES, CATEGORIES, cheminArticle, cheminBlog } from '@/lib/blog'
import { ARTICLES_TEXTES } from '@/components/blog/contenu'
import { UI_BLOG } from '@/components/blog/types'
import { BoutonEssai, Site } from './Site'
import { Offres } from './Offres'
import { ECRAN_HERO, FAQ_ACCUEIL, FONCTIONS, TXT_ACCUEIL, type Ecran, type Fonction } from './accueilContenu'

/** Questions de la landing : aussi utilisées par le JSON-LD FAQPage de la page. */
export const faqAccueil = (lang: Langue) => FAQ_ACCUEIL[lang]

const lienFonction = (f: Fonction, lang: Langue) => ('page' in f.lien ? cheminPage(f.lien.page, lang) : cheminGuide(f.lien.guide, lang))

/** Capture d'écran encadrée (fenêtre claire), chargée en différé sauf pour le héros. */
function Capture({ e, alt, prioritaire }: { e: Ecran; alt: string; prioritaire?: boolean }) {
  return (
    <figure className={`st-ecran${e.portrait ? ' portrait' : ''}`} style={e.largeurMax ? { maxWidth: e.largeurMax, justifySelf: 'center' } : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={e.src} srcSet={e.srcPetit ? `${e.srcPetit} ${e.portrait ? 300 : 640}w, ${e.src} ${e.l}w` : undefined}
        sizes={e.portrait ? '(max-width: 900px) 70vw, 340px' : '(max-width: 900px) calc(100vw - 48px), 640px'}
        width={e.l} height={e.h} alt={alt} decoding="async"
        {...(prioritaire ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} />
    </figure>
  )
}

export function Accueil({ lang, restants }: { lang: Langue; restants: number | null }) {
  const x = TXT_ACCUEIL[lang]
  const t = lang === 'ar' ? AR : FR
  const ar = lang === 'ar'
  const Fleche = ArrowLeft // retournée en LTR par globals.css
  const ub = UI_BLOG[lang]
  const autre = ar ? '/fr' : '/'
  const derniers = ARTICLES.slice(0, 3)

  return (
    <Site lang={lang} autre={autre} rubrique="accueil">
      {/* ── Héros : titre centré (mot-clé mahakim), deux boutons, capture du tableau de bord ── */}
      <section className="st-hero st-hero-centre" aria-labelledby="h1">
        <div className="st-wrap" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22, textAlign: 'center' }}>
          <span className="st-pastille">{x.pastille}</span>
          <h1 id="h1" className="st-h1">{x.h1a} <em>{x.h1b}</em>{x.h1c}</h1>
          <p className="st-sous">{x.sous}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
            <BoutonEssai lang={lang} />
            <a href={lienWa(t.wa.demo)} target="_blank" rel="noopener noreferrer" className="st-btn blanc">{WA}{x.demo}</a>
          </div>
          <Capture e={ECRAN_HERO} alt={x.altHero} prioritaire />
        </div>
      </section>

      {/* ── Parcours : ce qui se passe après l'inscription ── */}
      <section className="st-sec blanc" aria-labelledby="t-parcours" style={{ paddingTop: 64, paddingBottom: 64 }}>
        <div className="st-wrap">
          <div className="st-titre">
            <span className="st-pastille">{x.parcoursPastille}</span>
            <h2 id="t-parcours" className="st-h2">{x.parcoursTitre}</h2>
            <p className="st-lead">{x.parcoursLead}</p>
          </div>
          <ol className="st-parcours">
            {x.parcours.map(([h, p], i) => <li key={h}><span className="n num">{i + 1}</span><strong>{h}</strong><span>{p}</span></li>)}
          </ol>
        </div>
      </section>

      {/* ── Fonctionnalités : une section et une capture chacune ── */}
      <section id={ar ? 'المزايا' : 'fonctions'} className="st-sec" aria-labelledby="t-fn" style={{ paddingBottom: 32 }}>
        <div className="st-wrap">
          <div className="st-titre">
            <span className="st-pastille">{x.fnPastille}</span>
            <h2 id="t-fn" className="st-h2">{x.fnTitre}</h2>
            <p className="st-lead">{x.fnLead}</p>
          </div>
          <nav aria-label={x.sommaire} className="st-sommaire">
            {FONCTIONS.map((f) => <a key={f.id} href={`#f-${f.id}`}>{f[lang].pastille}</a>)}
          </nav>
        </div>
      </section>
      {FONCTIONS.map((f, i) => {
        const c = f[lang]
        return (
          <section key={f.id} id={`f-${f.id}`} className={`st-fonc${i % 2 ? ' inverse' : ' fond'}`} aria-labelledby={`t-${f.id}`}>
            <div className="st-wrap st-fonc-grille">
              <div className="st-fonc-texte">
                <span className="st-pastille">{c.pastille}</span>
                <h2 id={`t-${f.id}`}>{c.h2}</h2>
                <p>{c.p}</p>
                <ul>{c.puces.map((p) => <li key={p}><Check size={18} strokeWidth={2.6} aria-hidden />{p}</li>)}</ul>
                <Link href={lienFonction(f, lang)} className="st-lien">{c.lien}<Fleche size={16} aria-hidden /></Link>
              </div>
              <Capture e={f.ecran} alt={c.alt} />
            </div>
          </section>
        )
      })}

      {/* ── Offres (dont l'installation chez le cabinet) ── */}
      <section id={ar ? 'الأسعار' : 'tarifs'} className="st-sec blanc" aria-labelledby="t-prix">
        <div className="st-wrap">
          <div className="st-titre">
            <span className="st-pastille">{x.prixPastille}</span>
            <h2 id="t-prix" className="st-h2">{x.prixTitre}</h2>
            <p className="st-lead">{x.prixLead}</p>
          </div>
          <Offres lang={lang} restants={restants} court />
          <p style={{ textAlign: 'center', margin: '8px 0 0' }}><Link href={cheminPage('tarifs', lang)} className="st-lien">{x.comparer}<Fleche size={16} aria-hidden /></Link></p>
        </div>
      </section>

      {/* ── Derniers articles du blog ── */}
      <section className="st-sec" aria-labelledby="t-blog">
        <div className="st-wrap">
          <div className="st-titre">
            <span className="st-pastille">{x.blogPastille}</span>
            <h2 id="t-blog" className="st-h2">{x.blogTitre}</h2>
            <p className="st-lead">{x.blogLead}</p>
          </div>
          <div className="st-articles">
            {derniers.map((a) => {
              const art = ARTICLES_TEXTES[lang][a.id]
              return (
                <Link key={a.id} href={cheminArticle(a.id, lang)} className="st-art">
                  <span className="cat">{CATEGORIES[a.cat][lang]}</span>
                  <h3>{art.h1}</h3>
                  <p>{art.resume}</p>
                  <span className="meta">{ub.minutes(art.lecture)}</span>
                </Link>
              )
            })}
          </div>
          <p style={{ textAlign: 'center', margin: '20px 0 0' }}><Link href={cheminBlog(lang)} className="st-lien">{ub.tous}<Fleche size={16} aria-hidden /></Link></p>
        </div>
      </section>

      {/* ── Questions fréquentes ── */}
      <section id={ar ? 'الأسئلة' : 'faq'} className="st-sec blanc" aria-labelledby="t-faq">
        <div className="st-wrap">
          <div className="st-titre"><h2 id="t-faq" className="st-h2">{x.faqTitre}</h2></div>
          <div className="st-faq">
            {faqAccueil(lang).map(({ q, r }) => (
              <details key={q}>
                <summary><h3>{q}</h3><Plus size={20} aria-hidden /></summary>
                <p>{r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Appel final ── */}
      <section className="st-wrap" style={{ paddingTop: 72, paddingBottom: 72 }} aria-labelledby="t-fin">
        <div className="st-sombre st-fin">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h2 id="t-fin">{x.finTitre}</h2>
            <p>{x.finTexte}</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <BoutonEssai lang={lang} />
            <a href={lienWa(t.wa.demo)} target="_blank" rel="noopener noreferrer" className="st-btn blanc">{WA}{x.demo}</a>
          </div>
        </div>
      </section>
    </Site>
  )
}
