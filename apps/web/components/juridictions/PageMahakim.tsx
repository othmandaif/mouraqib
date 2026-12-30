// Page « محاكم تتبع الملفات » (AR) / « Mahakim.ma : suivi de dossier » (FR) : la page qui vise les recherches « mahakim »,
// « mahakim.ma », « محاكم تتبع الملفات », « mahakim suivi dossier ». Elle répond directement à la question (où et comment
// suivre un dossier), renvoie vers le portail officiel et offre un assistant gratuit (components/juridictions/AssistantMahakim).
// Règle : rien d'inventé. Faits repris des pages existantes (guide de suivi, annuaire) et des listes du portail.
import Link from 'next/link'
import { ExternalLink } from 'lucide-react'
import type { Langue } from '@/components/landing/contenu'
import { Coquille } from '@/components/guides/GuideSeo'
import { cheminPage } from '@/lib/pagesPubliques'
import { cheminGuide } from '@/lib/guidesPublics'
import { CASSATION, JURIDICTIONS, ORDRE_TYPES, TYPES, cheminHubJur, cheminJur, cheminMahakim, cheminType, type Liste } from '@/lib/juridictions'
import { AssistantMahakim, CSS_ASSISTANT, type VillesAssistant } from './AssistantMahakim'
import { BlocCodes, BlocMalafi, CSS_JUR, Faq, T } from './PagesJuridictions'
import { faqMahakim } from './faq'
import { jsonLdMahakim } from './seo'

/** Données de l'assistant : pour chaque ville, les libellés exacts par liste du portail (calculé au build). */
function villesAssistant(): VillesAssistant {
  const parVille = new Map<string, VillesAssistant[number]>()
  for (const j of JURIDICTIONS) {
    const v = parVille.get(j.villeFr) ?? { ar: j.villeAr, fr: j.villeFr, listes: {} }
    for (const a of j.apparitions) {
      const l = (v.listes[a.liste as Liste] ??= [])
      if (!l.some((x) => x.cour === a.cour && x.libelle === a.libelle)) l.push({ cour: a.cour, ...(a.libelle ? { libelle: a.libelle } : {}) })
    }
    parVille.set(j.villeFr, v)
  }
  return [...parVille.values()].sort((a, b) => a.ar.localeCompare(b.ar, 'ar'))
}

export function PageMahakim({ lang }: { lang: Langue }) {
  const ar = lang === 'ar'
  const h1 = ar ? 'محاكم تتبع الملفات: تتبع ملفك في mahakim.ma برقم الملف' : 'Mahakim.ma : suivre un dossier au tribunal avec son numéro'
  const lead = ar
    ? 'بوابة محاكم (mahakim.ma) هي البوابة الرسمية لوزارة العدل لتتبع الملفات القضائية، وخدمتها مجانية. أدخلوا رقم ملفكم في المساعد أسفله لمعرفة نوع الملف والتسمية الدقيقة للمحكمة التي تختارونها في البوابة، ثم افتحوا البوابة الرسمية.'
    : 'Mahakim.ma est le portail officiel du ministère de la Justice pour suivre les dossiers judiciaires, gratuitement. Saisissez votre numéro dans l’assistant ci-dessous pour connaître le type de dossier et le libellé exact de la juridiction à choisir, puis ouvrez le portail officiel.'
  const meta = ar ? 'آخر تحديث: 23 ديسمبر 2026 · ملفاتي برنامج مستقل وليس البوابة الرسمية' : 'Mis à jour le 23 décembre 2026 · MalafiPro est un logiciel indépendant, pas le portail officiel'
  return (
    <Coquille centre rubrique="tribunaux" lang={lang} json={jsonLdMahakim(lang)} pastille={ar ? 'مساعد مجاني' : 'Assistant gratuit'} h1={h1} lead={lead} meta={meta}
      autre={cheminMahakim(ar ? 'fr' : 'ar')} fil={[{ nom: T[lang].accueil, href: ar ? '/' : '/fr' }, { nom: ar ? 'محاكم تتبع الملفات' : 'Mahakim.ma suivi de dossier' }]}>
      <style>{CSS_JUR}</style>
      <style>{CSS_ASSISTANT}</style>

      <section aria-labelledby="assistant" className="pg-bloc">
        <h2 id="assistant" className="pg-h2">{ar ? 'مساعد البحث: من رقم الملف إلى المحكمة الصحيحة' : 'Assistant : du numéro de dossier à la bonne juridiction'}</h2>
        <AssistantMahakim lang={lang} villes={villesAssistant()} lienSuivi={cheminPage('suivi', lang)} />
      </section>

      <section aria-labelledby="quoi" className="pg-bloc">
        <h2 id="quoi" className="pg-h2">{ar ? 'ما هي بوابة محاكم mahakim.ma؟' : 'Qu’est-ce que le portail mahakim.ma ?'}</h2>
        {(ar ? [
          'محاكم (mahakim.ma) هي بوابة الخدمات الإلكترونية للمحاكم التابعة لوزارة العدل. خدمتها الأكثر استعمالاً هي «تتبع الملفات»: انطلاقاً من رقم الملف والمحكمة، تعرض البوابة مآل الملف وتواريخ جلساته والقاضي المعيّن للبت فيه.',
          'الاطلاع مجاني ولا يتطلب التنقل إلى كتابة الضبط. لكن البوابة تعرض الوضع المعروف لحظة الاطلاع، وقد لا يظهر فيها إجراء حديث جداً بعد. وتقترح وزارة العدل كذلك تطبيق Mahakim Mobile على Google Play وApp Store.',
        ] : [
          'Mahakim.ma est le portail des services en ligne des juridictions, rattaché au ministère de la Justice. Son service le plus utilisé est le « suivi des dossiers » : à partir du numéro et de la juridiction, il affiche l’avancement du dossier, ses dates d’audience et le magistrat désigné.',
          'La consultation est gratuite et évite le déplacement au greffe. Le portail affiche toutefois l’état connu au moment de la consultation : un acte très récent peut ne pas y figurer encore. Le ministère propose aussi l’application Mahakim Mobile sur Google Play et l’App Store.',
        ]).map((p) => <p key={p} className="pg-texte">{p}</p>)}
        <p className="pg-texte">
          <a href="https://www.mahakim.ma/" target="_blank" rel="noopener noreferrer" className="lp-lien" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
            {ar ? 'البوابة الرسمية: mahakim.ma' : 'Portail officiel : mahakim.ma'}<ExternalLink size={15} aria-hidden />
          </a>
        </p>
      </section>

      <BlocCodes lang={lang} />

      <section aria-labelledby="etapes" className="pg-bloc">
        <h2 id="etapes" className="pg-h2">{ar ? 'خطوات تتبع ملف في mahakim.ma' : 'Les étapes du suivi d’un dossier sur mahakim.ma'}</h2>
        <ol className="gd-etapes">
          {(ar ? [
            'افتحوا بوابة محاكم الرسمية (mahakim.ma) ثم خدمة «تتبع الملفات».',
            'أدخلوا رقم الملف بأجزائه الثلاثة كما في الاستدعاء أو وصل الإيداع: السنة، ثم الرمز، ثم الرقم الترتيبي.',
            'اختاروا محكمة الاستئناف، ثم المحكمة، بالتسمية الدقيقة من اللائحة التي يقترحها الرمز (المساعد أعلاه يعطيكم هذه التسمية).',
            'أطلقوا البحث واقرؤوا آخر إجراء وتاريخ الجلسة المقبلة.',
            'دوّنوا النتيجة مع تاريخ الاطلاع، وأعيدوا الاطلاع قبل كل جلسة.',
          ] : [
            'Ouvrez le portail officiel mahakim.ma, puis le service « suivi des dossiers ».',
            'Saisissez le numéro en trois parties, tel qu’il figure sur la convocation ou le récépissé : année, code, numéro d’ordre.',
            'Choisissez la cour d’appel, puis la juridiction, avec le libellé exact de la liste correspondant au code (l’assistant ci-dessus vous le donne).',
            'Lancez la recherche et lisez le dernier acte et la date de la prochaine audience.',
            'Notez le résultat avec la date de consultation, et reconsultez avant chaque audience.',
          ]).map((x) => <li key={x}>{x}</li>)}
        </ol>
      </section>

      <section aria-labelledby="cas" className="pg-bloc">
        <h2 id="cas" className="pg-h2">{ar ? 'حالات خاصة: الأسرة، التجاري، الإداري، الاستئناف، النقض' : 'Cas particuliers : famille, commerce, administratif, appel, cassation'}</h2>
        <div className="pg-grille">
          {(ar ? [
            ['ملف أسرة أو طلاق', 'رموز ملفات الأسرة تبدأ عادة بـ 16، وتُعرض في البوابة أقسام قضاء الأسرة. اختاروا القسم، لا المحكمة الابتدائية وحدها.', cheminType('famille', lang)],
            ['ملف تجاري', 'الرمز يبدأ بـ 8: يُبحث عن الملف في لائحة المحاكم التجارية ومحاكم الاستئناف التجارية.', cheminType('tc', lang)],
            ['ملف إداري', 'الرمز يبدأ بـ 7: يُبحث عن الملف في لائحة المحاكم الإدارية ومحاكم الاستئناف الإدارية.', cheminType('ta', lang)],
            ['ملف في الاستئناف', 'يأخذ الملف رقماً جديداً لدى محكمة الاستئناف: ابحثوا بالرقم الاستئنافي، واحتفظوا بالرقمين.', cheminType('ca', lang)],
            ['ملف في محكمة النقض', 'لا يظهر في لوائح «تتبع الملفات» بمحاكم: يُبحث عنه في بوابة محكمة النقض.', cheminJur(CASSATION, lang)],
          ] : [
            ['Dossier de famille ou de divorce', 'Les codes des dossiers de famille commencent en général par 16, et le portail liste des sections de la famille. Choisissez la section, pas le tribunal de première instance seul.', cheminType('famille', lang)],
            ['Dossier commercial', 'Code commençant par 8 : le dossier se cherche dans la liste des tribunaux de commerce et des cours d’appel de commerce.', cheminType('tc', lang)],
            ['Dossier administratif', 'Code commençant par 7 : le dossier se cherche dans la liste des tribunaux administratifs et des cours d’appel administratives.', cheminType('ta', lang)],
            ['Dossier en appel', 'Le dossier reçoit un nouveau numéro devant la cour d’appel : cherchez avec le numéro d’appel, et gardez les deux numéros.', cheminType('ca', lang)],
            ['Dossier devant la Cour de cassation', 'Il ne figure pas dans les listes du suivi de mahakim : il se cherche sur le portail de la Cour de cassation.', cheminJur(CASSATION, lang)],
          ]).map(([h, p, href]) => (
            <div key={h} className="pg-carte"><h3><Link href={href}>{h}</Link></h3><p>{p}</p></div>
          ))}
        </div>
      </section>

      <section aria-labelledby="introuvable" className="pg-bloc">
        <h2 id="introuvable" className="pg-h2">{ar ? 'لماذا لا يظهر ملفي في محاكم؟' : 'Pourquoi mon dossier n’apparaît-il pas sur mahakim ?'}</h2>
        <ul className="pg-puces">
          {(ar ? [
            'محكمة خاطئة أو تسمية غير مطابقة: اختاروا التسمية الدقيقة كما في اللائحة.',
            'رمز من نوع آخر: ملف تجاري أو إداري لا يُبحث عنه في لائحة المحاكم الابتدائية.',
            'رقم المرحلة الابتدائية لملف أصبح في الاستئناف.',
            'سنة أو رمز مقلوب أو منقول بخطأ.',
            'ملف حديث جداً لم يُسجَّل بعد في البوابة.',
          ] : [
            'Mauvaise juridiction ou libellé différent : choisissez le libellé exact de la liste.',
            'Code d’un autre type : un dossier commercial ou administratif ne se cherche pas dans la liste des tribunaux de première instance.',
            'Numéro de première instance saisi pour un dossier passé en appel.',
            'Année ou code inversé, ou mal recopié.',
            'Dossier trop récent pour être déjà enregistré sur le portail.',
          ]).map((x) => <li key={x}><span aria-hidden style={{ color: '#0E5A4E', fontWeight: 700 }}>•</span><span>{x}</span></li>)}
        </ul>
      </section>

      <section aria-labelledby="annuaire" className="pg-bloc">
        <h2 id="annuaire" className="pg-h2">{ar ? `دليل محاكم المغرب: ${JURIDICTIONS.length} محكمة بتسميتها الدقيقة` : `Annuaire des tribunaux du Maroc : ${JURIDICTIONS.length} juridictions et leur libellé exact`}</h2>
        <ul className="jr-liens">
          {ORDRE_TYPES.map((t) => <li key={t}><Link href={cheminType(t, lang)}>{TYPES[t][lang]}</Link></li>)}
          <li><Link href={cheminJur(CASSATION, lang)}>{ar ? CASSATION.nomAr : CASSATION.nomFr}</Link></li>
          <li><Link href={cheminHubJur(lang)} style={{ fontWeight: 700 }}>{ar ? 'كل محاكم المغرب' : 'Tous les tribunaux du Maroc'}</Link></li>
          <li><Link href={cheminPage('suivi', lang)}>{ar ? 'برنامج تتبع ملفات محاكم للمحامين' : 'Logiciel de suivi mahakim pour avocats'}</Link></li>
          <li><Link href={cheminGuide('suivi-mahakim', lang)}>{ar ? 'الدليل المفصل لتتبع ملف عبر محاكم' : 'Le guide détaillé du suivi sur mahakim'}</Link></li>
        </ul>
      </section>

      <BlocMalafi lang={lang} />
      <Faq lang={lang} items={faqMahakim(lang)} />
    </Coquille>
  )
}
