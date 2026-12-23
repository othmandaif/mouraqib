// Annuaire public des avocats : recherche, page d'une ville, fiche d'un avocat. Composants serveur, sans JavaScript.
// La loi interdit aux avocats la publicité : contenu factuel, classement alphabétique, ni note ni avis ni « meilleur ».
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft, BadgeCheck, Languages, Mail, MapPin, Phone, Scale, Search, UserRound } from 'lucide-react'
import type { Langue } from '@/components/landing/contenu'
import { EMAIL } from '@/components/landing/commun'
import { Site, lienInscription } from '@/components/site/Site'
import { encoder } from '@/lib/pagesPubliques'
import { CODES_DOMAINES, VILLES_ANNUAIRE, cheminAnnuaire, cheminFiche, cheminVille, type FichePublique, type FicheResume, type VilleAnnuaire } from '@/lib/annuaire'
import type { Liste, Recherche } from './donnees'
import { filAnnuaire, jsonLdFiche, jsonLdListe, languesFiche, nomBarreau, nomDomaine, nomFiche, nomVille, photo, textesHub, textesVille } from './seo'

const T = {
  ar: {
    pastille: 'بطاقات يكتبها المحامون بأنفسهم', fil: 'مسار التصفح', nom: 'اسم المحامي', nomEx: 'مثلاً: العلوي', ville: 'المدينة', toutesVilles: 'كل المدن', domaine: 'مجال الممارسة', tousDomaines: 'كل المجالات',
    chercher: 'بحث', effacer: 'مسح البحث', voir: 'عرض البطاقة', aucun: 'لا بطاقة تطابق هذا البحث بعد.', vide: 'لا بطاقات في هذه المدينة بعد.', indispo: 'الدليل غير متاح مؤقتاً. أعيدوا المحاولة بعد لحظات.',
    parVille: 'البحث حسب المدينة', prec: 'السابق', suiv: 'التالي', pages: 'صفحات النتائج', ordre: 'ترتيب أبجدي، دون تقييم ولا إعلان.',
    contact: 'الاتصال', domaines: 'مجالات الممارسة', langues: 'اللغات', depuis: 'محامٍ منذ', bureau: 'المكتب', presentation: 'تقديم', aucunContact: 'لم ينشر المحامي وسيلة اتصال.',
    appeler: 'اتصال', ecrire: 'مراسلة', maitre: 'الأستاذ(ة)', verifie: 'تحققنا من صفة المحامي',
    avert: 'كتب المحامي هذه المعلومات ونشرها بموافقته. ملفاتي لا يوصي بأي محامٍ ولا يرتّب المحامين ولا يتقاضى أي أجر عن الاتصال.', signaler: 'الإبلاغ عن خطأ في هذه البطاقة',
    ctaT: 'أنتم محامٍ؟', ctaP: 'أنشئوا بطاقتكم مجاناً من حساب ملفاتي، بالعربية والفرنسية. تختارون ما يظهر فيها وتحذفونها متى شئتم.', cta: 'إنشاء بطاقتي',
  },
  fr: {
    pastille: 'Des fiches écrites par les avocats', fil: 'Fil d’Ariane', nom: 'Nom de l’avocat', nomEx: 'Ex. : Alaoui', ville: 'Ville', toutesVilles: 'Toutes les villes', domaine: 'Domaine d’exercice', tousDomaines: 'Tous les domaines',
    chercher: 'Rechercher', effacer: 'Effacer la recherche', voir: 'Voir la fiche', aucun: 'Aucune fiche ne correspond encore à cette recherche.', vide: 'Aucune fiche dans cette ville pour le moment.', indispo: 'L’annuaire est momentanément indisponible. Réessayez dans un instant.',
    parVille: 'Chercher par ville', prec: 'Précédent', suiv: 'Suivant', pages: 'Pages de résultats', ordre: 'Ordre alphabétique, sans note ni publicité.',
    contact: 'Contact', domaines: 'Domaines d’exercice', langues: 'Langues', depuis: 'Avocat depuis', bureau: 'Cabinet', presentation: 'Présentation', aucunContact: 'Cet avocat n’a pas publié de moyen de contact.',
    appeler: 'Appeler', ecrire: 'Écrire', maitre: 'Maître', verifie: 'Qualité d’avocat vérifiée',
    avert: 'Ces informations ont été écrites par l’avocat et publiées avec son accord. MalafiPro ne recommande ni ne classe les avocats et ne perçoit rien sur les prises de contact.', signaler: 'Signaler une erreur sur cette fiche',
    ctaT: 'Vous êtes avocat ?', ctaP: 'Créez votre fiche gratuitement depuis votre compte MalafiPro, en arabe et en français. Vous choisissez ce qui s’affiche et la supprimez quand vous voulez.', cta: 'Créer ma fiche',
  },
} as const

const CSS = `
.an-form{display:grid;grid-template-columns:1.3fr 1fr 1fr auto;gap:12px;align-items:end;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:20px;padding:18px;width:100%}
.an-form label{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600;color:#15201E;text-align:start;min-width:0}
.an-form input,.an-form select{font-family:inherit;font-size:16px;font-weight:400;color:#15201E;background:#FFFFFF;border:1px solid #8C877C;border-radius:12px;min-height:50px;padding:0 12px;width:100%;min-width:0}
.an-form input:focus-visible,.an-form select:focus-visible{outline:0;border-color:#0E5A4E;box-shadow:0 0 0 4px #CDE5DD}
.an-liste{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.an-liste a{height:100%}
.an-tete{display:flex;align-items:center;gap:14px;min-width:0}
.an-tete h2,.an-tete h3{margin:0;font-size:18px;line-height:1.5;color:#083B34;overflow-wrap:anywhere}
.an-photo{flex:none;border-radius:50%;object-fit:cover;background:#E3F0EC;color:#0E5A4E;display:inline-flex;align-items:center;justify-content:center}
.an-ligne{display:flex;gap:8px;align-items:center;font-size:14px;color:#3B4A47}
.an-ligne svg{flex:none;color:#0E5A4E}
.an-puces{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.an-puces li{font-size:13px;font-weight:500;background:#E3F0EC;color:#0B4A40;border-radius:999px;padding:4px 12px}
.an-pages{display:flex;justify-content:center;align-items:center;gap:16px;margin-top:28px;font-size:15px}
.an-fiche{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:20px;align-items:start}
.an-carte{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:20px;padding:26px;display:flex;flex-direction:column;gap:14px}
.an-carte h2{margin:0;font-size:19px;color:#083B34}
.an-carte p{margin:0;font-size:16px;line-height:1.9;color:#26312F;overflow-wrap:anywhere;white-space:pre-line}
.an-dl{margin:0;display:flex;flex-direction:column;gap:14px}
.an-dl dt{font-size:13px;color:#5E6B67;margin-bottom:4px}
.an-dl dd{margin:0;font-size:16px;font-weight:500;color:#15201E;overflow-wrap:anywhere}
.an-verif{display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600;color:#0B4A40}
@media (max-width:900px){.an-form{grid-template-columns:1fr 1fr}.an-form label:first-child,.an-form button{grid-column:1/-1}.an-liste{grid-template-columns:1fr 1fr}.an-fiche{grid-template-columns:1fr}}
@media (max-width:640px){.an-form,.an-liste{grid-template-columns:1fr}.an-carte{padding:20px}}
`

function Entete({ lang, h1, lead, fil, children }: { lang: Langue; h1: ReactNode; lead?: string; fil: { nom: string; chemin?: string }[]; children?: ReactNode }) {
  return (
    <div className="st-page-tete">
      <div className="st-wrap" style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'flex-start' }}>
        <ol className="st-fil" aria-label={T[lang].fil} style={{ margin: 0 }}>
          {fil.map((x, i) => [i > 0 && <li key={`s${i}`} aria-hidden>{lang === 'ar' ? '‹' : '›'}</li>,
            <li key={x.nom} aria-current={i === fil.length - 1 ? 'page' : undefined}>{i < fil.length - 1 && x.chemin ? <Link href={encoder(x.chemin)}>{x.nom}</Link> : x.nom}</li>])}
        </ol>
        {h1}
        {lead && <p className="st-lead">{lead}</p>}
        {children}
      </div>
    </div>
  )
}

function Formulaire({ lang, r }: { lang: Langue; r: Recherche }) {
  const t = T[lang]
  const villes = [...VILLES_ANNUAIRE].sort((a, b) => a[lang].localeCompare(b[lang], lang))
  return (
    <form action={encoder(cheminAnnuaire(lang))} className="an-form" role="search">
      <label>{t.nom}<input name="q" type="search" defaultValue={r.q} maxLength={60} placeholder={t.nomEx} /></label>
      <label>{t.ville}<select name="ville" defaultValue={r.ville ?? ''}><option value="">{t.toutesVilles}</option>{villes.map((v) => <option key={v.code} value={v.code}>{v[lang]}</option>)}</select></label>
      <label>{t.domaine}<select name="specialite" defaultValue={r.specialite ?? ''}><option value="">{t.tousDomaines}</option>{CODES_DOMAINES.map((c) => <option key={c} value={c}>{nomDomaine(c, lang)}</option>)}</select></label>
      <button type="submit" className="st-btn action mp-action"><Search size={18} aria-hidden />{t.chercher}</button>
    </form>
  )
}

const Photo = ({ f, taille, lang }: { f: FicheResume; taille: number; lang: Langue }) => f.photo
  // eslint-disable-next-line @next/next/no-img-element -- petite photo (192 px) servie par l'API, déjà compressée
  ? <img className="an-photo" src={photo(f)} width={taille} height={taille} alt={nomFiche(f, lang)} loading="lazy" />
  : <span className="an-photo" style={{ width: taille, height: taille }}><UserRound size={taille / 2} strokeWidth={1.7} aria-hidden /></span>

function Cartes({ fiches, lang }: { fiches: FicheResume[]; lang: Langue }) {
  return (
    <ul className="an-liste">
      {fiches.map((f) => (
        <li key={f.slug}>
          <Link href={encoder(cheminFiche(lang, f.slug))} className="st-carte" prefetch={false}>
            <span className="an-tete"><Photo f={f} taille={56} lang={lang} /><h2>{nomFiche(f, lang)}</h2></span>
            <span className="an-ligne"><MapPin size={16} aria-hidden />{nomVille(f.ville, lang)}</span>
            {f.barreau && <span className="an-ligne"><Scale size={16} aria-hidden />{nomBarreau(f.barreau, lang)}</span>}
            {f.specialites.length > 0 && <ul className="an-puces">{f.specialites.slice(0, 3).map((c) => <li key={c}>{nomDomaine(c, lang)}</li>)}</ul>}
            <span className="st-plus">{T[lang].voir}<ArrowLeft size={16} aria-hidden /></span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function AppelAvocats({ lang }: { lang: Langue }) {
  const t = T[lang]
  return (
    <section className="st-sec" style={{ paddingTop: 0 }} aria-labelledby="an-cta">
      <div className="st-wrap"><div className="st-sombre st-fin" style={{ display: 'flex' }}>
        <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 10 }}><h2 id="an-cta" style={{ fontSize: 26 }}>{t.ctaT}</h2><p>{t.ctaP}</p></div>
        <a href={lienInscription(lang)} rel="nofollow" className="st-btn blanc">{t.cta}</a>
      </div></div>
    </section>
  )
}

function Villes({ lang, villes }: { lang: Langue; villes: Liste['villes'] }) {
  if (!villes.length) return null
  return (
    <section className="st-sec blanc" aria-labelledby="an-villes" style={{ paddingTop: 48, paddingBottom: 48 }}>
      <div className="st-wrap">
        <h2 id="an-villes" style={{ margin: 0, fontSize: 24, color: '#083B34' }}>{T[lang].parVille}</h2>
        <nav className="st-cats" aria-labelledby="an-villes">{villes.map((v) => <Link key={v.ville} href={encoder(cheminVille(lang, v.ville))}>{nomVille(v.ville, lang)} <span className="nb num">{v.n}</span></Link>)}</nav>
      </div>
    </section>
  )
}

/** Recherche dans tout l'annuaire. liste = null : l'API ne répond pas. */
export function PageAnnuaire({ lang, liste, r }: { lang: Langue; liste: Liste | null; r: Recherche }) {
  const t = T[lang], x = textesHub(lang)
  const filtre = !!(r.q || r.ville || r.specialite)
  const lien = (page: number) => `${encoder(cheminAnnuaire(lang))}?${new URLSearchParams(Object.entries({ ...r, page: String(page) }).filter((e): e is [string, string] => !!e[1]))}`
  return (
    <Site lang={lang} autre={encoder(cheminAnnuaire(lang === 'ar' ? 'fr' : 'ar'))} json={jsonLdListe(lang, cheminAnnuaire(lang), x.h1, liste?.fiches ?? [])}>
      <style>{CSS}</style>
      <Entete lang={lang} fil={filAnnuaire(lang)} h1={<><span className="st-pastille">{t.pastille}</span><h1 className="st-page-h1">{x.h1}</h1></>} lead={x.description}><Formulaire lang={lang} r={r} /></Entete>
      <section className="st-sec" style={{ paddingTop: 36 }} aria-label={x.h1}>
        <div className="st-wrap" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {!liste ? <p role="status" className="st-lead">{t.indispo}</p> : <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 20px', alignItems: 'center', fontSize: 15, color: '#3B4A47' }}>
              <span role="status">{lang === 'ar' ? <>عدد البطاقات: <span className="num">{liste.total}</span></> : <><span className="num">{liste.total}</span> {liste.total > 1 ? 'fiches' : 'fiche'}</>}</span><span>{t.ordre}</span>
              {filtre && <Link href={encoder(cheminAnnuaire(lang))} className="st-lien">{t.effacer}</Link>}
            </div>
            {liste.fiches.length ? <Cartes fiches={liste.fiches} lang={lang} /> : <p className="st-lead">{t.aucun}</p>}
            {liste.pages > 1 && <nav className="an-pages" aria-label={t.pages}>
              {liste.page > 1 && <Link href={lien(liste.page - 1)} className="st-btn blanc petit">{t.prec}</Link>}
              <span className="num">{liste.page} / {liste.pages}</span>
              {liste.page < liste.pages && <Link href={lien(liste.page + 1)} className="st-btn blanc petit">{t.suiv}</Link>}
            </nav>}
          </>}
        </div>
      </section>
      {!filtre && <Villes lang={lang} villes={liste?.villes ?? []} />}
      <div style={{ height: 56 }} />
      <AppelAvocats lang={lang} />
    </Site>
  )
}

export function PageVille({ lang, v, liste }: { lang: Langue; v: VilleAnnuaire; liste: Liste }) {
  const t = T[lang], x = textesVille(v, liste.total, lang), suite = [{ nom: v[lang], chemin: cheminVille(lang, v.code) }]
  return (
    <Site lang={lang} autre={encoder(cheminVille(lang === 'ar' ? 'fr' : 'ar', v.code))} json={jsonLdListe(lang, cheminVille(lang, v.code), x.h1, liste.fiches, suite)}>
      <style>{CSS}</style>
      <Entete lang={lang} fil={filAnnuaire(lang, suite)} h1={<h1 className="st-page-h1">{x.h1}</h1>} lead={x.description} />
      <section className="st-sec" style={{ paddingTop: 36 }} aria-label={x.h1}>
        <div className="st-wrap" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {liste.fiches.length ? <><p style={{ margin: 0, fontSize: 15, color: '#3B4A47' }}>{t.ordre}</p><Cartes fiches={liste.fiches} lang={lang} /></> : <p className="st-lead">{t.vide}</p>}
          {liste.pages > 1 && <Link href={`${encoder(cheminAnnuaire(lang))}?ville=${v.code}&page=2`} className="st-btn blanc petit" style={{ alignSelf: 'center' }}>{t.suiv}</Link>}
        </div>
      </section>
      <Villes lang={lang} villes={liste.villes.filter((x) => x.ville !== v.code)} />
      <div style={{ height: 56 }} />
      <AppelAvocats lang={lang} />
    </Site>
  )
}

export function PageFiche({ lang, f }: { lang: Langue; f: FichePublique }) {
  const t = T[lang], n = nomFiche(f, lang), v = nomVille(f.ville, lang), suite = [{ nom: v, chemin: cheminVille(lang, f.ville) }, { nom: n }]
  const second = lang === 'ar' ? f.nomAr && f.nomFr : f.nomFr && f.nomAr
  const autre = second ? (lang === 'ar' ? f.nomFr : f.nomAr) : null
  return (
    <Site lang={lang} autre={encoder(cheminFiche(lang === 'ar' ? 'fr' : 'ar', f.slug))} json={jsonLdFiche(f, lang)}>
      <style>{CSS}</style>
      <Entete lang={lang} fil={filAnnuaire(lang, suite)} h1={
        <div className="an-tete" style={{ gap: 20 }}>
          <Photo f={f} taille={88} lang={lang} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
            <h1 className="st-page-h1" style={{ fontSize: 32, overflowWrap: 'anywhere' }}>{t.maitre} {n}</h1>
            {autre && <span lang={lang === 'ar' ? 'fr' : 'ar'} style={{ fontSize: 16, color: '#5E6B67' }}><bdi>{autre}</bdi></span>}
            <span className="an-verif"><BadgeCheck size={18} aria-hidden />{t.verifie}</span>
          </div>
        </div>} />
      <section className="st-sec" style={{ paddingTop: 36 }}>
        <div className="st-wrap an-fiche">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
            {f.presentation && <div className="an-carte"><h2>{t.presentation}</h2><p dir="auto">{f.presentation}</p></div>}
            <div className="an-carte">
              {f.specialites.length > 0 && <><h2>{t.domaines}</h2><ul className="an-puces">{f.specialites.map((c) => <li key={c} style={{ fontSize: 15 }}>{nomDomaine(c, lang)}</li>)}</ul></>}
              <h2 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Languages size={18} color="#0E5A4E" aria-hidden />{t.langues}</h2>
              <p>{languesFiche(f.langues, lang).join(lang === 'ar' ? '، ' : ', ')}</p>
            </div>
          </div>
          <aside className="an-carte" aria-labelledby="an-contact">
            <h2 id="an-contact">{t.contact}</h2>
            <dl className="an-dl">
              {f.barreau && <div><dt>{lang === 'ar' ? 'الهيئة' : 'Barreau'}</dt><dd>{nomBarreau(f.barreau, lang)}</dd></div>}
              {f.anneeSerment && <div><dt>{t.depuis}</dt><dd className="num" style={{ textAlign: 'start' }}>{f.anneeSerment}</dd></div>}
              <div><dt>{t.bureau}</dt><dd dir="auto">{f.adresse ? `${f.adresse}${lang === 'ar' ? '، ' : ', '}${v}` : v}</dd></div>
              {f.telephone && <div><dt>{lang === 'ar' ? 'الهاتف' : 'Téléphone'}</dt><dd><span className="num">{f.telephone}</span></dd></div>}
              {f.email && <div><dt>{lang === 'ar' ? 'البريد الإلكتروني' : 'E-mail'}</dt><dd><bdi dir="ltr">{f.email}</bdi></dd></div>}
            </dl>
            {f.telephone && <a href={`tel:${f.telephone.replace(/\s/g, '')}`} className="st-btn vert"><Phone size={18} aria-hidden />{t.appeler}</a>}
            {f.email && <a href={`mailto:${f.email}`} className="st-btn blanc"><Mail size={18} aria-hidden />{t.ecrire}</a>}
            {!f.telephone && !f.email && <p style={{ fontSize: 15, color: '#5E6B67' }}>{t.aucunContact}</p>}
          </aside>
        </div>
        <div className="st-wrap" style={{ marginTop: 24 }}>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.8, color: '#5E6B67' }}>{t.avert} <a href={`mailto:${EMAIL}?subject=${encodeURIComponent(`${t.signaler} (${f.slug})`)}`} style={{ color: '#0E5A4E', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 }}>{t.signaler}</a></p>
        </div>
      </section>
      <AppelAvocats lang={lang} />
    </Site>
  )
}

/** Adresse sans fiche (404) : la fiche a pu être retirée par son auteur. */
export function FicheAbsente({ lang }: { lang: Langue }) {
  const ar = lang === 'ar'
  return (
    <Site lang={lang} autre={encoder(cheminAnnuaire(ar ? 'fr' : 'ar'))}>
      <Entete lang={lang} fil={filAnnuaire(lang)} h1={<h1 className="st-page-h1">{ar ? 'هذه البطاقة غير متاحة' : 'Cette fiche n’est pas disponible'}</h1>}
        lead={ar ? 'ربما حذفها المحامي أو تغيّر الرابط.' : 'L’avocat l’a peut-être retirée, ou le lien a changé.'}>
        <Link href={encoder(cheminAnnuaire(lang))} className="st-btn action mp-action">{ar ? 'البحث في الدليل' : 'Chercher dans l’annuaire'}</Link>
      </Entete>
    </Site>
  )
}
