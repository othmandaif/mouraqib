// Textes de la landing (déc. 2026) : écrits comme un avocat parle de son cabinet, une section par fonctionnalité,
// chacune avec la capture réelle de l'écran (public/landing/ecrans/, cabinet de démonstration, données fictives).
// Mots-clés visés : « mahakim », « suivi mahakim », « تتبع ملف محاكم » (titre, H1, première section, FAQ).
import type { Langue } from '@/components/landing/contenu'
import type { PageId } from '@/lib/pagesPubliques'
import type { GuideId } from '@/lib/guidesPublics'

export type Ecran = { src: string; l: number; h: number; portrait?: boolean; largeurMax?: number }
export type Fonction = {
  id: string
  ecran: Record<Langue, Ecran>
  lien: { page: PageId } | { guide: GuideId }
  ar: { pastille: string; h2: string; p: string; puces: string[]; alt: string; lien: string }
  fr: { pastille: string; h2: string; p: string; puces: string[]; alt: string; lien: string }
}

// Captures prises dans la langue de la page. Fonctions : zone de contenu seule (sans barre latérale ni recherche) ;
// héros : app complète. Prises en densité 2 (2400 px de large) pour rester nettes sur les écrans Retina et 4K, puis réduites :
// chaque écran charge la largeur qu'il lui faut (srcSetHd). Fichiers gardés un an par les navigateurs : pour refaire une capture, changer `SERIE` et le nom des fichiers.
const SERIE = '3012'
const LARGEURS = [800, 1200, 1600, 2400], LARGEURS_PORTRAIT = [340, 680, 1040]
/** Toutes les largeurs d'une capture, à partir de son adresse (`…-1200.webp`, ou `…-680.webp` pour le téléphone). */
export const srcSetHd = (src: string, portrait?: boolean) =>
  (portrait ? LARGEURS_PORTRAIT : LARGEURS).map((l) => `${src.replace(/-\d+\.webp$/, `-${l}.webp`)} ${l}w`).join(', ')
const capture = (nom: string, h = 853, largeurMax?: number): Record<Langue, Ecran> => {
  const e = (l: Langue): Ecran => ({ src: `/landing/ecrans/${nom}-${l}-${SERIE}-1200.webp`, l: 1200, h, largeurMax })
  return { ar: e('ar'), fr: e('fr') }
}
/** Messages WhatsApp : même exemple, en arabe, dans les deux langues. */
const WHATSAPP: Ecran = { src: `/landing/ecrans/whatsapp-${SERIE}-680.webp`, l: 680, h: 1397, portrait: true }

export const ECRAN_HERO = capture('tableau', 750)

export const FONCTIONS: Fonction[] = [
  {
    id: 'depart', ecran: capture('depart', 640), lien: { guide: 'suivi-mahakim' },
    ar: {
      pastille: 'سهل من أول يوم', h2: 'لا تحتاجون إلى خبرة في الحاسوب',
      p: 'عند أول دخول، ترافقكم الشاشة خطوة بخطوة: رقم الملف، ثم المحكمة، ثم صفة موكلكم. ثلاثة أسئلة وينطلق التتبع. وفي كل صفحة زر «مساعدة» يشرحها بكلمات بسيطة، مع جولة قصيرة تُعاد متى شئتم.',
      puces: ['إضافة ملف في 3 أسئلة قصيرة', 'زر «مساعدة» في كل صفحة، ونص أكبر بنقرة واحدة', 'الرئيسية تعرض ما عليكم اليوم، والتفاصيل لمن يريدها'],
      alt: 'الخطوات الأولى في ملفاتي: إضافة أول ملف، تفعيل واتساب، إضافة موكل، وجولة سريعة', lien: 'دليل تتبّع ملف قضائي على محاكم',
    },
    fr: {
      pastille: 'Facile dès le premier jour', h2: 'Pas besoin d’être à l’aise avec l’informatique',
      p: 'À la première connexion, l’écran vous guide pas à pas : le numéro du dossier, le tribunal, puis la qualité de votre client. Trois questions et le suivi démarre. Sur chaque page, un bouton « Aide » l’explique en mots simples, avec une courte visite à refaire quand vous voulez.',
      puces: ['Un dossier ajouté en 3 questions courtes', 'Un bouton « Aide » sur chaque page, un texte plus grand en un clic', 'L’accueil montre ce que vous avez à faire, les détails restent à portée de clic'],
      alt: 'Les premiers pas dans MalafiPro : ajouter un dossier, activer WhatsApp, ajouter un client, faire la visite rapide', lien: 'Guide : suivre un dossier sur mahakim',
    },
  },
  {
    id: 'suivi', ecran: capture('suivi'), lien: { page: 'suivi' },
    ar: {
      pastille: 'تتبّع ملفات محاكم', h2: 'كل ملفاتكم على محاكم، في جدول واحد',
      p: 'لم تعودوا بحاجة إلى كتابة رقم كل ملف في بوابة محاكم. أضيفوا الرقم والمحكمة مرة واحدة: يتحقق ملفاتي من ملفاتكم عدة مرات في اليوم، ويرتّبها حسب الاستعجال، من عليه أجل إلى من لم يتحرك منذ أشهر.',
      puces: ['آخر إجراء منشور لكل ملف، بتاريخه', 'تصفية حسب المحكمة والمادة والاستعجال', 'المحاكم الابتدائية والاستئناف والتجارية والإدارية'],
      alt: 'قائمة الملفات في ملفاتي: آخر إجراء من محاكم والأجل القادم لكل ملف', lien: 'تتبّع ملفات محاكم بالتفصيل',
    },
    fr: {
      pastille: 'Suivi mahakim', h2: 'Tous vos dossiers mahakim dans un seul tableau',
      p: 'Fini la saisie du numéro de chaque dossier sur le portail mahakim. Ajoutez le numéro et le tribunal une fois : MalafiPro vérifie vos dossiers plusieurs fois par jour et les classe par urgence, du délai qui court au dossier qui ne bouge plus depuis des mois.',
      puces: ['Le dernier acte publié de chaque dossier, daté', 'Filtres par tribunal, matière et urgence', 'Tribunaux de première instance, cours d’appel, juridictions de commerce et administratives'],
      alt: 'Liste des dossiers dans MalafiPro : dernier acte mahakim et prochain délai de chaque dossier', lien: 'Le suivi mahakim en détail',
    },
  },
  {
    id: 'fiche', ecran: capture('fiche'), lien: { guide: 'suivi-mahakim' },
    ar: {
      pastille: 'بطاقة الملف', h2: 'الملف كاملاً قبل أن تدخلوا الجلسة',
      p: 'في بطاقة كل ملف: المحكمة والأطراف، سجل الإجراءات كما نشرته كتابة الضبط، الآجال الجارية، الموكل والأتعاب، والوثائق. تفتحونها من الهاتف في بهو المحكمة وتعرفون أين وصل الملف.',
      puces: ['سجل الإجراءات بتواريخه', 'تاريخ التبليغ يُسجَّل مرة واحدة وتُحسب منه الآجال', 'الوثائق والمحادثات مرتبطة بالملف'],
      alt: 'بطاقة ملف في ملفاتي: المحكمة، آخر إجراء، تاريخ التبليغ والآجال', lien: 'دليل تتبّع ملف قضائي على محاكم',
    },
    fr: {
      pastille: 'Fiche dossier', h2: 'Le dossier complet avant d’entrer en audience',
      p: 'Sur la fiche de chaque dossier : le tribunal et les parties, l’historique des actes tel que publié par le greffe, les délais en cours, le client et les honoraires, les documents. Vous l’ouvrez sur votre téléphone dans le hall du tribunal.',
      puces: ['L’historique des actes, daté', 'La date de notification saisie une fois, les délais en découlent', 'Documents et échanges rattachés au dossier'],
      alt: 'Fiche dossier dans MalafiPro : tribunal, dernier acte, date de notification et délais', lien: 'Guide : suivre un dossier sur mahakim',
    },
  },
  {
    id: 'delais', ecran: capture('delais'), lien: { guide: 'audiences-echeances' },
    ar: {
      pastille: 'حساب الآجال', h2: 'آجال الطعن محسوبة من تاريخ التبليغ',
      p: 'عند صدور حكم أو أمر، سجّلوا تاريخ التبليغ: يحسب ملفاتي أجل الاستئناف أو التعرض أو النقض حسب نوع القضية، ويفصل بين الآجال التي عليكم وتلك التي على الخصم. وإذا صادف آخر يوم عطلة، ننبّهكم لتودعوا قبل الجمعة.',
      puces: ['عليكم وعلى الخصم: لا تختلط الآجال', 'عدّاد بالأيام، أحمر قبل 48 ساعة وبرتقالي قبل 7 أيام', '«تم الإيداع» بنقرة واحدة، مع إمكانية التراجع'],
      alt: 'صفحة الآجال في ملفاتي: أجل الاستئناف بعد يومين وآجال الخصم تحت المراقبة', lien: 'دليل تنظيم الجلسات والآجال',
    },
    fr: {
      pastille: 'Calcul des délais', h2: 'Les délais de recours calculés depuis la notification',
      p: 'Quand un jugement ou une ordonnance est rendu, saisissez la date de notification : MalafiPro calcule le délai d’appel, d’opposition ou de pourvoi selon l’affaire, et sépare vos délais de ceux de l’adversaire. Si le dernier jour tombe un week-end, vous êtes prévenu de déposer avant vendredi.',
      puces: ['Vos délais et ceux de l’adversaire, jamais mélangés', 'Compte à rebours : rouge à 48 h, orange à 7 jours', '« Déposé » en un clic, avec annulation possible'],
      alt: 'Page des délais dans MalafiPro : délai d’appel dans deux jours et délais de l’adversaire sous surveillance', lien: 'Guide : organiser audiences et échéances',
    },
  },
  {
    id: 'whatsapp', ecran: { ar: WHATSAPP, fr: WHATSAPP }, lien: { page: 'alertes' },
    ar: {
      pastille: 'تنبيهات واتساب', h2: 'مستجدات ملفاتكم على واتساب، قبل الذهاب إلى المحكمة',
      p: 'عندما يظهر جديد في ملفاتكم، تصلكم رسالة واحدة تجمعه: أحكام وجلسات وآجال. لا جديد، لا رسالة. ثم تنبيه قبل 7 أيام وقبل 48 ساعة من آخر أجل. الرسائل لا تتضمن أسماء الأطراف، ورقم الملف مختصر.',
      puces: ['مستجدات الليل في الساعة التي تختارونها', 'تنبيه عند كل تأخير أو حكم أو تبليغ', 'ساعات هدوء، إلا لأجل ينتهي خلال 48 ساعة'],
      alt: 'رسائل واتساب من ملفاتي: مستجدات الملفات، آخر أجل، مستجد في ملف، وجلسة قادمة', lien: 'تنبيهات واتساب بالتفصيل',
    },
    fr: {
      pastille: 'Alertes WhatsApp', h2: 'Les nouveautés de vos dossiers sur WhatsApp, avant de partir au tribunal',
      p: 'Quand un dossier bouge, un seul message réunit les nouveautés : jugements, audiences, délais. Rien de nouveau, aucun message. Puis une alerte 7 jours et 48 heures avant l’échéance. Jamais le nom des parties, et un numéro de dossier abrégé.',
      puces: ['Les nouveautés de la nuit à l’heure de votre choix', 'Une alerte à chaque renvoi, jugement ou notification', 'Heures de calme, sauf pour un délai à moins de 48 h'],
      alt: 'Messages WhatsApp de MalafiPro : nouveautés des dossiers, dernier délai, nouveauté dans un dossier, audience à venir', lien: 'Les alertes WhatsApp en détail',
    },
  },
  {
    id: 'agenda', ecran: capture('agenda', 1170), lien: { guide: 'audiences-echeances' },
    ar: {
      pastille: 'الأجندة', h2: 'الجلسات والآجال ومواعيدكم في أجندة واحدة',
      p: 'الجلسات المنشورة على محاكم تدخل الأجندة وحدها، مع آخر أيام الآجال ومواعيد الموكلين والخبرات. عرض بالشهر أو الأسبوع أو القائمة، على الحاسوب كما على الهاتف.',
      puces: ['جلسات محاكم مضافة تلقائياً', 'مواعيدكم الخاصة: موكل، خبرة، اجتماع', 'ألوان واضحة: جلسة، أجل عليكم، أجل للخصم'],
      alt: 'أجندة ملفاتي لشهر دجنبر: جلسات وآجال ومواعيد', lien: 'دليل تنظيم الجلسات والآجال',
    },
    fr: {
      pastille: 'Agenda', h2: 'Audiences, délais et rendez-vous dans un seul agenda',
      p: 'Les audiences publiées sur mahakim entrent seules dans l’agenda, avec les derniers jours des délais, les rendez-vous clients et les expertises. Vue mois, semaine ou liste, sur ordinateur comme sur téléphone.',
      puces: ['Audiences mahakim ajoutées automatiquement', 'Vos rendez-vous : client, expertise, réunion', 'Des couleurs claires : audience, délai à agir, délai adverse'],
      alt: 'Agenda MalafiPro du mois de décembre : audiences, délais et rendez-vous', lien: 'Guide : organiser audiences et échéances',
    },
  },
  {
    id: 'clients', ecran: capture('clients'), lien: { page: 'clients' },
    ar: {
      pastille: 'الموكلون', h2: 'لكل موكل ملفاته، وما أدّى، وما بقي عليه',
      p: 'بطاقة لكل موكل، شخصاً ذاتياً كان أو شركة: ملفاته، سجل التواصل، الفواتير والأداءات، والمبلغ الباقي. تعرفون قبل المكالمة أين وصلت قضيته وما الذي اتفقتم عليه.',
      puces: ['ICE والسجل التجاري للشركات', 'سجل المكالمات والمواعيد والرسائل', 'رسالة إخبار الموكل جاهزة من الملف'],
      alt: 'لائحة الموكلين في ملفاتي: الملفات، المفوتر، المؤدى والباقي', lien: 'تدبير الموكلين بالتفصيل',
    },
    fr: {
      pastille: 'Clients', h2: 'Pour chaque client : ses dossiers, ce qu’il a payé, ce qu’il reste',
      p: 'Une fiche par client, personne physique ou société : ses dossiers, l’historique des échanges, les factures et règlements, le reste à payer. Avant l’appel, vous savez où en est son affaire et ce qui a été convenu.',
      puces: ['ICE et registre de commerce pour les sociétés', 'Historique des appels, rendez-vous et messages', 'Lettre d’information au client prête depuis le dossier'],
      alt: 'Liste des clients dans MalafiPro : dossiers, facturé, payé et reste à payer', lien: 'La gestion des clients en détail',
    },
  },
  {
    id: 'facturation', ecran: capture('facturation'), lien: { page: 'facturation' },
    ar: {
      pastille: 'الفوترة والأتعاب', h2: 'مذكرات الأتعاب والفواتير، مرقّمة ومتابَعة',
      p: 'أصدروا مذكرة أتعاب أو فاتورة من الملف في دقيقة: ترقيم سنوي متصل بلا فراغ، الضريبة على القيمة المضافة، التسبيقات المخصومة، والأداءات بالشيك أو التحويل. والمبالغ غير المؤداة تظهر لكم دون حساب.',
      puces: ['ترقيم متصل (2026-0001، 2026-0002…)', 'التسبيقات والأداءات الجزئية', 'طباعة أو PDF بترويسة مكتبكم وبياناته الضريبية'],
      alt: 'الفواتير في ملفاتي: مذكرات أتعاب مؤداة وغير مؤداة', lien: 'الفوترة بالتفصيل',
    },
    fr: {
      pastille: 'Facturation et honoraires', h2: 'Notes d’honoraires et factures, numérotées et suivies',
      p: 'Émettez une note d’honoraires ou une facture depuis le dossier en une minute : numérotation annuelle continue, TVA, provisions déduites, règlements par chèque ou virement. Les impayés apparaissent sans calcul.',
      puces: ['Numérotation continue (2026-0001, 2026-0002…)', 'Provisions et règlements partiels', 'Impression ou PDF à l’en-tête du cabinet, mentions fiscales comprises'],
      alt: 'Les factures dans MalafiPro : notes d’honoraires payées et impayées', lien: 'La facturation en détail',
    },
  },
  {
    id: 'assistant', ecran: capture('assistant'), lien: { page: 'assistant' },
    ar: {
      pastille: 'المساعد القانوني', h2: 'اسألوا عن ملفكم، والجواب من معطياته',
      p: 'يقرأ المساعد إجراءات الملف وآجاله ويجيبكم بالعربية أو الفرنسية: ملخص الوضعية، الخطوة التالية، أو سؤال عن نص مغربي مع ذكر مصدره. ومن الجواب تنتقلون مباشرة إلى تحرير الوثيقة.',
      puces: ['ملخص الملف في ثوانٍ', 'أسئلة عن النصوص المغربية مع المراجع', 'ذاكرة لأسلوب مكتبكم، يمكن إيقافها'],
      alt: 'المساعد القانوني في ملفاتي يلخص وضعية ملف استئناف وما يلزم فعله', lien: 'المساعد القانوني بالتفصيل',
    },
    fr: {
      pastille: 'Assistant juridique', h2: 'Posez une question sur votre dossier, la réponse part de ses données',
      p: 'L’assistant lit les actes et les délais du dossier et vous répond en arabe ou en français : point de situation, prochaine étape, ou question sur un texte marocain avec sa source. De la réponse, vous passez directement à la rédaction.',
      puces: ['Le résumé du dossier en quelques secondes', 'Questions sur les textes marocains, références à l’appui', 'Mémoire du style du cabinet, désactivable'],
      alt: 'L’assistant juridique de MalafiPro résume un dossier d’appel et les étapes à suivre', lien: 'L’assistant juridique en détail',
    },
  },
  {
    id: 'actes', ecran: capture('dossier-travail', 1364, 540), lien: { page: 'actes' },
    ar: {
      pastille: 'تحرير الوثائق', h2: 'ملف العمل والمقالات، جاهزة للمراجعة',
      p: 'من بطاقة الملف: ورقة الغلاف، اتفاقية الأتعاب، وصل التسبيق، حافظة المستندات، ورسالة الموكل، في ملف مضغوط واحد. ومسودات المقالات حسب مرحلة الملف، تراجعونها وتعدّلونها قبل أي إيداع.',
      puces: ['وثائق المكتب فورية، دون ذكاء اصطناعي', 'مسودات: مقال استئنافي، طلب تبليغ، طلب تنفيذ', 'استيراد نموذج Word الخاص بمكتبكم'],
      alt: 'ملف العمل في ملفاتي: وثائق المكتب ومسودات المقالات حسب مرحلة الملف', lien: 'تحرير الوثائق بالتفصيل',
    },
    fr: {
      pastille: 'Rédaction', h2: 'Dossier de travail et actes, prêts à relire',
      p: 'Depuis la fiche dossier : page de garde, convention d’honoraires, reçu de provision, bordereau de pièces et lettre au client, dans un seul fichier compressé. Et des projets d’actes selon l’étape de la procédure, à relire et modifier avant tout dépôt.',
      puces: ['Documents du cabinet immédiats, sans IA', 'Projets : requête d’appel, demande de notification, demande d’exécution', 'Import du modèle Word de votre cabinet'],
      alt: 'Le dossier de travail dans MalafiPro : documents du cabinet et projets d’actes selon l’étape', lien: 'La rédaction en détail',
    },
  },
]

export const TXT_ACCUEIL = {
  ar: {
    pastille: 'برنامج المحامي بالمغرب',
    h1a: 'تتبّع ملفاتكم في', h1b: 'محاكم', h1c: '، وآجالكم محسوبة قبل أن تفوت.',
    sous: 'أضيفوا رقم الملف والمحكمة. ملفاتي يقرأ كل جديد على بوابة محاكم، يسجّل الجلسات، يحسب أجل الطعن من تاريخ التبليغ، ويبعث لكم المستجدات على واتساب. ومساعد بالذكاء الاصطناعي يحضّر العمل الذي تطلبونه.',
    demo: 'عرض على واتساب',
    altHero: 'لوحة القيادة في ملفاتي: أقرب أجل، جلسات الأسبوع، وآخر الإجراءات المنشورة على محاكم',
    sommaire: 'في هذه الصفحة',
    parcoursPastille: 'كيف تبدؤون', parcoursTitre: 'من التسجيل إلى أول تنبيه', parcoursLead: 'لا تثبيت ولا إعدادات معقدة. نرافقكم في الخطوات الأولى.',
    parcours: [
      ['أنشئوا حساب مكتبكم', 'الاسم، الهاتف، التخصصات، والوقت المناسب لنتصل بكم.'],
      ['نتصل بكم ونفعّل الحساب', 'مكالمة قصيرة لتقديم البرنامج وضبط التنبيهات، عادة خلال يوم عمل.'],
      ['أضيفوا أرقام ملفاتكم', 'رقم الملف والمحكمة يكفيان، ونسترجع الإجراءات المنشورة على محاكم.'],
      ['تابعوا كل جديد', 'الجلسات والآجال والمستجدات على واتساب وفي لوحة القيادة.'],
    ] as [string, string][],
    fnPastille: 'المزايا', fnTitre: 'كل ما يحتاجه مكتبكم، ميزة بميزة', fnLead: 'المتابعة والآجال والتنبيهات متوفرة حتى في العرض المجاني.',
    prixPastille: 'الأسعار', prixTitre: 'ابدؤوا مجاناً، واشتركوا حين تحتاجون', prixLead: 'خمسة ملفات مجاناً، بلا مدة محددة. ثم تختارون العرض الذي يناسب مكتبكم.', comparer: 'قارنوا العروض بالتفصيل',
    blogPastille: 'المدونة والقوانين', blogTitre: 'القانون المغربي، بلغة واضحة', blogLead: 'مقالات قصيرة عن النصوص التي تعملون بها كل يوم.',
    faqTitre: 'الأسئلة الشائعة',
    finTitre: 'ملفاتكم على محاكم، تحت المراقبة من الليلة.', finTexte: 'أنشئوا حساب مكتبكم في دقيقتين، ونتصل بكم في الوقت الذي تختارونه.',
  },
  fr: {
    pastille: 'Le logiciel de l’avocat au Maroc',
    h1a: 'Vos dossiers', h1b: 'mahakim', h1c: ' suivis, vos délais calculés à temps.',
    sous: 'Saisissez le numéro et le tribunal. MalafiPro relève chaque nouveauté publiée sur mahakim, inscrit les audiences, calcule le délai de recours depuis la notification et vous envoie les nouveautés sur WhatsApp. Et une IA prépare le travail que vous lui demandez.',
    demo: 'Démo sur WhatsApp',
    altHero: 'Tableau de bord MalafiPro : délais à venir, audiences de la semaine et derniers actes publiés sur mahakim',
    sommaire: 'Sur cette page',
    parcoursPastille: 'Pour commencer', parcoursTitre: 'De l’inscription à la première alerte', parcoursLead: 'Rien à installer, aucun réglage compliqué. Nous vous accompagnons au départ.',
    parcours: [
      ['Créez le compte du cabinet', 'Nom, téléphone, spécialités et le moment où nous pouvons vous appeler.'],
      ['Nous vous appelons et activons le compte', 'Un appel court pour présenter le logiciel et régler les alertes, en général sous un jour ouvré.'],
      ['Ajoutez vos numéros de dossier', 'Le numéro et le tribunal suffisent : nous récupérons les actes publiés sur mahakim.'],
      ['Suivez chaque nouveauté', 'Audiences, délais et nouveautés sur WhatsApp et dans le tableau de bord.'],
    ] as [string, string][],
    fnPastille: 'Fonctionnalités', fnTitre: 'Tout ce dont votre cabinet a besoin, fonction par fonction', fnLead: 'Le suivi, les délais et les alertes sont compris même dans l’offre gratuite.',
    prixPastille: 'Tarifs', prixTitre: 'Commencez gratuitement, abonnez-vous quand il le faut', prixLead: 'Cinq dossiers gratuits, sans limite de durée. Ensuite, l’offre qui convient à votre cabinet.', comparer: 'Comparer les offres en détail',
    blogPastille: 'Blog et lois', blogTitre: 'Le droit marocain, expliqué clairement', blogLead: 'Des articles courts sur les textes que vous utilisez chaque jour.',
    faqTitre: 'Questions fréquentes',
    finTitre: 'Vos dossiers mahakim sous surveillance dès ce soir.', finTexte: 'Créez le compte du cabinet en deux minutes, nous vous appelons au moment que vous choisissez.',
  },
} as const

/**
 * Espace IA (components/dashboard/EspaceIA.tsx) : démonstration en HTML, mêmes textes que l'application, données fictives.
 * N'annoncer que des actions qui existent dans apps/api/src/services/ai/agent/outils*.ts.
 */
export const IA_ACCUEIL = {
  ar: {
    pastille: 'الذكاء الاصطناعي', h2: 'اكتبوا ما تريدون، والمساعد يحضّره لكم',
    lead: 'في صفحتكم الرئيسية خانة واحدة تكتبون فيها طلبكم بكلماتكم، بالعربية أو الفرنسية. يبحث المساعد في ملفات مكتبكم، يحضّر العمل، وأنتم توافقون.',
    exemple: 'مثال بمعطيات وهمية', titre: 'ماذا تريدون أن أنجز لكم؟',
    demande: 'الحكم في الملف 1457 بُلّغ يوم 22 دجنبر', reponse: 'التاريخ جاهز للتسجيل، مع الأجل الذي يفتحه.',
    carte: 'تسجيل تاريخ التبليغ',
    lignes: [['الملف', '2026/8202/1457'], ['تاريخ التبليغ', '22/12/2026'], ['آخر يوم للاستئناف', '21/01/2027']],
    oui: 'موافقة', non: 'رفض', champ: 'أضيفوا طلباً آخر…',
    peut: 'ماذا يمكنكم أن تطلبوا؟',
    cartes: [
      { h: 'الملفات والآجال', p: '«ماذا يجب أن أنجز اليوم؟»' },
      { h: 'تحرير الوثائق', p: '«حرّر إنذاراً بالأداء ضد شركة ألف للنقل»' },
      { h: 'الفواتير والتذكير', p: '«ذكّر الموكلين المتأخرين في الأداء»' },
      { h: 'المواعيد والمهام', p: '«أضف موعداً مع الموكل يوم الاثنين على العاشرة»' },
    ],
    garde: 'لا يتغيّر ولا يُرسل أي شيء قبل موافقتكم.', offre: 'متوفر ابتداءً من عرض «أساسي».', lien: 'المساعد القانوني بالتفصيل',
  },
  fr: {
    pastille: 'Intelligence artificielle', h2: 'Écrivez ce que vous voulez, l’IA le prépare',
    lead: 'Sur votre page d’accueil, un seul champ : vous écrivez votre demande avec vos mots, en arabe ou en français. L’assistant cherche dans les dossiers du cabinet, prépare le travail, et vous donnez votre accord.',
    exemple: 'Exemple, données fictives', titre: 'Que voulez-vous que je fasse ?',
    demande: 'Le jugement 1457 a été notifié le 22 décembre', reponse: 'La date est prête à enregistrer, avec le délai qu’elle ouvre.',
    carte: 'Enregistrer la date de notification',
    lignes: [['Dossier', '2026/8202/1457'], ['Date de notification', '22/12/2026'], ['Dernier jour pour l’appel', '21/01/2027']],
    oui: 'Approuver', non: 'Refuser', champ: 'Ajoutez une autre demande…',
    peut: 'Que pouvez-vous lui demander ?',
    cartes: [
      { h: 'Dossiers et délais', p: '« Que dois-je faire aujourd’hui ? »' },
      { h: 'Rédaction', p: '« Rédige une mise en demeure de payer contre Alpha Transport »' },
      { h: 'Factures et relances', p: '« Relance les clients en retard de paiement »' },
      { h: 'Rendez-vous et tâches', p: '« Ajoute un rendez-vous avec le client lundi à 10 h »' },
    ],
    garde: 'Rien n’est modifié ni envoyé avant votre accord.', offre: 'Compris à partir de l’offre Essentiel.', lien: 'L’assistant juridique en détail',
  },
} as const

/** Questions de la landing, aussi publiées en JSON-LD FAQPage (mots-clés : suivi mahakim, تتبع ملف محاكم). */
export const FAQ_ACCUEIL: Record<Langue, { q: string; r: string }[]> = {
  ar: [
    { q: 'كيف أتتبّع ملفاً على بوابة محاكم؟', r: 'على بوابة محاكم الرسمية، تختارون المحكمة وتكتبون رقم الملف (السنة، الرمز، الرقم) لتروا الإجراءات المنشورة والجلسة المقبلة. مع ملفاتي تضيفون الرقم مرة واحدة: نتحقق من الملف عدة مرات في اليوم ونخبركم بكل جديد على واتساب.' },
    { q: 'هل ملفاتي هو بوابة محاكم؟', r: 'لا. ملفاتي برنامج خاص ومستقل موجّه للمحامين. بوابة محاكم الرسمية التابعة لوزارة العدل تبقى مجانية ومتاحة للجميع، وملفاتي يقرأ المعطيات العمومية التي تعرضها ليرتّبها لكم وينبّهكم.' },
    { q: 'هل تحتاجون إلى حسابي على محاكم؟', r: 'لا. يكفي رقم الملف والمحكمة: نقرأ المعطيات العمومية كما تظهر على بوابة محاكم.' },
    { q: 'كيف تُحسب الآجال؟', r: 'انطلاقاً من تاريخ التبليغ الذي تسجّلونه في الملف، حسب نوع الحكم والمادة، وفق قانون المسطرة المدنية. يظهر لكل أجل تاريخ بدايته وآخر يوم فيه ومرجعه القانوني.' },
    { q: 'هل يتصرف الذكاء الاصطناعي من تلقاء نفسه؟', r: 'لا. يحضّر المساعد العمل ويعرضه عليكم في بطاقة: توافقون أو ترفضون. لا يتغيّر ولا يُرسل أي شيء قبل موافقتكم، ولا يحذف المساعد شيئاً. وقد يخطئ: راجعوا التواريخ والمسودات قبل اعتمادها. المساعد متوفر ابتداءً من عرض «أساسي»، وتُعالَج الطلبات لدى مزوّد خارجي للذكاء الاصطناعي.' },
    { q: 'هل بياناتي ومعطيات موكليّ محمية؟', r: 'الاتصال مشفّر، كلمات المرور محفوظة بشكل آمن، والتحقق بخطوتين متاح. لكل عضو في المكتب صلاحياته، ورسائل واتساب لا تتضمن أسماء الأطراف.' },
    { q: 'ما المحاكم التي يغطيها ملفاتي؟', r: 'المحاكم المعروضة على بوابة محاكم: الابتدائية، الاستئناف، التجارية والإدارية، في كل جهات المملكة. تختارون المحكمة من اللائحة عند إضافة الملف.' },
    { q: 'هل يمكنني استرجاع بياناتي إن توقفت؟', r: 'نعم، في أي وقت، ولو بعد انتهاء الاشتراك: الملفات والآجال والموكلون والفواتير في جداول Excel، مع مستنداتكم، في ملف واحد.' },
    { q: 'كيف أبدأ؟', r: 'أنشئوا حساب مكتبكم في دقيقتين واختاروا الوقت المناسب للاتصال. نتصل بكم، نفعّل الحساب، ونضيف معكم ملفاتكم الأولى.' },
  ],
  fr: [
    { q: 'Comment suivre un dossier sur le portail mahakim ?', r: 'Sur le portail officiel mahakim, vous choisissez le tribunal et saisissez le numéro du dossier (année, code, numéro) pour voir les actes publiés et la prochaine audience. Avec MalafiPro, vous ajoutez le numéro une fois : nous vérifions le dossier plusieurs fois par jour et vous prévenons de chaque nouveauté sur WhatsApp.' },
    { q: 'MalafiPro est-il le portail mahakim ?', r: 'Non. MalafiPro est un logiciel privé et indépendant pour les avocats. Le portail officiel mahakim, du ministère de la Justice, reste gratuit et ouvert à tous ; MalafiPro lit les informations publiques qu’il affiche pour vous les présenter et vous alerter.' },
    { q: 'Avez-vous besoin de mon compte mahakim ?', r: 'Non. Le numéro du dossier et le tribunal suffisent : nous lisons les informations publiques affichées sur mahakim.' },
    { q: 'Comment les délais sont-ils calculés ?', r: 'À partir de la date de notification que vous saisissez dans le dossier, selon la nature du jugement et la matière, conformément au Code de procédure civile. Chaque délai affiche sa date de départ, son dernier jour et sa référence.' },
    { q: 'L’IA agit-elle toute seule ?', r: 'Non. L’assistant prépare le travail et vous le présente sur une carte : vous approuvez ou vous refusez. Rien n’est modifié ni envoyé avant votre accord, et il ne supprime rien. Il peut se tromper : vérifiez les dates et relisez les brouillons. Il est compris à partir de l’offre Essentiel, et les demandes sont traitées par un fournisseur d’IA externe.' },
    { q: 'Mes données et celles de mes clients sont-elles protégées ?', r: 'Connexion chiffrée, mots de passe protégés, double authentification disponible. Chaque membre du cabinet a ses droits, et les messages WhatsApp ne contiennent jamais le nom des parties.' },
    { q: 'Quels tribunaux MalafiPro couvre-t-il ?', r: 'Les juridictions affichées sur le portail mahakim : première instance, appel, commerce et administratif, dans toutes les régions. Vous choisissez le tribunal dans la liste en ajoutant le dossier.' },
    { q: 'Puis-je récupérer mes données si j’arrête ?', r: 'Oui, à tout moment, même après la fin de l’abonnement : dossiers, délais, clients et factures en tableaux Excel, avec vos pièces, dans un seul fichier.' },
    { q: 'Comment commencer ?', r: 'Créez le compte du cabinet en deux minutes et choisissez le moment de l’appel. Nous vous appelons, activons le compte et ajoutons vos premiers dossiers avec vous.' },
  ],
}

/** Capture affichée en tête de chaque page « fonction » (components/pages/PageSeo.tsx). */
export const ECRANS_PAGES: Partial<Record<PageId, Record<Langue, Ecran>>> = Object.fromEntries(
  FONCTIONS.filter((f) => 'page' in f.lien).map((f) => [(f.lien as { page: PageId }).page, f.ecran]),
)

/**
 * Sections ajoutées après la comparaison avec les concurrents (déc. 2026) : pour qui, comparatif, sécurité.
 * Sécurité : uniquement des faits vérifiés dans le code (2FA WhatsApp `auth.ts`, export `/auth/export`,
 * rôles par membre, sauvegardes `deploy/sauvegarde.sh`, installation sur serveur `deploy/INSTALLATION_VPS.md`).
 */
type Bloc = { h: string; p: string }
export type PlusAccueil = {
  quiPastille: string; quiTitre: string; quiLead: string; qui: (Bloc & { puces: string[] })[]
  compPastille: string; compTitre: string; compLead: string; compCols: [string, string, string, string]
  comp: [string, 0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2][] // 2 = oui, 1 = en partie, 0 = non
  compOui: string; compPartiel: string; compNon: string
  secPastille: string; secTitre: string; secLead: string; sec: Bloc[]
}

export const PLUS_ACCUEIL: Record<Langue, PlusAccueil> = {
  ar: {
    quiPastille: 'لمن ملفاتي؟', quiTitre: 'من المحامي المستقل إلى المكتب الكبير', quiLead: 'نفس البرنامج، ويتغيّر فقط عدد المستعملين وطريقة التثبيت.',
    qui: [
      { h: 'محامٍ مستقل', p: 'تترافعون في عدة محاكم وتتابعون ملفاتكم وحدكم.', puces: ['المستجدات على واتساب', 'الآجال محسوبة من التبليغ', 'الأجندة على الهاتف في المحكمة'] },
      { h: 'مكتب من عدة محامين', p: 'شركاء ومتمرنون وكاتب، وملفات موزّعة بينهم.', puces: ['ملف لكل مسؤول، وأجندة مشتركة', 'صلاحيات لكل عضو', 'الموكلون والفوترة في نفس المكان'] },
      { h: 'مكتب كبير', p: 'مئات الملفات، ومتطلبات خاصة في السرية.', puces: ['تثبيت على خوادم المكتب', 'نسخ احتياطية يومية', 'مرافقة عند البداية وتكوين الفريق'] },
    ],
    compPastille: 'المقارنة', compTitre: 'ملفاتي، البحث اليدوي على محاكم، أو جدول Excel؟', compLead: 'ما يتغيّر فعلاً في يوم المكتب.',
    compCols: ['', 'ملفاتي', 'البحث على محاكم', 'Excel أو مفكرة'],
    comp: [
      ['قراءة الإجراءات الجديدة على محاكم', 2, 1, 0],
      ['تنبيه على واتساب عند كل جديد', 2, 0, 0],
      ['الجلسات تدخل الأجندة تلقائياً', 2, 0, 0],
      ['أجل الطعن محسوب من التبليغ مع مرجعه', 2, 0, 1],
      ['الفصل بين آجالكم وآجال الخصم', 2, 0, 1],
      ['الموكلون، المذكرات والفوترة', 2, 0, 1],
      ['مساعد بالذكاء الاصطناعي يحضّر العمل بطلب مكتوب', 2, 0, 0],
      ['العمل الجماعي بصلاحيات لكل عضو', 2, 0, 1],
      ['متابعة خمسين ملفاً في دقائق كل صباح', 2, 0, 0],
    ],
    compOui: 'نعم', compPartiel: 'جزئياً أو يدوياً', compNon: 'لا',
    secPastille: 'السرية', secTitre: 'أسرار موكليكم تبقى أسراراً', secLead: 'ما نطبقه فعلاً، لا وعود عامة.',
    sec: [
      { h: 'اتصال مشفّر', p: 'كل الصفحات عبر HTTPS، وكلمات المرور محفوظة مشفّرة لا يمكن قراءتها.' },
      { h: 'تحقق بخطوتين', p: 'رمز يصلكم على واتساب عند كل دخول، إن فعّلتموه.' },
      { h: 'صلاحيات لكل عضو', p: 'الشريك المسيّر، المحامي والكاتب: لكل دور صلاحياته.' },
      { h: 'لا أسماء في واتساب', p: 'رسائل التنبيه تذكر رقم الملف مختصراً والمحكمة، دون أسماء الأطراف.' },
      { h: 'بياناتكم ملككم', p: 'تصدير كل بياناتكم من الإعدادات، وحذف الحساب عند الطلب.' },
      { h: 'على خوادمكم إن أردتم', p: 'للمكاتب الكبيرة: تثبيت على خادم المكتب مع نسخ احتياطية يومية.' },
    ],
  },
  fr: {
    quiPastille: 'Pour qui ?', quiTitre: 'De l’avocat individuel au grand cabinet', quiLead: 'Le même logiciel ; seuls le nombre d’utilisateurs et le mode d’installation changent.',
    qui: [
      { h: 'Avocat individuel', p: 'Vous plaidez devant plusieurs juridictions et suivez vos dossiers seul.', puces: ['Les nouveautés sur WhatsApp', 'Délais calculés depuis la notification', 'L’agenda sur le téléphone, au tribunal'] },
      { h: 'Cabinet de plusieurs avocats', p: 'Associés, collaborateurs, stagiaires et secrétariat, avec des dossiers répartis.', puces: ['Un responsable par dossier, agenda partagé', 'Des droits par membre', 'Clients et facturation au même endroit'] },
      { h: 'Grand cabinet', p: 'Des centaines de dossiers et des exigences particulières de confidentialité.', puces: ['Installation sur les serveurs du cabinet', 'Sauvegardes quotidiennes', 'Accompagnement au démarrage et formation de l’équipe'] },
    ],
    compPastille: 'Comparatif', compTitre: 'MalafiPro, la recherche manuelle sur mahakim ou un tableau Excel ?', compLead: 'Ce qui change vraiment dans la journée du cabinet.',
    compCols: ['', 'MalafiPro', 'Recherche sur mahakim', 'Excel ou agenda'],
    comp: [
      ['Lecture des nouveaux actes mahakim', 2, 1, 0],
      ['Alerte WhatsApp à chaque nouveauté', 2, 0, 0],
      ['Audiences inscrites automatiquement à l’agenda', 2, 0, 0],
      ['Délai de recours calculé depuis la notification, avec sa référence', 2, 0, 1],
      ['Vos délais séparés de ceux de l’adversaire', 2, 0, 1],
      ['Clients, notes d’honoraires et facturation', 2, 0, 1],
      ['Une IA qui prépare le travail sur simple demande', 2, 0, 0],
      ['Travail en équipe avec des droits par membre', 2, 0, 1],
      ['Suivre cinquante dossiers en quelques minutes chaque matin', 2, 0, 0],
    ],
    compOui: 'Oui', compPartiel: 'En partie ou à la main', compNon: 'Non',
    secPastille: 'Confidentialité', secTitre: 'Le secret de vos clients reste un secret', secLead: 'Ce que nous appliquons réellement, pas des promesses générales.',
    sec: [
      { h: 'Connexion chiffrée', p: 'Toutes les pages en HTTPS ; les mots de passe sont stockés chiffrés et illisibles.' },
      { h: 'Double authentification', p: 'Un code reçu sur WhatsApp à chaque connexion, si vous l’activez.' },
      { h: 'Des droits par membre', p: 'Associé gérant, avocat, secrétariat : chaque rôle a ses droits.' },
      { h: 'Pas de noms sur WhatsApp', p: 'Les alertes citent le numéro abrégé et le tribunal, jamais le nom des parties.' },
      { h: 'Vos données vous appartiennent', p: 'Exportez toutes vos données depuis les paramètres ; suppression du compte sur demande.' },
      { h: 'Sur vos serveurs si vous voulez', p: 'Pour les grands cabinets : installation sur le serveur du cabinet, avec sauvegardes quotidiennes.' },
    ],
  },
}
