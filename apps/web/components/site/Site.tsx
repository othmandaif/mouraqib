// Habillage du site public : en-tête clair (navigation courte), pied de page riche en liens. Composants serveur.
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft, Globe, Mail, Menu, UserRound } from 'lucide-react'
import type { Langue } from '@/components/landing/contenu'
import { Logo, WA, EMAIL, TEL, lienWa } from '@/components/landing/commun'
import { PAGES } from '@/components/pages/contenu'
import { GUIDES_TEXTES, UI_GUIDES } from '@/components/guides/contenu'
import { PAGES_FONCTIONS, cheminPage, encoder, pagesConfiancePubliees } from '@/lib/pagesPubliques'
import { GUIDES, cheminGuide, cheminHub } from '@/lib/guidesPublics'
import { cheminCalcul } from '@/lib/outilsPublics'
import { ORDRE_TYPES, TYPES, cheminHubJur, cheminMahakim, cheminType } from '@/lib/juridictions'
import { ARTICLES, cheminArticle, cheminBlog } from '@/lib/blog'
import { cheminAnnuaire } from '@/lib/annuaire'
import { cheminLois } from '@/lib/lois'
import { ARTICLES_TEXTES } from '@/components/blog/contenu'
import { CSS_SITE } from './styles'

export const POLICE = {
  ar: "var(--font-plex-ar), var(--font-plex), sans-serif",
  fr: "var(--font-plex), var(--font-plex-ar), sans-serif",
}

export type Rubrique = 'accueil' | 'fonctions' | 'tarifs' | 'blog' | 'lois' | 'guides' | 'tribunaux'

const TXT = {
  ar: {
    fonctions: 'المزايا', tarifs: 'الأسعار', blog: 'المدونة', lois: 'القوانين', guides: 'الأدلة', tribunaux: 'محاكم المغرب', connexion: 'الدخول',
    essai: 'حساب مجاني', menu: 'القائمة', autre: 'Français', autreCourt: 'FR',
    pied: {
      slogan: 'ملفاتي برنامج مغربي لتسيير مكاتب المحاماة: متابعة محاكم، الآجال، تنبيهات واتساب، الموكلون والفواتير. مستقل عن وزارة العدل وعن بوابة محاكم الرسمية.',
      produit: 'البرنامج', blog: 'من المدونة', ressources: 'أدلة عملية', tribunaux: 'محاكم المغرب', tousArticles: 'كل المقالات', tousGuides: 'كل الأدلة', annuaire: 'دليل المحاكم كاملاً',
      inscription: 'طلب التسجيل', droits: 'كل الحقوق محفوظة',
    },
  },
  fr: {
    fonctions: 'Fonctionnalités', tarifs: 'Tarifs', blog: 'Blog', lois: 'Lois', guides: 'Guides', tribunaux: 'Tribunaux', connexion: 'Connexion',
    essai: 'Compte gratuit', menu: 'Menu', autre: 'العربية', autreCourt: 'ع',
    pied: {
      slogan: 'MalafiPro est un logiciel marocain de gestion de cabinet d’avocat : suivi mahakim, délais, alertes WhatsApp, clients et factures. Indépendant du ministère de la Justice et du portail officiel mahakim.',
      produit: 'Le logiciel', blog: 'Du blog', ressources: 'Guides pratiques', tribunaux: 'Tribunaux du Maroc', tousArticles: 'Tous les articles', tousGuides: 'Tous les guides', annuaire: 'Annuaire complet des tribunaux',
      inscription: 'Créer un compte', droits: 'Tous droits réservés',
    },
  },
} as const

export const accueil = (lang: Langue) => (lang === 'ar' ? '/' : '/fr')
export const ancreFonctions = (lang: Langue) => (lang === 'ar' ? '#المزايا' : '#fonctions')
export const lienInscription = (lang: Langue) => (lang === 'ar' ? '/register' : '/fr/register')

/** Bouton d'inscription (compte gratuit, ou `offre` choisie sur la page des tarifs) : lien simple vers la page /register (deux étapes, puis page de suivi de la demande). */
export function BoutonEssai({ lang, className = 'st-btn action', offre, children }: { lang: Langue; className?: string; offre?: string; children?: ReactNode }) {
  const Fleche = ArrowLeft // flèche « suite » : retournée en LTR par globals.css (html[dir=ltr] .lucide-arrow-left)
  return (
    <a href={`${lienInscription(lang)}${offre && offre !== 'GRATUIT' ? `?offre=${offre}` : ''}`} rel="nofollow" className={className.includes('action') ? `${className} mp-action` : className}>
      {children ?? <>{TXT[lang].essai}<Fleche size={18} aria-hidden /></>}
    </a>
  )
}

/** En-tête unique du site public (accueil, fonctions, blog, guides, tribunaux, pages légales) : mêmes 6 entrées partout. */
export function EnTete({ lang, autre, rubrique }: { lang: Langue; autre: string; rubrique?: Rubrique }) {
  const t = TXT[lang]
  const autreLang = lang === 'ar' ? 'fr' : 'ar'
  const liens: [Rubrique, string, string][] = [
    ['fonctions', `${accueil(lang)}${ancreFonctions(lang)}`, t.fonctions],
    ['tarifs', cheminPage('tarifs', lang), t.tarifs],
    ['blog', cheminBlog(lang), t.blog],
    ['lois', cheminLois(lang), t.lois],
    ['guides', cheminHub(lang), t.guides],
    ['tribunaux', cheminHubJur(lang), t.tribunaux],
  ]
  return (
    <header className="st-tete">
      <div className="st-wrap st-barre">
        {/* prefetch={false} sur les liens vers l'accueil (logo, « fonctions ») : sur l'accueil, ils préchargeaient la page elle-même 4 fois */}
        <Link href={accueil(lang)} prefetch={false} aria-label="MalafiPro"><Logo /></Link>
        <nav aria-label={t.menu} className="st-nav">
          {liens.map(([r, href, l]) => <Link key={r} href={href} prefetch={r === 'fonctions' ? false : undefined} aria-current={rubrique === r ? 'page' : undefined}>{l}</Link>)}
        </nav>
        <div className="st-actions">
          {/* prefetch={false} : l'autre langue a son propre layout racine, la page est rechargée de toute façon */}
          <Link href={autre} prefetch={false} hrefLang={autreLang} lang={autreLang} className="st-langue" aria-label={t.autre}>
            <Globe size={17} aria-hidden /><span className="long">{t.autre}</span>
          </Link>
          {/* aria-label : sur mobile seule l'icône reste visible (audit link-name). prefetch={false} : /login n'est chargé qu'au clic
              (avant, chaque page publique préchargeait /login et /register en RSC, avec leurs fichiers JavaScript). */}
          <Link href={lang === 'ar' ? '/login' : '/fr/login'} prefetch={false} rel="nofollow" className="st-connexion" aria-label={t.connexion}><UserRound size={18} aria-hidden /><span>{t.connexion}</span></Link>
          <BoutonEssai lang={lang} className="st-btn action petit" />
          <details className="st-menu">
            <summary aria-label={t.menu}><Menu size={20} aria-hidden /></summary>
            <div>
              {liens.map(([r, href, l]) => <Link key={r} href={href} prefetch={r === 'fonctions' ? false : undefined} aria-current={rubrique === r ? 'page' : undefined}>{l}</Link>)}
              <Link href={lang === 'ar' ? '/login' : '/fr/login'} prefetch={false} rel="nofollow">{t.connexion}</Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  )
}

/** Pied de page : marque et contact, puis quatre colonnes de liens internes (logiciel, blog, guides, tribunaux). */
export function PiedDePage({ lang, autre }: { lang: Langue; autre: string }) {
  const t = TXT[lang]
  const p = t.pied
  const ar = lang === 'ar'
  const DEMO = lienWa(ar ? 'السلام عليكم، أنا محامٍ وأريد عرضاً مجانياً لملفاتي.' : 'Bonjour, je suis avocat(e) et je souhaite une démo de MalafiPro.')
  return (
    <footer className="st-pied">
      <div className="st-wrap">
        <div className="st-pied-grille">
          <div className="st-pied-marque">
            <Logo sombre />
            <p style={{ margin: 0 }}>{p.slogan}</p>
            <a href={`mailto:${EMAIL}`}><Mail size={18} aria-hidden /><span dir="ltr">{EMAIL}</span></a>
            <a href={DEMO} target="_blank" rel="noopener noreferrer">{WA}<span className="num">{TEL}</span></a>
          </div>
          <nav aria-labelledby="pied-produit">
            <h2 id="pied-produit">{p.produit}</h2>
            <ul>
              {PAGES_FONCTIONS.map((x) => <li key={x.id}><Link href={cheminPage(x.id, lang)}>{PAGES[x.id][lang].nav}</Link></li>)}
              <li><a href={lienInscription(lang)} rel="nofollow">{p.inscription}</a></li>
            </ul>
          </nav>
          <nav aria-labelledby="pied-blog">
            <h2 id="pied-blog">{p.blog}</h2>
            <ul>
              {ARTICLES.slice(0, 6).map((a) => <li key={a.id}><Link href={cheminArticle(a.id, lang)}>{ARTICLES_TEXTES[lang][a.id].nav}</Link></li>)}
              <li><Link href={cheminLois(lang)} style={{ fontWeight: 700 }}>{t.lois === 'Lois' ? 'Lois marocaines' : 'القوانين المغربية'}</Link></li>
              <li><Link href={cheminBlog(lang)} style={{ fontWeight: 700 }}>{p.tousArticles}</Link></li>
            </ul>
          </nav>
          <nav aria-labelledby="pied-guides">
            <h2 id="pied-guides">{p.ressources}</h2>
            <ul>
              {GUIDES.map((g) => <li key={g.id}><Link href={cheminGuide(g.id, lang)}>{GUIDES_TEXTES[lang][g.id].nav}</Link></li>)}
              <li><Link href={cheminHub(lang)} style={{ fontWeight: 700 }}>{p.tousGuides}</Link></li>
            </ul>
          </nav>
          <nav aria-labelledby="pied-trib">
            <h2 id="pied-trib">{p.tribunaux}</h2>
            <ul>
              <li><Link href={cheminMahakim(lang)} style={{ fontWeight: 700 }}>{ar ? 'محاكم تتبع الملفات (mahakim.ma)' : 'Mahakim.ma : suivi de dossier'}</Link></li>
              <li><Link href={cheminCalcul(lang)} style={{ fontWeight: 700 }}>{ar ? 'حساب أجل الاستئناف' : 'Calcul du délai d’appel'}</Link></li>
              {ORDRE_TYPES.map((ty) => <li key={ty}><Link href={cheminType(ty, lang)}>{TYPES[ty][lang]}</Link></li>)}
              <li><Link href={encoder(cheminAnnuaire(lang))} style={{ fontWeight: 700 }}>{ar ? 'دليل المحامين بالمغرب' : 'Annuaire des avocats'}</Link></li>
              <li><Link href={cheminHubJur(lang)} style={{ fontWeight: 700 }}>{p.annuaire}</Link></li>
            </ul>
          </nav>
        </div>
        <div className="st-pied-bas">
          <span>© <span className="num">{new Date().getFullYear()}</span> MalafiPro · {p.droits}</span>
          <nav aria-label={ar ? 'روابط قانونية' : 'Liens légaux'}>
            {pagesConfiancePubliees().map((x) => <Link key={x.ar} href={ar ? x.ar : x.fr}>{ar ? x.titreAr : x.titreFr}</Link>)}
            <Link href={autre} hrefLang={ar ? 'fr' : 'ar'}>{t.autre}</Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}

/** Page complète du site public. `autre` = adresse de la même page dans l'autre langue. */
export function Site({ lang, autre, rubrique, json, children }: { lang: Langue; autre: string; rubrique?: Rubrique; json?: object; children: ReactNode }) {
  return (
    <div className="st" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} style={{ fontFamily: POLICE[lang] }}>
      <style>{CSS_SITE}</style>
      {json && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json).replace(/</g, '\\u003c') }} />}
      <EnTete lang={lang} autre={autre} rubrique={rubrique} />
      <main>{children}</main>
      <PiedDePage lang={lang} autre={autre} />
      {/* Page des tarifs : chaque offre a déjà son bouton, la barre flottante masquerait les prix */}
      {rubrique !== 'tarifs' && <BoutonEssai lang={lang} className="st-btn action st-flot" />}
    </div>
  )
}
