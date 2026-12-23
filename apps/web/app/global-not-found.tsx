// Page 404 des adresses inconnues. Avec deux layouts racines ((site) en arabe, fr en français), Next n'a plus de
// layout commun pour ces adresses : ce fichier fournit le document complet (option experimental.globalNotFound).
// Les deux langues sont rendues ; le script choisit la bonne avant l'affichage (/fr/… → français). En-tête du site,
// les pages les plus utiles et WhatsApp : jamais une impasse. (Pas de champ de recherche : le site public n'a pas de
// moteur de recherche, un champ qui ne trouve rien serait pire que des liens.)
import type { Metadata } from 'next'
import Link from 'next/link'
import { metadataRacine, viewportRacine } from '@/components/layout/Racine'
import { classesPolices } from '@/lib/polices/ar'
import { EnTete, POLICE } from '@/components/site/Site'
import { CSS_SITE } from '@/components/site/styles'
import { WA, lienWa, TEL } from '@/components/landing/commun'
import { cheminPage } from '@/lib/pagesPubliques'
import { cheminBlog } from '@/lib/blog'
import { cheminHub } from '@/lib/guidesPublics'
import { cheminHubJur } from '@/lib/juridictions'
import './globals.css'

export const metadata: Metadata = { ...metadataRacine, title: 'الصفحة غير موجودة · Page introuvable', robots: { index: false, follow: true } }
export const viewport = viewportRacine

const CSS = `
html[lang=fr] .nf-ar{display:none}html[lang=ar] .nf-fr{display:none}
.nf-corps{max-width:880px;margin:0 auto;padding:56px 20px 72px;display:flex;flex-direction:column;gap:22px}
.nf-corps h1{margin:0;font-size:32px;line-height:1.3;color:#083B34}
.nf-corps p{margin:0;font-size:17px;line-height:1.8;color:#3B4A47}
.nf-liens{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.nf-liens a{display:flex;flex-direction:column;gap:4px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:14px;padding:16px 18px;text-decoration:none;color:#15201E}
.nf-liens a:hover{border-color:#0E5A4E}
.nf-liens strong{font-size:16px}.nf-liens span{font-size:14px;color:#5E6B67}
.nf-cherche{display:flex;gap:8px;flex-wrap:wrap}
.nf-cherche input{flex:1 1 240px;min-height:48px;border:1px solid #8C877C;border-radius:12px;padding:0 14px;font:inherit;font-size:16px;background:#FFFFFF}
.nf-cherche button{min-height:48px;border:0;border-radius:999px;padding:0 20px;font:inherit;font-weight:700;background:var(--mp-action);color:var(--mp-action-texte);cursor:pointer}
.nf-wa{display:inline-flex;align-items:center;gap:8px;font-weight:600;color:#0E5A4E}
@media (max-width:640px){.nf-liens{grid-template-columns:1fr}.nf-corps h1{font-size:26px}}
`

const TEXTES = {
  ar: {
    h1: 'هذه الصفحة غير موجودة', p: 'ربما تغيّر الرابط أو كُتب بشكل خاطئ. هذه أكثر الصفحات زيارة:',
    cherche: 'ابحثوا عن محكمة', place: 'مثلاً: الدار البيضاء، أكادير…', ok: 'بحث', wa: 'لم تجدوا ما تبحثون عنه؟ راسلونا على واتساب', msg: 'السلام عليكم، لم أجد صفحة على موقع ملفاتي.',
    liens: [['tarifs', 'الأسعار', 'العروض والتجربة المجانية 14 يوماً'], ['suivi', 'متابعة محاكم', 'كيف يتابع ملفاتي ملفاتكم'], ['blog', 'المدونة', 'القانون المغربي بوضوح'], ['tribunaux', 'محاكم المغرب', 'دليل المحاكم والاسم الدقيق في البوابة']],
  },
  fr: {
    h1: 'Cette page n’existe pas', p: 'Le lien a peut-être changé ou contient une faute. Voici les pages les plus consultées :',
    cherche: 'Chercher un tribunal', place: 'Par ex. : Casablanca, Agadir…', ok: 'Chercher', wa: 'Vous ne trouvez pas ? Écrivez-nous sur WhatsApp', msg: 'Bonjour, je ne trouve pas une page sur le site MalafiPro.',
    liens: [['tarifs', 'Tarifs', 'Les offres et l’essai gratuit de 14 jours'], ['suivi', 'Suivi mahakim', 'Comment MalafiPro suit vos dossiers'], ['blog', 'Blog', 'Le droit marocain expliqué clairement'], ['tribunaux', 'Tribunaux du Maroc', 'L’annuaire et le libellé exact du portail']],
  },
} as const

function Contenu({ lang }: { lang: 'ar' | 'fr' }) {
  const t = TEXTES[lang]
  const href = (k: string) => k === 'tarifs' ? cheminPage('tarifs', lang) : k === 'suivi' ? cheminPage('suivi', lang) : k === 'blog' ? cheminBlog(lang) : cheminHubJur(lang)
  return (
    <div className={`st nf-${lang}`} lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} style={{ fontFamily: POLICE[lang], background: '#F5F3EE', minHeight: '100vh' }}>
      <EnTete lang={lang} autre={lang === 'ar' ? '/fr' : '/'} />
      <main className="nf-corps">
        <span className="num" style={{ fontSize: 14, fontWeight: 700, color: '#5E6B67' }}>404</span>
        <h1>{t.h1}</h1>
        <p>{t.p}</p>
        <ul className="nf-liens">
          {t.liens.map(([k, l, s]) => <li key={k}><Link href={href(k)} prefetch={false}><strong>{l}</strong><span>{s}</span></Link></li>)}
        </ul>
        <p style={{ fontSize: 15 }}><Link href={cheminHub(lang)} prefetch={false}>{lang === 'ar' ? 'الأدلة العملية' : 'Guides pratiques'}</Link></p>
        <a className="nf-wa" href={lienWa(t.msg)} target="_blank" rel="noopener noreferrer">{WA}{t.wa} · <span className="num" dir="ltr">{TEL}</span></a>
      </main>
    </div>
  )
}

export default function GlobalNotFound() {
  return (
    <html lang="ar" dir="rtl" className={classesPolices} suppressHydrationWarning>
      <head>
        {/* I10 : une adresse /fr/… introuvable est une page française (langue et sens corrigés avant l'affichage) */}
        <script dangerouslySetInnerHTML={{ __html: "if(/^\\/fr(\\/|$)/.test(location.pathname)){var h=document.documentElement;h.lang='fr';h.dir='ltr';document.title='Page introuvable · MalafiPro'}" }} />
        <style>{CSS_SITE}</style>
        <style>{CSS}</style>
      </head>
      <body>
        <Contenu lang="ar" />
        <Contenu lang="fr" />
      </body>
    </html>
  )
}
