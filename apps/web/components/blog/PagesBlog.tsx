// Pages du blog juridique : index (articles groupés par catégorie) et article. Composants serveur, aucun JavaScript client
// (sauf la fenêtre d'inscription commune au site). Habillage : components/site/Site.tsx.
import Link from 'next/link'
import { ArrowLeft, Check, ExternalLink, Lightbulb, Plus } from 'lucide-react'
import type { Langue } from '@/components/landing/contenu'
import { PAGES } from '@/components/pages/contenu'
import { cheminPage } from '@/lib/pagesPubliques'
import { ARTICLES, CATEGORIES, ORDRE_CATEGORIES, cheminArticle, cheminBlog, cheminCategorie, entreeArticle, type ArticleId } from '@/lib/blog'
import { cheminLois } from '@/lib/lois'
import { BoutonEssai, Site, accueil } from '@/components/site/Site'
import { ARTICLES_TEXTES } from './contenu'
import { UI_BLOG } from './types'
import { jsonLdArticle, jsonLdBlog } from './seo'

const MOIS = {
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
}
/** Date AAAA-MM-JJ → « 21 décembre 2026 » (chiffres isolés en LTR). */
function DateLisible({ iso, lang }: { iso: string; lang: Langue }) {
  const [a, m, j] = iso.split('-').map(Number)
  return <time dateTime={iso}><span className="num">{j}</span> {MOIS[lang][m - 1]} <span className="num">{a}</span></time>
}

export function CarteArticle({ id, lang }: { id: ArticleId; lang: Langue }) {
  const e = entreeArticle(id)
  const a = ARTICLES_TEXTES[lang][id]
  return (
    <Link href={cheminArticle(id, lang)} className="st-art">
      <span className="cat">{CATEGORIES[e.cat][lang]}</span>
      <h3>{a.h1}</h3>
      <p>{a.resume}</p>
      <span className="meta"><DateLisible iso={e.date} lang={lang} /> · {UI_BLOG[lang].minutes(a.lecture)}</span>
    </Link>
  )
}

export function Fil({ lang, items }: { lang: Langue; items: { nom: string; href?: string }[] }) {
  return (
    <ol className="st-fil" aria-label={UI_BLOG[lang].fil}>
      {items.map((it, i) => (
        <li key={it.nom} style={{ display: 'contents' }}>
          {i > 0 && <span aria-hidden>{lang === 'ar' ? '‹' : '›'}</span>}
          {it.href ? <Link href={it.href}>{it.nom}</Link> : <span aria-current="page">{it.nom}</span>}
        </li>
      ))}
    </ol>
  )
}

export function IndexBlog({ lang }: { lang: Langue }) {
  const ui = UI_BLOG[lang]
  const autre = cheminBlog(lang === 'ar' ? 'fr' : 'ar')
  const cats = ORDRE_CATEGORIES.filter((c) => ARTICLES.some((a) => a.cat === c))
  return (
    <Site lang={lang} autre={autre} rubrique="blog" json={jsonLdBlog(lang)}>
      <div className="st-page-tete">
        <div className="st-wrap">
          <Fil lang={lang} items={[{ nom: lang === 'ar' ? 'ملفاتي' : 'MalafiPro', href: accueil(lang) }, { nom: ui.nav }]} />
          <h1 className="st-page-h1">{ui.h1}</h1>
          <p className="st-lead" style={{ marginTop: 12 }}>{ui.lead}</p>
          <nav className="st-cats" aria-label={lang === 'ar' ? 'التصنيفات' : 'Catégories'}>
            {cats.map((c) => (
              <a key={c} href={`#${c}`}>{CATEGORIES[c][lang]} <span className="nb num">{ARTICLES.filter((a) => a.cat === c).length}</span></a>
            ))}
          </nav>
        </div>
      </div>
      <div className="st-sec" style={{ paddingTop: 48 }}>
        <div className="st-wrap" style={{ display: 'flex', flexDirection: 'column', gap: 48 }}>
          {/* À la une (article le plus récent) et accès aux textes de loi */}
          <div className="st-une">
            {(() => { const a0 = ARTICLES[0]; const t0 = ARTICLES_TEXTES[lang][a0.id]; return (
              <Link href={cheminArticle(a0.id, lang)} className="st-une-art">
                <span className="cat">{lang === 'ar' ? 'جديد' : 'À la une'} · {CATEGORIES[a0.cat][lang]}</span>
                <h2>{t0.h1}</h2>
                <p>{t0.resume}</p>
                <span className="st-lien">{lang === 'ar' ? 'اقرؤوا المقال' : 'Lire l’article'}<ArrowLeft size={16} aria-hidden /></span>
              </Link>
            ) })()}
            <Link href={cheminLois(lang)} className="st-une-lois">
              <strong>{lang === 'ar' ? 'القوانين المغربية' : 'Lois marocaines'}</strong>
              <span>{lang === 'ar' ? 'المسطرة المدنية، مدونة الأسرة، الالتزامات والعقود، التجارة، الشغل والكراء: مرجع كل نص والمقالات التي تشرحه.' : 'Procédure civile, Moudawana, DOC, commerce, travail et baux : la référence de chaque texte et les articles qui l’expliquent.'}</span>
              <span className="st-lien">{lang === 'ar' ? 'تصفّحوا القوانين' : 'Parcourir les lois'}<ArrowLeft size={16} aria-hidden /></span>
            </Link>
          </div>
          {cats.map((c) => (
            <section key={c} id={c} className="st-groupe" aria-labelledby={`cat-${c}`}>
              <h2 id={`cat-${c}`}>{CATEGORIES[c][lang]}</h2>
              <div className="st-articles">
                {ARTICLES.filter((a) => a.cat === c).map((a) => <CarteArticle key={a.id} id={a.id} lang={lang} />)}
              </div>
            </section>
          ))}
        </div>
      </div>
    </Site>
  )
}

export function PageArticle({ id, lang }: { id: ArticleId; lang: Langue }) {
  const ui = UI_BLOG[lang]
  const a = ARTICLES_TEXTES[lang][id]
  const e = entreeArticle(id)
  const ar = lang === 'ar'
  const Fleche = ArrowLeft
  const autre = cheminArticle(id, ar ? 'fr' : 'ar')
  // Articles liés : même catégorie d'abord, puis les plus récents
  const lies = [...ARTICLES.filter((x) => x.cat === e.cat && x.id !== id), ...ARTICLES.filter((x) => x.cat !== e.cat)].slice(0, 3)

  return (
    <Site lang={lang} autre={autre} rubrique="blog" json={jsonLdArticle(id, lang)}>
      <div className="st-page-tete">
        <div className="st-wrap" style={{ maxWidth: 1180 }}>
          <Fil lang={lang} items={[
            { nom: ar ? 'ملفاتي' : 'MalafiPro', href: accueil(lang) },
            { nom: ui.nav, href: cheminBlog(lang) },
            { nom: CATEGORIES[e.cat][lang], href: cheminCategorie(e.cat, lang) },
          ]} />
          <h1 className="st-page-h1" style={{ maxWidth: 860 }}>{a.h1}</h1>
          <p className="st-lead" style={{ marginTop: 12, maxWidth: 820 }}>{a.resume}</p>
          <div className="st-meta">
            <span>{ui.publie} <DateLisible iso={e.date} lang={lang} /></span>
            {e.maj !== e.date && <span>{ui.maj} <DateLisible iso={e.maj} lang={lang} /></span>}
            <span>{ui.minutes(a.lecture)}</span>
          </div>
        </div>
      </div>

      <div className="st-sec" style={{ paddingTop: 40 }}>
        <div className="st-wrap st-article-grille">
          <article className="st-prose">
            <section className="st-retenir" aria-labelledby="retenir">
              <h2 id="retenir"><Lightbulb size={20} color="#0E5A4E" aria-hidden />{ui.aRetenir}</h2>
              <ul>{a.aRetenir.map((p) => <li key={p}><Check size={16} strokeWidth={3} aria-hidden /><span>{p}</span></li>)}</ul>
            </section>

            {a.sections.map((s, i) => (
              <section key={s.h2} aria-labelledby={`s${i}`}>
                <h2 id={`s${i}`}>{s.h2}</h2>
                {s.paras?.map((p) => <p key={p}>{p}</p>)}
                {s.puces && <ul>{s.puces.map((p) => <li key={p}><Check size={16} strokeWidth={3} aria-hidden /><span>{p}</span></li>)}</ul>}
              </section>
            ))}

            <section aria-labelledby="faq">
              <h2 id="faq">{ui.faq}</h2>
              <div className="st-faq" style={{ margin: 0 }}>
                {a.faq.map(({ q, r }) => (
                  <details key={q}>
                    <summary><h3>{q}</h3><Plus size={20} aria-hidden /></summary>
                    <p>{r}</p>
                  </details>
                ))}
              </div>
            </section>

            <section aria-labelledby="sources">
              <h2 id="sources">{ui.sources}</h2>
              <p style={{ fontSize: 15 }}>{ui.sourcesTexte}</p>
              <ul className="st-sources">
                {a.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.nom}<ExternalLink size={14} aria-hidden style={{ marginInlineStart: 6 }} /></a></li>)}
              </ul>
            </section>

            <p className="st-note">{ui.avertissement}</p>
          </article>

          <aside className="st-cote" aria-label={ui.sommaire}>
            <nav className="st-cote-carte" aria-labelledby="sommaire">
              <h2 id="sommaire">{ui.sommaire}</h2>
              <ol>
                <li><a href="#retenir">{ui.aRetenir}</a></li>
                {a.sections.map((s, i) => <li key={s.h2}><a href={`#s${i}`}>{s.h2}</a></li>)}
                <li><a href="#faq">{ui.faq}</a></li>
              </ol>
            </nav>
            <div className="st-cote-cta">
              <strong>{ui.ctaTitre}</strong>
              <p>{ui.ctaTexte}</p>
              <BoutonEssai lang={lang} />
              {a.fonction && (
                <Link href={cheminPage(a.fonction, lang)} style={{ color: '#E3F0EC', fontSize: 14, fontWeight: 600, display: 'inline-flex', gap: 6, alignItems: 'center', minHeight: 44 }}>
                  {ui.fonction} : {PAGES[a.fonction][lang].nav}<Fleche size={15} aria-hidden />
                </Link>
              )}
            </div>
          </aside>
        </div>
      </div>

      <section className="st-sec blanc" aria-labelledby="lies">
        <div className="st-wrap" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <h2 id="lies" className="st-h2" style={{ fontSize: 28 }}>{ui.lies}</h2>
          <div className="st-articles">{lies.map((x) => <CarteArticle key={x.id} id={x.id} lang={lang} />)}</div>
          <p style={{ margin: 0 }}><Link href={cheminBlog(lang)} className="st-lien">{ui.tous}<Fleche size={16} aria-hidden /></Link></p>
        </div>
      </section>
    </Site>
  )
}
