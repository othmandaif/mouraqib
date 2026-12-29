// Contenu des pages de confiance (M-01) : À propos, mentions légales, confidentialité, CGU, en arabe et en français.
// Tout ce qui est écrit ici décrit ce que fait réellement le code (sous-traitants, durées, sécurité).
// Les identifiants de la société viennent des variables NEXT_PUBLIC_EDITEUR_* (voir .env.example) : rien n'est inventé ;
// une ligne dont la variable est vide n'est pas affichée.

import { PRIX } from '@/lib/prix'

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
export const MAJ_LEGAL = '2026-12-29'


export const PAGES_LEGALES: Record<PageLegaleId, { ar: PageLegaleTexte; fr: PageLegaleTexte }> = {
  'a-propos': {
    ar: {
      titre: 'من نحن',
      description: 'ملفاتي (MalafiPro) برنامج مغربي يتابع ملفات المحامي على بوابة محاكم، يحسب آجال الطعن وينبّه على واتساب.',
      intro: 'ملفاتي برنامج مغربي صُمّم لمكاتب المحاماة: يتابع ملفاتكم على بوابة محاكم، يحسب آجال الطعن من تاريخ التبليغ، وينبّهكم على واتساب والبريد قبل فوات الأجل.',
      sections: [
        { titre: 'لماذا ملفاتي؟', paras: ['يقضي المحامي ساعات كل أسبوع في مراجعة بوابة محاكم ملفاً ملفاً. ملفاتي يقوم بهذه المراجعة نيابة عنكم عدة مرات في اليوم، ويخبركم بما تغيّر وبما يجب فعله.'] },
        { titre: 'ما الذي نلتزم به', paras: ['لا نحسب أي أجل دون تاريخ تبليغ، ونعرض دائماً المرجع القانوني للأجل.', 'بياناتكم تبقى لكم: يمكنكم تصديرها أو حذف حسابكم من الإعدادات، ولو كان الحساب موقوفاً (والحذف حينها بطلب منكم).', 'المساعد القانوني أداة مساعدة لا تغني عن تقديركم المهني.'] },
        { titre: 'تواصلوا معنا', paras: ['للأسئلة والعروض: واتساب أو البريد المذكوران أسفل الصفحة. نجيب خلال يوم عمل.'] },
      ],
    },
    fr: {
      titre: 'À propos',
      description: 'MalafiPro (ملفاتي) est un logiciel marocain qui suit les dossiers de l’avocat sur mahakim.ma, calcule les délais de recours et alerte sur WhatsApp.',
      intro: 'MalafiPro est un logiciel marocain conçu pour les cabinets d’avocats : il suit vos dossiers sur mahakim.ma, calcule les délais de recours à partir de la notification et vous alerte sur WhatsApp et par e-mail avant l’échéance.',
      sections: [
        { titre: 'Pourquoi MalafiPro ?', paras: ['Un avocat passe des heures chaque semaine à vérifier mahakim.ma dossier par dossier. MalafiPro fait cette vérification à votre place plusieurs fois par jour et vous dit ce qui a changé et ce qu’il faut faire.'] },
        { titre: 'Nos engagements', paras: ['Aucun délai n’est calculé sans date de notification, et la base légale du délai est toujours affichée.', 'Vos données restent les vôtres : export et suppression du compte depuis les paramètres. L’export reste possible même si le compte est bloqué ; la suppression se fait alors sur demande.', 'L’assistant juridique est une aide : il ne remplace pas votre appréciation professionnelle.'] },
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
        { titre: 'التواصل', paras: ['__CONTACT__'] },
      ],
    },
    fr: {
      titre: 'Mentions légales',
      description: 'Éditeur du site malafipro.ma, hébergeur et contact.',
      intro: 'Le site malafipro.ma et l’application associée sont soumis au droit marocain.',
      sections: [
        { titre: 'Éditeur', paras: ['__EDITEUR__'] },
        { titre: 'Contact', paras: ['__CONTACT__'] },
      ],
    },
  },
  confidentialite: {
    ar: {
      titre: 'سياسة الخصوصية',
      description: 'كيف يعالج ملفاتي معطياتكم الشخصية وفق القانون 09.08: ما نجمعه، لماذا، وكم نحتفظ به.',
      intro: 'نعالج معطياتكم وفق القانون رقم 09.08 المتعلق بحماية الأشخاص الذاتيين تجاه معالجة المعطيات ذات الطابع الشخصي.',
      sections: [
        { titre: 'ما نجمعه', paras: ['حسابكم: الاسم، البريد الإلكتروني، رقم الهاتف، الهيئة، وكلمة المرور (مشفّرة ولا يمكن قراءتها).', 'ملفاتكم: أرقام الملفات والمحاكم التي تضيفونها، والإجراءات المنشورة عنها على بوابة محاكم.', 'ما تدخلونه بأنفسكم: الموكلون، الفواتير، المواعيد، الوثائق، الملاحظات، وأسئلة المساعد.', 'المستندات التي تضيفونها إلى الملفات (صور، PDF، Word): تُحفظ على خادمنا ويُقرأ نصها هناك لتسهيل البحث، دون إرسالها إلى طرف آخر لهذا الغرض.', 'الإملاء الصوتي: يُحوَّل التسجيل إلى نص ثم يُحذف، ولا نحفظ الصوت. قد يتم التحويل لدى مزود خارجي؛ لا تستعملوا الإملاء إذا كنتم لا ترغبون في ذلك.', 'استيراد لائحة ملفات من Excel: يُقرأ الجدول على جهازكم. لتصحيح أخطاء الكتابة، تُرسل العناوين وأرقام الملفات والمحاكم وصفات الموكلين غير الواضحة فقط إلى مزود ذكاء اصطناعي خارجي؛ خانات الأسماء والهواتف لا تُرسل.', 'معطيات تقنية: عنوان IP ونوع المتصفح لكل جلسة، لحماية حسابكم.'] },
        { titre: 'لماذا', paras: ['لتقديم الخدمة: متابعة الملفات، حساب الآجال، التنبيهات، الفوترة.', 'لأمان الحساب: كشف محاولات الدخول المشبوهة وإغلاق الجلسات.', 'صفحة المتابعة للموكل: لا يراها إلا من لديه الرابط الذي ترسلونه، ولا تعرض إلا حالة الملف والمستندات التي تختارونها. يمكنكم إيقافها في أي وقت.', 'دليل المحامين: إذا اخترتم نشر بطاقتكم، تصبح المعلومات التي وضعتموها فيها عمومية ويمكن أن تظهر في محركات البحث. عند سحبها تختفي من موقعنا فوراً، وقد تحتاج محركات البحث بعض الوقت لحذفها.', 'لا نبيع معطياتكم ولا نستعملها للإشهار.'] },
        { titre: 'مدة الاحتفاظ', paras: ['طوال مدة اشتراككم. عند طلب حذف الحساب، يُحذف كل شيء نهائياً بعد 30 يوماً (يمكن التراجع بالدخول خلال هذه المدة).', 'الفواتير الصادرة يحتفظ بها المحامي وفق الالتزامات المحاسبية؛ صدّروها قبل الحذف.', 'الجلسات: 12 ساعة، أو 14 يوماً مع «تذكّروني»، تُجدَّد عند كل زيارة.'] },
        { titre: 'ملفات التعريف (الكوكيز) وقياس الزيارات', paras: ['يضع ملفاتي ملف تعريف واحداً ضرورياً: جلسة الدخول (HttpOnly)، لا يُضبط إلا بعد دخولكم، ويُحذف عند الخروج أو بعد انتهاء الجلسة. ويحفظ المتصفح لغة العرض محلياً (localStorage).', 'قياس الزيارات يتم عبر Cloudflare Web Analytics: لا يضع أي ملف تعريف ولا يتتبعكم من موقع لآخر، ويعدّ الزيارات فقط. لا إشهار ولا أدوات تتبع من أطراف أخرى.', 'لهذا لا نعرض شريط موافقة: لا يوجد ملف تعريف اختياري تقبلونه أو ترفضونه. يمكنكم مع ذلك حذف ملفات التعريف من إعدادات متصفحكم في أي وقت.'] },
        { titre: 'الأمان', paras: ['اتصال مشفّر (HTTPS)، جلسة في ملف تعريف محمي (HttpOnly)، كلمات مرور مشفّرة، بيانات دخول محاكم مشفّرة، فصل تام بين المكاتب، وتحقق بخطوتين اختياري.'] },
        { titre: 'حقوقكم', paras: ['لكم حق الولوج والتصحيح والتعرض والحذف. التصدير والحذف متاحان مباشرة في الإعدادات › الحساب. وإن كان حسابكم موقوفاً، يبقى التصدير متاحاً، والحذف بطلب منكم. لأي طلب آخر راسلونا على البريد أسفل الصفحة.', 'يمكنكم أيضاً تقديم شكاية إلى اللجنة الوطنية لمراقبة حماية المعطيات ذات الطابع الشخصي (CNDP).', '__CNDP__'] },
      ],
    },
    fr: {
      titre: 'Politique de confidentialité',
      description: 'Comment MalafiPro traite vos données personnelles selon la loi 09-08 : ce qui est collecté, pourquoi, et combien de temps.',
      intro: 'Vos données sont traitées conformément à la loi n° 09-08 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel.',
      sections: [
        { titre: 'Ce que nous collectons', paras: ['Votre compte : nom, e-mail, téléphone, barreau, mot de passe (haché, illisible).', 'Vos dossiers : numéros et tribunaux que vous ajoutez, et les actes publiés à leur sujet sur mahakim.ma.', 'Ce que vous saisissez : clients, factures, rendez-vous, documents, notes, questions à l’assistant.', 'Les pièces que vous ajoutez aux dossiers (photos, PDF, Word) : elles sont gardées sur notre serveur, où leur texte est lu pour la recherche, sans envoi à un tiers à cette fin.', 'La dictée vocale : l’enregistrement est transcrit puis effacé, le son n’est pas conservé. La transcription peut être faite par un prestataire externe ; n’utilisez pas la dictée si vous ne le souhaitez pas.', 'L’import d’une liste de dossiers Excel : le tableau est lu sur votre appareil. Pour corriger les fautes d’écriture, seuls les titres, numéros, tribunaux et qualités du client mal compris sont envoyés à un prestataire d’IA externe ; les colonnes des noms et des téléphones ne le sont pas.', 'Données techniques : adresse IP et navigateur de chaque session, pour protéger votre compte.'] },
        { titre: 'Pourquoi', paras: ['Fournir le service : suivi des dossiers, calcul des délais, alertes, facturation.', 'Sécuriser le compte : détection des connexions suspectes, fermeture des sessions.', 'Page de suivi du client : visible seulement avec le lien que vous envoyez, elle montre l’état du dossier et les pièces que vous choisissez. Vous pouvez la couper à tout moment.', 'Annuaire des avocats : si vous choisissez de publier votre fiche, les informations que vous y mettez deviennent publiques et peuvent apparaître dans les moteurs de recherche. Retirée, elle disparaît aussitôt de notre site ; les moteurs peuvent mettre un peu plus de temps.', 'Nous ne vendons pas vos données et ne les utilisons pas pour de la publicité.'] },
        { titre: 'Durée de conservation', paras: ['Pendant votre abonnement. Après une demande de suppression, tout est effacé définitivement au bout de 30 jours (annulable en vous reconnectant dans ce délai).', 'Les factures émises relèvent des obligations comptables de l’avocat : exportez-les avant la suppression.', 'Sessions : 12 heures, ou 14 jours avec « Se souvenir de moi », renouvelés à chaque visite.'] },
        { titre: 'Cookies et mesure d’audience', paras: ['MalafiPro dépose un seul cookie, strictement nécessaire : la session de connexion (HttpOnly), créée uniquement quand vous vous connectez et supprimée à la déconnexion ou à l’expiration. La langue d’affichage est gardée dans votre navigateur (localStorage).', 'La mesure d’audience passe par Cloudflare Web Analytics : aucun cookie, aucun suivi d’un site à l’autre, seulement un comptage des visites. Aucune publicité, aucun traceur tiers.', 'C’est pourquoi aucun bandeau de consentement n’est affiché : il n’existe aucun cookie facultatif à accepter ou refuser. Vous pouvez à tout moment effacer les cookies depuis les réglages de votre navigateur.'] },
        { titre: 'Sécurité', paras: ['Connexion chiffrée (HTTPS), session dans un cookie protégé (HttpOnly), mots de passe hachés, identifiants mahakim chiffrés, cloisonnement strict entre cabinets, double authentification facultative.'] },
        { titre: 'Vos droits', paras: ['Droits d’accès, de rectification, d’opposition et de suppression. Export et suppression sont disponibles directement dans Paramètres › Compte. Si votre compte est bloqué, l’export reste disponible et la suppression se fait sur demande. Pour toute autre demande, écrivez-nous à l’adresse en bas de page.', 'Vous pouvez aussi saisir la Commission nationale de contrôle de la protection des données à caractère personnel (CNDP).', '__CNDP__'] },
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
        { titre: 'الاشتراك', paras: ['عرض مجاني بلا مدة محددة، ضمن الحدود المبيّنة في صفحة الأسعار، أو اشتراك حسب العرض المختار يُؤدّى بالتحويل أو الشيك. عند انتهاء اشتراك مؤدّى عنه، أو فترة مجانية لعرض مدفوع لم يتبعها أداء، يُوقف الحساب ابتداءً من اليوم الموالي: لا يمكن القيام بأي إجراء إلى أن نعيد فتحه بعد الأداء. لا تُحذف بياناتكم، لكن متابعة ملفاتكم على محاكم وكل التنبيهات (واتساب والبريد والتطبيق) تتوقف، وتبقى مراقبة الآجال على عاتقكم وحدكم إلى حين التجديد. خلال فترة التوقف يمكنكم تحميل نسخة كاملة من بياناتكم، ونحذفها بطلب منكم على البريد أسفل الصفحة. الشهر المهدى لحساب مجاني مقابل دعوة زميل ينتهي بالعودة إلى العرض المجاني.', 'العروض «بلا حد» مخصصة للاستعمال المهني العادي للمكتب. حدود الحماية من سوء الاستعمال مبيّنة في صفحة الأسعار.'] },
        { titre: 'استرداد الاشتراك السنوي', paras: [`عند أول اشتراك سنوي لمكتب في أحد العروض الواردة في صفحة الأسعار، يمكن طلب استرداد المبلغ خلال ${PRIX.joursRemboursement} يوماً من تاريخ توصلنا بالأداء، دون الحاجة إلى تبرير، برسالة إلى البريد أسفل الصفحة أو على واتساب. نرجع المبلغ المؤدّى كاملاً بالتحويل البنكي.`, 'ينتهي العرض المدفوع مع الاسترداد، ويمكنكم بعده تحميل نسخة كاملة من بياناتكم. لا يشمل الاسترداد الاشتراك الشهري ولا التجديد ولا العرض المخصص، ويُستفاد منه مرة واحدة لكل مكتب.'] },
        { titre: 'دليل المحامين', paras: ['نشر بطاقتكم اختياري. تصرّحون بأنكم محامون مقيّدون في جدول هيئة، وبأن لديكم إذن النقيب لهذا الحضور على الإنترنت، وبأن المعلومات صحيحة. البطاقة وصفية: لا إشهار ولا مقارنة ولا وعود بالنتائج.', 'يمكنكم تعديلها أو سحبها في أي وقت. يمكن للناشر إخفاء بطاقة غير صحيحة أو مخالفة لقواعد المهنة.'] },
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
        { titre: 'L’abonnement', paras: ['Offre gratuite sans limite de durée, dans les limites indiquées sur la page Tarifs, ou abonnement selon l’offre choisie, réglé par virement ou chèque. À la fin d’un abonnement payé, ou de l’essai d’une offre payante non suivi d’un paiement, le compte est bloqué dès le lendemain : aucune action n’est possible jusqu’à sa réouverture par notre équipe après le paiement. Vos données ne sont pas supprimées, mais le suivi de vos dossiers sur mahakim et toutes les alertes (WhatsApp, e-mail, application) s’arrêtent : la surveillance de vos délais vous revient entièrement jusqu’au renouvellement. Pendant le blocage, vous pouvez toujours télécharger une copie complète de vos données ; nous les supprimons sur demande à l’adresse en bas de page. Le mois offert par parrainage à un compte gratuit se termine par un retour à l’offre gratuite.', 'Les offres « illimitées » correspondent à l’usage professionnel normal d’un cabinet. Les plafonds qui protègent des abus figurent sur la page Tarifs.'] },
        { titre: 'Remboursement de l’abonnement annuel', paras: [`Pour le premier abonnement annuel d’un cabinet à l’une des offres de la page Tarifs, le remboursement peut être demandé dans les ${PRIX.joursRemboursement} jours suivant la réception du paiement, sans justification, par un message à l’adresse en bas de page ou sur WhatsApp. Le montant payé est remboursé en totalité par virement.`, 'L’offre payante prend fin avec le remboursement ; vous pouvez ensuite toujours télécharger une copie complète de vos données. Les abonnements au mois, les renouvellements et l’offre sur mesure ne sont pas concernés, et chaque cabinet en bénéficie une seule fois.'] },
        { titre: 'L’annuaire des avocats', paras: ['La publication de votre fiche est facultative. Vous déclarez être avocat inscrit au tableau d’un barreau, disposer de l’autorisation du bâtonnier pour cette présence en ligne, et que les informations sont exactes. La fiche est factuelle : ni publicité, ni comparaison, ni promesse de résultat.', 'Vous pouvez la modifier ou la retirer à tout moment. L’éditeur peut masquer une fiche inexacte ou contraire aux règles de la profession.'] },
        { titre: 'Délais et alertes', paras: ['Les délais sont calculés à partir de la date de notification que vous confirmez, selon les textes indiqués avec chaque délai. La vérification du délai réel et de la date de notification reste de la responsabilité de l’avocat ; l’alerte est une aide et ne dispense pas de la vigilance.', 'mahakim.ma peut être en retard ou indisponible ; l’éditeur ne répond pas de ces interruptions.'] },
        { titre: 'Assistant juridique et documents', paras: ['Les réponses de l’assistant et les actes proposés sont des brouillons que l’avocat doit relire avant tout usage. Les zones entre [[ ]] sont des informations manquantes à compléter.'] },
        { titre: 'Résiliation', paras: ['Vous pouvez supprimer votre compte à tout moment depuis les paramètres. L’éditeur peut suspendre un compte en cas d’usage contraire à la loi ou aux présentes conditions, après vous en avoir informé.'] },
        { titre: 'Droit applicable', paras: ['Les présentes conditions sont soumises au droit marocain. En cas de litige, les tribunaux de Casablanca sont compétents, sauf disposition légale contraire.'] },
      ],
    },
  },
}
