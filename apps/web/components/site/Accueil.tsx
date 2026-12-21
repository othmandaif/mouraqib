// Landing simple (arabe sur /, français sur /fr), inspirée de la structure d'avocatpro.ma mais allégée :
// héros → 3 bénéfices → fonctions (liens vers les pages détaillées) → 3 étapes → offres → blog → FAQ → appel final.
// Composant serveur, sans framer-motion : seul le formulaire d'inscription (fenêtre) charge du JavaScript, au clic.
// Pas de faux témoignages ni de chiffres inventés.
import Link from 'next/link'
import {
  ArrowLeft, BellRing, CalendarClock, Check, FileText, Plus, Search, ShieldCheck, Sparkles, Users, Wallet, Clock, type LucideIcon,
} from 'lucide-react'
import { AR, FR, PRIX, type Langue } from '@/components/landing/contenu'
import { WA, lienWa } from '@/components/landing/commun'
import { PAGES } from '@/components/pages/contenu'
import { cheminPage, type PageId } from '@/lib/pagesPubliques'
import { ARTICLES, CATEGORIES, cheminArticle, cheminBlog } from '@/lib/blog'
import { ARTICLES_TEXTES } from '@/components/blog/contenu'
import { UI_BLOG } from '@/components/blog/types'
import { BoutonEssai, Site } from './Site'
import { Offres } from './Offres'

const ICONES: Partial<Record<PageId, LucideIcon>> = { suivi: Search, alertes: BellRing, clients: Users, facturation: Wallet, assistant: Sparkles, actes: FileText }
const FONCTIONS: PageId[] = ['suivi', 'alertes', 'clients', 'facturation', 'assistant', 'actes']

const TXT = {
  ar: {
    badge: 'برنامج تسيير مكتب المحاماة بالمغرب',
    h1a: 'ملفاتكم وآجالكم', h1b: 'تحت المراقبة', h1c: '، دون أن تفتحوا محاكم.',
    sous: 'ملفاتي يتابع ملفاتكم على بوابة محاكم، يحسب آجال الطعن، وينبّهكم على واتساب قبل آخر أجل. وموكلوكم وفواتيركم في نفس المكان.',
    demo: 'عرض مجاني على واتساب',
    confiance: [`${PRIX.essaiJours} يوماً مجاناً`, 'بدون بطاقة بنكية', 'لا نطلب حسابكم على محاكم'],
    alt: 'أجندة ملفاتي على الحاسوب والهاتف: الجلسات والآجال',
    benefices: [
      { Icon: Clock, h: 'وقت أقل على البوابة', p: 'لا حاجة لفتح محاكم ملفاً ملفاً: نتحقق من ملفاتكم عدة مرات في اليوم ونخبركم فقط عندما يتحرك ملف.' },
      { Icon: CalendarClock, h: 'لا أجل يفوتكم', p: 'الأجل يُحسب من الإجراء المنشور، وتصلكم رسالة واتساب قبل 7 أيام ثم قبل 48 ساعة.' },
      { Icon: ShieldCheck, h: 'سرّية المكتب محفوظة', p: 'اتصال مشفّر، صلاحيات لكل عضو، ولا أسماء للأطراف في رسائل واتساب.' },
    ],
    fnPastille: 'المزايا', fnTitre: 'كل ما يحتاجه مكتبكم، في برنامج واحد', fnLead: 'كل المزايا مشمولة في كل العروض. اكتشفوا كل واحدة بالتفصيل.', plus: 'التفاصيل',
    etapesTitre: 'ثلاث خطوات للبدء',
    etapes: [['أنشئوا حسابكم', 'أربع معلومات فقط، في دقيقة.'], ['أضيفوا أرقام ملفاتكم', 'رقم الملف والمحكمة يكفيان.'], ['تابعوا من هاتفكم', 'المستجدات والآجال على واتساب وفي الأجندة.']],
    prixPastille: 'الأسعار', prixTitre: 'أسعار واضحة، كل المزايا مشمولة', prixLead: 'في السحابة، أو مثبّت على خوادم مكتبكم. يتغير الثمن فقط حسب عدد المستعملين والمرافقة.', comparer: 'قارنوا العروض بالتفصيل',
    blogPastille: 'المدونة', blogTitre: 'القانون المغربي، بلغة واضحة', blogLead: 'مقالات قصيرة عن النصوص التي تعملون بها كل يوم.',
    faqTitre: 'الأسئلة الشائعة',
  },
  fr: {
    badge: 'Logiciel de gestion de cabinet d’avocat au Maroc',
    h1a: 'Vos dossiers et vos délais', h1b: 'sous surveillance', h1c: ', sans ouvrir mahakim.',
    sous: 'MalafiPro suit vos dossiers sur le portail mahakim, calcule les délais de recours et vous alerte sur WhatsApp avant l’échéance. Clients et factures au même endroit.',
    demo: 'Démo gratuite sur WhatsApp',
    confiance: [`${PRIX.essaiJours} jours gratuits`, 'Sans carte bancaire', 'Pas besoin de votre compte mahakim'],
    alt: 'Agenda MalafiPro sur ordinateur et mobile : audiences et délais',
    benefices: [
      { Icon: Clock, h: 'Moins de temps sur le portail', p: 'Plus besoin d’ouvrir mahakim dossier par dossier : nous vérifions plusieurs fois par jour et vous prévenons quand un dossier bouge.' },
      { Icon: CalendarClock, h: 'Aucun délai oublié', p: 'Le délai est calculé depuis l’acte publié, avec un message WhatsApp 7 jours puis 48 heures avant.' },
      { Icon: ShieldCheck, h: 'Le secret du cabinet préservé', p: 'Connexion chiffrée, droits par membre, et jamais le nom des parties dans les messages WhatsApp.' },
    ],
    fnPastille: 'Fonctionnalités', fnTitre: 'Tout ce dont votre cabinet a besoin, dans un seul logiciel', fnLead: 'Toutes les fonctions sont incluses dans chaque offre. Découvrez chacune en détail.', plus: 'En savoir plus',
    etapesTitre: 'Trois étapes pour commencer',
    etapes: [['Créez votre compte', 'Quatre informations, en une minute.'], ['Ajoutez vos numéros de dossier', 'Le numéro et le tribunal suffisent.'], ['Suivez depuis votre téléphone', 'Nouveautés et délais sur WhatsApp et dans l’agenda.']],
    prixPastille: 'Tarifs', prixTitre: 'Des prix clairs, toutes les fonctions incluses', prixLead: 'Dans le cloud, ou installé sur les serveurs de votre cabinet. Seuls le nombre d’utilisateurs et l’accompagnement changent.', comparer: 'Comparer les offres en détail',
    blogPastille: 'Blog', blogTitre: 'Le droit marocain, expliqué clairement', blogLead: 'Des articles courts sur les textes que vous utilisez chaque jour.',
    faqTitre: 'Questions fréquentes',
  },
} as const

/** Questions de la landing (index dans t.faq.items) : aussi utilisées par le JSON-LD FAQPage de la page. */
const FAQ_INDEX = [0, 1, 2, 3, 6, 8]
export const faqAccueil = (lang: Langue) => FAQ_INDEX.map((i) => (lang === 'ar' ? AR : FR).faq.items[i]).filter(Boolean)

export function Accueil({ lang, restants }: { lang: Langue; restants: number | null }) {
  const x = TXT[lang]
  const t = lang === 'ar' ? AR : FR
  const ar = lang === 'ar'
  const Fleche = ArrowLeft
  const ub = UI_BLOG[lang]
  const autre = ar ? '/fr' : '/'
  const derniers = ARTICLES.slice(0, 3)

  return (
    <Site lang={lang} autre={autre} rubrique="accueil">
      {/* ── Héros ── */}
      <section className="st-hero" aria-labelledby="h1">
        <div className="st-wrap st-hero-grille">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
            <span className="st-pastille" style={{ alignSelf: 'flex-start' }}>{x.badge}</span>
            <h1 id="h1" className="st-h1">{x.h1a} <em>{x.h1b}</em>{x.h1c}</h1>
            <p className="st-sous">{x.sous}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <BoutonEssai lang={lang} />
              <a href={lienWa(t.wa.demo)} target="_blank" rel="noopener noreferrer" className="st-btn blanc">{WA}{x.demo}</a>
            </div>
            <ul className="st-confiance">
              {x.confiance.map((c) => <li key={c}><Check size={16} strokeWidth={3} color="#0E5A4E" aria-hidden />{c}</li>)}
            </ul>
          </div>
          <figure className="st-visuel">
            {/* Image principale : chargée en priorité (LCP), tailles adaptées à l'écran */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing/app-agenda-800.webp" srcSet="/landing/app-agenda-640.webp 640w, /landing/app-agenda-800.webp 800w, /landing/app-agenda-1200.webp 1200w"
              sizes="(max-width: 900px) calc(100vw - 48px), 560px" width={1200} height={800} alt={x.alt} fetchPriority="high" decoding="async" />
          </figure>
        </div>
      </section>

      {/* ── Trois bénéfices ── */}
      <section className="st-sec blanc" aria-label={x.fnPastille} style={{ paddingTop: 56, paddingBottom: 56 }}>
        <div className="st-wrap st-grille3">
          {x.benefices.map(({ Icon, h, p }) => (
            <div key={h} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <span className="st-ico"><Icon size={22} aria-hidden /></span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <h2 style={{ margin: 0, fontSize: 18, color: '#083B34' }}>{h}</h2>
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.8, color: '#3B4A47' }}>{p}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Fonctions : chaque carte mène à sa page détaillée ── */}
      <section id={ar ? 'المزايا' : 'fonctions'} className="st-sec" aria-labelledby="t-fn">
        <div className="st-wrap">
          <div className="st-titre">
            <span className="st-pastille">{x.fnPastille}</span>
            <h2 id="t-fn" className="st-h2">{x.fnTitre}</h2>
            <p className="st-lead">{x.fnLead}</p>
          </div>
          <div className="st-grille3">
            {FONCTIONS.map((id) => {
              const Icon = ICONES[id]!
              return (
                <Link key={id} href={cheminPage(id, lang)} className="st-carte">
                  <span className="st-ico"><Icon size={22} aria-hidden /></span>
                  <h3>{PAGES[id][lang].nav}</h3>
                  <p>{PAGES[id][lang].resume}</p>
                  <span className="st-plus">{x.plus}<Fleche size={15} aria-hidden /></span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── Comment commencer ── */}
      <section className="st-sec blanc" aria-labelledby="t-et" style={{ paddingTop: 64, paddingBottom: 64 }}>
        <div className="st-wrap">
          <div className="st-titre" style={{ marginBottom: 32 }}><h2 id="t-et" className="st-h2" style={{ fontSize: 30 }}>{x.etapesTitre}</h2></div>
          <ol className="st-etapes">
            {x.etapes.map(([h, p], i) => <li key={h}><span className="n num">{i + 1}</span><div><strong>{h}</strong><span>{p}</span></div></li>)}
          </ol>
        </div>
      </section>

      {/* ── Offres (dont l'installation chez le cabinet) ── */}
      <section id={ar ? 'الأسعار' : 'tarifs'} className="st-sec" aria-labelledby="t-prix">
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
      <section className="st-sec blanc" aria-labelledby="t-blog">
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
                <Link key={a.id} href={cheminArticle(a.id, lang)} className="st-art" style={{ background: '#F5F3EE' }}>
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
      <section id={ar ? 'الأسئلة' : 'faq'} className="st-sec" aria-labelledby="t-faq">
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
      <section className="st-wrap" style={{ paddingBottom: 72 }} aria-labelledby="t-fin">
        <div className="st-sombre st-fin">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h2 id="t-fin">{t.fin.titre}</h2>
            <p>{t.fin.texte}</p>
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
