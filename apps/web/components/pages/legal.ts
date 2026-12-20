// Contenu des pages de confiance (M-01) : À propos, mentions légales, confidentialité, CGU, en arabe et en français.
// Tout ce qui est écrit ici décrit ce que fait réellement le code (sous-traitants, durées, sécurité).
// Les identifiants de la société viennent des variables NEXT_PUBLIC_EDITEUR_* (voir .env.example) : rien n'est inventé ;
// une ligne dont la variable est vide n'est pas affichée.

export type PageLegaleId = 'a-propos' | 'mentions-legales' | 'confidentialite' | 'cgu'
export type Section = { titre: string; paras: string[] }
export type PageLegaleTexte = { titre: string; description: string; intro: string; sections: Section[] }

export const EDITEUR = {
  raisonSociale: process.env.NEXT_PUBLIC_EDITEUR_RAISON_SOCIALE || '',
  forme: process.env.NEXT_PUBLIC_EDITEUR_FORME || '',
  siege: process.env.NEXT_PUBLIC_EDITEUR_SIEGE || '',
  rc: process.env.NEXT_PUBLIC_EDITEUR_RC || '',
  ice: process.env.NEXT_PUBLIC_EDITEUR_ICE || '',
  if: process.env.NEXT_PUBLIC_EDITEUR_IF || '',
  directeur: process.env.NEXT_PUBLIC_EDITEUR_DIRECTEUR || '',
  cndp: process.env.NEXT_PUBLIC_EDITEUR_CNDP || '',
}

/** Date de dernière mise à jour du texte (alimente le sitemap et la mention en bas de page). */
export const MAJ_LEGAL = '2026-12-20'

const SOUS_TRAITANTS_AR = [
  'Contabo GmbH (ألمانيا): استضافة الخوادم وقاعدة البيانات.',
  'Meta Platforms (WhatsApp Business): إرسال تنبيهات واتساب إلى الرقم الذي تؤكدونه.',
  'Resend: إرسال الرسائل الإلكترونية (التفعيل، التنبيهات، الفواتير).',
  'DeepSeek: المساعد القانوني وصياغة المقالات، فقط عند استعمالكم لهما.',
  'OpenAI: تصنيف الإجراءات الغامضة احتياطياً (نص الإجراء دون أسماء الأطراف).',
  'Voyage AI: البحث في النصوص القانونية للمساعد (نص السؤال فقط).',
]
const SOUS_TRAITANTS_FR = [
  'Contabo GmbH (Allemagne) : hébergement des serveurs et de la base de données.',
  'Meta Platforms (WhatsApp Business) : envoi des alertes WhatsApp au numéro que vous confirmez.',
  'Resend : envoi des e-mails (activation, alertes, factures).',
  'DeepSeek : assistant juridique et rédaction d’actes, uniquement quand vous les utilisez.',
  'OpenAI : classement de secours des actes ambigus (texte de l’acte, sans le nom des parties).',
  'Voyage AI : recherche dans les textes juridiques pour l’assistant (texte de la question seulement).',
]

export const PAGES_LEGALES: Record<PageLegaleId, { ar: PageLegaleTexte; fr: PageLegaleTexte }> = {
  'a-propos': {
    ar: {
      titre: 'من نحن',
      description: 'ملفاتي (MalafiPro) برنامج مغربي يتابع ملفات المحامي على بوابة محاكم، يحسب آجال الطعن وينبّه على واتساب.',
      intro: 'ملفاتي برنامج مغربي صُمّم لمكاتب المحاماة: يتابع ملفاتكم على بوابة محاكم، يحسب آجال الطعن من تاريخ التبليغ، وينبّهكم على واتساب والبريد قبل فوات الأجل.',
      sections: [
        { titre: 'لماذا ملفاتي؟', paras: ['يقضي المحامي ساعات كل أسبوع في مراجعة بوابة محاكم ملفاً ملفاً. ملفاتي يقوم بهذه المراجعة نيابة عنكم عدة مرات في اليوم، ويخبركم بما تغيّر وبما يجب فعله.'] },
        { titre: 'ما الذي نلتزم به', paras: ['لا نحسب أي أجل دون تاريخ تبليغ، ونعرض دائماً المرجع القانوني للأجل.', 'بياناتكم تبقى لكم: يمكنكم تصديرها أو حذف حسابكم في أي وقت من الإعدادات.', 'المساعد القانوني أداة مساعدة لا تغني عن تقديركم المهني.'] },
        { titre: 'تواصلوا معنا', paras: ['للأسئلة والعروض: واتساب أو البريد المذكوران أسفل الصفحة. نجيب خلال يوم عمل.'] },
      ],
    },
    fr: {
      titre: 'À propos',
      description: 'MalafiPro (ملفاتي) est un logiciel marocain qui suit les dossiers de l’avocat sur mahakim.ma, calcule les délais de recours et alerte sur WhatsApp.',
      intro: 'MalafiPro est un logiciel marocain conçu pour les cabinets d’avocats : il suit vos dossiers sur mahakim.ma, calcule les délais de recours à partir de la notification et vous alerte sur WhatsApp et par e-mail avant l’échéance.',
      sections: [
        { titre: 'Pourquoi MalafiPro ?', paras: ['Un avocat passe des heures chaque semaine à vérifier mahakim.ma dossier par dossier. MalafiPro fait cette vérification à votre place plusieurs fois par jour et vous dit ce qui a changé et ce qu’il faut faire.'] },
        { titre: 'Nos engagements', paras: ['Aucun délai n’est calculé sans date de notification, et la base légale du délai est toujours affichée.', 'Vos données restent les vôtres : export et suppression du compte à tout moment depuis les paramètres.', 'L’assistant juridique est une aide : il ne remplace pas votre appréciation professionnelle.'] },
        { titre: 'Nous contacter', paras: ['Questions et offres : WhatsApp ou e-mail en bas de page. Réponse sous un jour ouvré.'] },
      ],
    },
  },
  'mentions-legales': {
    ar: {
      titre: 'الإشعار القانوني',
      description: 'ناشر موقع malafipro.ma، المستضيف وطرق التواصل.',
      intro: 'يخضع موقع malafipro.ma والتطبيق المرتبط به للقانون المغربي.',
      sections: [
        { titre: 'الناشر', paras: ['__EDITEUR__'] },
        { titre: 'الاستضافة', paras: ['Contabo GmbH، Aschauer Straße 32a، 81549 ميونيخ، ألمانيا.'] },
        { titre: 'الملكية الفكرية', paras: ['العلامة «ملفاتي / MalafiPro» والشعار والواجهات ملك للناشر. المعطيات المأخوذة من بوابة محاكم معطيات عمومية تعرض كما نشرتها وزارة العدل، ولا يتحمل الناشر مسؤولية خطأ في مصدرها.'] },
        { titre: 'التواصل', paras: ['__CONTACT__'] },
      ],
    },
    fr: {
      titre: 'Mentions légales',
      description: 'Éditeur du site malafipro.ma, hébergeur et contact.',
      intro: 'Le site malafipro.ma et l’application associée sont soumis au droit marocain.',
      sections: [
        { titre: 'Éditeur', paras: ['__EDITEUR__'] },
        { titre: 'Hébergement', paras: ['Contabo GmbH, Aschauer Straße 32a, 81549 Munich, Allemagne.'] },
        { titre: 'Propriété intellectuelle', paras: ['La marque « MalafiPro / ملفاتي », le logo et les interfaces appartiennent à l’éditeur. Les données issues de mahakim.ma sont des données publiques reproduites telles que publiées par le ministère de la Justice ; l’éditeur ne répond pas d’une erreur à la source.'] },
        { titre: 'Contact', paras: ['__CONTACT__'] },
      ],
    },
  },
  confidentialite: {
    ar: {
      titre: 'سياسة الخصوصية',
      description: 'كيف يعالج ملفاتي معطياتكم الشخصية وفق القانون 09.08: ما نجمعه، لماذا، مع من نتقاسمه، وكم نحتفظ به.',
      intro: 'نعالج معطياتكم وفق القانون رقم 09.08 المتعلق بحماية الأشخاص الذاتيين تجاه معالجة المعطيات ذات الطابع الشخصي.',
      sections: [
        { titre: 'ما نجمعه', paras: ['حسابكم: الاسم، البريد الإلكتروني، رقم الهاتف، الهيئة، وكلمة المرور (مشفّرة ولا يمكن قراءتها).', 'ملفاتكم: أرقام الملفات والمحاكم التي تضيفونها، والإجراءات المنشورة عنها على بوابة محاكم.', 'ما تدخلونه بأنفسكم: الموكلون، الفواتير، المواعيد، الوثائق، وأسئلة المساعد.', 'معطيات تقنية: عنوان IP ونوع المتصفح لكل جلسة، لحماية حسابكم.'] },
        { titre: 'لماذا', paras: ['لتقديم الخدمة: متابعة الملفات، حساب الآجال، التنبيهات، الفوترة.', 'لأمان الحساب: كشف محاولات الدخول المشبوهة وإغلاق الجلسات.', 'لا نبيع معطياتكم ولا نستعملها للإشهار.'] },
        { titre: 'مع من نتقاسمها', paras: ['نعتمد على مقدّمي خدمات تقنيين يعالجون المعطيات لحسابنا فقط:', ...SOUS_TRAITANTS_AR] },
        { titre: 'مدة الاحتفاظ', paras: ['طوال مدة اشتراككم. عند طلب حذف الحساب، يُحذف كل شيء نهائياً بعد 30 يوماً (يمكن التراجع بالدخول خلال هذه المدة).', 'الفواتير الصادرة يحتفظ بها المحامي وفق الالتزامات المحاسبية؛ صدّروها قبل الحذف.', 'الجلسات: 12 ساعة، أو 14 يوماً مع «تذكّروني».'] },
        { titre: 'الأمان', paras: ['اتصال مشفّر (HTTPS)، جلسة في ملف تعريف محمي (HttpOnly)، كلمات مرور مشفّرة، بيانات دخول محاكم مشفّرة، فصل تام بين المكاتب، وتحقق بخطوتين اختياري.'] },
        { titre: 'حقوقكم', paras: ['لكم حق الولوج والتصحيح والتعرض والحذف. التصدير والحذف متاحان مباشرة في الإعدادات › الحساب. لأي طلب آخر راسلونا على البريد أسفل الصفحة.', 'يمكنكم أيضاً تقديم شكاية إلى اللجنة الوطنية لمراقبة حماية المعطيات ذات الطابع الشخصي (CNDP).', '__CNDP__'] },
      ],
    },
    fr: {
      titre: 'Politique de confidentialité',
      description: 'Comment MalafiPro traite vos données personnelles selon la loi 09-08 : ce qui est collecté, pourquoi, avec qui, et combien de temps.',
      intro: 'Vos données sont traitées conformément à la loi n° 09-08 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel.',
      sections: [
        { titre: 'Ce que nous collectons', paras: ['Votre compte : nom, e-mail, téléphone, barreau, mot de passe (haché, illisible).', 'Vos dossiers : numéros et tribunaux que vous ajoutez, et les actes publiés à leur sujet sur mahakim.ma.', 'Ce que vous saisissez : clients, factures, rendez-vous, documents, questions à l’assistant.', 'Données techniques : adresse IP et navigateur de chaque session, pour protéger votre compte.'] },
        { titre: 'Pourquoi', paras: ['Fournir le service : suivi des dossiers, calcul des délais, alertes, facturation.', 'Sécuriser le compte : détection des connexions suspectes, fermeture des sessions.', 'Nous ne vendons pas vos données et ne les utilisons pas pour de la publicité.'] },
        { titre: 'Avec qui', paras: ['Nous faisons appel à des prestataires techniques qui traitent les données pour notre compte uniquement :', ...SOUS_TRAITANTS_FR] },
        { titre: 'Durée de conservation', paras: ['Pendant votre abonnement. Après une demande de suppression, tout est effacé définitivement au bout de 30 jours (annulable en vous reconnectant dans ce délai).', 'Les factures émises relèvent des obligations comptables de l’avocat : exportez-les avant la suppression.', 'Sessions : 12 heures, ou 14 jours avec « Se souvenir de moi ».'] },
        { titre: 'Sécurité', paras: ['Connexion chiffrée (HTTPS), session dans un cookie protégé (HttpOnly), mots de passe hachés, identifiants mahakim chiffrés, cloisonnement strict entre cabinets, double authentification facultative.'] },
        { titre: 'Vos droits', paras: ['Droits d’accès, de rectification, d’opposition et de suppression. Export et suppression sont disponibles directement dans Paramètres › Compte. Pour toute autre demande, écrivez-nous à l’adresse en bas de page.', 'Vous pouvez aussi saisir la Commission nationale de contrôle de la protection des données à caractère personnel (CNDP).', '__CNDP__'] },
      ],
    },
  },
  cgu: {
    ar: {
      titre: 'شروط الاستعمال',
      description: 'شروط استعمال برنامج ملفاتي: الحساب، الاشتراك، حدود المسؤولية، والمساعد القانوني.',
      intro: 'باستعمالكم لملفاتي توافقون على هذه الشروط.',
      sections: [
        { titre: 'الخدمة', paras: ['ملفاتي أداة لمتابعة الملفات وحساب الآجال وتنظيم المكتب. المعلومات مصدرها بوابة محاكم كما تنشرها وزارة العدل.'] },
        { titre: 'الحساب', paras: ['الحساب شخصي. أنتم مسؤولون عن سرية كلمة المرور وعن أعضاء الفريق الذين تدعونهم وعن الصلاحيات التي تمنحونها لهم.'] },
        { titre: 'الاشتراك', paras: ['فترة تجريبية مجانية ثم اشتراك حسب العرض المختار، يُؤدّى بالتحويل أو الشيك. عند انتهاء الاشتراك تبقى بياناتكم متاحة للاطلاع والتصدير، وتتوقف المتابعة والتنبيهات والمساعد.'] },
        { titre: 'الآجال والتنبيهات', paras: ['الآجال تُحسب من تاريخ التبليغ الذي تؤكدونه وفق النصوص المذكورة مع كل أجل. تبقى مسؤولية التحقق من الأجل الفعلي وتاريخ التبليغ على المحامي؛ التنبيه وسيلة مساعدة ولا يعفي من المراقبة.', 'قد تتأخر بوابة محاكم أو تتوقف؛ لا يتحمل الناشر تبعات عدم توفرها.'] },
        { titre: 'المساعد القانوني والوثائق', paras: ['أجوبة المساعد والمقالات المقترحة مسودات يجب على المحامي مراجعتها قبل أي استعمال. الخانات بين [[ ]] معلومات ناقصة يجب إكمالها.'] },
        { titre: 'الإنهاء', paras: ['يمكنكم حذف حسابكم في أي وقت من الإعدادات. يمكن للناشر تعليق حساب في حالة استعمال مخالف للقانون أو لهذه الشروط بعد إشعاركم.'] },
        { titre: 'القانون المطبّق', paras: ['تخضع هذه الشروط للقانون المغربي. وفي حالة نزاع تختص محاكم الدار البيضاء ما لم ينص القانون على خلاف ذلك.'] },
      ],
    },
    fr: {
      titre: 'Conditions générales d’utilisation',
      description: 'Conditions d’utilisation de MalafiPro : compte, abonnement, limites de responsabilité, assistant juridique.',
      intro: 'En utilisant MalafiPro, vous acceptez les présentes conditions.',
      sections: [
        { titre: 'Le service', paras: ['MalafiPro est un outil de suivi de dossiers, de calcul de délais et d’organisation du cabinet. Les informations proviennent de mahakim.ma telles que publiées par le ministère de la Justice.'] },
        { titre: 'Le compte', paras: ['Le compte est personnel. Vous êtes responsable de la confidentialité de votre mot de passe, des membres que vous invitez et des droits que vous leur accordez.'] },
        { titre: 'L’abonnement', paras: ['Période d’essai gratuite puis abonnement selon l’offre choisie, réglé par virement ou chèque. À l’échéance, vos données restent consultables et exportables ; le suivi, les alertes et l’assistant s’arrêtent.'] },
        { titre: 'Délais et alertes', paras: ['Les délais sont calculés à partir de la date de notification que vous confirmez, selon les textes indiqués avec chaque délai. La vérification du délai réel et de la date de notification reste de la responsabilité de l’avocat ; l’alerte est une aide et ne dispense pas de la vigilance.', 'mahakim.ma peut être en retard ou indisponible ; l’éditeur ne répond pas de ces interruptions.'] },
        { titre: 'Assistant juridique et documents', paras: ['Les réponses de l’assistant et les actes proposés sont des brouillons que l’avocat doit relire avant tout usage. Les zones entre [[ ]] sont des informations manquantes à compléter.'] },
        { titre: 'Résiliation', paras: ['Vous pouvez supprimer votre compte à tout moment depuis les paramètres. L’éditeur peut suspendre un compte en cas d’usage contraire à la loi ou aux présentes conditions, après vous en avoir informé.'] },
        { titre: 'Droit applicable', paras: ['Les présentes conditions sont soumises au droit marocain. En cas de litige, les tribunaux de Casablanca sont compétents, sauf disposition légale contraire.'] },
      ],
    },
  },
}
