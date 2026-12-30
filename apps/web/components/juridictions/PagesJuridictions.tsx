// Annuaire des juridictions : index (HubJuridictions), page d'un type (PageType) et page d'une juridiction (PageJuridiction).
// Composants serveur, même habillage que les guides (Coquille). Données : lib/juridictions (listes exactes de mahakim.ma).
// Règle : rien d'inventé. On n'affiche que ce que contiennent les listes du portail (libellés, rattachements, types de listes)
// et des conseils d'organisation ; aucune adresse, aucun horaire, aucun délai légal.
import Link from 'next/link'
import { AlertTriangle, ArrowLeft, Check, Plus } from 'lucide-react'
import type { Langue } from '@/components/landing/contenu'
import { Coquille } from '@/components/guides/GuideSeo'
import { cheminPage } from '@/lib/pagesPubliques'
import { cheminGuide } from '@/lib/guidesPublics'
import {
  JURIDICTIONS, LISTES, ORDRE_TYPES, TYPES, CASSATION, cheminHubJur, cheminMahakim, cheminJur, cheminType, duType, enfants, juridiction, memeVille,
  type Juridiction, type TypeJur,
} from '@/lib/juridictions'
import { jsonLdHubJur, jsonLdJuridiction, jsonLdType, jsonLdCassation } from './seo'
import { faqHub, faqJuridiction, faqType } from './faq'

export const CSS_JUR = `
.jr-liens{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px 18px}
.jr-liens a{display:inline-flex;min-height:44px;align-items:center;color:#0E5A4E;font-weight:500;text-decoration:underline;text-underline-offset:3px;line-height:1.5}
.jr-table{width:100%;max-width:880px;border-collapse:collapse;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:12px;overflow:hidden;font-size:15px}
.jr-table th,.jr-table td{padding:12px 14px;border-bottom:1px solid #EEEAE1;text-align:start;vertical-align:top;line-height:1.7}
.jr-table th{background:#E3F0EC;color:#083B34;font-weight:600}
.jr-fiche{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:0;max-width:880px}
.jr-fiche div{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:12px;padding:14px 16px}
.jr-fiche dt{font-size:13px;color:#5E6B67;margin:0 0 4px}
.jr-fiche dd{margin:0;font-size:16px;font-weight:600;color:#083B34;line-height:1.6}
.jr-groupe{display:flex;flex-direction:column;gap:10px}
.jr-groupe h3{margin:0;font-size:19px;color:#083B34}
.jr-tableau{overflow-x:auto}
@media (max-width:1080px){.jr-liens{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:760px){.jr-liens,.jr-fiche{grid-template-columns:1fr}}
`

export const T = {
  ar: {
    hub: 'محاكم المغرب', accueil: 'ملفاتي', maj: 'آخر تحديث: 20 ديسمبر 2026 · المصدر: لوائح المحاكم كما تعرضها بوابة محاكم',
    pastille: 'تتبع الملفات', faq: 'أسئلة شائعة', voir: 'صفحات ذات صلة', essai: 'تتبع ملفاتي تلقائياً',
    avert: 'ملفاتي برنامج مستقل لتنظيم مكاتب المحاماة، وليس بوابة محاكم الرسمية ولا جهة تابعة لوزارة العدل. تحققوا دائماً في البوابة الرسمية.',
  },
  fr: {
    hub: 'Tribunaux du Maroc', accueil: 'MalafiPro', maj: 'Mis à jour le 20 décembre 2026 · Source : listes des juridictions du portail mahakim',
    pastille: 'Suivi de dossier', faq: 'Questions fréquentes', voir: 'Pages liées', essai: 'Suivre mes dossiers automatiquement',
    avert: 'MalafiPro est un logiciel indépendant pour cabinets d’avocats : ce n’est ni le portail officiel mahakim ni un service du ministère de la Justice. Vérifiez toujours sur le portail officiel.',
  },
} as const

const nom = (j: Juridiction, lang: Langue) => (lang === 'ar' ? j.nomAr : j.nomFr)
// Isolé en LTR (U+2066 … U+2069) : sans cela « 2026/1201/15 » s'affiche à l'envers dans une phrase arabe
const exemple = (code: string) => `\u20662026/${code}/15\u2069`

export function Faq({ items, lang }: { items: { q: string; r: string }[]; lang: Langue }) {
  return (
    <section aria-labelledby="faq" className="pg-bloc">
      <h2 id="faq" className="pg-h2">{T[lang].faq}</h2>
      <div className="lp-faq">
        {items.map(({ q, r }) => (
          <details key={q} className="lp-carte">
            <summary><h3>{q}</h3><Plus className="lp-chev" size={20} color="#0E5A4E" aria-hidden /></summary>
            <p>{r}</p>
          </details>
        ))}
      </div>
      <p className="lp-avert"><AlertTriangle size={16} aria-hidden />{T[lang].avert}</p>
    </section>
  )
}

function Liens({ js, lang }: { js: Juridiction[]; lang: Langue }) {
  return <ul className="jr-liens">{js.map((j) => <li key={j.id}><Link href={cheminJur(j, lang)}>{nom(j, lang)}</Link></li>)}</ul>
}

/** Bloc « le numéro et le code » : commun aux trois niveaux de page. */
export function BlocCodes({ lang }: { lang: Langue }) {
  const ar = lang === 'ar'
  return (
    <section aria-labelledby="codes" className="pg-bloc">
      <h2 id="codes" className="pg-h2">{ar ? 'رقم الملف ورمزه: ما الذي يحدد المحكمة في البوابة' : 'Numéro et code du dossier : ce qui décide de la liste des juridictions'}</h2>
      <p className="pg-texte">{ar
        ? 'يتكون رقم الملف في بوابة محاكم من ثلاثة أجزاء: السنة، ثم الرمز، ثم الرقم الترتيبي. الرمز هو الذي يحدد نوع القضية، وبالتالي لائحة المحاكم التي تقترحها البوابة. ملف بنفس المحكمة قد يظهر بتسمية مختلفة قليلاً من لائحة إلى أخرى.'
        : 'Sur le portail mahakim, le numéro d’un dossier a trois parties : l’année, puis le code, puis le numéro d’ordre. C’est le code qui indique le type d’affaire, et donc la liste de juridictions que le portail propose. Une même juridiction peut porter un libellé légèrement différent d’une liste à l’autre.'}</p>
      <div className="jr-tableau">
        <table className="jr-table">
          <thead><tr><th>{ar ? 'أول رقم في الرمز' : 'Début du code'}</th><th>{ar ? 'نوع اللائحة' : 'Liste affichée'}</th><th>{ar ? 'مثال على رقم ملف' : 'Exemple de numéro'}</th></tr></thead>
          <tbody>
            <tr><td className="num">1…</td><td>{ar ? 'مدني (ورموز 16… للأسرة)' : 'Civil (codes 16… : famille)'}</td><td className="num" dir="ltr">{exemple(LISTES.ordinaire.code)} · {exemple(LISTES.famille.code)}</td></tr>
            <tr><td className="num">2… / 3…</td><td>{ar ? 'زجري' : 'Pénal'}</td><td className="num" dir="ltr">{exemple(LISTES.penal.code)}</td></tr>
            <tr><td className="num">7…</td><td>{ar ? 'إداري' : 'Administratif'}</td><td className="num" dir="ltr">{exemple(LISTES.administratif.code)}</td></tr>
            <tr><td className="num">8…</td><td>{ar ? 'تجاري' : 'Commerce'}</td><td className="num" dir="ltr">{exemple(LISTES.commerce.code)}</td></tr>
          </tbody>
        </table>
      </div>
      <p className="gd-note">{ar
        ? 'الرموز المذكورة أمثلة مستعملة في البوابة عند جمع هذه اللوائح (ديسمبر 2026)، وليست لائحة كاملة. انقلوا الرمز دائماً كما هو في الاستدعاء أو وصل الإيداع.'
        : 'Ces codes sont des exemples utilisés sur le portail au moment de la collecte des listes (décembre 2026), pas une liste complète. Recopiez toujours le code tel qu’il figure sur la convocation ou le récépissé.'}</p>
    </section>
  )
}

export function BlocMalafi({ lang }: { lang: Langue }) {
  const ar = lang === 'ar'
  const Fleche = ArrowLeft
  return (
    <section aria-labelledby="auto" className="pg-bloc">
      <h2 id="auto" className="pg-h2">{ar ? 'للمحامين: تتبع تلقائي بدل البحث اليومي' : 'Pour les avocats : un suivi automatique au lieu de chercher chaque jour'}</h2>
      <p className="pg-texte">{ar
        ? 'حين يتجاوز عدد ملفات المكتب بضع عشرات، يصبح البحث اليدوي في البوابة كل يوم مضيعة للوقت. ملفاتي يطّلع على البوابة بانتظام نيابة عنكم، ويسجّل كل إجراء جديد في بطاقة الملف، وينبّهكم على واتساب.'
        : 'Au-delà de quelques dizaines de dossiers, chercher chaque jour sur le portail devient une perte de temps. MalafiPro consulte le portail régulièrement pour vous, enregistre chaque nouvel acte dans la fiche du dossier et vous prévient sur WhatsApp.'}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        <Link href={cheminPage('suivi', lang)} className="lp-btn action mp-action">{T[lang].essai}<Fleche size={18} aria-hidden /></Link>
        <Link href={cheminGuide('suivi-mahakim', lang)} className="lp-lien" style={{ alignSelf: 'center' }}>{ar ? 'الدليل الكامل لتتبع ملف عبر محاكم' : 'Le guide complet du suivi sur mahakim'}</Link>
      </div>
    </section>
  )
}

/** Lien vers l'assistant gratuit « محاكم تتبع الملفات » (ancre riche en mots-clés, sur toutes les pages de l'annuaire). */
function LienAssistant({ lang }: { lang: Langue }) {
  const ar = lang === 'ar'
  return (
    <p className="gd-note" style={{ background: '#E3F0EC', borderColor: '#B9DACF', color: '#083B34' }}>
      {ar ? 'لا تعرفون التسمية الدقيقة؟ ' : 'Vous ne connaissez pas le libellé exact ? '}
      <Link href={cheminMahakim(lang)} className="lp-lien" style={{ fontWeight: 700 }}>{ar ? 'مساعد محاكم تتبع الملفات (mahakim.ma)' : 'Assistant de suivi de dossier mahakim.ma'}</Link>
      {ar ? ': أدخلوا رقم الملف والمدينة، ويعطيكم المساعد مجاناً المحكمة والتسمية التي تختارونها.' : ' : saisissez le numéro et la ville, il vous indique gratuitement la juridiction et le libellé à choisir.'}
    </p>
  )
}

export const filBase = (lang: Langue) => [{ nom: T[lang].accueil, href: lang === 'ar' ? '/' : '/fr' }, { nom: T[lang].hub, href: cheminHubJur(lang) }]

// ───────────────────────────── Index ─────────────────────────────
export function HubJuridictions({ lang }: { lang: Langue }) {
  const ar = lang === 'ar'
  const h1 = ar ? 'محاكم المغرب: تتبع الملفات حسب المحكمة' : 'Tribunaux du Maroc : suivre un dossier juridiction par juridiction'
  const lead = ar
    ? `${JURIDICTIONS.length} محكمة ومركزاً قضائياً كما تعرضها بوابة محاكم: الاسم الدقيق الذي تختارونه في البوابة، ومحكمة الاستئناف التابعة لها، ورمز الملف الذي يحدد اللائحة.`
    : `${JURIDICTIONS.length} juridictions et centres judiciaires, tels que les liste le portail mahakim : le libellé exact à choisir, la cour d’appel de rattachement et le code de dossier qui décide de la liste.`
  return (
    <Coquille rubrique="tribunaux" lang={lang} json={jsonLdHubJur(lang)} pastille={T[lang].pastille} h1={h1} lead={lead} meta={T[lang].maj} autre={cheminHubJur(ar ? 'fr' : 'ar')}
      fil={[filBase(lang)[0], { nom: T[lang].hub }]}>
      <style>{CSS_JUR}</style>
      <LienAssistant lang={lang} />
      <BlocCodes lang={lang} />
      <section aria-labelledby="t-cass" className="pg-bloc">
        <h2 id="t-cass" className="pg-h2"><Link href={cheminJur(CASSATION, lang)}>{ar ? CASSATION.nomAr : CASSATION.nomFr}</Link></h2>
        <p style={{ margin: 0, maxWidth: 760, lineHeight: 1.8 }}>{ar ? 'أعلى محكمة في التنظيم القضائي، مقرها بالرباط. لا تظهر في لوائح «تتبع الملفات» ببوابة محاكم.' : 'Juridiction suprême de l’ordre judiciaire, siégeant à Rabat. Elle ne figure pas dans les listes du suivi de dossiers de mahakim.'}</p>
      </section>
      {ORDRE_TYPES.map((t) => (
        <section key={t} aria-labelledby={`t-${t}`} className="pg-bloc">
          <h2 id={`t-${t}`} className="pg-h2"><Link href={cheminType(t, lang)}>{TYPES[t][lang]}</Link> <span className="num" style={{ color: '#5E6B67', fontWeight: 500 }}>({duType(t).length})</span></h2>
          <Liens js={duType(t)} lang={lang} />
        </section>
      ))}
      <BlocMalafi lang={lang} />
      <Faq lang={lang} items={faqHub(lang)} />
    </Coquille>
  )
}

// ───────────────────────────── Page d'un type ─────────────────────────────
export function PageType({ type, lang }: { type: TypeJur; lang: Langue }) {
  const ar = lang === 'ar'
  const ty = TYPES[type]
  const js = duType(type)
  // Regroupement par cour d'appel (les cours elles-mêmes : un seul groupe)
  const groupes = new Map<string, Juridiction[]>()
  for (const j of js) {
    const k = j.parent ?? ''
    groupes.set(k, [...(groupes.get(k) ?? []), j])
  }
  const h1 = ar ? `تتبع ملفات ${ty.ar} بالمغرب` : `Suivi de dossier : ${ty.fr.toLowerCase()} du Maroc`
  const lead = ar
    ? `${js.length} من ${ty.ar} كما تعرضها بوابة محاكم، مرتبة حسب محكمة الاستئناف. اختاروا المحكمة لمعرفة اسمها الدقيق في البوابة ولائحة الرموز التي تظهر فيها.`
    : `${js.length} ${ty.fr.toLowerCase()} ${/^(Cours|Sections)/.test(ty.fr) ? 'telles' : 'tels'} que les liste le portail mahakim, classés par cour d’appel. Choisissez la juridiction pour connaître son libellé exact sur le portail et les listes où elle figure.`
  return (
    <Coquille rubrique="tribunaux" lang={lang} json={jsonLdType(type, lang)} pastille={T[lang].pastille} h1={h1} lead={lead} meta={T[lang].maj} autre={cheminType(type, ar ? 'fr' : 'ar')}
      fil={[...filBase(lang), { nom: ty[lang] }]}>
      <style>{CSS_JUR}</style>
      <section aria-labelledby="liste" className="pg-bloc">
        <h2 id="liste" className="pg-h2">{ar ? `لائحة ${ty.ar}` : `Liste des ${ty.fr.toLowerCase()}`}</h2>
        <LienAssistant lang={lang} />
        {[...groupes.entries()].map(([parent, liste]) => {
          const p = parent ? juridiction(parent) : undefined
          return (
            <div key={parent || 'tous'} className="jr-groupe">
              {p && <h3><Link href={cheminJur(p, lang)}>{nom(p, lang)}</Link></h3>}
              <Liens js={liste} lang={lang} />
            </div>
          )
        })}
      </section>
      <BlocCodes lang={lang} />
      <BlocMalafi lang={lang} />
      <section aria-labelledby="autres" className="pg-bloc">
        <h2 id="autres" className="pg-h2">{ar ? 'أنواع أخرى من المحاكم' : 'Autres types de juridictions'}</h2>
        <ul className="jr-liens">{ORDRE_TYPES.filter((t) => t !== type).map((t) => <li key={t}><Link href={cheminType(t, lang)}>{TYPES[t][lang]}</Link></li>)}</ul>
      </section>
      <Faq lang={lang} items={faqType(type, lang)} />
    </Coquille>
  )
}

// ───────────────────────────── Page d'une juridiction ─────────────────────────────
export function PageJuridiction({ j, lang }: { j: Juridiction; lang: Langue }) {
  const ar = lang === 'ar'
  const n = nom(j, lang)
  const parent = j.parent ? juridiction(j.parent) : undefined
  const sous = enfants(j.id)
  const voisins = memeVille(j)
  const premiere = j.apparitions.find((a) => a.libelle) ?? j.apparitions[0]
  const h1 = ar ? `تتبع ملفات ${j.nomAr}` : `Suivi de dossier : ${j.nomFr}`
  const lead = ar
    ? `كيف تجدون ملفاً معروضاً على ${j.nomAr} في بوابة محاكم الرسمية: الاسم الدقيق في كل لائحة، ورمز الملف${parent ? `، ومحكمة الاستئناف التابعة لها (${parent.nomAr})` : ''}.`
    : `${j.nomFr} : comment retrouver un dossier sur le portail officiel mahakim, avec le libellé exact dans chaque liste, le code du dossier${parent ? ` et la cour d’appel de rattachement (${parent.nomFr})` : ''}.`
  const ty = TYPES[j.type]
  const un = ar ? ty.un.ar : ty.un.fr.charAt(0).toUpperCase() + ty.un.fr.slice(1)
  return (
    <Coquille rubrique="tribunaux" lang={lang} json={jsonLdJuridiction(j, lang)} pastille={un} h1={h1} lead={lead} meta={T[lang].maj} autre={cheminJur(j, ar ? 'fr' : 'ar')}
      fil={[...filBase(lang), { nom: ty[lang], href: cheminType(j.type, lang) }, { nom: n }]}>
      <style>{CSS_JUR}</style>

      <section aria-labelledby="fiche" className="pg-bloc">
        <h2 id="fiche" className="pg-h2">{ar ? 'بطاقة المحكمة' : 'Fiche de la juridiction'}</h2>
        <dl className="jr-fiche">
          <div><dt>{ar ? 'النوع' : 'Type'}</dt><dd>{un}</dd></div>
          <div><dt>{ar ? 'المدينة' : 'Ville'}</dt><dd>{ar ? j.villeAr : j.villeFr}</dd></div>
          {parent && <div><dt>{ar ? 'محكمة الاستئناف التابعة لها' : 'Cour d’appel de rattachement'}</dt><dd><Link href={cheminJur(parent, lang)} className="lp-lien">{nom(parent, lang)}</Link></dd></div>}
          <div><dt>{ar ? 'لوائح البوابة التي تظهر فيها' : 'Listes du portail où elle figure'}</dt><dd>{[...new Set(j.apparitions.map((a) => LISTES[a.liste][lang]))].join(ar ? '، ' : ', ')}</dd></div>
          {sous.length > 0 && <div><dt>{ar ? 'المحاكم التابعة لها في البوابة' : 'Juridictions rattachées sur le portail'}</dt><dd className="num">{sous.length}</dd></div>}
        </dl>
      </section>

      <section aria-labelledby="etapes" className="pg-bloc">
        <h2 id="etapes" className="pg-h2">{ar ? `خطوات البحث عن ملف في ${j.nomAr}` : 'Les étapes pour retrouver un dossier'}</h2>
        <ol className="gd-etapes">
          {(ar ? [
            'افتحوا خدمة «تتبع الملفات» في بوابة محاكم الرسمية (mahakim.ma).',
            `أدخلوا رقم الملف بأجزائه الثلاثة كما في الاستدعاء: السنة ثم الرمز ثم الرقم الترتيبي (مثال: ${exemple(LISTES[premiere.liste].code)}).`,
            premiere.libelle
              ? `اختاروا محكمة الاستئناف «${premiere.cour}» ثم المحكمة «${premiere.libelle}» (التسمية كما تظهر في لائحة الملفات ${LISTES[premiere.liste].ar === 'مدني' ? 'المدنية' : `من نوع ${LISTES[premiere.liste].ar}`}).`
              : `اختاروا «${premiere.cour}» في لائحة المحاكم.`,
            'أطلقوا البحث واقرؤوا آخر إجراء وتاريخ الجلسة المقبلة، ودوّنوهما مع تاريخ الاطلاع.',
          ] : [
            'Ouvrez le service « suivi des dossiers » du portail officiel mahakim (mahakim.ma).',
            `Saisissez le numéro en trois parties, tel qu’il figure sur la convocation : année, code, numéro d’ordre (exemple : ${exemple(LISTES[premiere.liste].code)}).`,
            premiere.libelle
              ? `Choisissez la cour d’appel « ${premiere.cour} », puis la juridiction « ${premiere.libelle} » (libellé de la liste ${LISTES[premiere.liste].fr}).`
              : `Choisissez « ${premiere.cour} » dans la liste des juridictions.`,
            'Lancez la recherche, puis notez le dernier acte et la date de la prochaine audience, avec la date de consultation.',
          ]).map((x) => <li key={x}>{x}</li>)}
        </ol>
        <LienAssistant lang={lang} />
        <div className="jr-tableau">
          <table className="jr-table">
            <caption style={{ captionSide: 'top', textAlign: 'start', padding: '0 0 8px', color: '#5E6B67', fontSize: 14 }}>{ar ? 'التسمية الدقيقة في كل لائحة من لوائح البوابة' : 'Libellé exact dans chaque liste du portail (en arabe, comme sur mahakim)'}</caption>
            <thead><tr><th>{ar ? 'نوع الملف' : 'Type de dossier'}</th><th>{ar ? 'محكمة الاستئناف' : 'Cour d’appel'}</th><th>{ar ? 'المحكمة' : 'Juridiction'}</th></tr></thead>
            <tbody>
              {j.apparitions.map((a) => (
                <tr key={`${a.liste}-${a.cour}-${a.libelle ?? ''}`}>
                  <td>{LISTES[a.liste][lang]} <span className="num" dir="ltr">({LISTES[a.liste].code})</span></td>
                  <td lang="ar" dir="rtl">{a.cour}</td>
                  <td lang="ar" dir="rtl">{a.libelle ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="gd-note">{ar
          ? 'التسميات منقولة حرفياً من لوائح بوابة محاكم عند جمعها (ديسمبر 2026)، بما فيها اختلافات الكتابة. ترتيب الخانات وتسمياتها قد يتغير: اتبعوا ما تعرضه البوابة.'
          : 'Libellés recopiés tels quels des listes du portail mahakim lors de leur collecte (décembre 2026), y compris leurs variantes d’écriture. L’ordre et le nom des champs peuvent changer : suivez ce qu’affiche le portail.'}</p>
      </section>

      {sous.length > 0 && (
        <section aria-labelledby="ressort" className="pg-bloc">
          <h2 id="ressort" className="pg-h2">{ar ? `المحاكم التابعة لـ${j.nomAr}` : `Juridictions rattachées à cette cour`}</h2>
          <Liens js={sous} lang={lang} />
        </section>
      )}

      <section aria-labelledby="introuvable" className="pg-bloc">
        <h2 id="introuvable" className="pg-h2">{ar ? 'إذا لم يظهر الملف' : 'Si le dossier n’apparaît pas'}</h2>
        <ul className="pg-puces">
          {(ar ? [
            'تحققوا من الرمز: هو الذي يحدد اللائحة، وملف تجاري أو إداري لا يُبحث عنه في لائحة المحاكم الابتدائية.',
            'في مرحلة الاستئناف يأخذ الملف رقماً جديداً لدى محكمة الاستئناف: ابحثوا بهذا الرقم.',
            'لا تقلبوا السنة والرمز، وانقلوا الرقم من الوثيقة لا من الذاكرة.',
            'ملف حديث جداً قد لا يكون سُجّل بعد في البوابة.',
          ] : [
            'Vérifiez le code : c’est lui qui décide de la liste, et un dossier commercial ou administratif ne se cherche pas dans la liste des tribunaux de première instance.',
            'En appel, le dossier reçoit un nouveau numéro auprès de la cour d’appel : cherchez avec ce numéro.',
            'N’inversez pas l’année et le code, et recopiez le numéro depuis la pièce, pas de mémoire.',
            'Un dossier très récent peut ne pas encore figurer sur le portail.',
          ]).map((x) => <li key={x}><Check size={16} strokeWidth={3} color="#0E5A4E" aria-hidden /><span>{x}</span></li>)}
        </ul>
      </section>

      <BlocMalafi lang={lang} />

      <Faq lang={lang} items={faqJuridiction(j, lang)} />

      <section aria-labelledby="voir" className="pg-bloc">
        <h2 id="voir" className="pg-h2">{T[lang].voir}</h2>
        {voisins.length > 0 && (
          <div className="jr-groupe">
            <h3>{ar ? `محاكم أخرى في ${j.villeAr}` : `Autres juridictions à ${j.villeFr}`}</h3>
            <Liens js={voisins} lang={lang} />
          </div>
        )}
        <ul className="jr-liens">
          <li><Link href={cheminType(j.type, lang)}>{ar ? `كل ${ty.ar}` : `Tous les ${ty.fr.toLowerCase()}`}</Link></li>
          <li><Link href={cheminHubJur(lang)}>{T[lang].hub}</Link></li>
          <li><Link href={cheminPage('suivi', lang)}>{ar ? 'برنامج تتبع ملفات محاكم للمحامين' : 'Logiciel de suivi mahakim pour avocats'}</Link></li>
        </ul>
      </section>
    </Coquille>
  )
}


// ───────────────────────────── Cour de cassation ─────────────────────────────
// Rien d'inventé : on dit ce que montrent les listes de mahakim (elle n'y est pas) et ce que fait MalafiPro (délai de pourvoi
// calculé à partir de la notification de l'arrêt d'appel). Aucune adresse, aucun délai chiffré ici.
export function faqCassation(lang: Langue) {
  return lang === 'ar' ? [
    { q: 'لماذا لا أجد محكمة النقض في بوابة محاكم؟', r: 'لأن خدمة «تتبع الملفات» ببوابة محاكم تعرض لوائح محاكم الاستئناف والمحاكم الابتدائية والتجارية والإدارية فقط. محكمة النقض لا تظهر في أي من هذه اللوائح.' },
    { q: 'كيف أتابع ملفاً قبل الطعن بالنقض؟', r: 'تابعوا ملف الاستئناف نفسه: القرار الاستئنافي وتبليغه هما ما يفتح أجل الطعن بالنقض. ملفاتي يحسب هذا الأجل من تاريخ التبليغ الذي تسجلونه، مع ذكر النص القانوني.' },
    { q: 'هل يختلف أجل النقض حسب المادة؟', r: 'نعم، قد يختلف حسب طبيعة القضية والنص الخاص. تحققوا دائماً من النص المطبق على ملفكم؛ ملفاتي يعرض المرجع القانوني لكل أجل يحسبه.' },
  ] : [
    { q: 'Pourquoi la Cour de cassation n’apparaît-elle pas sur mahakim ?', r: 'Le service « suivi des dossiers » de mahakim ne propose que les listes des cours d’appel et des tribunaux de première instance, de commerce et administratifs. La Cour de cassation ne figure dans aucune de ces listes.' },
    { q: 'Comment suivre un dossier avant un pourvoi en cassation ?', r: 'Suivez le dossier d’appel lui-même : c’est l’arrêt d’appel et sa notification qui ouvrent le délai de pourvoi. MalafiPro calcule ce délai à partir de la date de notification que vous saisissez, avec le texte de référence.' },
    { q: 'Le délai de pourvoi est-il le même dans toutes les matières ?', r: 'Non, il peut varier selon la matière et les textes spéciaux. Vérifiez toujours le texte applicable à votre dossier ; MalafiPro affiche la référence légale de chaque délai calculé.' },
  ]
}

export function PageCassation({ lang }: { lang: Langue }) {
  const ar = lang === 'ar'
  const faq = faqCassation(lang)
  const h1 = ar ? 'محكمة النقض: تتبع ملف الطعن بالنقض' : 'Cour de cassation : suivre un pourvoi'
  const lead = ar
    ? 'محكمة النقض بالرباط أعلى محكمة في التنظيم القضائي المغربي. لا تظهر في لوائح «تتبع الملفات» ببوابة محاكم، لذلك يُتابع الطعن انطلاقاً من ملف الاستئناف.'
    : 'La Cour de cassation, à Rabat, est la juridiction suprême de l’ordre judiciaire marocain. Elle ne figure pas dans les listes du suivi de dossiers de mahakim : un pourvoi se suit à partir du dossier d’appel.'
  return (
    <Coquille rubrique="tribunaux" lang={lang} json={jsonLdCassation(lang, faq)} pastille={T[lang].pastille} h1={h1} lead={lead} meta={T[lang].maj} autre={cheminJur(CASSATION, ar ? 'fr' : 'ar')}
      fil={[...filBase(lang), { nom: ar ? CASSATION.nomAr : CASSATION.nomFr }]}>
      <style>{CSS_JUR}</style>
      <section className="pg-bloc">
        <dl className="jr-fiche">
          <div><dt>{ar ? 'الاسم' : 'Nom'}</dt><dd>{ar ? CASSATION.nomAr : `${CASSATION.nomFr} (${CASSATION.nomAr})`}</dd></div>
          <div><dt>{ar ? 'المقر' : 'Siège'}</dt><dd>{ar ? CASSATION.villeAr : CASSATION.villeFr}</dd></div>
          <div><dt>{ar ? 'في بوابة محاكم' : 'Sur le portail mahakim'}</dt><dd>{ar ? 'غير موجودة في لوائح تتبع الملفات' : 'Absente des listes de suivi'}</dd></div>
          <div><dt>{ar ? 'ما يُتابع' : 'Ce qu’on suit'}</dt><dd>{ar ? 'ملف الاستئناف وتبليغ قراره' : 'Le dossier d’appel et la notification de l’arrêt'}</dd></div>
        </dl>
      </section>
      <section aria-labelledby="liens-ca" className="pg-bloc">
        <h2 id="liens-ca" className="pg-h2">{ar ? 'محاكم الاستئناف' : 'Cours d’appel'}</h2>
        <Liens js={[...duType('ca'), ...duType('cac'), ...duType('caa')]} lang={lang} />
      </section>
      <BlocMalafi lang={lang} />
      <Faq lang={lang} items={faq} />
    </Coquille>
  )
}
