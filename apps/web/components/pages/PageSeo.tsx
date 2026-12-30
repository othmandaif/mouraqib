// Page « fonction » (suivi mahakim, alertes, clients, facturation, assistant, actes, tarifs), en arabe ou en français.
// Composant serveur : aucun JavaScript client, FAQ en <details>. Contenu : ./contenu.ts · SEO : ./seo.ts.
import Link from 'next/link'
import { BoutonEssai, Site } from '@/components/site/Site'
import { ECRANS_PAGES, srcSetHd } from '@/components/site/accueilContenu'
import { ArrowLeft, Check, Plus } from 'lucide-react'
import { AR, FR, type Langue } from '@/components/landing/contenu'
import { WA, lienWa } from '@/components/landing/commun'
import { CSS } from '@/components/landing/styles'
import { PAGES_FONCTIONS, cheminPage, type PageId } from '@/lib/pagesPubliques'
import { GUIDES, cheminGuide } from '@/lib/guidesPublics'
import { GUIDES_TEXTES, UI_GUIDES } from '@/components/guides/contenu'
import { PAGES, UI } from './contenu'
import { CSS_PAGE } from './styles'
import { jsonLdPage } from './seo'

/** La page « tarifs » a sa propre mise en page : components/site/PageTarifs.tsx. */
export function PageSeo({ id, lang }: { id: PageId; lang: Langue }) {
  const p = PAGES[id][lang]
  const ui = UI[lang]
  const ar = lang === 'ar'
  const t = ar ? AR : FR
  const Fleche = ArrowLeft
  const accueil = ar ? '/' : '/fr'
  const autre = ar ? 'fr' : 'ar'
  const DEMO = lienWa(t.wa.demo)
  // JSON-LD : « < » échappé pour qu'aucun texte ne puisse fermer la balise <script>
  const json = JSON.stringify(jsonLdPage(id, lang)).replace(/</g, '\\u003c')
  // Guides qui renvoient vers cette page (maillage interne fonction ↔ guide)
  const guides = GUIDES.filter((g) => GUIDES_TEXTES[lang][g.id].fonctions.some((f) => f.id === id))

  const ecran = ECRANS_PAGES[id]?.[lang]
  return (
    <Site lang={lang} autre={cheminPage(id, autre)} rubrique="fonctions">
      <style>{CSS}</style>
      <style>{CSS_PAGE}</style>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
      <div className="lp" style={{ background: 'transparent', color: '#15201E' }}>

      {/* ── En-tête clair : fil d'Ariane, titre, accroche, autres fonctions, capture de l'écran ── */}
      <section className="st-hero" aria-labelledby="h1-page">
        <div className="st-wrap" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, textAlign: 'center' }}>
          <ol className="pg-fil" aria-label={ar ? 'مسار التصفح' : 'Fil d’Ariane'} style={{ justifyContent: 'center' }}>
            <li><Link href={accueil}>{ui.accueil}</Link></li>
            <li aria-hidden>{ar ? '‹' : '›'}</li>
            <li aria-current="page">{p.nav}</li>
          </ol>
          <span className="st-pastille">{p.pastille}</span>
          <h1 id="h1-page" className="st-h1" style={{ fontSize: 'clamp(30px, 4.2vw, 46px)', maxWidth: 900 }}>{p.h1}</h1>
          <p className="st-sous" style={{ maxWidth: 720 }}>{p.lead}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
            <BoutonEssai lang={lang} />
            <a href={DEMO} target="_blank" rel="noopener noreferrer" className="st-btn blanc">{WA}{ui.demo}</a>
          </div>
          <nav aria-label={ui.menu} className="st-sommaire">
            {PAGES_FONCTIONS.map((x) => (
              <Link key={x.id} href={cheminPage(x.id, lang)} aria-current={x.id === id ? 'page' : undefined} className={x.id === id ? 'mp-choix' : undefined}>{PAGES[x.id][lang].nav}</Link>
            ))}
          </nav>
          {ecran && (
            <figure className={`st-ecran${ecran.portrait ? ' portrait' : ''}`} style={{ maxWidth: ecran.portrait ? 320 : ecran.largeurMax ?? 1000, marginTop: 8 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ecran.src} srcSet={srcSetHd(ecran.src, ecran.portrait)}
                sizes={ecran.portrait ? '320px' : '(max-width: 1050px) calc(100vw - 48px), 1000px'} width={ecran.l} height={ecran.h} alt={p.h1} decoding="async" fetchPriority="high" />
            </figure>
          )}
        </div>
      </section>

      {/* ── Contenu ── */}
      <main className="lp-sec pg-main">
        <article className="lp-wrap pg-article">
          {p.blocs.map((b, i) => (
            <section key={b.h2} aria-labelledby={`b${i}`} className="pg-bloc">
              <h2 id={`b${i}`} className="pg-h2">{b.h2}</h2>
              {b.intro && <p className="pg-texte">{b.intro}</p>}
              {b.lien && <p className="pg-texte"><a href={b.lien.href} target="_blank" rel="noopener noreferrer" className="lp-lien">{b.lien.texte}</a></p>}
              {b.interne && <p className="pg-texte"><Link href={b.interne.href} className="lp-lien">{b.interne.texte}</Link></p>}
              {b.tableau && (
                <div className="pg-tableau" tabIndex={0} role="region" aria-labelledby={`b${i}`}>
                  <table>
                    <thead><tr>{b.tableau.entetes.map((e) => <th key={e} scope="col">{e}</th>)}</tr></thead>
                    <tbody>{b.tableau.lignes.map(([critere, ...cases]) => <tr key={critere}><th scope="row">{critere}</th>{cases.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              )}
              {b.puces && (
                <ul className="pg-puces">{b.puces.map((x) => <li key={x}><Check size={16} strokeWidth={3} color="#0E5A4E" aria-hidden /><span>{x}</span></li>)}</ul>
              )}
              {b.cartes && (
                <div className="pg-grille">{b.cartes.map((c) => <div key={c.h3} className="pg-carte"><h3>{c.h3}</h3><p>{c.texte}</p></div>)}</div>
              )}
              {b.image && (
                <figure className="pg-fig">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.image.src} srcSet={srcSetHd(b.image.src)} sizes="(max-width: 570px) calc(100vw - 74px), 494px" alt={b.image.alt} width={b.image.w} height={b.image.h} loading="lazy" decoding="async" />
                  <figcaption>{b.image.legende}</figcaption>
                </figure>
              )}
            </section>
          ))}

          <section aria-labelledby="faq" className="pg-bloc">
            <h2 id="faq" className="pg-h2">{ui.faq}</h2>
            <div className="lp-faq">
              {p.faq.map(({ q, r }) => (
                <details key={q} className="lp-carte">
                  <summary><h3>{q}</h3><Plus className="lp-chev" size={20} color="#0E5A4E" aria-hidden /></summary>
                  <p>{r}</p>
                </details>
              ))}
            </div>
          </section>

          <section aria-labelledby="voir" className="pg-bloc">
            <h2 id="voir" className="pg-h2">{ui.voirAussi}</h2>
            <div className="pg-voir">
              {p.voir.map((v) => (
                <Link key={v} href={cheminPage(v, lang)} className="pg-lien-carte">
                  <strong>{PAGES[v][lang].nav}</strong>
                  <span>{PAGES[v][lang].resume}</span>
                  <em>{ui.plus}<Fleche size={15} aria-hidden /></em>
                </Link>
              ))}
              {guides.map((g) => (
                <Link key={g.id} href={cheminGuide(g.id, lang)} className="pg-lien-carte">
                  <strong>{UI_GUIDES[lang].hubNav} · {GUIDES_TEXTES[lang][g.id].nav}</strong>
                  <span>{GUIDES_TEXTES[lang][g.id].resume}</span>
                  <em>{UI_GUIDES[lang].lire}<Fleche size={15} aria-hidden /></em>
                </Link>
              ))}
            </div>
          </section>

          <div className="lp-fin pg-cta">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <h2 className="lp-h2" style={{ color: '#FFFFFF', fontSize: 28 }}>{ui.cta}</h2>
              <p style={{ margin: 0, fontSize: 16, color: '#CFE5DD' }}>{ui.ctaTexte}</p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <BoutonEssai lang={lang} />
              <a href={DEMO} target="_blank" rel="noopener noreferrer" className="lp-btn fantome">{WA}{ui.demo}</a>
            </div>
          </div>
        </article>
      </main>

      </div>
    </Site>
  )
}
