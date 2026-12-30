// Document HTML commun aux deux layouts racines :
// - app/(site)/layout.tsx → <html lang="ar" dir="rtl"> (landing arabe, connexion, espace connecté) ;
// - app/fr/layout.tsx     → <html lang="fr" dir="ltr"> (landing française et futures pages /fr/…).
// lang/dir sont ainsi corrects dans le HTML envoyé par le serveur (SEO), sans attendre le JavaScript.
// Passer d'une racine à l'autre (/ ↔ /fr) recharge la page entière : normal pour un changement de langue.
import type { Metadata, Viewport } from 'next'
import { SITE, PAGES_FONCTIONS, PAGES_CONFIANCE } from '@/lib/pagesPubliques'
import { HUB_GUIDES } from '@/lib/guidesPublics'
import { HUB_BLOG } from '@/lib/blog'
import { HUB_LOIS } from '@/lib/lois'
import { RACINE_AR } from '@/lib/annuaire'
import { HUB_JURIDICTIONS, PAGE_MAHAKIM } from '@/lib/juridictions'
import { PAGE_CALCUL } from '@/lib/outilsPublics'

// Pages publiques arabes : leur langue est dans l'adresse, comme / et /fr. /login, /register et /demande sont les versions
// arabes de /fr/login, /fr/register et /fr/demande (avant, la langue mémorisée les affichait en français : bascule inopérante). Le script n'y applique jamais la langue
// mémorisée (avant, un visiteur passé par /fr voyait une page arabe en gauche à droite).
const PUBLIQUES_AR = ['/', '/login', '/register', '/demande', ...PAGES_FONCTIONS.flatMap((p) => [p.ar, p.arRoute]), HUB_GUIDES.ar, HUB_GUIDES.arRoute, HUB_BLOG.ar, HUB_BLOG.arRoute, HUB_LOIS.ar, HUB_LOIS.arRoute, ...PAGES_CONFIANCE.map((p) => p.ar), HUB_JURIDICTIONS.ar, HUB_JURIDICTIONS.arRoute, PAGE_MAHAKIM.ar, PAGE_MAHAKIM.arRoute, PAGE_CALCUL.ar, PAGE_CALCUL.arRoute, RACINE_AR, '/dalil-almuhamin', '/suivi']

// Page publique (/fr… ou arabe ci-dessus) : sa langue est mémorisée pour les pages qui suivent (connexion, inscription),
// même si un ancien jeton traîne dans le navigateur. Ailleurs (connexion, app) : la langue mémorisée est appliquée avant
// l'affichage (lib/langue.ts, même clé) ; une fois connecté, la langue du compte reprend la main (useAuth).
const SCRIPT_LANGUE = `try{var p=decodeURIComponent(location.pathname).replace(/\\/$/,'')||'/',A=${JSON.stringify(PUBLIQUES_AR)},`
  + `l=p==='/fr'||p.indexOf('/fr/')===0?'fr':A.some(function(x){return p===x||(x!=='/'&&p.indexOf(x+'/')===0)})?'ar':null;`
  + `if(l){localStorage.setItem('malafipro_langue',l);document.documentElement.setAttribute('data-langue-adresse',p)}else l=localStorage.getItem('malafipro_langue');`
  + `if(l==='fr'){document.documentElement.lang='fr';document.documentElement.dir='ltr'}}catch(e){}`

// M-24 : messages de validation des formulaires dans la langue de la page (sinon ceux du navigateur, souvent en anglais).
const SCRIPT_VALIDATION = `(function(){var M={ar:{v:'هذا الحقل مطلوب.',e:'أدخلوا بريداً إلكترونياً صحيحاً، مثل nom@exemple.ma.',c:'يجب أن يحتوي على {n} أحرف على الأقل.',f:'الصيغة غير صحيحة.',n:'أدخلوا رقماً صحيحاً.',r:'القيمة خارج الحدود المسموح بها.'},`
  + `fr:{v:'Ce champ est obligatoire.',e:'Saisissez une adresse e-mail valide, par ex. nom@exemple.ma.',c:'Au moins {n} caractères.',f:'Format incorrect.',n:'Saisissez un nombre valide.',r:'Valeur hors des limites autorisées.'}};`
  + `document.addEventListener('invalid',function(ev){var el=ev.target;if(!el||!el.validity||el.dataset.mpMsg==='0')return;var v=el.validity,m=M[document.documentElement.lang==='fr'?'fr':'ar'],t='';`
  + `if(v.valueMissing)t=m.v;else if(v.typeMismatch&&el.type==='email')t=m.e;else if(v.tooShort)t=m.c.replace('{n}',el.minLength);else if(v.patternMismatch)t=el.title||m.f;else if(v.badInput)t=m.n;else if(v.rangeUnderflow||v.rangeOverflow||v.stepMismatch)t=m.r;`
  + `if(t&&!v.customError){el.setCustomValidity(t);el.addEventListener('input',function f(){el.setCustomValidity('');el.removeEventListener('input',f)})}},true)})()`

export const metadataRacine: Metadata = {
  metadataBase: new URL(SITE), // URLs absolues pour Open Graph, canonical et sitemap
  title: { default: 'MalafiPro — ملفاتي · متابعة ملفات المحاكم المغربية', template: '%s · MalafiPro — ملفاتي' },
  description: 'ملفاتي يتابع ملفاتكم على محاكم، يحسب آجال الطعن، وينبّهكم على واتساب قبل آخر أجل.',
  applicationName: 'MalafiPro — ملفاتي',
  authors: [{ name: 'MalafiPro' }],
  creator: 'MalafiPro',
  category: 'legal',
  formatDetection: { telephone: false, email: false, address: false },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  // Search Console : NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION au build (balise meta de validation)
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } } : {}),
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: '/apple-touch-icon.png',
  },
  manifest: '/site.webmanifest',
  appleWebApp: { capable: true, title: 'MalafiPro', statusBarStyle: 'default' },
}

export const viewportRacine: Viewport = { themeColor: '#083B34', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

/** `polices` : classes de lib/polices/ar.ts ou fr.ts, importées par chaque layout pour que seule sa langue précharge sa police. */
export function Racine({ lang, polices, children }: { lang: 'ar' | 'fr'; polices: string; children: React.ReactNode }) {
  return (
    <html lang={lang} dir={lang === 'fr' ? 'ltr' : 'rtl'} className={polices} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_LANGUE }} />
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_VALIDATION }} />
      </head>
      {/* Bandeau de connexion et titre traduit : seulement dans les écrans de l'application (components/layout/OutilsApp.tsx) */}
      <body>{children}</body>
    </html>
  )
}
