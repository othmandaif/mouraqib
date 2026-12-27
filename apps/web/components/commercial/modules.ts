// Modules de formation des commerciaux : le problème de l'avocat, ce que fait MalafiPro, la phrase à dire.
// Mêmes codes que MODULES (apps/api/src/services/commercial/formation.ts). Les vidéos sont déposées par l'administrateur.
type Texte = { ar: string; fr: string }
export type ModuleFormation = { code: string; titre: Texte; probleme: Texte; solution: Texte; points: { ar: string[]; fr: string[] }; dire: string }

export const FORMATION: ModuleFormation[] = [
  {
    code: 'metier', titre: { ar: 'يوم المحامي ومشاكله', fr: 'La journée de l’avocat et ses problèmes' },
    probleme: { ar: 'المحامي بين المحكمة والمكتب والهاتف طوال اليوم. ملفاته موزّعة بين الورق والذاكرة وواتساب، وأجل واحد يفوته قد يكلّف موكله قضيته.', fr: 'L’avocat passe sa journée entre le tribunal, le cabinet et le téléphone. Ses dossiers sont sur papier, dans sa tête et dans WhatsApp, et un seul délai manqué peut coûter son procès au client.' },
    solution: { ar: 'ملفاتي يجمع الملفات والآجال والجلسات والموكلين والفواتير في مكان واحد، وينبّه المحامي قبل فوات الأوان.', fr: 'MalafiPro réunit dossiers, délais, audiences, clients et factures au même endroit, et prévient l’avocat avant qu’il ne soit trop tard.' },
    points: { ar: ['اسألوا أولاً، ثم اعرضوا: المحامي يشتري حل مشكلته هو.', 'المحامي مشغول: احترموا وقته واقترحوا موعداً.', 'لا تطلبوا أبداً معلومات عن موكليه أو قضاياه.'], fr: ['Posez une question avant de présenter : l’avocat achète la solution à SON problème.', 'Il est occupé : respectez son temps et proposez un rendez-vous.', 'Ne demandez jamais d’informations sur ses clients ou ses affaires.'] },
    dire: 'أستاذ، شنو هي الحاجة اللي كتاخد ليك الوقت بزاف فالمكتب: تتبع الملفات، الآجال، ولا الموكلين اللي كيعيطو؟',
  },
  {
    code: 'mahakim', titre: { ar: 'متابعة الملفات على محاكم', fr: 'Le suivi des dossiers sur mahakim' },
    probleme: { ar: 'لمعرفة الجديد، يدخل المحامي أو كاتبته إلى بوابة محاكم ويبحثان عن كل ملف برقمه، ملفاً بعد ملف.', fr: 'Pour connaître les nouveautés, l’avocat ou sa secrétaire cherche chaque dossier par son numéro sur le portail mahakim, un par un.' },
    solution: { ar: 'يُضاف الملف مرة واحدة برقمه. بعدها يراجع ملفاتي البوابة وحده ويعرض كل إجراء جديد في بطاقة الملف.', fr: 'Le dossier est ajouté une seule fois avec son numéro. MalafiPro consulte ensuite le portail tout seul et affiche chaque nouveauté dans la fiche du dossier.' },
    points: { ar: ['أضيفوا ملفاً أمام المحامي: أقوى دليل.', 'من له لائحة Excel يستوردها دفعة واحدة.', 'إذا تعطّلت بوابة محاكم، تُستأنف المتابعة وحدها عند عودتها.'], fr: ['Ajoutez un dossier devant l’avocat : c’est la meilleure preuve.', 'Celui qui a une liste Excel l’importe d’un seul coup.', 'Si le portail mahakim tombe en panne, le suivi reprend tout seul à son retour.'] },
    dire: 'عوض ما تقلب على كل ملف فمحاكم، كتزيدو مرة وحدة وملفاتي كيتبعو ليك وكيقول ليك شنو تبدل.',
  },
  {
    code: 'delais', titre: { ar: 'الآجال القانونية', fr: 'Les délais légaux' },
    probleme: { ar: 'حساب أجل الاستئناف أو النقض باليد مع العطل يعرّض للخطأ، وفوات الأجل لا يُصلَح.', fr: 'Calculer à la main un délai d’appel ou de cassation, avec les jours fériés, expose à l’erreur ; un délai manqué ne se rattrape pas.' },
    solution: { ar: 'يسجّل المحامي تاريخ التبليغ، فيحسب ملفاتي آخر أجل ويعرض الأيام المتبقية: الأحمر يعني الآن.', fr: 'L’avocat note la date de notification ; MalafiPro calcule la date limite et affiche les jours restants : le rouge veut dire maintenant.' },
    points: { ar: ['عليكم: ما يجب على المحامي فعله. على الخصم: ما يراقبه فقط.', 'زر «تم الإيداع» يغلق الأجل، و«تراجع» يعيده.', 'لا تعدوا أبداً بأن البرنامج يعوّض مراجعة المحامي.'], fr: ['« À vous » : ce que l’avocat doit faire. « Adversaire » : ce qu’il surveille seulement.', 'Le bouton « Déposé » ferme le délai, « Annuler » le rouvre.', 'Ne promettez jamais que l’outil remplace la vérification de l’avocat.'] },
    dire: 'كتسجل تاريخ التبليغ، والبرنامج كيحسب آخر أجل وكيفكرك قبل ما يفوت.',
  },
  {
    code: 'whatsapp', titre: { ar: 'واتساب والتنبيهات', fr: 'WhatsApp et les notifications' },
    probleme: { ar: 'المحامي في المحكمة لا يفتح الحاسوب. الخبر الذي ينتظر في موقع لا يصل في وقته.', fr: 'Au tribunal, l’avocat n’ouvre pas son ordinateur. Une nouvelle qui attend sur un site n’arrive pas à temps.' },
    solution: { ar: 'التنبيه يصل على واتساب: أجل يقترب، جلسة تأجّلت، إجراء جديد. ويختار المحامي ما يصله ومتى.', fr: 'L’alerte arrive sur WhatsApp : délai qui approche, audience renvoyée, nouvel acte. L’avocat choisit ce qu’il reçoit et quand.' },
    points: { ar: ['التفعيل: الإعدادات، ثم رقم واتساب، ثم رمز التأكيد.', 'ساعات الهدوء: لا رسائل ليلاً.', 'الرسائل لا تذكر أسماء الأطراف: السر المهني محفوظ.'], fr: ['Activation : Paramètres, numéro WhatsApp, puis code de confirmation.', 'Heures calmes : pas de message la nuit.', 'Les messages ne citent pas les parties : le secret professionnel est protégé.'] },
    dire: 'ما محتاجش تدخل للبرنامج كل ساعة: الخبر كيجيك لواتساب وانت فالمحكمة.',
  },
  {
    code: 'agenda', titre: { ar: 'الأجندة والجلسات', fr: 'L’agenda et les audiences' },
    probleme: { ar: 'الجلسات مكتوبة في مفكرة ورقية: جلسة تأجّلت ولم تُصحَّح تعني تنقلاً ضائعاً.', fr: 'Les audiences sont notées dans un agenda papier : un renvoi non corrigé, c’est un déplacement pour rien.' },
    solution: { ar: 'جلسات محاكم تدخل الأجندة وحدها، ومعها المواعيد التي يضيفها المكتب. ويمكن رؤيتها في Google Agenda أو Outlook.', fr: 'Les audiences de mahakim entrent seules dans l’agenda, avec les rendez-vous du cabinet. On peut les voir dans Google Agenda ou Outlook.' },
    points: { ar: ['اعرضوا أسبوع العمل: هو ما يراه المحامي كل صباح.', 'المكتب كله يرى الأجندة نفسها.'], fr: ['Montrez la semaine : c’est ce que l’avocat regarde chaque matin.', 'Tout le cabinet voit le même agenda.'] },
    dire: 'الجلسات كيدخلو بوحدهم للأجندة، وإلا تأجلات الجلسة كتعرف قبل ما تمشي.',
  },
  {
    code: 'assistant', titre: { ar: 'المساعد القانوني وإعداداته', fr: 'L’assistant juridique et ses réglages' },
    probleme: { ar: 'البحث في النصوص وتلخيص ملف طويل يأخذ ساعات من وقت المحامي.', fr: 'Chercher un texte ou résumer un long dossier prend des heures à l’avocat.' },
    solution: { ar: 'يسأل المحامي بالعربية أو الفرنسية، كتابة أو صوتاً، فيجيبه المساعد مع المراجع ويحضّر الإجراء. لا يُنفَّذ شيء دون موافقته.', fr: 'L’avocat pose sa question en arabe ou en français, à l’écrit ou à la voix ; l’assistant répond avec ses sources et prépare l’action. Rien ne s’exécute sans son accord.' },
    points: { ar: ['Premium: أقوى نموذج، دون حد شهري. غير متاح في العرض المجاني.', 'الإعدادات: ذاكرة المساعد تتعلم طريقة عمل المحامي، ويمكن حذفها.', 'المحامي يراجع دائماً: المساعد يساعد ولا يقرر.'], fr: ['Premium : le modèle le plus puissant, sans limite mensuelle. Absent de l’offre gratuite.', 'Réglages : la mémoire de l’assistant apprend la façon de travailler de l’avocat ; il peut l’effacer.', 'L’avocat relit toujours : l’assistant aide, il ne décide pas.'] },
    dire: 'بحال متدرب عندك فالمكتب: كتسولو، كيجاوبك بالمراجع، وانت اللي كتقرر.',
  },
  {
    code: 'documents', titre: { ar: 'تحرير الوثائق', fr: 'La rédaction des documents' },
    probleme: { ar: 'كل مقال أو عقد أو إنذار يُنسخ من ملف قديم، وتبقى فيه أحياناً أسماء موكل آخر.', fr: 'Requête, contrat ou mise en demeure sont recopiés d’un ancien fichier, et il y reste parfois le nom d’un autre client.' },
    solution: { ar: 'يختار المحامي الملف ونوع الوثيقة فيحصل على مسودة أولى بمعطيات الملف، يراجعها ثم يحمّلها.', fr: 'L’avocat choisit le dossier et le type de document : il obtient un premier jet avec les données du dossier, le relit, puis le télécharge.' },
    points: { ar: ['يمكن للمحامي استعمال نماذجه الخاصة.', 'بالعربية أو بالفرنسية.', 'قولوا «مسودة أولى»، لا «وثيقة جاهزة».'], fr: ['L’avocat peut utiliser ses propres modèles.', 'En arabe ou en français.', 'Dites « premier jet », pas « document prêt ».'] },
    dire: 'كتختار الملف ونوع الوثيقة، وكتلقى مسودة واجدة تراجعها، عوض ما تبدا من الصفر.',
  },
  {
    code: 'clients', titre: { ar: 'الموكلون والفواتير', fr: 'Les clients et les factures' },
    probleme: { ar: 'الموكل يتصل كل أسبوع ليسأل عن ملفه، والأتعاب المتبقية تُنسى أو يُحرج المحامي من طلبها.', fr: 'Le client appelle chaque semaine pour savoir où en est son affaire, et les honoraires restants sont oubliés ou gênants à réclamer.' },
    solution: { ar: 'رابط يتابع منه الموكل ملفه دون اتصال، وفواتير بالعربية أو الفرنسية مع تذكير بالأداء حسب ما يحدده المحامي.', fr: 'Un lien permet au client de suivre son dossier sans appeler ; les factures sortent en arabe ou en français, avec des relances selon la procédure fixée par l’avocat.' },
    points: { ar: ['المحامي يختار ما يراه الموكل، ويوقف الرابط متى شاء.', 'اعرضوا «ما بقي على الموكل»: هذا الرقم يقنع.', 'العرض المجاني: فوترة 5 موكلين.'], fr: ['L’avocat choisit ce que voit le client et coupe le lien quand il veut.', 'Montrez « reste à payer » : ce chiffre convainc.', 'Offre gratuite : facturation de 5 clients.'] },
    dire: 'الموكل كيشوف الجديد من رابط بلا ما يعيط، وانت كتعرف شكون باقي عليه شحال.',
  },
  {
    code: 'secretaire', titre: { ar: 'حساب الكاتبة والصلاحيات', fr: 'L’accès de la secrétaire et les droits' },
    probleme: { ar: 'الكاتبة تستعمل كلمة مرور المحامي: ترى كل شيء، ولا أحد يعرف من فعل ماذا.', fr: 'La secrétaire utilise le mot de passe de l’avocat : elle voit tout, et personne ne sait qui a fait quoi.' },
    solution: { ar: 'لكل عضو حسابه. مسؤول المكتب يحدد الصلاحيات: حذف الملفات، الموكلون، الفوترة، المساعد.', fr: 'Chacun a son compte. Le responsable règle les droits : suppression de dossiers, clients, facturation, assistant.' },
    points: { ar: ['الطريق: الإعدادات، الفريق، ثم دعوة عضو.', 'أساسي: محامٍ وكاتبة. مكتب: 10 مستخدمين. بريميوم: 20.', 'إذا غادرت الكاتبة، يُغلق حسابها فقط.'], fr: ['Chemin : Paramètres, Équipe, puis inviter un membre.', 'Essentiel : un avocat et une secrétaire. Cabinet : 10 utilisateurs. Premium : 20.', 'Si la secrétaire part, on ferme seulement son compte.'] },
    dire: 'الكاتبة عندها الحساب ديالها، وانت اللي كتحدد شنو تشوف وشنو لا.',
  },
  {
    code: 'offres', titre: { ar: 'العروض واختيار المناسب', fr: 'Les offres et laquelle proposer' },
    probleme: { ar: 'عرض كبير لمحامٍ وحده يخيفه، وعرض صغير لمكتب كبير يضايقه بعد شهر.', fr: 'Une grande offre fait fuir l’avocat seul ; une petite offre gêne un grand cabinet au bout d’un mois.' },
    solution: { ar: 'اسألوا عن عدد الملفات وعدد الأشخاص، ثم اقترحوا عرضاً واحداً. ابدؤوا بالأداء السنوي: يؤدي 10 أشهر ويستفيد من 12.', fr: 'Demandez le nombre de dossiers et de personnes, puis proposez une seule offre. Commencez par l’annuel : 10 mois payés pour 12.' },
    points: { ar: ['مجاني: 5 ملفات، للتجربة.', 'أساسي 149 درهماً: 100 ملف، محامٍ وكاتبة.', 'مكتب 349 درهماً: ملفات بلا حد، 10 مستخدمين.', 'بريميوم 849 درهماً: أقوى مساعد، 20 مستخدماً.'], fr: ['Gratuit : 5 dossiers, pour essayer.', 'Essentiel 149 DH : 100 dossiers, un avocat et une secrétaire.', 'Cabinet 349 DH : dossiers illimités, 10 utilisateurs.', 'Premium 849 DH : l’assistant le plus puissant, 20 utilisateurs.'] },
    dire: 'شحال من ملف عندك دابا، وشحال من واحد خدام معاك؟ على حسابها نقول ليك العرض اللي يناسبك.',
  },
  {
    code: 'deux-minutes', titre: { ar: 'كلّموا المحامي في دقيقتين', fr: 'Parler à un avocat en 2 minutes' },
    probleme: { ar: 'المحامي يعطيكم دقيقتين لا أكثر. من يبدأ بشرح كل الخصائص يخسره.', fr: 'L’avocat vous donne deux minutes, pas plus. Celui qui commence par tout expliquer le perd.' },
    solution: { ar: 'أربع خطوات: من أنتم (15 ثانية)، سؤال عن مشكلته (30 ثانية)، حل واحد يناسبها (45 ثانية)، موعد (30 ثانية).', fr: 'Quatre temps : qui vous êtes (15 s), une question sur son problème (30 s), une seule solution adaptée (45 s), un rendez-vous (30 s).' },
    points: { ar: ['0:00 «السلام عليكم أستاذ، معاك … من ملفاتي. عندك دقيقتين؟»', '0:15 «كيفاش كتتبع الملفات ديالك فمحاكم دابا؟» ثم اسمعوا.', '0:45 أعيدوا مشكلته بكلماته، ثم حل واحد فقط.', '1:30 «نوريك هادشي على ملف ديالك، غدا مع 10 ولا مع 4؟»', 'بعد المكالمة: غيّروا الحالة وسجّلوا الموعد فوراً.'], fr: ['0:00 Salutation, votre nom, MalafiPro : « Vous avez deux minutes ? »', '0:15 « Comment suivez-vous vos dossiers sur mahakim aujourd’hui ? » Puis écoutez.', '0:45 Reprenez son problème avec ses mots, puis une seule solution.', '1:30 « Je vous montre sur un de vos dossiers, demain à 10 h ou à 16 h ? »', 'Après l’appel : changez l’état et notez le rendez-vous tout de suite.'] },
    dire: 'السلام عليكم أستاذ، معاك من ملفاتي. كنعاونو المحامين يتبعو الملفات والآجال ديالهم وتجيهم التنبيهات فواتساب. كيفاش كتتبع الملفات ديالك دابا؟',
  },
  {
    code: 'objections', titre: { ar: 'الرد على الاعتراضات', fr: 'Répondre aux objections' },
    probleme: { ar: '«غالي»، «ما عنديش الوقت»، «خايف على المعطيات»، «عندي الكاتبة»: الاعتراض سؤال، وليس رفضاً.', fr: '« Trop cher », « pas le temps », « et mes données ? », « j’ai une secrétaire » : une objection est une question, pas un refus.' },
    solution: { ar: 'وافقوا، أجيبوا بجملة واحدة، ثم اقترحوا التجربة المجانية على 5 ملفات.', fr: 'Acquiescez, répondez en une phrase, puis proposez l’essai gratuit sur 5 dossiers.' },
    points: { ar: ['غالي: «149 درهم فالشهر، أقل من 5 دراهم فالنهار».', 'ما عنديش الوقت: «10 دقايق، وأنا اللي نزيد معاك أول ملف».', 'المعطيات: «الحساب ديالك بوحدك، وأنا ما كنشوف حتى ملف».', 'عندي الكاتبة: «مزيان، غادي يعاونها هي الأولى».', 'قال لا: اشكروه وسجّلوا «غير مهتم». لا تلحّوا.'], fr: ['Trop cher : « 149 DH par mois, moins de 5 DH par jour. »', 'Pas le temps : « 10 minutes, et j’ajoute le premier dossier avec vous. »', 'Les données : « Votre compte est à vous seul, je ne vois aucun de vos dossiers. »', 'J’ai une secrétaire : « Très bien, elle sera la première à y gagner. »', 'Il dit non : remerciez et notez « Pas intéressé ». N’insistez pas.'] },
    dire: 'عندك الحق تسول. جرب بـ5 ملفات فابور، وإلا ما عجبكش ما كتخلص والو.',
  },
]
