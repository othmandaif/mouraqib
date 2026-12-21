// Page « Lois marocaines » (arabe : /القوانين-المغربية, français : /fr/lois-marocaines) : une carte par texte,
// avec sa référence, ce qu'il couvre, les questions récurrentes, les articles du blog liés et la source officielle.
import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import type { Langue } from '@/components/landing/contenu'
import { Site, accueil, BoutonEssai } from '@/components/site/Site'
import { Fil } from '@/components/blog/PagesBlog'
import { ARTICLES_TEXTES } from '@/components/blog/contenu'
import { SOURCES } from '@/components/blog/types'
import { CATEGORIES, cheminArticle, cheminBlog } from '@/lib/blog'
import { HUB_LOIS, LOIS, cheminLois } from '@/lib/lois'
import { SITE } from '@/lib/pagesPubliques'
import { LOIS_TEXTES, UI_LOIS } from './contenu'

const CSS = `
.lo-grille{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
.lo-carte{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:20px;padding:24px;display:flex;flex-direction:column;gap:12px;scroll-margin-top:90px}
.lo-carte h2{margin:0;font-size:22px;line-height:1.4;color:#083B34}
.lo-ref{font-size:14px;color:#0B4A40;background:#E3F0EC;border-radius:10px;padding:6px 10px;align-self:flex-start}
.lo-carte p{margin:0;font-size:16px;line-height:1.85;color:#3B4A47}
.lo-carte h3{margin:6px 0 0;font-size:14px;color:#5E6B67;font-weight:600}
.lo-themes{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.lo-themes li{font-size:14px;padding:6px 12px;border-radius:999px;background:#F5F3EE;border:1px solid #EEEAE1}
.lo-plan{margin:0;padding-inline-start:20px;display:flex;flex-direction:column;gap:4px;font-size:14.5px;line-height:1.7;color:#3B4A47}
.lo-cabinet{margin:4px 0 0;padding:12px 14px;border-radius:12px;background:#E3F0EC;border:1px solid #CDE5DD;font-size:14.5px;line-height:1.8;color:#15201E}
.lo-cabinet strong{color:#0B4A40}
.lo-arts{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.lo-arts a{display:inline-flex;align-items:center;gap:6px;color:#0E5A4E;font-weight:600;min-height:32px}
.lo-src{margin-top:auto;padding-top:12px;border-top:1px solid #EEEAE1;font-size:14px}
.lo-src a{display:inline-flex;align-items:center;gap:6px;color:#5E6B67;min-height:32px}
@media (max-width:900px){.lo-grille{grid-template-columns:1fr}}
`

export function metaLois(lang: Langue): Metadata {
  const ui = UI_LOIS[lang]
  const url = cheminLois(lang)
  return {
    title: { absolute: ui.titre }, description: ui.description,
    alternates: { canonical: url, languages: { 'ar-MA': cheminLois('ar'), 'fr-MA': cheminLois('fr'), 'x-default': cheminLois('ar') } },
    openGraph: { type: 'website', url, title: ui.titre, description: ui.description, siteName: 'MalafiPro — ملفاتي', images: [{ url: '/og-malafipro.jpg', width: 1200, height: 630 }] },
  }
}

function jsonLd(lang: Langue) {
  const ui = UI_LOIS[lang]
  return {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: ui.h1, description: ui.description, inLanguage: lang === 'ar' ? 'ar-MA' : 'fr-MA',
    url: `${SITE}${cheminLois(lang)}`, dateModified: HUB_LOIS.maj,
    hasPart: LOIS.map((l) => ({ '@type': 'Legislation', name: LOIS_TEXTES[lang][l.id].nom, legislationIdentifier: LOIS_TEXTES[lang][l.id].reference, legislationJurisdiction: 'MA' })),
  }
}

export function PageLois({ lang }: { lang: Langue }) {
  const ui = UI_LOIS[lang]
  const ar = lang === 'ar'
  return (
    <Site lang={lang} autre={cheminLois(ar ? 'fr' : 'ar')} rubrique="lois" json={jsonLd(lang)}>
      <style>{CSS}</style>
      <div className="st-page-tete">
        <div className="st-wrap">
          <Fil lang={lang} items={[{ nom: ar ? 'ملفاتي' : 'MalafiPro', href: accueil(lang) }, { nom: ui.nav }]} />
          <h1 className="st-page-h1">{ui.h1}</h1>
          <p className="st-lead" style={{ marginTop: 12 }}>{ui.lead}</p>
          <nav className="st-cats" aria-label={ui.sommaire}>
            {LOIS.map((l) => <a key={l.id} href={`#${l.id}`}>{LOIS_TEXTES[lang][l.id].nom}</a>)}
          </nav>
        </div>
      </div>
      <div className="st-sec" style={{ paddingTop: 40 }}>
        <div className="st-wrap lo-grille">
          {LOIS.map((l) => {
            const x = LOIS_TEXTES[lang][l.id]
            return (
              <section key={l.id} id={l.id} className="lo-carte" aria-labelledby={`h-${l.id}`}>
                <span className="st-pastille" style={{ alignSelf: 'flex-start' }}>{CATEGORIES[l.cat][lang]}</span>
                <h2 id={`h-${l.id}`}>{x.nom}</h2>
                <span className="lo-ref"><strong>{ui.reference}{ar ? ':' : ' :'}</strong> {x.reference}</span>
                <p>{x.resume}</p>
                <h3>{ui.themes}</h3>
                <ul className="lo-themes">{x.themes.map((t) => <li key={t}>{t}</li>)}</ul>
                {x.plan && <>
                  <h3>{ui.plan}</h3>
                  <ol className="lo-plan">{x.plan.map((t) => <li key={t}>{t}</li>)}</ol>
                </>}
                <p className="lo-cabinet"><strong>{ui.cabinet}{ar ? ':' : ' :'}</strong> {x.cabinet}</p>
                {l.articles.length > 0 && <>
                  <h3>{ui.articles}</h3>
                  <ul className="lo-arts">{l.articles.map((a) => <li key={a}><Link href={cheminArticle(a, lang)}>{ARTICLES_TEXTES[lang][a].nav}<ArrowLeft size={15} aria-hidden /></Link></li>)}</ul>
                </>}
                <div className="lo-src"><a href={SOURCES.adala.url} target="_blank" rel="noopener noreferrer">{ui.source}<ExternalLink size={14} aria-hidden /></a></div>
              </section>
            )
          })}
        </div>
        <div className="st-wrap" style={{ marginTop: 40, display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
          <Link href={cheminBlog(lang)} className="st-btn blanc">{ar ? 'كل مقالات المدونة' : 'Tous les articles du blog'}</Link>
          <BoutonEssai lang={lang} />
        </div>
      </div>
    </Site>
  )
}
