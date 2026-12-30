// SEO du blog : métadonnées (canonical, hreflang ar-MA / fr-MA / x-default), JSON-LD (Blog, BlogPosting, fil d'Ariane,
// FAQPage identique à la FAQ affichée) et entrées du sitemap.
import type { Metadata } from 'next'
import type { Langue } from '@/components/landing/contenu'
import { SITE } from '@/lib/pagesPubliques'
import { ARTICLES, CATEGORIES, HUB_BLOG, cheminArticle, cheminBlog, entreeArticle, type ArticleId } from '@/lib/blog'
import { ARTICLES_TEXTES } from './contenu'
import { UI_BLOG } from './types'

const LOCALE = { ar: { loc: 'ar_MA', autre: 'fr_MA' }, fr: { loc: 'fr_MA', autre: 'ar_MA' } } as const
const INLANG = { ar: 'ar-MA', fr: 'fr-MA' } as const
const accueilAbs = (lang: Langue) => (lang === 'ar' ? SITE : `${SITE}/fr`)
const nomAccueil = (lang: Langue) => (lang === 'ar' ? 'ملفاتي' : 'MalafiPro')

function meta(titre: string, description: string, ar: string, fr: string, lang: Langue, type: 'website' | 'article', dates?: { pub: string; maj: string }): Metadata {
  const url = lang === 'ar' ? ar : fr
  return {
    title: { absolute: titre },
    description,
    alternates: { canonical: url, languages: { 'ar-MA': ar, 'fr-MA': fr, 'x-default': ar } },
    openGraph: {
      type, locale: LOCALE[lang].loc, alternateLocale: [LOCALE[lang].autre], url, siteName: 'MalafiPro — ملفاتي', title: titre, description,
      images: [{ url: '/og-malafipro.jpg', width: 1200, height: 630, alt: 'MalafiPro — ملفاتي' }],
      ...(dates ? { publishedTime: dates.pub, modifiedTime: dates.maj } : {}),
    },
    twitter: { card: 'summary_large_image', title: titre, description, images: ['/og-malafipro.jpg'] },
  }
}

export const metaBlog = (lang: Langue) => meta(UI_BLOG[lang].titre, UI_BLOG[lang].description, cheminBlog('ar'), cheminBlog('fr'), lang, 'website')
export const metaArticle = (id: ArticleId, lang: Langue) => {
  const a = ARTICLES_TEXTES[lang][id]
  const e = entreeArticle(id)
  return meta(a.titre, a.description, cheminArticle(id, 'ar'), cheminArticle(id, 'fr'), lang, 'article', { pub: e.date, maj: e.maj })
}

export function jsonLdBlog(lang: Langue) {
  const url = `${SITE}${cheminBlog(lang)}`
  const ui = UI_BLOG[lang]
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Blog', '@id': `${url}#blog`, url, name: ui.titre, description: ui.description, inLanguage: INLANG[lang],
        publisher: { '@id': `${SITE}/#organisation` }, isPartOf: { '@id': `${SITE}/#site` },
        blogPost: ARTICLES.map((a) => ({ '@type': 'BlogPosting', headline: ARTICLES_TEXTES[lang][a.id].h1, url: `${SITE}${cheminArticle(a.id, lang)}`, datePublished: a.date, dateModified: a.maj })),
      },
      {
        '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: nomAccueil(lang), item: accueilAbs(lang) },
          { '@type': 'ListItem', position: 2, name: ui.nav, item: url },
        ],
      },
    ],
  }
}

/** BlogPosting + fil d'Ariane + FAQPage. Auteur = l'organisation (aucun auteur individuel tant qu'un relecteur n'est pas confirmé). */
export function jsonLdArticle(id: ArticleId, lang: Langue) {
  const a = ARTICLES_TEXTES[lang][id]
  const e = entreeArticle(id)
  const ui = UI_BLOG[lang]
  const url = `${SITE}${cheminArticle(id, lang)}`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting', '@id': `${url}#article`, url, headline: a.h1, name: a.titre, description: a.description, inLanguage: INLANG[lang],
        datePublished: e.date, dateModified: e.maj, mainEntityOfPage: url, image: `${SITE}/og-malafipro.jpg`, articleSection: CATEGORIES[e.cat][lang],
        author: { '@id': `${SITE}/#organisation` }, publisher: { '@id': `${SITE}/#organisation` }, isPartOf: { '@id': `${SITE}${cheminBlog(lang)}#blog` },
        citation: a.sources.map((s) => s.url),
      },
      {
        '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: nomAccueil(lang), item: accueilAbs(lang) },
          { '@type': 'ListItem', position: 2, name: ui.nav, item: `${SITE}${cheminBlog(lang)}` },
          { '@type': 'ListItem', position: 3, name: a.nav, item: url },
        ],
      },
      { '@type': 'FAQPage', inLanguage: lang, mainEntity: a.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.r } })) },
    ],
  }
}

/** Entrées du sitemap : index + articles, une URL par langue avec les alternates réciproques. */
export const entreesSitemapBlog = () => {
  const paire = (ar: string, fr: string, maj: string, priority: number) => {
    const languages = { 'ar-MA': `${SITE}${ar}`, 'fr-MA': `${SITE}${fr}`, 'x-default': `${SITE}${ar}` }
    return [ar, fr].map((c) => ({ url: `${SITE}${c}`, lastModified: maj, changeFrequency: 'weekly' as const, priority, alternates: { languages } }))
  }
  return [
    ...paire(cheminBlog('ar'), cheminBlog('fr'), HUB_BLOG.maj, 0.7),
    ...ARTICLES.flatMap((a) => paire(cheminArticle(a.id, 'ar'), cheminArticle(a.id, 'fr'), a.maj, 0.6)),
  ]
}
