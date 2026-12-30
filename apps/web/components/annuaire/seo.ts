// SEO de l'annuaire des avocats : métadonnées, données structurées et plan du site.
import type { Metadata, MetadataRoute } from 'next'
import type { Langue } from '@/components/landing/contenu'
import { SITE, encoder, metaPagePublique } from '@/lib/pagesPubliques'
import { DOMAINES, LANGUES, cheminAnnuaire, cheminFiche, cheminVille, villeParCode, type FichePublique, type VilleAnnuaire } from '@/lib/annuaire'
import { FR } from '@/lib/i18n/fr'
import { lirePlan } from './donnees'

/** En dessous, une page de ville n'apporte rien à Google : elle reste ouverte aux visiteurs, sans être indexée. */
export const FICHES_MIN = 3

export const nomFiche = (f: { nomAr: string | null; nomFr: string | null }, lang: Langue) => (lang === 'fr' ? f.nomFr ?? f.nomAr : f.nomAr ?? f.nomFr) ?? ''
export const nomVille = (code: string, lang: Langue) => villeParCode(code)?.[lang] ?? code
export const nomDomaine = (c: string, lang: Langue) => DOMAINES[c]?.[lang] ?? c
/** Barreau dans la langue de la page (nom écrit à la main : laissé tel quel). */
export const nomBarreau = (b: string, lang: Langue) => (lang === 'fr' ? FR[b] ?? b : b)
const url = (chemin: string) => `${SITE}${encoder(chemin)}`
const paire = (f: (l: Langue) => string) => ({ ar: encoder(f('ar')), fr: encoder(f('fr')) })
const NOINDEX = { robots: { index: false, follow: true } } satisfies Metadata

export const textesHub = (lang: Langue) => lang === 'ar'
  ? { titre: 'دليل المحامين بالمغرب حسب المدينة ومجال الممارسة | ملفاتي', h1: 'دليل المحامين بالمغرب', description: 'ابحثوا عن محامٍ بالمغرب بالاسم أو المدينة أو مجال الممارسة. بطاقات يكتبها المحامون بأنفسهم: الهيئة، اللغات، وطريقة الاتصال.' }
  : { titre: 'Annuaire des avocats au Maroc par ville et domaine | MalafiPro', h1: 'Annuaire des avocats au Maroc', description: 'Trouvez un avocat au Maroc par nom, ville ou domaine d’exercice. Des fiches écrites par les avocats eux-mêmes : barreau, langues, contact.' }
export const textesVille = (v: VilleAnnuaire, n: number, lang: Langue) => lang === 'ar'
  ? { titre: `محامون في ${v.ar}: دليل المحامين | ملفاتي`, h1: `محامون في ${v.ar}`, description: `بطاقات المحامين في ${v.ar}: الهيئة، مجالات الممارسة، اللغات وطريقة الاتصال.` }
  : { titre: `Avocats à ${v.fr} : annuaire | MalafiPro`, h1: `Avocats à ${v.fr}`, description: `${n > 1 ? `${n} avocats` : 'Avocats'} à ${v.fr} : barreau, domaines d’exercice, langues et contact.` }

export const metaHub = (lang: Langue, filtre: boolean): Metadata => {
  const t = textesHub(lang)
  return { ...metaPagePublique(lang, paire(cheminAnnuaire), t.titre, t.description), ...(filtre ? NOINDEX : {}) }
}
export const metaVille = (v: VilleAnnuaire, n: number, lang: Langue): Metadata => {
  const t = textesVille(v, n, lang)
  return { ...metaPagePublique(lang, paire((l) => cheminVille(l, v.code)), t.titre, t.description), ...(n < FICHES_MIN ? NOINDEX : {}) }
}
export const metaFiche = (f: FichePublique, lang: Langue): Metadata => {
  const barreau = f.barreau && nomBarreau(f.barreau, lang)
  const n = nomFiche(f, lang), v = nomVille(f.ville, lang), d = f.specialites.slice(0, 3).map((c) => nomDomaine(c, lang))
  const titre = lang === 'ar' ? `الأستاذ(ة) ${n}، محامٍ في ${v} | دليل ملفاتي` : `Maître ${n}, avocat à ${v} | Annuaire MalafiPro`
  const description = lang === 'ar'
    ? [`${n}، محامٍ في ${v}`, barreau, d.length ? `مجالات الممارسة: ${d.join('، ')}` : ''].filter(Boolean).join('. ') + '.'
    : [`${n}, avocat à ${v}`, barreau, d.length ? `Domaines : ${d.join(', ')}` : ''].filter(Boolean).join('. ') + '.'
  return metaPagePublique(lang, paire((l) => cheminFiche(l, f.slug)), titre, description)
}

export const filAnnuaire = (lang: Langue, suite: { nom: string; chemin?: string }[] = []) => [
  { nom: lang === 'ar' ? 'ملفاتي' : 'MalafiPro', chemin: lang === 'ar' ? '/' : '/fr' },
  { nom: lang === 'ar' ? 'دليل المحامين' : 'Annuaire des avocats', chemin: cheminAnnuaire(lang) as string | undefined }, ...suite]
const filLd = (lang: Langue, suite: { nom: string; chemin?: string }[]) => ({
  '@type': 'BreadcrumbList', itemListElement: filAnnuaire(lang, suite).map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.nom, ...(x.chemin ? { item: url(x.chemin) } : {}) })),
})

export const jsonLdListe = (lang: Langue, chemin: string, titre: string, fiches: { slug: string; nomAr: string | null; nomFr: string | null }[], suite: { nom: string; chemin?: string }[] = []) => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'CollectionPage', url: url(chemin), name: titre, inLanguage: lang, mainEntity: { '@type': 'ItemList', itemListElement: fiches.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: nomFiche(f, lang), url: url(cheminFiche(lang, f.slug)) })) } },
    filLd(lang, suite),
  ],
})
export const jsonLdFiche = (f: FichePublique, lang: Langue) => {
  const u = url(cheminFiche(lang, f.slug))
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'ProfilePage', url: u, inLanguage: lang, dateModified: f.updatedAt, mainEntity: {
        '@type': 'Person', '@id': `${u}#avocat`, name: nomFiche(f, lang), ...(f.nomAr && f.nomFr ? { alternateName: lang === 'ar' ? f.nomFr : f.nomAr } : {}),
        jobTitle: lang === 'ar' ? 'محامٍ' : 'Avocat', ...(f.barreau ? { memberOf: { '@type': 'Organization', name: nomBarreau(f.barreau, lang) } } : {}),
        address: { '@type': 'PostalAddress', addressLocality: nomVille(f.ville, lang), addressCountry: 'MA', ...(f.adresse ? { streetAddress: f.adresse } : {}) },
        ...(f.telephone ? { telephone: f.telephone } : {}), ...(f.email ? { email: f.email } : {}),
        knowsLanguage: f.langues, knowsAbout: f.specialites.map((c) => nomDomaine(c, lang)),
        ...(f.photo ? { image: photo(f, SITE) } : {}),
      } },
      filLd(lang, [{ nom: nomVille(f.ville, lang), chemin: cheminVille(lang, f.ville) }, { nom: nomFiche(f, lang) }]),
    ],
  }
}
/** Adresse de la photo ; la date force le navigateur à relire une photo changée. */
export const photo = (f: { slug: string; updatedAt: string }, base = '') => `${base}/api/annuaire/${f.slug}/photo?v=${Date.parse(f.updatedAt)}`

/** Entrées du plan du site. L'API peut être arrêtée pendant la construction de l'image : le plan part alors sans les fiches. */
export async function entreesSitemapAnnuaire(): Promise<MetadataRoute.Sitemap> {
  const plan = (await lirePlan().catch(() => null)) ?? []
  const langues = (f: (l: Langue) => string) => ({ languages: { 'ar-MA': url(f('ar')), 'fr-MA': url(f('fr')), 'x-default': url(f('ar')) } })
  const deux = (f: (l: Langue) => string, lastModified: string | undefined, priority: number) =>
    (['ar', 'fr'] as const).map((l) => ({ url: url(f(l)), ...(lastModified ? { lastModified } : {}), changeFrequency: 'weekly' as const, priority, alternates: langues(f) }))
  const parVille = new Map<string, string[]>()
  for (const f of plan) parVille.set(f.ville, [...(parVille.get(f.ville) ?? []), f.updatedAt])
  const derniere = (d: string[]) => d.reduce((a, b) => (a > b ? a : b))
  return [
    ...deux(cheminAnnuaire, plan.length ? derniere(plan.map((f) => f.updatedAt)) : undefined, 0.8),
    ...[...parVille].filter(([v, d]) => d.length >= FICHES_MIN && villeParCode(v)).flatMap(([v, d]) => deux((l) => cheminVille(l, v), derniere(d), 0.6)),
    ...plan.flatMap((f) => deux((l) => cheminFiche(l, f.slug), f.updatedAt, 0.5)),
  ]
}
export const languesFiche = (codes: string[], lang: Langue) => codes.map((c) => { const l = LANGUES.find((x) => x[0] === c); return l ? l[lang === 'ar' ? 1 : 2] : c })
