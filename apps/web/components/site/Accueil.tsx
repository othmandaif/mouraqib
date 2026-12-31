// Landing (arabe sur /, français sur /fr), structure inspirée d'avocatpro.ma avec le style MalafiPro :
// héros centré (mot-clé « mahakim ») → espace IA (démonstration) → parcours d'inscription → une section et une capture par fonctionnalité
// → offres → blog → FAQ → appel final. Composant serveur, sans JavaScript ; captures en lazy-loading sauf le héros.
// Textes : components/site/accueilContenu.ts. Pas de faux témoignages ni de chiffres inventés.
import Link from 'next/link'
import { ArrowLeft, ArrowUp, Building2, CalendarDays, CalendarPlus, Check, Database, Eye, FileText, FolderOpen, Gavel, KeyRound, Landmark, Lock, Minus, Plus, Receipt, Server, ShieldCheck, Sparkles, UserRound, Users, X as Croix } from 'lucide-react'
import { AR, FR, type Langue } from '@/components/landing/contenu'
import { WA, lienWa } from '@/components/landing/commun'
import { cheminPage } from '@/lib/pagesPubliques'
import { cheminGuide } from '@/lib/guidesPublics'
import { ARTICLES, CATEGORIES, cheminArticle, cheminBlog } from '@/lib/blog'
import { ARTICLES_TEXTES } from '@/components/blog/contenu'
import { UI_BLOG } from '@/components/blog/types'
import { BoutonEssai, Site } from './Site'
import { Offres } from './Offres'
import { ECRAN_HERO, FAQ_ACCUEIL, FONCTIONS, IA_ACCUEIL, PLUS_ACCUEIL, TXT_ACCUEIL, srcSetHd, type Ecran, type Fonction } from './accueilContenu'

/** Bulles du héros : exemples fictifs de ce que l'application signale (décor, masqué aux lecteurs d'écran). */
const BULLES = {
  ar: { delai: 'أجل الاستئناف', reste: 'أيام متبقية', audience: 'جلسة جديدة', quand: 'أُضيفت إلى أجندتكم', message: 'تنبيه على واتساب', recu: 'وصلكم الآن' },
  fr: { delai: 'Délai d’appel', reste: 'jours restants', audience: 'Nouvelle audience', quand: 'Ajoutée à votre agenda', message: 'Alerte WhatsApp', recu: 'Reçue à l’instant' },
} as const

/** Questions de la landing : aussi utilisées par le JSON-LD FAQPage de la page. */
export const faqAccueil = (lang: Langue) => FAQ_ACCUEIL[lang]

const lienFonction = (f: Fonction, lang: Langue) => ('page' in f.lien ? cheminPage(f.lien.page, lang) : cheminGuide(f.lien.guide, lang))

/** Capture d'écran encadrée (fenêtre claire), chargée en différé sauf pour le héros. */
function Capture({ e, alt, prioritaire }: { e: Ecran; alt: string; prioritaire?: boolean }) {
  return (
    <figure className={`st-ecran${e.portrait ? ' portrait' : ''}`} style={e.largeurMax ? { maxWidth: e.largeurMax, justifySelf: 'center' } : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={e.src} srcSet={srcSetHd(e.src, e.portrait)}
        sizes={prioritaire ? '(max-width: 1128px) calc(100vw - 48px), 1080px' : e.portrait ? '340px' : '(max-width: 900px) calc(100vw - 48px), 640px'}
        width={e.l} height={e.h} alt={alt} decoding="async"
        {...(prioritaire ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} />
    </figure>
  )
}

/** Espace IA : ce que l'avocat écrit, ce que l'assistant prépare, et l'accord demandé. La démonstration est une image (role="img") : rien n'y est cliquable. */
function SectionIA({ lang }: { lang: Langue }) {
  const x = IA_ACCUEIL[lang]
  return (
    <section id="ia" className="st-sec st-ia" aria-labelledby="t-ia">
      <div className="st-wrap">
        <div className="st-titre">
          <span className="st-pastille"><Sparkles size={15} aria-hidden />{x.pastille}</span>
          <h2 id="t-ia" className="st-h2">{x.h2}</h2>
          <p className="st-lead">{x.lead}</p>
        </div>
        <div className="st-ia-grille">
          <figure className="st-ia-demo">
            <div className="st-ia-cadre" role="img" aria-label={`${x.demande}. ${x.reponse} ${x.lignes.map((l) => l.join(' : ')).join(', ')}. ${x.oui} / ${x.non}`}>
              <div className="st-ia-in" aria-hidden>
                <strong className="st-ia-tete"><i><Sparkles size={20} /></i>{x.titre}</strong>
                <span className="st-ia-dem">{x.demande}</span>
                <span className="st-ia-rep">{x.reponse}</span>
                <div className="st-ia-carte">
                  <strong><i><Gavel size={17} /></i>{x.carte}</strong>
                  {x.lignes.map(([k, v]) => <span key={k} className="ligne"><span>{k}</span><b className="num">{v}</b></span>)}
                  <span className="st-ia-choix"><b className="oui"><Check size={16} />{x.oui}</b><b><Croix size={15} />{x.non}</b></span>
                </div>
                <span className="st-ia-champ">{x.champ}<i><ArrowUp size={19} /></i></span>
              </div>
            </div>
            <figcaption>{x.exemple}</figcaption>
          </figure>
          <div className="st-ia-texte">
            <h3>{x.peut}</h3>
            <ul>
              {x.cartes.map((c, i) => {
                const Icone = [FolderOpen, FileText, Receipt, CalendarPlus][i]
                return <li key={c.h}><i aria-hidden><Icone size={20} /></i><span><strong>{c.h}</strong>{c.p}</span></li>
              })}
            </ul>
            <p><ShieldCheck size={20} aria-hidden /><span><strong>{x.garde}</strong> {x.offre}</span></p>
            <Link href={cheminPage('assistant', lang)} className="st-lien">{x.lien}<ArrowLeft size={16} aria-hidden /></Link>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Accueil({ lang }: { lang: Langue }) {
  const x = TXT_ACCUEIL[lang]
  const t = lang === 'ar' ? AR : FR
  const ar = lang === 'ar'
  const Fleche = ArrowLeft // retournée en LTR par globals.css
  const ub = UI_BLOG[lang]
  const autre = ar ? '/fr' : '/'
  const derniers = ARTICLES.slice(0, 3)
  const pl = PLUS_ACCUEIL[lang]
  const b = BULLES[lang]

  return (
    <Site lang={lang} autre={autre} rubrique="accueil">
      {/* ── Héros : titre centré (mot-clé mahakim), deux boutons, capture du tableau de bord ── */}
      <section className="st-hero st-hero-centre" aria-labelledby="h1">
        <div className="st-wrap" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22, textAlign: 'center' }}>
          <span className="st-pastille">{x.pastille}</span>
          <h1 id="h1" className="st-h1">{x.h1a} <em>{x.h1b}</em>{x.h1c}</h1>
          <p className="st-sous">{x.sous}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
            <BoutonEssai lang={lang} />
            <a href={lienWa(t.wa.demo)} target="_blank" rel="noopener noreferrer" className="st-btn blanc">{WA}{x.demo}</a>
          </div>
          <div className="st-vitrine">
            <Capture e={ECRAN_HERO[lang]} alt={x.altHero} prioritaire />
            <span className="st-bulle b1" aria-hidden><i className="ambre num">6</i><span><strong>{b.delai}</strong>{b.reste}</span></span>
            <span className="st-bulle b2" aria-hidden><i className="bleu"><CalendarDays size={20} /></i><span><strong>{b.audience}</strong>{b.quand}</span></span>
            <span className="st-bulle b3" aria-hidden><i className="vert">{WA}</i><span><strong>{b.message}</strong>{b.recu}</span></span>
          </div>
        </div>
      </section>

      <SectionIA lang={lang} />

      {/* ── Parcours : ce qui se passe après l'inscription ── */}
      <section className="st-sec blanc" aria-labelledby="t-parcours" style={{ paddingTop: 64, paddingBottom: 64 }}>
        <div className="st-wrap">
          <div className="st-titre">
            <span className="st-pastille">{x.parcoursPastille}</span>
            <h2 id="t-parcours" className="st-h2">{x.parcoursTitre}</h2>
            <p className="st-lead">{x.parcoursLead}</p>
          </div>
          <ol className="st-parcours">
            {x.parcours.map(([h, p], i) => <li key={h}><span className="n num">{i + 1}</span><strong>{h}</strong><span>{p}</span></li>)}
          </ol>
        </div>
      </section>

      {/* ── Fonctionnalités : une section et une capture chacune ── */}
      <section id={ar ? 'المزايا' : 'fonctions'} className="st-sec" aria-labelledby="t-fn" style={{ paddingBottom: 32 }}>
        <div className="st-wrap">
          <div className="st-titre">
            <span className="st-pastille">{x.fnPastille}</span>
            <h2 id="t-fn" className="st-h2">{x.fnTitre}</h2>
            <p className="st-lead">{x.fnLead}</p>
          </div>
          <nav aria-label={x.sommaire} className="st-sommaire">
            <a href="#ia">{IA_ACCUEIL[lang].pastille}</a>
            {FONCTIONS.map((f) => <a key={f.id} href={`#f-${f.id}`}>{f[lang].pastille}</a>)}
          </nav>
        </div>
      </section>
      {FONCTIONS.map((f, i) => {
        const c = f[lang]
        return (
          <section key={f.id} id={`f-${f.id}`} className={`st-fonc${i % 2 ? ' inverse' : ' fond'} ton${i % 4}`} aria-labelledby={`t-${f.id}`}>
            <div className="st-wrap st-fonc-grille">
              <div className="st-fonc-texte">
                <span className="st-pastille">{c.pastille}</span>
                <h2 id={`t-${f.id}`}>{c.h2}</h2>
                <p>{c.p}</p>
                <ul>{c.puces.map((p) => <li key={p}><Check size={18} strokeWidth={2.6} aria-hidden />{p}</li>)}</ul>
                <Link href={lienFonction(f, lang)} className="st-lien">{c.lien}<Fleche size={16} aria-hidden /></Link>
              </div>
              <Capture e={f.ecran[lang]} alt={c.alt} />
            </div>
          </section>
        )
      })}

      {/* ── Pour qui : trois profils de cabinet ── */}
      <section className="st-sec blanc" aria-labelledby="t-qui">
        <div className="st-wrap">
          <div className="st-titre">
            <span className="st-pastille">{pl.quiPastille}</span>
            <h2 id="t-qui" className="st-h2">{pl.quiTitre}</h2>
            <p className="st-lead">{pl.quiLead}</p>
          </div>
          <div className="st-grille3">
            {pl.qui.map((q, i) => {
              const Icone = [UserRound, Users, Building2][i]
              return (
                <div key={q.h} className="st-carte">
                  <span className="st-ico"><Icone size={22} aria-hidden /></span>
                  <h3>{q.h}</h3>
                  <p>{q.p}</p>
                  <ul className="st-coches">{q.puces.map((x) => <li key={x}><Check size={16} aria-hidden />{x}</li>)}</ul>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── Comparatif : MalafiPro, recherche manuelle sur mahakim, Excel ── */}
      <section className="st-sec" aria-labelledby="t-comp">
        <div className="st-wrap">
          <div className="st-titre">
            <span className="st-pastille">{pl.compPastille}</span>
            <h2 id="t-comp" className="st-h2">{pl.compTitre}</h2>
            <p className="st-lead">{pl.compLead}</p>
          </div>
          <div className="st-table-zone">
            <table className="st-table comp">
              <thead><tr>{pl.compCols.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead>
              <tbody>
                {pl.comp.map(([l, ...v]) => (
                  <tr key={l}>
                    <th scope="row">{l}</th>
                    {v.map((n, j) => (
                      <td key={j}>
                        {n === 2 ? <Check size={20} className="st-oui" aria-label={pl.compOui} />
                          : n === 1 ? <Minus size={20} className="st-non" aria-label={pl.compPartiel} />
                            : <Croix size={18} className="st-non" aria-label={pl.compNon} />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 20px', justifyContent: 'center', marginTop: 14, fontSize: 14, color: '#5E6B67' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Check size={16} className="st-oui" aria-hidden />{pl.compOui}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Minus size={16} className="st-non" aria-hidden />{pl.compPartiel}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Croix size={16} className="st-non" aria-hidden />{pl.compNon}</span>
          </div>
        </div>
      </section>

      {/* ── Confidentialité : seulement ce qui est en place ── */}
      <section className="st-sec blanc" aria-labelledby="t-secu">
        <div className="st-wrap">
          <div className="st-titre">
            <span className="st-pastille">{pl.secPastille}</span>
            <h2 id="t-secu" className="st-h2">{pl.secTitre}</h2>
            <p className="st-lead">{pl.secLead}</p>
          </div>
          <div className="st-grille3">
            {pl.sec.map((b, i) => {
              const Icone = [Lock, KeyRound, ShieldCheck, Eye, Database, Server][i] ?? Landmark
              return (
                <div key={b.h} className="st-carte" style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
                  <span className="st-ico" style={{ width: 42, height: 42 }}><Icone size={20} aria-hidden /></span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><h3 style={{ fontSize: 17 }}>{b.h}</h3><p>{b.p}</p></div>
                </div>
              )
            })}
          </div>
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
          <Offres lang={lang} />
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
                <Link key={a.id} href={cheminArticle(a.id, lang)} className="st-art">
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
      <section className="st-wrap" style={{ paddingTop: 72, paddingBottom: 72 }} aria-labelledby="t-fin">
        <div className="st-sombre st-fin">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h2 id="t-fin">{x.finTitre}</h2>
            <p>{x.finTexte}</p>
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
