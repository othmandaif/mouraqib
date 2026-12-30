// SEO de l'annuaire des juridictions : métadonnées (canonical, hreflang ar-MA / fr-MA / x-default), JSON-LD (CollectionPage /
// WebPage + Courthouse, fil d'Ariane, FAQPage identique à la FAQ affichée) et entrées du sitemap.
import type { Metadata } from 'next'
import type { Langue } from '@/components/landing/contenu'
import { SITE } from '@/lib/pagesPubliques'
import {
  JURIDICTIONS, MAJ_JURIDICTIONS, ORDRE_TYPES, TYPES, cheminHubJur, cheminJur, cheminType, duType, juridiction, type Juridiction, type TypeJur, CASSATION, PAGE_MAHAKIM, cheminMahakim,
} from '@/lib/juridictions'
import { faqHub, faqJuridiction, faqMahakim, faqType } from './faq'

const LOCALE = { ar: { loc: 'ar_MA', autre: 'fr_MA' }, fr: { loc: 'fr_MA', autre: 'ar_MA' } } as const
const INLANG = { ar: 'ar-MA', fr: 'fr-MA' } as const
const NOM_HUB = { ar: 'محاكم المغرب', fr: 'Tribunaux du Maroc' } as const
const accueil = (lang: Langue) => (lang === 'ar' ? SITE : `${SITE}/fr`)

function meta(titre: string, description: string, ar: string, fr: string, lang: Langue): Metadata {
  const url = lang === 'ar' ? ar : fr
  return {
    title: { absolute: titre },
    description,
    alternates: { canonical: url, languages: { 'ar-MA': ar, 'fr-MA': fr, 'x-default': ar } },
    openGraph: {
      type: 'website', locale: LOCALE[lang].loc, alternateLocale: [LOCALE[lang].autre], url, siteName: 'MalafiPro — ملفاتي', title: titre, description,
      images: [{ url: '/og-malafipro.jpg', width: 1200, height: 630, alt: 'MalafiPro — ملفاتي' }],
    },
    twitter: { card: 'summary_large_image', title: titre, description, images: ['/og-malafipro.jpg'] },
  }
}

const textesHub = (lang: Langue) => lang === 'ar'
  ? { titre: 'محاكم المغرب: تتبع الملفات حسب المحكمة (2026) | ملفاتي', description: `دليل ${JURIDICTIONS.length} محكمة ومركزاً قضائياً كما في بوابة محاكم: الاسم الدقيق لكل محكمة، محكمة الاستئناف التابعة لها، ورمز الملف لتتبع ملفكم.` }
  : { titre: 'Tribunaux du Maroc : suivi de dossier par juridiction (2026)', description: `Annuaire des ${JURIDICTIONS.length} juridictions du portail mahakim : libellé exact, cour d’appel de rattachement et code du dossier pour suivre une affaire.` }

const textesType = (t: TypeJur, lang: Langue) => {
  const ty = TYPES[t]
  return lang === 'ar'
    ? { titre: `تتبع ملفات ${ty.ar} بالمغرب (2026) | ملفاتي`, description: `${duType(t).length} من ${ty.ar} كما في بوابة محاكم، حسب محكمة الاستئناف: الاسم الدقيق لكل محكمة ورمز الملف لتتبع ملفكم.` }
    : { titre: `${ty.fr} du Maroc : suivi de dossier (2026) | MalafiPro`, description: `Les ${duType(t).length} ${ty.fr.toLowerCase()} du portail mahakim, par cour d’appel : libellé exact et code du dossier pour suivre une affaire.` }
}

const textesJur = (j: Juridiction, lang: Langue) => {
  const p = j.parent ? juridiction(j.parent) : undefined
  return lang === 'ar'
    ? { titre: `تتبع ملفات ${j.nomAr} (2026) | ملفاتي`, description: `كيف تتبعون ملفاً في ${j.nomAr} عبر بوابة محاكم: التسمية الدقيقة في كل لائحة، رمز الملف${p ? `، ومحكمة الاستئناف (${p.nomAr})` : ''}.` }
    : { titre: `Suivi de dossier : ${j.nomFr}`, description: `Suivre un dossier (${j.nomFr}) sur le portail mahakim : libellé exact dans chaque liste, code du dossier${p ? ` et cour d’appel (${p.nomFr})` : ''}.` }
}

export const metaHubJur = (lang: Langue) => { const t = textesHub(lang); return meta(t.titre, t.description, cheminHubJur('ar'), cheminHubJur('fr'), lang) }
export const metaType = (t: TypeJur, lang: Langue) => { const x = textesType(t, lang); return meta(x.titre, x.description, cheminType(t, 'ar'), cheminType(t, 'fr'), lang) }
export const metaJur = (j: Juridiction, lang: Langue) => { const x = textesJur(j, lang); return meta(x.titre, x.description, cheminJur(j, 'ar'), cheminJur(j, 'fr'), lang) }

const faqLd = (url: string, lang: Langue, faq: { q: string; r: string }[]) => ({
  '@type': 'FAQPage', '@id': `${url}#faq`, inLanguage: lang, mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.r } })),
})
const filLd = (url: string, items: { nom: string; url: string }[]) => ({
  '@type': 'BreadcrumbList', '@id': `${url}#fil`, itemListElement: items.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.nom, item: x.url })),
})
const page = (type: string, url: string, lang: Langue, titre: string, description: string, extra: object = {}) => ({
  '@type': type, '@id': `${url}#page`, url, name: titre, description, inLanguage: INLANG[lang], dateModified: MAJ_JURIDICTIONS,
  isPartOf: { '@id': `${SITE}/#site` }, publisher: { '@id': `${SITE}/#organisation` }, breadcrumb: { '@id': `${url}#fil` }, ...extra,
})
const base = (lang: Langue) => [{ nom: lang === 'ar' ? 'ملفاتي' : 'MalafiPro', url: accueil(lang) }, { nom: NOM_HUB[lang], url: `${SITE}${cheminHubJur(lang)}` }]

export function jsonLdHubJur(lang: Langue) {
  const url = `${SITE}${cheminHubJur(lang)}`
  const t = textesHub(lang)
  return { '@context': 'https://schema.org', '@graph': [page('CollectionPage', url, lang, t.titre, t.description), filLd(url, base(lang)), faqLd(url, lang, faqHub(lang))] }
}

export function jsonLdType(ty: TypeJur, lang: Langue) {
  const url = `${SITE}${cheminType(ty, lang)}`
  const t = textesType(ty, lang)
  return {
    '@context': 'https://schema.org',
    '@graph': [page('CollectionPage', url, lang, t.titre, t.description), filLd(url, [...base(lang), { nom: TYPES[ty][lang], url }]), faqLd(url, lang, faqType(ty, lang))],
  }
}

export function jsonLdJuridiction(j: Juridiction, lang: Langue) {
  const url = `${SITE}${cheminJur(j, lang)}`
  const t = textesJur(j, lang)
  // La juridiction elle-même : nom et ville seulement (aucune adresse précise n'est connue)
  const about = {
    '@type': 'Courthouse', name: lang === 'ar' ? j.nomAr : j.nomFr, alternateName: lang === 'ar' ? j.nomFr : j.nomAr,
    address: { '@type': 'PostalAddress', addressLocality: lang === 'ar' ? j.villeAr : j.villeFr, addressCountry: 'MA' },
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      page('WebPage', url, lang, t.titre, t.description, { about }),
      filLd(url, [...base(lang), { nom: TYPES[j.type][lang], url: `${SITE}${cheminType(j.type, lang)}` }, { nom: lang === 'ar' ? j.nomAr : j.nomFr, url }]),
      faqLd(url, lang, faqJuridiction(j, lang)),
    ],
  }
}

/** Entrées du sitemap : index, pages de type et juridictions, chacune en arabe et en français avec alternates réciproques. */
export function entreesSitemapJuridictions() {
  const paire = (ar: string, fr: string, priority: number) => {
    const languages = { 'ar-MA': `${SITE}${ar}`, 'fr-MA': `${SITE}${fr}`, 'x-default': `${SITE}${ar}` }
    return [ar, fr].map((c) => ({ url: `${SITE}${c}`, lastModified: MAJ_JURIDICTIONS, changeFrequency: 'monthly' as const, priority, alternates: { languages } }))
  }
  return [
    ...paire(cheminMahakim('ar'), cheminMahakim('fr'), 0.9).map((e) => ({ ...e, lastModified: PAGE_MAHAKIM.maj, changeFrequency: 'weekly' as const })),
    ...paire(cheminHubJur('ar'), cheminHubJur('fr'), 0.7),
    ...paire(cheminJur(CASSATION, 'ar'), cheminJur(CASSATION, 'fr'), 0.6),
    ...ORDRE_TYPES.flatMap((t) => paire(cheminType(t, 'ar'), cheminType(t, 'fr'), 0.6)),
    ...JURIDICTIONS.flatMap((j) => paire(cheminJur(j, 'ar'), cheminJur(j, 'fr'), 0.5)),
  ]
}

// ── Cour de cassation (page à part : absente des listes de mahakim) ──
const textesCass = (lang: Langue) => lang === 'ar'
  ? { titre: 'محكمة النقض: تتبع ملف الطعن بالنقض | ملفاتي MalafiPro', description: 'محكمة النقض بالرباط لا تظهر في لوائح «تتبع الملفات» ببوابة محاكم. كيف تتابعون ملف الطعن بالنقض وأجله من تاريخ تبليغ القرار الاستئنافي.' }
  : { titre: 'Cour de cassation : suivre un pourvoi | MalafiPro', description: 'La Cour de cassation (Rabat) ne figure pas dans les listes du suivi de dossiers de mahakim. Comment suivre un pourvoi et son délai à partir de la notification de l’arrêt d’appel.' }
export const metaCassation = (lang: Langue) => { const t = textesCass(lang); return meta(t.titre, t.description, cheminJur(CASSATION, 'ar'), cheminJur(CASSATION, 'fr'), lang) }
export function jsonLdCassation(lang: Langue, faq: { q: string; r: string }[]) {
  const url = `${SITE}${cheminJur(CASSATION, lang)}`
  const t = textesCass(lang)
  const about = { '@type': 'Courthouse', name: lang === 'ar' ? CASSATION.nomAr : CASSATION.nomFr, alternateName: lang === 'ar' ? CASSATION.nomFr : CASSATION.nomAr, address: { '@type': 'PostalAddress', addressLocality: lang === 'ar' ? CASSATION.villeAr : CASSATION.villeFr, addressCountry: 'MA' } }
  return { '@context': 'https://schema.org', '@graph': [page('WebPage', url, lang, t.titre, t.description, { about }), filLd(url, [...base(lang), { nom: lang === 'ar' ? CASSATION.nomAr : CASSATION.nomFr, url }]), faqLd(url, lang, faq)] }
}

// ───────── Page « محاكم تتبع الملفات » / « Mahakim.ma : suivi de dossier » ─────────
const textesMahakim = (lang: Langue) => lang === 'ar'
  ? { titre: 'محاكم تتبع الملفات mahakim.ma: تتبع ملفك برقمه (2026) | ملفاتي', description: 'بوابة محاكم mahakim.ma هي البوابة الرسمية لوزارة العدل لتتبع الملفات. أدخلوا رقم ملفكم (السنة/الرمز/الرقم) واعرفوا مجاناً نوع الملف والتسمية الدقيقة للمحكمة.' }
  : { titre: 'Mahakim.ma suivi de dossier : suivre une affaire au tribunal (2026)', description: 'Mahakim.ma est le portail officiel de la Justice pour suivre un dossier. Saisissez le numéro (année/code/numéro) et trouvez gratuitement le type de dossier et la juridiction exacte.' }

export const metaMahakim = (lang: Langue) => { const t = textesMahakim(lang); return meta(t.titre, t.description, cheminMahakim('ar'), cheminMahakim('fr'), lang) }

export function jsonLdMahakim(lang: Langue) {
  const url = `${SITE}${cheminMahakim(lang)}`
  const t = textesMahakim(lang)
  const outil = {
    '@type': 'WebApplication', '@id': `${url}#outil`, name: lang === 'ar' ? 'مساعد تتبع الملفات في محاكم' : 'Assistant de suivi de dossier mahakim',
    url, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Web', inLanguage: INLANG[lang], isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'MAD' }, publisher: { '@id': `${SITE}/#organisation` },
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${url}#page`, url, name: t.titre, description: t.description, inLanguage: INLANG[lang], dateModified: PAGE_MAHAKIM.maj,
        isPartOf: { '@id': `${SITE}/#site` }, publisher: { '@id': `${SITE}/#organisation` }, breadcrumb: { '@id': `${url}#fil` }, mainEntity: { '@id': `${url}#outil` } },
      outil,
      { '@type': 'BreadcrumbList', '@id': `${url}#fil`, itemListElement: [
        { '@type': 'ListItem', position: 1, name: lang === 'ar' ? 'ملفاتي' : 'MalafiPro', item: accueil(lang) },
        { '@type': 'ListItem', position: 2, name: lang === 'ar' ? 'محاكم تتبع الملفات' : 'Mahakim.ma suivi de dossier', item: url },
      ] },
      { '@type': 'FAQPage', '@id': `${url}#faq`, inLanguage: lang, mainEntity: faqMahakim(lang).map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.r } })) },
    ],
  }
}
