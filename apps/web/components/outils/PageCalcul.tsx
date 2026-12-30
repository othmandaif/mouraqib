// Page publique « حساب أجل الاستئناف » / « Calcul du délai d'appel au Maroc » : calculateur + explications. Les durées du tableau
// reprennent docs/DELAIS_VALIDATION.md (règles de apps/api/src/services/deadlines/delaiRules.ts) : modifier les deux ensemble.
import Link from 'next/link'
import { Coquille } from '@/components/guides/GuideSeo'
import type { Langue } from '@/components/landing/contenu'
import { SITE, cheminPage, metaPagePublique } from '@/lib/pagesPubliques'
import { cheminMahakim } from '@/lib/juridictions'
import { PAGE_CALCUL, cheminCalcul } from '@/lib/outilsPublics'
import { BlocMalafi, Faq } from '@/components/juridictions/PagesJuridictions'
import { CalculDelais } from './CalculDelais'

const TITRE = { ar: 'حساب أجل الاستئناف والنقض بالمغرب 2026 (القانون 58.25)', fr: 'Calcul du délai d’appel au Maroc 2026 (loi 58.25)' }
const DESCRIPTION = {
  ar: 'احسبوا مجاناً أجل الاستئناف أو التعرض أو النقض بالمغرب انطلاقاً من تاريخ التبليغ، حسب القانون 58.25 أو القانون القديم، مع مراعاة أيام العطل.',
  fr: 'Calculez gratuitement le délai d’appel, d’opposition ou de cassation au Maroc à partir de la notification, selon la loi 58.25 ou l’ancien code, jours fériés compris.',
}
export const metaCalcul = (lang: Langue) => metaPagePublique(lang, { ar: cheminCalcul('ar'), fr: cheminCalcul('fr') }, TITRE[lang], DESCRIPTION[lang])

export function entreesSitemapOutils() {
  const languages = { 'ar-MA': `${SITE}${cheminCalcul('ar')}`, 'fr-MA': `${SITE}${cheminCalcul('fr')}`, 'x-default': `${SITE}${cheminCalcul('ar')}` }
  return (['ar', 'fr'] as const).map((l) => ({ url: `${SITE}${cheminCalcul(l)}`, lastModified: PAGE_CALCUL.maj, changeFrequency: 'monthly' as const, priority: 0.9, alternates: { languages } }))
}

const LIGNES = {
  ar: [['الاستئناف، مدني', '30 يوماً', '30 يوماً'], ['الاستئناف، أسرة', '15 يوماً', '30 يوماً'], ['الاستئناف، تجاري', '15 يوماً', '30 يوماً (احتياطاً: 15)'], ['الاستئناف، إداري', '30 يوماً', '30 يوماً'], ['الاستئناف، اجتماعي', '30 يوماً', '30 يوماً'], ['الاستئناف، استعجالي', '15 يوماً', '15 يوماً'], ['التعرض على الأمر بالأداء', '15 يوماً', '15 يوماً'], ['استئناف الحكم الصادر في هذا التعرض', '15 يوماً', '15 يوماً'], ['الاستئناف، الاختصاص النوعي', '10 أيام', '10 أيام'], ['الاستئناف، الحالة المدنية', 'يجب التأكد منه', '15 يوماً'], ['الاستئناف أو النقض، صعوبات المقاولة', '10 أيام', '10 أيام'], ['التعرض على حكم غيابي غير قابل للاستئناف', '10 أيام', '15 يوماً'], ['النقض', '30 يوماً', '30 يوماً']],
  fr: [['Appel, civil', '30 jours', '30 jours'], ['Appel, famille', '15 jours', '30 jours'], ['Appel, commercial', '15 jours', '30 jours (par prudence : 15)'], ['Appel, administratif', '30 jours', '30 jours'], ['Appel, social', '30 jours', '30 jours'], ['Appel, référé', '15 jours', '15 jours'], ['Opposition à une injonction de payer', '15 jours', '15 jours'], ['Appel du jugement sur cette opposition', '15 jours', '15 jours'], ['Appel, compétence matérielle', '10 jours', '10 jours'], ['Appel, état civil', 'à vérifier', '15 jours'], ['Appel ou cassation, difficultés des entreprises', '10 jours', '10 jours'], ['Opposition à un jugement par défaut non susceptible d’appel', '10 jours', '15 jours'], ['Cassation', '30 jours', '30 jours']],
}
const FAQ = {
  ar: [
    { q: 'متى يبدأ أجل الاستئناف بالمغرب؟', r: 'في المادة المدنية يبدأ من تاريخ تبليغ الحكم، لا من يوم صدوره. وفي المادة الزجرية يبدأ عادة من يوم النطق بالحكم، أو من التبليغ إذا كان الحكم غيابياً.' },
    { q: 'أي قانون يطبق: القانون القديم أم القانون 58.25؟', r: 'العبرة بتاريخ صدور القرار. القرارات الصادرة قبل 24 غشت 2026 تبقى خاضعة لآجال القانون القديم ولو بُلّغت بعد هذا التاريخ. والقرارات الصادرة ابتداءً منه تخضع للقانون 58.25.' },
    { q: 'ماذا لو صادف آخر أجل يوم عطلة؟', r: 'يمتد الأجل القانوني عادة إلى أول يوم عمل موالٍ. لكن الأداة تقترح آخر يوم عمل سابق، لأن الإيداع المبكر لا يضر، بينما التأخير قد يُسقط الحق.' },
    { q: 'هل يتغير الأجل إذا كان أحد الأطراف خارج المغرب؟', r: 'ينص القانون على تمديد أجل الاستئناف لمن لا موطن له بالمغرب. الأداة لا تطبق هذا التمديد تلقائياً: تأكدوا منه مع محامٍ.' },
    { q: 'هل يمكن الاعتماد على هذه الأداة وحدها؟', r: 'لا. هي أداة إرشادية لا تعوّض استشارة محامٍ. راجعوا شهادة التسليم والنص القانوني قبل أي إجراء.' },
  ],
  fr: [
    { q: 'Quand commence le délai d’appel au Maroc ?', r: 'En matière civile, il part de la notification du jugement, pas du jour où il est rendu. En matière pénale, il part en général du prononcé, ou de la notification si le jugement est par défaut.' },
    { q: 'Quelle loi s’applique : l’ancien code ou la loi 58.25 ?', r: 'La date de la décision tranche. Les décisions rendues avant le 24 août 2026 gardent les délais de l’ancien code, même notifiées après. Celles rendues à partir de cette date suivent la loi 58.25.' },
    { q: 'Que se passe-t-il si le dernier jour est férié ?', r: 'La fin légale est en principe reportée au premier jour ouvrable suivant. L’outil propose pourtant le dernier jour ouvrable précédent : déposer tôt ne coûte rien, déposer tard peut faire perdre le recours.' },
    { q: 'Le délai change-t-il si une partie vit hors du Maroc ?', r: 'La loi allonge le délai d’appel de la partie qui n’a pas de domicile au Maroc. L’outil n’applique pas cet allongement : faites-le vérifier par un avocat.' },
    { q: 'Peut-on se fier uniquement à cet outil ?', r: 'Non. Il est indicatif et ne remplace pas un avocat. Vérifiez le certificat de remise et le texte de loi avant tout acte.' },
  ],
}

function jsonLd(lang: Langue) {
  const url = `${SITE}${cheminCalcul(lang)}`, inLanguage = lang === 'ar' ? 'ar-MA' : 'fr-MA'
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${url}#page`, url, name: TITRE[lang], description: DESCRIPTION[lang], inLanguage, dateModified: PAGE_CALCUL.maj, isPartOf: { '@id': `${SITE}/#site` }, publisher: { '@id': `${SITE}/#organisation` }, mainEntity: { '@id': `${url}#outil` } },
      { '@type': 'WebApplication', '@id': `${url}#outil`, name: TITRE[lang], url, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Web', inLanguage, isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'MAD' }, publisher: { '@id': `${SITE}/#organisation` } },
      { '@type': 'BreadcrumbList', '@id': `${url}#fil`, itemListElement: [{ '@type': 'ListItem', position: 1, name: lang === 'ar' ? 'ملفاتي' : 'MalafiPro', item: lang === 'ar' ? SITE : `${SITE}/fr` }, { '@type': 'ListItem', position: 2, name: lang === 'ar' ? 'حساب أجل الاستئناف' : 'Calcul du délai d’appel', item: url }] },
      { '@type': 'FAQPage', '@id': `${url}#faq`, inLanguage: lang, mainEntity: FAQ[lang].map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.r } })) },
    ],
  }
}

export function PageCalcul({ lang }: { lang: Langue }) {
  const ar = lang === 'ar'
  return (
    <Coquille centre lang={lang} json={jsonLd(lang)} pastille={ar ? 'أداة مجانية' : 'Outil gratuit'}
      h1={ar ? 'حساب أجل الاستئناف والتعرض والنقض بالمغرب' : 'Calcul du délai d’appel, d’opposition et de cassation au Maroc'}
      lead={ar ? 'أدخلوا نوع القرار وتاريخ التبليغ: تظهر آخر مهلة للتحرك، مع مراعاة نهاية الأسبوع وأيام العطل المغربية.' : 'Indiquez le type de décision et la date de notification : la date limite pour agir s’affiche, en tenant compte des week-ends et des jours fériés marocains.'}
      meta={ar ? 'آخر تحديث: 29 ديسمبر 2026 · أداة إرشادية لا تعوّض المحامي' : 'Mis à jour le 29 décembre 2026 · outil indicatif, ne remplace pas un avocat'}
      autre={cheminCalcul(ar ? 'fr' : 'ar')} fil={[{ nom: ar ? 'الرئيسية' : 'Accueil', href: ar ? '/' : '/fr' }, { nom: ar ? 'حساب أجل الاستئناف' : 'Calcul du délai d’appel' }]}>
      <section aria-labelledby="calcul" className="pg-bloc">
        <h2 id="calcul" className="pg-h2">{ar ? 'احسبوا أجلكم' : 'Calculez votre délai'}</h2>
        <CalculDelais lang={lang} />
      </section>
      <section aria-labelledby="durees" className="pg-bloc">
        <h2 id="durees" className="pg-h2">{ar ? 'آجال الطعن قبل القانون 58.25 وبعده' : 'Les délais de recours avant et après la loi 58.25'}</h2>
        <p className="pg-texte">{ar ? 'دخل القانون 58.25 المتعلق بالمسطرة المدنية حيز التنفيذ يوم 24 غشت 2026. وتاريخ صدور القرار هو الذي يحدد القانون المطبق.' : 'La loi 58.25 relative à la procédure civile est entrée en vigueur le 24 août 2026. C’est la date de la décision qui détermine la loi applicable.'}</p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#FFFFFF', borderRadius: 14, fontSize: 15 }}>
            <thead><tr>{(ar ? ['الطعن', 'قرار صدر قبل 24/08/2026', 'قرار صدر ابتداءً من 24/08/2026'] : ['Recours', 'Décision avant le 24/08/2026', 'Décision depuis le 24/08/2026']).map((h) => <th key={h} scope="col" style={{ textAlign: 'start', padding: '12px 14px', borderBottom: '2px solid #0E5A4E', color: '#0B4A40' }}>{h}</th>)}</tr></thead>
            <tbody>{LIGNES[lang].map(([a, b, c]) => <tr key={a}><th scope="row" style={{ textAlign: 'start', fontWeight: 600, padding: '11px 14px', borderBottom: '1px solid #EEEAE1' }}>{a}</th><td style={{ padding: '11px 14px', borderBottom: '1px solid #EEEAE1' }}>{b}</td><td style={{ padding: '11px 14px', borderBottom: '1px solid #EEEAE1' }}>{c}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="pg-texte">{ar ? 'في المادة التجارية، يختلف المهتمون حول بقاء أجل 15 يوماً المنصوص عليه في القانون 53.95 بعد الإصلاح. لذلك ننصح بالطعن خلال 15 يوماً.' : 'En matière commerciale, le maintien du délai de 15 jours de la loi 53.95 après la réforme est discuté : nous conseillons d’agir dans les 15 jours.'}</p>
      </section>
      <section aria-labelledby="avocat" className="pg-bloc">
        <h2 id="avocat" className="pg-h2">{ar ? 'هل أنتم محامون؟' : 'Vous êtes avocat ?'}</h2>
        <p className="pg-texte">
          {ar ? 'ملفاتي يحسب هذه الآجال تلقائياً لكل ملفاتكم انطلاقاً من محاكم، ثم ينبهكم على واتساب قبل آخر أجل. ' : 'MalafiPro calcule ces délais pour tous vos dossiers à partir de mahakim, puis vous alerte sur WhatsApp avant la date limite. '}
          <Link href={cheminPage('alertes', lang)} className="lp-lien">{ar ? 'التنبيهات والأجندة' : 'Alertes et agenda'}</Link>{' · '}
          <Link href={cheminMahakim(lang)} className="lp-lien">{ar ? 'تتبع ملف في محاكم' : 'Suivre un dossier sur mahakim'}</Link>
        </p>
      </section>
      <BlocMalafi lang={lang} />
      <Faq lang={lang} items={FAQ[lang]} />
    </Coquille>
  )
}
