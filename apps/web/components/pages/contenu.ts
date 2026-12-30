// Pages « fonction » en deux langues. Chaque texte a été rédigé pour sa langue (pas de traduction mot à mot) et ne décrit
// que ce qui existe dans le code (vérifié le 31/10/2026) : pas de chiffre inventé, pas de témoignage, pas de texte de loi.
// Aucun délai légal n'est cité tant que le moteur de délais n'a pas été validé par un avocat (voir claude/SEO_RECHERCHE_MOTS_CLES.md).
// Les prix viennent de ./landing/contenu.ts (PRIX), copie de apps/api/src/services/abonnements/offres.ts.
import { PRIX, type Langue } from '@/components/landing/contenu'
import type { PageId } from '@/lib/pagesPubliques'
import { cheminMahakim } from '@/lib/juridictions'

export type Bloc = {
  h2: string
  intro?: string
  cartes?: { h3: string; texte: string }[]
  puces?: string[]
  image?: { src: string; alt: string; w: number; h: number; legende: string }
  tableau?: { entetes: [string, string, string]; lignes: [string, string, string][] } // première colonne = critère
  interne?: { href: string; texte: string } // lien vers une autre page du site
  lien?: { href: string; texte: string } // lien externe (ex. portail officiel), ouvert dans un nouvel onglet
}
export type Page = {
  nav: string // libellé court (liens, fil d'Ariane)
  resume: string // une ligne pour la section « en détail » de la landing
  titre: string // ≤ 60 caractères
  description: string // ≤ 160 caractères
  h1: string
  pastille: string
  lead: string
  blocs: Bloc[]
  limites: { h2: string; puces: string[] }
  faq: { q: string; r: string }[]
  voir: PageId[]
}

export const UI: Record<Langue, {
  accueil: string; voirAussi: string; faq: string; essai: string; demo: string; cta: string; ctaTexte: string
  hubTitre: string; hubTexte: string; avertissement: string; tarifs: string; menu: string; plus: string
}> = {
  ar: {
    accueil: 'ملفاتي', voirAussi: 'اطّلعوا أيضاً على', faq: 'أسئلة شائعة', essai: 'أنشئوا حساباً مجانياً', demo: 'عرض مجاني على واتساب',
    cta: 'جرّبوا ملفاتي على ملفاتكم', ctaTexte: `مجاناً حتى ${PRIX.gratuit.dossiers} ملفات، بلا مدة محددة وبلا بطاقة بنكية.`,
    hubTitre: 'تعرّفوا على كل مزية بالتفصيل', hubTexte: 'صفحة لكل حاجة من حاجات مكتبكم، بما يفعله ملفاتي فعلاً وبحدوده.',
    avertissement: 'ملفاتي أداة مساعدة: الحساب والتنبيه لا يعوّضان تحقق المحامي من الأجل.', tarifs: 'الأسعار', menu: 'القائمة', plus: 'التفاصيل',
  },
  fr: {
    accueil: 'MalafiPro', voirAussi: 'À voir aussi', faq: 'Questions fréquentes', essai: 'Créer un compte gratuit', demo: 'Démo gratuite sur WhatsApp',
    cta: 'Essayez MalafiPro sur vos propres dossiers', ctaTexte: `Gratuit jusqu’à ${PRIX.gratuit.dossiers} dossiers, sans limite de durée ni carte bancaire.`,
    hubTitre: 'Chaque fonction en détail', hubTexte: 'Une page par besoin du cabinet : ce que MalafiPro fait réellement, et ses limites.',
    avertissement: 'MalafiPro est un outil d’aide : le calcul et l’alerte ne remplacent pas la vérification du délai par l’avocat.', tarifs: 'Tarifs', menu: 'Menu', plus: 'En savoir plus',
  },
}

export const PAGES: Record<PageId, Record<Langue, Page>> = {
  // ───────────────────────────── Suivi mahakim ─────────────────────────────
  suivi: {
    fr: {
      nav: 'Suivi mahakim',
      resume: 'Vos dossiers relus sur mahakim plusieurs fois par jour, sans ouvrir le portail.',
      titre: 'Suivi mahakim : logiciel pour avocats au Maroc | MalafiPro',
      description: 'Logiciel de suivi mahakim pour avocats : tous vos dossiers relus automatiquement, audiences, nouveaux actes et délais, alertes WhatsApp. Gratuit jusqu’à 5 dossiers.',
      h1: 'Suivi mahakim : le logiciel qui relit tous vos dossiers à votre place',
      pastille: 'Suivi des dossiers',
      lead: 'MalafiPro lit à votre place les informations publiques de vos dossiers sur le portail mahakim et vous signale chaque nouvel acte. Vous saisissez le numéro du dossier et le tribunal : aucun compte mahakim à confier.',
      blocs: [
        {
          h2: 'MalafiPro et le portail officiel mahakim',
          intro: 'Le portail mahakim est le service public et gratuit du ministère de la Justice pour consulter un dossier. MalafiPro est un logiciel privé et indépendant, conçu pour les avocats : il lit pour vous les informations publiques affichées sur le portail, pour tous vos dossiers à la fois, et les relie à votre agenda, vos clients et vos alertes.',
          lien: { href: 'https://www.mahakim.ma', texte: 'Accéder au portail officiel mahakim.ma' },
        },
        {
          h2: 'Pourquoi le suivi manuel coûte du temps',
          intro: 'Quand on plaide devant plusieurs juridictions, vérifier chaque dossier à la main revient à ouvrir le portail des dizaines de fois par semaine. Un renvoi ou une notification publiés en fin de journée peuvent passer inaperçus, alors qu’ils peuvent déplacer une audience ou faire courir un délai.',
        },
        {
          h2: 'Comment MalafiPro suit un dossier',
          cartes: [
            { h3: 'Vous ajoutez le dossier', texte: 'Numéro du dossier et tribunal, c’est tout. Le suivi couvre les tribunaux de première instance et les cours d’appel.' },
            { h3: 'La vérification est automatique', texte: 'Chaque dossier est relu au moins une fois par jour, et plus souvent quand l’enjeu monte : délai proche, jugement récent ou audience prochaine.' },
            { h3: 'Chaque acte est lu et classé', texte: 'Jugement, ordonnance, mise en délibéré, renvoi, notification : MalafiPro identifie le type d’acte et en tire, quand c’est possible, un délai à surveiller.' },
            { h3: 'Vous êtes prévenu', texte: 'L’alerte arrive dans l’application et sur WhatsApp, selon vos réglages.' },
          ],
        },
        {
          h2: 'Les délais « à vous » et ceux de l’adversaire',
          intro: 'Indiquez si votre client est demandeur ou défendeur. MalafiPro sépare alors les délais qui courent contre vous, mis en avant avec un bouton d’action, de ceux de la partie adverse, que vous gardez à l’œil sans être sollicité.',
        },
        {
          h2: 'Suivi mahakim à la main ou avec un logiciel : la différence',
          intro: 'Pour un ou deux dossiers, le portail officiel suffit et il est gratuit. Un logiciel de suivi mahakim devient utile quand le cabinet a trop de dossiers pour les ouvrir un par un.',
          tableau: {
            entetes: ['Ce que vous faites', 'Sur le portail mahakim.ma', 'Avec MalafiPro'],
            lignes: [
              ['Consulter un dossier', 'Vous ressaisissez le numéro et le tribunal', 'Le dossier est enregistré une fois'],
              ['Vérifier tous vos dossiers', 'Un par un', 'Automatiquement, au moins une fois par jour'],
              ['Savoir qu’il y a du nouveau', 'Vous comparez avec votre dernière visite', 'La nouveauté est signalée dans l’application et sur WhatsApp'],
              ['Retrouver vos audiences', 'Vous les recopiez dans votre agenda', 'Elles sont inscrites dans l’agenda du cabinet'],
              ['Surveiller un délai de recours', 'Vous le calculez', 'Il est proposé à partir de la date de notification, à vérifier par l’avocat'],
              ['Travailler à plusieurs', 'Chacun cherche de son côté', 'L’équipe partage les mêmes dossiers'],
            ],
          },
        },
        {
          h2: 'Bien choisir un logiciel de suivi mahakim',
          intro: 'Avant de confier vos dossiers à un logiciel, posez ces questions à l’éditeur, y compris à nous.',
          puces: [
            'Faut-il donner mon compte mahakim ? Avec MalafiPro, non : le numéro du dossier et le tribunal suffisent.',
            'Le logiciel dit-il quand un dossier n’a pas pu être vérifié ? MalafiPro affiche la date de la dernière lecture de chaque dossier.',
            'Quelles juridictions sont suivies ? Tribunaux de première instance, tribunaux de commerce, tribunaux administratifs et cours d’appel présents sur le portail.',
            'Puis-je récupérer mes données si j’arrête ? L’export reste possible, même après la fin de l’abonnement.',
            'L’interface existe-t-elle en arabe et en français ? Oui, chaque utilisateur choisit sa langue.',
          ],
        },
        {
          h2: 'Combien coûte le suivi mahakim avec MalafiPro ?',
          intro: `L’offre gratuite suit ${PRIX.gratuit.dossiers} dossiers sans limite de durée. L’offre Essentiel en suit ${PRIX.solo.dossiers} pour ${PRIX.solo.mois} DH par mois, et l’offre Cabinet coûte ${PRIX.cabinet.mois} DH par mois. Le portail officiel, lui, reste gratuit pour tout le monde.`,
        },
        {
          h2: 'Vous cherchez un seul dossier, tout de suite ?',
          intro: 'Si vous êtes justiciable ou si vous voulez seulement retrouver une affaire, vous n’avez pas besoin d’un logiciel. Notre assistant gratuit lit le numéro du dossier et vous indique la juridiction exacte à choisir sur mahakim.ma.',
          interne: { href: cheminMahakim('fr'), texte: 'Suivre un dossier sur mahakim.ma avec son numéro' },
        },
      ],
      limites: {
        h2: 'Ce que le suivi ne fait pas',
        puces: [
          'Il lit ce que le portail affiche : si mahakim est indisponible ou n’a pas encore publié un acte, MalafiPro ne peut pas le voir. Pour un acte urgent, vérifiez aussi sur le portail.',
          'Le délai affiché est une aide au suivi, calculé à partir des actes publiés. La vérification de la date reste celle de l’avocat.',
          'Seuls les dossiers que vous ajoutez sont suivis.',
        ],
      },
      faq: [
        { q: 'Quel logiciel utiliser pour le suivi mahakim ?', r: `Le portail officiel mahakim.ma suffit pour consulter un dossier à la fois. Pour suivre automatiquement tous les dossiers d’un cabinet, il faut un logiciel comme MalafiPro, conçu pour les avocats au Maroc et gratuit jusqu’à ${PRIX.gratuit.dossiers} dossiers.` },
        { q: 'MalafiPro est-il un service du ministère de la Justice ?', r: 'Non. MalafiPro est un logiciel privé et indépendant. Le service officiel est le portail mahakim.ma.' },
        { q: 'Faut-il donner mon compte mahakim ?', r: 'Non. Le numéro du dossier et le tribunal suffisent : MalafiPro lit les informations publiques affichées sur le portail.' },
        { q: 'À quelle fréquence mes dossiers sont-ils vérifiés ?', r: 'Au moins une fois par jour, et plusieurs fois par jour pour les dossiers à enjeu. Ces fréquences peuvent évoluer.' },
        { q: 'Quels actes sont détectés ?', r: 'Jugements, ordonnances, mises en délibéré, renvois (simples, pour expertise ou pour notification), notifications et significations.' },
        { q: 'Mes collaborateurs voient-ils les mêmes dossiers ?', r: 'Oui, dès l’offre Essentiel (un avocat et une secrétaire) ou avec Cabinet : l’équipe partage les dossiers, chaque membre selon les droits que le responsable lui accorde.' },
        { q: 'Peut-on suivre des dossiers gratuitement ?', r: `Oui : l’offre gratuite suit ${PRIX.gratuit.dossiers} dossiers, avec les délais et les alertes, sans limite de durée.` },
      ],
      voir: ['alertes', 'clients', 'assistant'],
    },
    ar: {
      nav: 'متابعة محاكم',
      resume: 'ملفاتكم تُفحص على بوابة محاكم عدة مرات في اليوم، دون أن تفتحوها.',
      titre: 'برنامج تتبع ملفات محاكم للمحامين بالمغرب | ملفاتي',
      description: 'برنامج تتبع ملفات محاكم للمحامين: فحص تلقائي لكل ملفاتكم، الجلسات والإجراءات الجديدة والآجال، وتنبيهات واتساب. مجاني حتى 5 ملفات.',
      h1: 'تتبع ملفات محاكم: برنامج يفحص كل ملفاتكم بدلاً عنكم',
      pastille: 'متابعة الملفات',
      lead: 'ملفاتي يقرأ عنكم المعطيات العمومية لملفاتكم في بوابة محاكم ويخبركم بكل إجراء جديد. تُدخلون رقم الملف والمحكمة فقط، دون تسليم حسابكم في محاكم لأي جهة.',
      blocs: [
        {
          h2: 'ملفاتي وبوابة محاكم الرسمية',
          intro: 'بوابة محاكم خدمة عمومية مجانية تابعة لوزارة العدل للاطلاع على الملفات. أما ملفاتي فبرنامج خاص ومستقل موجّه للمحامين: يقرأ عنكم المعطيات العمومية التي تعرضها البوابة، لكل ملفاتكم دفعة واحدة، ويربطها بأجندتكم وموكليكم وتنبيهاتكم.',
          lien: { href: 'https://www.mahakim.ma', texte: 'الدخول إلى بوابة محاكم الرسمية mahakim.ma' },
        },
        {
          h2: 'لماذا تأخذ المتابعة اليدوية كل هذا الوقت',
          intro: 'من يترافع أمام عدة محاكم يفتح البوابة عشرات المرات في الأسبوع. وقد يُنشر تأجيل أو تبليغ في آخر النهار فيمرّ دون أن يُلاحَظ، مع أنه قد يغيّر موعد الجلسة أو يبدأ معه أجل.',
        },
        {
          h2: 'كيف يتابع ملفاتي ملفاً من ملفاتكم',
          cartes: [
            { h3: 'تضيفون الملف', texte: 'رقم الملف والمحكمة، لا غير. تشمل المتابعة المحاكم الابتدائية ومحاكم الاستئناف.' },
            { h3: 'الفحص يتم وحده', texte: 'يُعاد فحص كل ملف مرة في اليوم على الأقل، ويتكرر أكثر كلما ارتفع الرهان: أجل قريب، أو حكم حديث، أو جلسة وشيكة.' },
            { h3: 'كل إجراء يُقرأ ويُصنَّف', texte: 'حكم، أمر، حجز للمداولة، تأجيل، تبليغ: يتعرّف ملفاتي على نوع الإجراء ويستخرج منه عند الإمكان أجلاً تراقبونه.' },
            { h3: 'ويصلكم التنبيه', texte: 'في التطبيق وعلى واتساب، حسب إعداداتكم.' },
          ],
        },
        {
          h2: 'آجال «عليكم» وآجال «على الخصم»',
          intro: 'حدّدوا ما إذا كان موكلكم مدعياً أو مدعى عليه. فيفصل ملفاتي الآجال التي تسري ضدكم، وتظهر مع زر للإجراء، عن آجال الخصم التي تبقى تحت المراقبة دون إزعاجكم.',
        },
        {
          h2: 'تتبع ملفات محاكم يدوياً أو ببرنامج: ما الفرق؟',
          intro: 'لملف أو ملفين، تكفي البوابة الرسمية وهي مجانية. ويصبح البرنامج مفيداً حين تكثر ملفات المكتب ويتعذّر فتحها واحداً واحداً.',
          tableau: {
            entetes: ['ما تقومون به', 'في بوابة محاكم', 'مع ملفاتي'],
            lignes: [
              ['الاطلاع على ملف', 'تعيدون إدخال الرقم والمحكمة', 'يُسجَّل الملف مرة واحدة'],
              ['فحص كل الملفات', 'واحداً واحداً', 'تلقائياً، مرة في اليوم على الأقل'],
              ['معرفة الجديد', 'تقارنون مع آخر زيارة', 'يظهر الجديد في التطبيق وعلى واتساب'],
              ['ضبط الجلسات', 'تنقلونها إلى أجندتكم', 'تُسجَّل في أجندة المكتب'],
              ['مراقبة أجل الطعن', 'تحسبونه بأنفسكم', 'يُقترح انطلاقاً من تاريخ التبليغ، ويتحقق منه المحامي'],
              ['العمل ضمن فريق', 'كل واحد يبحث وحده', 'يتقاسم الفريق الملفات نفسها'],
            ],
          },
        },
        {
          h2: 'كيف تختارون برنامجاً لتتبع ملفات محاكم؟',
          intro: 'قبل أن تأتمنوا أي برنامج على ملفاتكم، اطرحوا هذه الأسئلة على صاحبه، ونحن منهم.',
          puces: [
            'هل يجب تسليم حسابي في محاكم؟ مع ملفاتي لا: يكفي رقم الملف والمحكمة.',
            'هل يخبركم البرنامج حين يتعذّر فحص ملف؟ يعرض ملفاتي تاريخ آخر قراءة لكل ملف.',
            'ما المحاكم المشمولة؟ المحاكم الابتدائية والتجارية والإدارية ومحاكم الاستئناف الموجودة في البوابة.',
            'هل أسترجع معطياتي إن توقفت؟ يبقى التصدير ممكناً حتى بعد انتهاء الاشتراك.',
            'هل الواجهة بالعربية والفرنسية؟ نعم، ويختار كل مستعمل لغته.',
          ],
        },
        {
          h2: 'كم يكلّف تتبع ملفات محاكم مع ملفاتي؟',
          intro: `العرض المجاني يتابع ${PRIX.gratuit.dossiers} ملفات بلا مدة محددة. ويتابع عرض «أساسي» ${PRIX.solo.dossiers} ملف مقابل ${PRIX.solo.mois} درهماً في الشهر، وثمن عرض «مكتب» ${PRIX.cabinet.mois} درهماً في الشهر. أما البوابة الرسمية فتبقى مجانية للجميع.`,
        },
        {
          h2: 'تبحثون عن ملف واحد الآن؟',
          intro: 'إن كنتم من المتقاضين أو تريدون العثور على قضية واحدة، فلستم بحاجة إلى برنامج. مساعدنا المجاني يقرأ رقم الملف ويدلّكم على المحكمة التي تختارونها في mahakim.ma.',
          interne: { href: cheminMahakim('ar'), texte: 'تتبع ملف في محاكم برقمه' },
        },
      ],
      limites: {
        h2: 'ما لا يفعله ملفاتي',
        puces: [
          'يقرأ ما تعرضه البوابة: إن تعذّر الولوج إلى محاكم أو لم يُنشر الإجراء بعد، لا يستطيع ملفاتي رؤيته. في الإجراء المستعجل، تحقّقوا أيضاً في البوابة نفسها.',
          'الأجل المعروض وسيلة مساعدة تُحسب من الإجراءات المنشورة، ويبقى التحقق النهائي من التاريخ للمحامي.',
          'لا تُتابَع إلا الملفات التي تضيفونها.',
        ],
      },
      faq: [
        { q: 'ما البرنامج المناسب لتتبع ملفات محاكم؟', r: `بوابة محاكم الرسمية تكفي للاطلاع على ملف واحد. ولمتابعة كل ملفات المكتب تلقائياً تحتاجون إلى برنامج مثل ملفاتي، الموجّه للمحامين بالمغرب والمجاني حتى ${PRIX.gratuit.dossiers} ملفات.` },
        { q: 'هل ملفاتي خدمة تابعة لوزارة العدل؟', r: 'لا. ملفاتي برنامج خاص ومستقل. الخدمة الرسمية هي بوابة محاكم mahakim.ma.' },
        { q: 'هل أحتاج إلى تسليم حسابي في محاكم؟', r: 'لا. يكفي رقم الملف والمحكمة، ونقرأ المعطيات العمومية كما تظهر في البوابة.' },
        { q: 'كم مرة تُفحص ملفاتي؟', r: 'مرة في اليوم على الأقل، وعدة مرات في اليوم للملفات التي فيها رهان. وقد تتغير هذه الوتيرة.' },
        { q: 'ما الإجراءات التي يتعرّف عليها؟', r: 'الأحكام والأوامر، وحجز الملف للمداولة، والتأجيلات (العادي أو لإجراء خبرة أو للتبليغ)، والتبليغات.' },
        { q: 'هل يرى زملائي في المكتب الملفات نفسها؟', r: 'نعم، ابتداءً من عرض «أساسي» (محامٍ وكاتب) أو مع «مكتب»: يتقاسم الفريق الملفات، وكل عضو بحسب الصلاحيات التي يمنحها له المسؤول.' },
        { q: 'هل يمكن متابعة الملفات مجاناً؟', r: `نعم: العرض المجاني يتابع ${PRIX.gratuit.dossiers} ملفات مع الآجال والتنبيهات، بلا مدة محددة.` },
      ],
      voir: ['alertes', 'clients', 'assistant'],
    },
  },

  // ───────────────────────────── Alertes WhatsApp et agenda ─────────────────────────────
  alertes: {
    fr: {
      nav: 'Alertes WhatsApp',
      resume: 'Un message avant chaque audience et chaque délai, avec des heures calmes.',
      titre: 'Alertes WhatsApp pour audiences et délais | MalafiPro',
      description: `Recevez sur WhatsApp l’alerte d’une audience ou d’un délai qui approche, avec des heures calmes que vous choisissez. Agenda inclus. Compte gratuit pour commencer.`,
      h1: 'Une alerte WhatsApp avant chaque audience et chaque délai',
      pastille: 'Alertes et agenda',
      lead: 'MalafiPro vous prévient sur WhatsApp et dans l’application quand un acte apparaît, qu’une audience approche ou qu’un délai court. Vous choisissez quoi recevoir, où, et à quelle heure.',
      blocs: [
        {
          h2: 'Ce que vous recevez',
          cartes: [
            { h3: 'Un nouvel acte', texte: 'Jugement, audience ou autre événement détecté sur mahakim : le message donne le numéro du dossier et le tribunal.' },
            { h3: 'Un nouveau délai', texte: 'Quand MalafiPro calcule un délai à partir d’un acte, vous en êtes informé.' },
            { h3: 'Des rappels avant l’échéance', texte: 'Par défaut à 7, 3 et 1 jours, puis le jour même. Vous pouvez modifier ces rappels, jusqu’à six.' },
            { h3: 'L’alerte des 48 dernières heures', texte: 'Elle est toujours active : elle ne peut pas être désactivée, et elle passe même pendant vos heures calmes.' },
            { h3: 'Le point du matin', texte: 'Ce qui est apparu la nuit dans vos dossiers, en un seul message, avec le nombre d’audiences du jour. Par défaut à 7 h. Rien de nouveau, aucun message.' },
          ],
        },
        {
          h2: 'Vous gardez la main',
          intro: 'Pour chaque type d’alerte (nouvel acte, jugement, audience, nouveau délai, délais de l’adversaire), vous choisissez WhatsApp, l’application, ou les deux.',
          puces: [
            'Heures calmes : de 21 h à 7 h par défaut, vous pouvez changer la plage. Les messages WhatsApp sont mis en attente puis envoyés ensuite.',
            'Les délais de l’adversaire restent visibles dans l’application, sans message WhatsApp par défaut.',
            'Votre numéro est vérifié par un code reçu sur WhatsApp avant tout envoi.',
          ],
        },
        {
          h2: 'Des messages discrets',
          intro: 'Les messages WhatsApp portent le numéro du dossier et le tribunal, pas le nom des parties. Chaque alerte est aussi conservée dans l’application, au cas où un message n’arriverait pas.',
        },
        {
          h2: 'L’agenda des audiences et des délais',
          intro: 'Une vue par semaine ou par mois rassemble vos audiences, vos délais (à vous ou à l’adversaire) et les rendez-vous que vous ajoutez, sur ordinateur comme sur mobile.',
          image: { src: '/landing/ecrans/agenda-fr-3012-1200.webp', alt: 'Agenda des audiences et délais du mois de décembre', w: 1200, h: 1170, legende: 'L’agenda : audiences, délais et rendez-vous' },
        },
      ],
      limites: {
        h2: 'Ce qu’il faut savoir',
        puces: [
          'Les alertes WhatsApp partent vers le numéro donné à l’inscription. Vérifiez-le : un numéro erroné ne vous préviendra pas.',
          'Les alertes sont une aide : elles ne remplacent pas votre propre vérification des délais.',
        ],
      },
      faq: [
        { q: 'Les alertes WhatsApp révèlent-elles le nom de mes clients ?', r: 'Non : le message donne le numéro du dossier et le tribunal, sans le nom des parties.' },
        { q: 'Puis-je couper les alertes la nuit ?', r: 'Oui. Les heures calmes sont réglables ; seule l’alerte des 48 dernières heures avant un délai à agir passe quand même.' },
        { q: 'Que contient le point du matin ?', r: 'Les jugements, audiences, renvois et délais apparus depuis le dernier message. Il n’est pas envoyé s’il n’y a rien de nouveau, et vous choisissez son heure.' },
        { q: 'Les délais de l’adversaire déclenchent-ils des messages ?', r: 'Par défaut ils apparaissent dans l’application sans message WhatsApp. Vous pouvez changer ce réglage.' },
        { q: 'Que se passe-t-il si je n’ai pas vérifié mon numéro ?', r: 'Les alertes arrivent sur le numéro donné à l’inscription. La vérification, depuis vos paramètres, ajoute les codes de connexion et de mot de passe par WhatsApp.' },
      ],
      voir: ['suivi', 'assistant', 'clients'],
    },
    ar: {
      nav: 'تنبيهات واتساب',
      resume: 'رسالة قبل كل جلسة وكل أجل، وبساعات هدوء تختارونها.',
      titre: 'تنبيهات واتساب للجلسات والآجال | ملفاتي',
      description: `تنبيه على واتساب قبل الجلسة وقبل آخر أجل، بساعات هدوء تختارونها، مع أجندة للجلسات. ابدؤوا بحساب مجاني.`,
      h1: 'تنبيه على واتساب قبل كل جلسة وقبل كل أجل',
      pastille: 'التنبيهات والأجندة',
      lead: 'ينبّهكم ملفاتي على واتساب وفي التطبيق حين يظهر إجراء جديد، أو تقترب جلسة، أو يسري أجل. وأنتم تحدّدون ما تتلقونه، وأين، وفي أي ساعة.',
      blocs: [
        {
          h2: 'ما الذي يصلكم',
          cartes: [
            { h3: 'إجراء جديد', texte: 'حكم أو جلسة أو أي إجراء آخر يُرصد في محاكم: تتضمن الرسالة رقم الملف والمحكمة.' },
            { h3: 'أجل جديد', texte: 'حين يحسب ملفاتي أجلاً انطلاقاً من إجراء، يخبركم به.' },
            { h3: 'تذكيرات قبل الأجل', texte: 'افتراضياً قبل 7 أيام و3 أيام ويوم واحد، ثم يوم الأجل نفسه. ويمكنكم تغييرها، حتى ستة تذكيرات.' },
            { h3: 'تنبيه الـ48 ساعة الأخيرة', texte: 'يعمل دائماً ولا يمكن إيقافه، ويصلكم حتى خلال ساعات الهدوء.' },
            { h3: 'نظرة الصباح', texte: 'ما ظهر ليلاً في ملفاتكم في رسالة واحدة، مع عدد جلسات اليوم. افتراضياً عند السابعة صباحاً. لا جديد، لا رسالة.' },
          ],
        },
        {
          h2: 'الاختيار بيدكم',
          intro: 'لكل نوع من التنبيهات (إجراء جديد، حكم، جلسة، أجل جديد، آجال الخصم) تختارون واتساب أو التطبيق أو الاثنين معاً.',
          puces: [
            'ساعات الهدوء: من 21:00 إلى 07:00 افتراضياً، ويمكنكم تغيير المدة. تبقى رسائل واتساب في الانتظار ثم تُرسل بعدها.',
            'آجال الخصم تظهر في التطبيق، دون رسالة واتساب افتراضياً.',
            'يُتحقق من رقمكم برمز يصلكم على واتساب قبل أي إرسال.',
          ],
        },
        {
          h2: 'رسائل تحفظ سرّية الموكلين',
          intro: 'تحمل رسائل واتساب رقم الملف والمحكمة، دون أسماء الأطراف. وكل تنبيه يُحفظ أيضاً داخل التطبيق، تحسباً لأي رسالة لا تصل.',
        },
        {
          h2: 'أجندة الجلسات والآجال',
          intro: 'عرض بالأسبوع أو بالشهر يجمع جلساتكم وآجالكم (عليكم أو على الخصم) والمواعيد التي تضيفونها، على الحاسوب وعلى الهاتف.',
          image: { src: '/landing/ecrans/agenda-ar-3012-1200.webp', alt: 'أجندة الجلسات والآجال لشهر دجنبر', w: 1200, h: 1170, legende: 'الأجندة: الجلسات والآجال والمواعيد' },
        },
      ],
      limites: {
        h2: 'ما يجب أن تعرفوه',
        puces: [
          'تُرسل تنبيهات واتساب إلى الرقم المسجّل عند التسجيل. تأكدوا منه: الرقم الخاطئ لن ينبّهكم.',
          'التنبيهات وسيلة مساعدة، ولا تعوّض تحقّقكم الشخصي من الآجال.',
        ],
      },
      faq: [
        { q: 'هل تكشف رسائل واتساب أسماء موكليّ؟', r: 'لا. تتضمن الرسالة رقم الملف والمحكمة فقط، دون أسماء الأطراف.' },
        { q: 'هل يمكنني إيقاف التنبيهات ليلاً؟', r: 'نعم، ساعات الهدوء قابلة للتعديل. ويستثنى فقط تنبيه الـ48 ساعة الأخيرة قبل أجل يلزمكم التحرك فيه.' },
        { q: 'ماذا تتضمن نظرة الصباح؟', r: 'الأحكام والجلسات والتأجيلات والآجال التي ظهرت منذ آخر رسالة. لا تُرسل إن لم يوجد جديد، وتختارون ساعتها.' },
        { q: 'هل تُرسل رسائل عن آجال الخصم؟', r: 'افتراضياً تظهر في التطبيق دون رسالة واتساب، ويمكنكم تغيير هذا الإعداد.' },
        { q: 'ماذا لو لم أتحقق من رقمي؟', r: 'تصلكم التنبيهات على الرقم المسجّل عند التسجيل. والتحقق منه، من الإعدادات، يضيف رموز الدخول واسترجاع كلمة المرور عبر واتساب.' },
      ],
      voir: ['suivi', 'assistant', 'clients'],
    },
  },

  // ───────────────────────────── Gestion des clients ─────────────────────────────
  clients: {
    fr: {
      nav: 'Gestion des clients',
      resume: 'Fiche client, dossiers liés, historique, et contrôle des noms proches avant d’accepter une affaire.',
      titre: 'Gestion des clients d’un cabinet d’avocat | MalafiPro',
      description: 'Fiche client, dossiers liés, historique des échanges et signal en cas de nom proche d’un client ou d’un adversaire. Pour avocats seuls et cabinets.',
      h1: 'Chaque client, ses dossiers et vos échanges au même endroit',
      pastille: 'Gestion des clients',
      lead: 'MalafiPro réunit pour chaque client sa fiche, ses dossiers, l’historique de vos échanges et ses factures. Avant d’accepter une nouvelle affaire, un contrôle des noms proches vous aide à repérer un possible conflit d’intérêts.',
      blocs: [
        {
          h2: 'Une fiche par client',
          cartes: [
            { h3: 'Identité et coordonnées', texte: 'Personne ou société : nom ou raison sociale, CIN, ICE, registre de commerce, représentant, téléphone, e-mail et adresse.' },
            { h3: 'Dossiers liés', texte: 'Rattachez les dossiers au client : vous retrouvez sur un seul écran tout ce que vous traitez pour lui.' },
            { h3: 'Historique des échanges', texte: 'Consignez vos échanges avec le client pour retrouver l’historique d’un coup d’œil avant de le rappeler.' },
            { h3: 'Factures et règlements', texte: 'Les factures et les règlements du client sont rattachés à sa fiche.' },
          ],
          image: { src: '/landing/ecrans/fiche-client-fr-3012-1200.webp', alt: 'Écran fiche client : dossiers, factures, règlements', w: 1200, h: 1200, legende: 'La fiche client : dossiers, factures et règlements' },
        },
        {
          h2: 'Un contrôle avant d’accepter une affaire',
          intro: 'Saisissez un nom, trois lettres au minimum : MalafiPro cherche parmi vos clients et parmi les adversaires de vos dossiers les noms proches, et vous montre les dossiers concernés.',
          puces: [
            'Il porte sur les clients et les dossiers de votre équipe.',
            'C’est un signal, pas une décision : c’est à l’avocat d’apprécier s’il existe un conflit.',
          ],
        },
        {
          h2: 'Pour un cabinet à plusieurs',
          intro: 'L’offre Cabinet accueille jusqu’à dix utilisateurs : avocats, secrétariat, associé gérant. Chacun a un rôle, et le responsable peut retirer certains droits, comme celui de supprimer ou d’archiver des dossiers, aux membres de son choix.',
        },
      ],
      limites: {
        h2: 'Ce que le contrôle ne fait pas',
        puces: [
          'Il repose sur ce que vous avez saisi : un client ou un adversaire jamais enregistré ne peut pas être trouvé.',
          'Il n’applique aucune règle de déontologie à votre place.',
        ],
      },
      faq: [
        { q: 'Comment fonctionne la détection de conflit ?', r: 'En saisissant un nom, vous voyez les clients et les adversaires de vos dossiers dont le nom est proche, avec les dossiers concernés.' },
        { q: 'Puis-je lier un client à plusieurs dossiers ?', r: 'Oui, et vous pouvez retirer un lien sans supprimer ni le client ni le dossier.' },
        { q: 'Mes collaborateurs voient-ils tous mes clients ?', r: 'Les clients et les dossiers sont partagés au sein de l’équipe du cabinet ; chaque membre agit selon les droits qui lui sont accordés.' },
        { q: 'Puis-je exporter mes données ?', r: 'Oui. Vous pouvez demander l’export de vos données depuis votre compte.' },
      ],
      voir: ['facturation', 'suivi', 'actes'],
    },
    ar: {
      nav: 'إدارة الموكلين',
      resume: 'بطاقة لكل موكل بملفاته وسجل تواصله، وفحص الأسماء المتقاربة قبل قبول قضية.',
      titre: 'برنامج إدارة الموكلين للمحامي | ملفاتي',
      description: 'بطاقة لكل موكل بملفاته وسجل التواصل معه وفواتيره، وتنبيه عند وجود اسم قريب من موكل أو خصم في ملفاتكم. للمحامي المنفرد وللمكتب.',
      h1: 'كل موكل بملفاته وسجل التواصل معه في مكان واحد',
      pastille: 'إدارة الموكلين',
      lead: 'يجمع ملفاتي لكل موكل بطاقته وملفاته وسجل تواصلكم معه وفواتيره. وقبل قبول قضية جديدة، يساعدكم فحص الأسماء المتقاربة على رصد احتمال تعارض المصالح.',
      blocs: [
        {
          h2: 'بطاقة لكل موكل',
          cartes: [
            { h3: 'الهوية ومعلومات الاتصال', texte: 'شخص ذاتي أو شركة: الاسم أو التسمية، بطاقة التعريف، المعرّف المشترك للمقاولة (ICE)، السجل التجاري، الممثل، الهاتف، البريد والعنوان.' },
            { h3: 'ملفات مرتبطة بالموكل', texte: 'اربطوا الملفات بموكلها، فتجدون في شاشة واحدة كل ما تتولونه من أجله.' },
            { h3: 'سجل التواصل', texte: 'دوّنوا مراسلاتكم مع الموكل لتطّلعوا على تاريخها بنظرة واحدة قبل الاتصال به.' },
            { h3: 'الفواتير والأداءات', texte: 'تُربط فواتير الموكل وأداءاته ببطاقته.' },
          ],
          image: { src: '/landing/ecrans/fiche-client-ar-3012-1200.webp', alt: 'شاشة بطاقة الموكل: الملفات والفواتير والأداءات', w: 1200, h: 1200, legende: 'بطاقة الموكل: الملفات والفواتير والأداءات' },
        },
        {
          h2: 'فحص قبل قبول القضية',
          intro: 'اكتبوا اسماً من ثلاثة أحرف فأكثر، فيبحث ملفاتي بين موكليكم وبين خصوم ملفاتكم عن الأسماء المتقاربة، ويعرض لكم الملفات المعنية.',
          puces: [
            'يشمل الفحص موكلي فريقكم وملفاته.',
            'هو إشارة وليس قراراً: للمحامي وحده تقدير وجود تعارض من عدمه.',
          ],
        },
        {
          h2: 'لمكتب فيه أكثر من محامٍ',
          intro: 'يستقبل عرض «مكتب» حتى عشرة مستعملين: محامون وكتابة وشريك مسيّر. لكل واحد دوره، وللمسؤول أن يسحب بعض الصلاحيات، كحذف الملفات أو أرشفتها، ممن يشاء.',
        },
      ],
      limites: {
        h2: 'ما لا يفعله الفحص',
        puces: [
          'يعتمد على ما أدخلتموه: موكل أو خصم لم يُسجَّل من قبل لا يمكن العثور عليه.',
          'لا يطبّق أي قاعدة من قواعد أخلاقيات المهنة نيابة عنكم.',
        ],
      },
      faq: [
        { q: 'كيف يعمل كشف التعارض؟', r: 'عند كتابة اسم، تظهر لكم الأسماء القريبة منه بين الموكلين وخصوم الملفات، مع الملفات المعنية.' },
        { q: 'هل أربط موكلاً بعدة ملفات؟', r: 'نعم، ويمكنكم فك الربط دون حذف الموكل ولا الملف.' },
        { q: 'هل يرى زملائي كل موكليّ؟', r: 'يُتقاسم الموكلون والملفات داخل فريق المكتب، وكل عضو يتصرف بحسب الصلاحيات الممنوحة له.' },
        { q: 'هل يمكنني تصدير بياناتي؟', r: 'نعم، يمكنكم طلب تصدير بياناتكم من حسابكم.' },
      ],
      voir: ['facturation', 'suivi', 'actes'],
    },
  },

  // ───────────────────────────── Facturation et honoraires ─────────────────────────────
  facturation: {
    fr: {
      nav: 'Facturation',
      resume: 'Factures numérotées, avoirs, règlements et synthèse de ce qui reste à encaisser.',
      titre: 'Facturation et suivi des honoraires d’avocat | MalafiPro',
      description: `Factures numérotées, règlements et reste à payer par client et par dossier. Suivez vos honoraires sans cahier ni tableur. Compte gratuit pour commencer.`,
      h1: 'Vos honoraires, factures et règlements, client par client',
      pastille: 'Facturation',
      lead: 'MalafiPro prépare vos factures et notes d’honoraires, enregistre les règlements et les provisions, et vous montre ce qui reste à encaisser.',
      blocs: [
        {
          h2: 'De la facture au règlement',
          cartes: [
            { h3: 'Un en-tête à votre nom', texte: 'Renseignez une fois votre identité professionnelle : barreau, adresse, ICE, identifiant fiscal, taxe professionnelle, RIB et pied de page. Elle figure sur chaque facture.' },
            { h3: 'Brouillon, puis émission', texte: 'Vous préparez la facture en brouillon, puis vous l’émettez : le numéro est attribué à ce moment, dans une série annuelle continue.' },
            { h3: 'Une facture émise ne se modifie pas', texte: 'Pour la corriger, vous l’annulez par un avoir : la trace reste claire.' },
            { h3: 'Totaux calculés', texte: 'Montants hors taxes, TVA et TTC sont calculés à partir des lignes de la facture.' },
            { h3: 'Règlements et provisions', texte: 'Chaque paiement est enregistré et rattaché à une facture, ou conservé comme provision non imputée.' },
          ],
          image: { src: '/landing/ecrans/facture-fr-3012-1200.webp', alt: 'Écran facture numérotée avec règlements', w: 1200, h: 1224, legende: 'Une facture numérotée avec ses règlements' },
        },
        {
          h2: 'Savoir ce qui reste à encaisser',
          intro: 'La synthèse de l’année montre ce que vous avez facturé, ce que vous avez encaissé et ce qui reste impayé, mois par mois, avec la liste des factures non soldées.',
        },
        {
          h2: 'Du dossier à la facture',
          intro: 'La convention d’honoraires, le reçu de provision et la note d’honoraires se préparent depuis le dossier de travail. C’est la fonction de rédaction d’actes, décrite sur une page à part.',
        },
      ],
      limites: {
        h2: 'Ce qu’il faut savoir',
        puces: [
          'Les mentions obligatoires d’une facture dépendent de votre situation fiscale : faites-les valider par votre comptable avant d’émettre vos premières factures.',
          'MalafiPro ne tient pas votre comptabilité : il suit vos factures et vos encaissements.',
        ],
      },
      faq: [
        { q: 'Puis-je corriger une facture déjà émise ?', r: 'Non : une facture émise ne se modifie pas. On l’annule par un avoir, puis on en émet une nouvelle si nécessaire.' },
        { q: 'La numérotation est-elle automatique ?', r: 'Oui. Le numéro est attribué à l’émission, dans une série annuelle continue propre à votre cabinet.' },
        { q: 'Mon secrétariat peut-il annuler une facture ?', r: 'L’annulation d’une facture et la suppression d’un règlement exigent le droit de suppression, que le responsable du cabinet peut retirer à un membre.' },
        { q: 'Puis-je facturer une société ?', r: 'Oui : la fiche client prévoit l’ICE, le registre de commerce et l’identifiant fiscal d’une société.' },
        { q: 'Comment suivre les provisions ?', r: 'Un règlement non rattaché à une facture est conservé comme provision non imputée, visible dans la synthèse.' },
      ],
      voir: ['clients', 'actes', 'alertes'],
    },
    ar: {
      nav: 'الفوترة',
      resume: 'فواتير مرقمة وفواتير دائنة وأداءات، وخلاصة لما بقي للتحصيل.',
      titre: 'فواتير المحامي وتتبع الأتعاب | ملفاتي',
      description: `فواتير مرقمة وتسبيقات وباقٍ للأداء لكل موكل ولكل ملف، لتتبعوا أتعابكم دون دفتر أو جدول. ابدؤوا بحساب مجاني.`,
      h1: 'أتعابكم وفواتيركم وأداءات موكليكم في مكان واحد',
      pastille: 'الفوترة',
      lead: 'يُعدّ ملفاتي فواتيركم ومذكرات أتعابكم، ويسجّل الأداءات والتسبيقات، ويريكم ما بقي للتحصيل.',
      blocs: [
        {
          h2: 'من الفاتورة إلى الأداء',
          cartes: [
            { h3: 'ترويسة باسمكم', texte: 'تُدخلون هويتكم المهنية مرة واحدة: الهيئة، العنوان، المعرّف المشترك للمقاولة (ICE)، المعرّف الجبائي، الضريبة المهنية، الحساب البنكي وتذييل الصفحة. وتظهر في كل فاتورة.' },
            { h3: 'مسودة ثم إصدار', texte: 'تُعدّون الفاتورة مسودةً ثم تُصدرونها: يُمنح الرقم عند الإصدار ضمن سلسلة سنوية متصلة.' },
            { h3: 'الفاتورة الصادرة لا تُعدَّل', texte: 'لتصحيحها تُلغونها بفاتورة دائنة، فيبقى الأثر واضحاً.' },
            { h3: 'مجاميع محسوبة', texte: 'تُحسب المبالغ دون احتساب الرسوم، والضريبة على القيمة المضافة، والمبلغ الإجمالي من بنود الفاتورة.' },
            { h3: 'الأداءات والتسبيقات', texte: 'يُسجَّل كل أداء ويُربط بفاتورة، أو يُحفظ كتسبيق غير مخصَّص بعد.' },
          ],
          image: { src: '/landing/ecrans/facture-ar-3012-1200.webp', alt: 'شاشة فاتورة مرقمة مع الأداءات', w: 1200, h: 1224, legende: 'فاتورة مرقمة مع أداءاتها' },
        },
        {
          h2: 'اعرفوا ما بقي للتحصيل',
          intro: 'تعرض خلاصة السنة ما فوترتموه وما حصّلتموه وما بقي غير مؤدّى، شهراً بشهر، مع لائحة الفواتير غير المسدّدة.',
        },
        {
          h2: 'من الملف إلى الفاتورة',
          intro: 'تُعدّ اتفاقية الأتعاب ووصل التسبيق ومذكرة الأتعاب من ملف العمل. وهذه من وظائف تحرير الوثائق، وتجدونها في صفحة مستقلة.',
        },
      ],
      limites: {
        h2: 'ما يجب أن تعرفوه',
        puces: [
          'البيانات الإلزامية في الفاتورة تتوقف على وضعكم الجبائي، فاعرضوها على محاسبكم قبل إصدار أولى فواتيركم.',
          'ملفاتي لا يمسك محاسبتكم: هو يتتبع فواتيركم وتحصيلاتكم.',
        ],
      },
      faq: [
        { q: 'هل أصحّح فاتورة صدرت؟', r: 'لا، الفاتورة الصادرة لا تُعدَّل. تُلغى بفاتورة دائنة، ثم تُصدر فاتورة جديدة عند الحاجة.' },
        { q: 'هل الترقيم تلقائي؟', r: 'نعم، يُمنح الرقم عند الإصدار ضمن سلسلة سنوية متصلة خاصة بمكتبكم.' },
        { q: 'هل تستطيع الكتابة إلغاء فاتورة؟', r: 'إلغاء الفاتورة وحذف أي أداء يتطلبان صلاحية الحذف، وللمسؤول عن المكتب أن يسحبها من أي عضو.' },
        { q: 'هل أفوتر شركة؟', r: 'نعم، فبطاقة الموكل تتضمن المعرّف المشترك للمقاولة (ICE) والسجل التجاري والمعرّف الجبائي للشركة.' },
        { q: 'كيف أتتبع التسبيقات؟', r: 'الأداء غير المرتبط بفاتورة يُحفظ كتسبيق غير مخصَّص، ويظهر في الخلاصة.' },
      ],
      voir: ['clients', 'actes', 'alertes'],
    },
  },

  // ───────────────────────────── Assistant juridique IA ─────────────────────────────
  assistant: {
    fr: {
      nav: 'Assistant IA',
      resume: 'Des réponses en arabe qui citent les textes, et un résumé de dossier avant l’audience.',
      titre: 'Assistant juridique IA en arabe pour avocats | MalafiPro',
      description: 'Posez vos questions comme à un confrère : réponses en arabe avec les textes cités, que vous vérifiez. Résumé de dossier et mémoire de vos préférences.',
      h1: 'Un assistant juridique en arabe, qui cite ses sources',
      pastille: 'Intelligence artificielle',
      lead: 'L’assistant de MalafiPro répond à vos questions juridiques en arabe et affiche les articles sur lesquels il s’appuie, pour que vous les ouvriez et les vérifiiez. Il peut aussi s’appuyer sur l’état de vos dossiers.',
      blocs: [
        {
          h2: 'Ce qu’il fait pour vous',
          cartes: [
            { h3: 'Répondre avec les textes', texte: 'Les articles cités dans la réponse s’affichent comme sources ; ceux qui ne sont pas utilisés ne sont pas montrés.' },
            { h3: 'Parler de vos dossiers', texte: 'Posez une question sur un dossier ou sur l’ensemble de votre portefeuille : l’assistant dispose d’une vue d’ensemble de vos dossiers.' },
            { h3: 'Résumer un dossier', texte: 'Un résumé court, les prochaines échéances et des points d’attention, à relire avant l’audience.' },
            { h3: 'Garder le fil', texte: 'Vos conversations sont conservées, et vous pouvez noter une réponse pour signaler qu’elle est utile ou fausse.' },
          ],
        },
        {
          h2: 'Une relecture avant que vous ne fassiez confiance',
          intro: 'Après la rédaction, une seconde passe automatique cherche les erreurs graves : demandes contradictoires, article d’un ancien texte rattaché à une loi récente, délai ou montant affirmé sans source, conclusion contraire aux sources. Quand elle en trouve, la réponse est corrigée.',
        },
        {
          h2: 'Une mémoire que vous contrôlez',
          intro: 'Vos préférences de rédaction, votre pratique, les corrections que vous apportez et vos formules favorites peuvent être mémorisées pour personnaliser les réponses. Vous les consultez, les modifiez, les supprimez, ou vous mettez la mémoire en pause. Une règle mémorisée ne contient ni nom, ni numéro de dossier, ni montant.',
        },
      ],
      limites: {
        h2: 'Ce qu’il faut garder en tête',
        puces: [
          'L’assistant peut se tromper. Ouvrez les articles cités et vérifiez-les avant de vous en servir.',
          'Un texte très récent peut ne pas encore figurer dans ses sources : contrôlez toujours la version en vigueur.',
          'La relecture automatique est un filet de sécurité, pas une garantie : en cas de doute ou d’indisponibilité, la réponse reste affichée.',
          'Il ne remplace ni votre analyse ni votre responsabilité d’avocat.',
        ],
      },
      faq: [
        { q: 'L’assistant répond-il en arabe ?', r: 'Oui, ses réponses sont rédigées en arabe.' },
        { q: 'Sur quoi s’appuie-t-il ?', r: 'Sur des textes juridiques marocains qu’il consulte avant de répondre et qu’il cite lorsqu’il les utilise, et sur vos dossiers pour les questions qui les concernent.' },
        { q: 'Peut-il rédiger mes actes ?', r: 'La rédaction d’actes est une fonction à part, qui part des données du dossier : elle a sa propre page.' },
        { q: 'Peut-on contrôler ce qu’il mémorise ?', r: 'Oui. Vous voyez la liste, vous modifiez ou supprimez chaque élément, et vous pouvez mettre la mémoire en pause.' },
        { q: 'Dois-je vérifier ses réponses ?', r: 'Toujours. Les sources affichées servent précisément à cela.' },
      ],
      voir: ['actes', 'suivi', 'clients'],
    },
    ar: {
      nav: 'المساعد الذكي',
      resume: 'أجوبة بالعربية تحيل على النصوص، وتلخيص للملف قبل الجلسة.',
      titre: 'مساعد قانوني بالذكاء الاصطناعي للمحامي | ملفاتي',
      description: 'اسألوه كزميل: أجوبة بالعربية مع الإحالة على النصوص لتتحققوا بأنفسكم، وتلخيص للملف قبل الجلسة. القرار الأخير دائماً للمحامي.',
      h1: 'مساعد قانوني بالعربية يحيل على النصوص',
      pastille: 'الذكاء الاصطناعي',
      lead: 'يجيب مساعد ملفاتي عن أسئلتكم القانونية بالعربية ويعرض الفصول التي اعتمد عليها، لتفتحوها وتتحققوا منها. ويمكنه كذلك أن يستند إلى وضع ملفاتكم.',
      blocs: [
        {
          h2: 'ما يقدّمه لكم',
          cartes: [
            { h3: 'جواب مع النصوص', texte: 'تظهر الفصول المستشهَد بها في الجواب كمصادر، أما التي لم تُستعمل فلا تُعرض.' },
            { h3: 'حديث عن ملفاتكم', texte: 'اسألوا عن ملف بعينه أو عن مجمل ملفاتكم، فللمساعد نظرة عامة على ملفاتكم.' },
            { h3: 'تلخيص الملف', texte: 'ملخص قصير وآجال قادمة ونقاط تستحق الانتباه، تراجعونها قبل الجلسة.' },
            { h3: 'متابعة الحديث', texte: 'تُحفظ محادثاتكم، ويمكنكم تقييم الجواب لتنبيهوا إلى أنه مفيد أو خاطئ.' },
          ],
        },
        {
          h2: 'مراجعة قبل أن تعتمدوا الجواب',
          intro: 'بعد كتابة الجواب، تبحث مراجعة آلية ثانية عن الأخطاء الجسيمة: طلبات متناقضة، أو رقم فصل من نص قديم منسوب لقانون حديث، أو أجل أو مبلغ يُقدَّم بلا مصدر، أو استنتاج يخالف المصادر. وإذا وجدت خطأً صُحِّح الجواب.',
        },
        {
          h2: 'ذاكرة تتحكمون فيها',
          intro: 'يمكن حفظ تفضيلاتكم في التحرير وطبيعة عملكم وتصحيحاتكم وصيغكم المفضلة لتخصيص الأجوبة. تطّلعون عليها وتعدّلونها وتحذفونها، أو توقفون الذاكرة مؤقتاً. ولا يحتوي ما يُحفظ على اسم أو رقم ملف أو مبلغ.',
        },
      ],
      limites: {
        h2: 'ما يجب أن تبقوه في بالكم',
        puces: [
          'قد يخطئ المساعد. افتحوا الفصول المذكورة وتحققوا منها قبل الاعتماد عليها.',
          'قد لا يوجد نص حديث جداً بعدُ ضمن مصادره، فتأكدوا دائماً من النسخة الجارية.',
          'المراجعة الآلية شبكة أمان وليست ضماناً: عند الشك أو تعذّرها يبقى الجواب معروضاً.',
          'لا يعوّض تحليلكم ولا مسؤوليتكم كمحامين.',
        ],
      },
      faq: [
        { q: 'هل يجيب المساعد بالعربية؟', r: 'نعم، تُكتب أجوبته بالعربية.' },
        { q: 'على ماذا يعتمد؟', r: 'على نصوص قانونية مغربية يطّلع عليها قبل الجواب ويشير إليها حين يستعملها، وعلى ملفاتكم في الأسئلة التي تخصها.' },
        { q: 'هل يحرّر لي مقالاتي؟', r: 'تحرير الوثائق وظيفة مستقلة تنطلق من معطيات الملف، ولها صفحتها الخاصة.' },
        { q: 'هل أتحكم فيما يحفظه؟', r: 'نعم، ترون اللائحة وتعدّلون أو تحذفون كل عنصر، ويمكنكم إيقاف الذاكرة مؤقتاً.' },
        { q: 'هل أتحقق من أجوبته؟', r: 'دائماً. والمصادر المعروضة وُضعت لهذا الغرض.' },
      ],
      voir: ['actes', 'suivi', 'clients'],
    },
  },

  // ───────────────────────────── Rédaction d'actes ─────────────────────────────
  actes: {
    fr: {
      nav: 'Rédaction d’actes',
      resume: '23 types d’actes préparés depuis le dossier, modifiables par chat, exportés en Word.',
      titre: 'Rédiger vos actes d’avocat avec l’IA | MalafiPro',
      description: 'Requêtes, mémoires, mises en demeure, contrats : 23 types d’actes préparés depuis votre dossier, modifiés par chat et exportés en Word.',
      h1: 'Rédigez vos actes à partir du dossier, pas d’une page blanche',
      pastille: 'Rédaction d’actes',
      lead: 'MalafiPro prépare un premier jet de vos actes à partir des données du dossier : parties, tribunal, numéro, faits. Vous le relisez, le modifiez en discutant avec l’assistant, puis l’exportez en Word.',
      blocs: [
        {
          h2: 'Vingt-trois types d’actes',
          cartes: [
            { h3: 'Procédure', texte: 'Requête introductive, mémoire en défense, mémoire en réplique, requête d’appel, requête en référé, pourvoi en cassation, demande de notification d’un jugement, de copie exécutoire et d’exécution.' },
            { h3: 'Correspondance', texte: 'Mise en demeure, lettre de résiliation de contrat, lettre de fin de contrat de travail.' },
            { h3: 'Contrats', texte: 'Baux d’habitation et commerciaux, contrats de travail à durée indéterminée et déterminée, vente immobilière, vente de fonds de commerce, accord de confidentialité, reconnaissance de dette, procuration.' },
            { h3: 'Société', texte: 'Statuts de SARL et procès-verbal d’assemblée générale.' },
          ],
        },
        {
          h2: 'Un premier jet qui part de votre dossier',
          cartes: [
            { h3: 'Des champs préremplis', texte: 'Selon l’étape du dossier, MalafiPro vous propose les actes utiles et préremplit les champs avec les informations dont il dispose.' },
            { h3: 'Une modification par discussion', texte: 'Décrivez en langage naturel la correction voulue : l’assistant modifie le texte.' },
            { h3: 'Vos propres modèles', texte: 'Importez vos modèles Word : MalafiPro s’en inspire pour reprendre votre style de rédaction.' },
            { h3: 'Un export Word', texte: 'Le document s’exporte en Word pour les dernières retouches.' },
          ],
        },
        {
          h2: 'Le dossier de travail en un clic',
          intro: 'À partir d’un dossier, MalafiPro prépare les documents d’administration du cabinet : page de garde, convention d’honoraires, procuration, reçu de provision, bordereau de pièces, lettre d’information au client et note d’honoraires. Vous les téléchargez ensemble dans un fichier .zip.',
          image: { src: '/landing/ecrans/dossier-travail-fr-3012-1200.webp', alt: 'Écran dossier de travail : documents et actes', w: 1200, h: 1364, legende: 'Le dossier de travail : documents du cabinet et actes suggérés' },
        },
      ],
      limites: {
        h2: 'Ce qu’il faut savoir',
        puces: [
          'Le texte généré est un projet : relisez-le en entier avant de l’utiliser.',
          'Vérifiez les références légales citées avant tout dépôt, en particulier pour les textes récemment réformés.',
          'L’outil rédige ; l’avocat signe et engage sa responsabilité.',
        ],
      },
      faq: [
        { q: 'Puis-je utiliser mes propres modèles ?', r: 'Oui. Vous importez vos modèles Word et MalafiPro s’en sert pour reprendre votre style.' },
        { q: 'Dans quel format l’acte est-il exporté ?', r: 'En Word, pour pouvoir le retoucher comme n’importe quel document.' },
        { q: 'L’acte est-il prêt à être déposé ?', r: 'Non : c’est un premier jet à relire et à compléter. La vérification juridique reste celle de l’avocat.' },
        { q: 'Que contient le dossier de travail ?', r: 'Une page de garde, une convention d’honoraires, une procuration, un reçu de provision, un bordereau de pièces, une lettre d’information au client et une note d’honoraires.' },
        { q: 'En quelle langue sont rédigés les actes ?', r: 'Les types d’actes disponibles sont rédigés en arabe.' },
      ],
      voir: ['assistant', 'facturation', 'clients'],
    },
    ar: {
      nav: 'تحرير المقالات',
      resume: '23 نوعاً من الوثائق تنطلق من الملف، تعدّلونها بالمحادثة وتحمّلونها بصيغة Word.',
      titre: 'تحرير المقالات والإنذارات بالذكاء الاصطناعي | ملفاتي',
      description: 'مقال استئنافي، مذكرة جوابية، إنذار، عقود: 23 نوعاً من معطيات الملف، تعدّلونها بالمحادثة وتحمّلونها بصيغة Word.',
      h1: 'حرّروا مقالاتكم من معطيات الملف لا من صفحة بيضاء',
      pastille: 'تحرير الوثائق',
      lead: 'يعدّ ملفاتي مسودة أولى لوثائقكم انطلاقاً من معطيات الملف: الأطراف والمحكمة والرقم والوقائع. تراجعونها وتعدّلونها بمحادثة المساعد، ثم تحمّلونها بصيغة Word.',
      blocs: [
        {
          h2: 'ثلاثة وعشرون نوعاً من الوثائق',
          cartes: [
            { h3: 'المسطرة', texte: 'مقال افتتاحي، مذكرة جوابية، مذكرة تعقيبية، مقال استئنافي، مقال استعجالي، مقال الطعن بالنقض، وطلبات: تبليغ حكم، والحصول على نسخة تنفيذية، وتنفيذ حكم.' },
            { h3: 'المراسلات', texte: 'إنذار، ورسالة فسخ عقد، ورسالة إنهاء عقد الشغل.' },
            { h3: 'العقود', texte: 'كراء سكني وتجاري، وعقد شغل غير محدد المدة وآخر محدد المدة، وبيع عقار، وبيع أصل تجاري، واتفاقية عدم إفشاء، وإقرار بدين، ووكالة.' },
            { h3: 'الشركات', texte: 'النظام الأساسي لشركة ذات مسؤولية محدودة ومحضر جمع عام.' },
          ],
        },
        {
          h2: 'مسودة أولى تنطلق من ملفكم',
          cartes: [
            { h3: 'حقول معبّأة مسبقاً', texte: 'بحسب مرحلة الملف، يقترح عليكم ملفاتي الوثائق المفيدة ويعبّئ الحقول بما لديه من معطيات.' },
            { h3: 'تعديل بالمحادثة', texte: 'صفوا بلغتكم التعديل المطلوب، فيعدّل المساعد النص.' },
            { h3: 'نماذجكم الخاصة', texte: 'استوردوا نماذجكم بصيغة Word، فيستلهمها ملفاتي لاعتماد أسلوبكم في التحرير.' },
            { h3: 'تصدير إلى Word', texte: 'تُصدَّر الوثيقة بصيغة Word لإدخال اللمسات الأخيرة.' },
          ],
        },
        {
          h2: 'ملف العمل بنقرة واحدة',
          intro: 'من الملف، يعدّ ملفاتي وثائق تسيير المكتب: ورقة غلاف الملف، واتفاقية تحديد الأتعاب، ووكالة خاصة، ووصل تسلّم تسبيق، وحافظة مستندات، ورسالة إخبار الموكل، ومذكرة الأتعاب. وتحمّلونها معاً في ملف مضغوط.',
          image: { src: '/landing/ecrans/dossier-travail-ar-3012-1200.webp', alt: 'شاشة ملف العمل: وثائق المكتب والأعمال الإجرائية', w: 1200, h: 1364, legende: 'ملف العمل: وثائق المكتب والوثائق المقترحة' },
        },
      ],
      limites: {
        h2: 'ما يجب أن تعرفوه',
        puces: [
          'النص المولَّد مسودة: اقرؤوه كاملاً قبل استعماله.',
          'تحقّقوا من المراجع القانونية المذكورة قبل أي إيداع، خاصة في النصوص التي شملها إصلاح حديث.',
          'الأداة تحرّر، والمحامي يوقّع ويتحمل مسؤوليته.',
        ],
      },
      faq: [
        { q: 'هل أستعمل نماذجي الخاصة؟', r: 'نعم، تستوردون نماذجكم بصيغة Word فيعتمدها ملفاتي لاستلهام أسلوبكم.' },
        { q: 'بأي صيغة تُصدَّر الوثيقة؟', r: 'بصيغة Word، لتعدّلوها كأي وثيقة أخرى.' },
        { q: 'هل الوثيقة جاهزة للإيداع؟', r: 'لا، هي مسودة أولى تراجعونها وتستكملونها. ويبقى التحقق القانوني للمحامي.' },
        { q: 'ماذا يتضمن ملف العمل؟', r: 'ورقة غلاف، واتفاقية أتعاب، ووكالة خاصة، ووصل تسبيق، وحافظة مستندات، ورسالة إخبار الموكل، ومذكرة أتعاب.' },
        { q: 'بأي لغة تُحرَّر الوثائق؟', r: 'أنواع الوثائق المتوفرة تُحرَّر بالعربية.' },
      ],
      voir: ['assistant', 'facturation', 'clients'],
    },
  },
  // ───────────────────────────── Tarifs ─────────────────────────────
  // Page dédiée aux prix (recherches « prix logiciel avocat Maroc », « أسعار برنامج المحامي »). Le tableau des offres est le
  // composant Tarifs de la landing (mêmes prix : PRIX). Aucun prix HT/TTC ni engagement qui ne figure pas déjà sur la landing.
  tarifs: {
    fr: {
      nav: 'Tarifs',
      resume: `Gratuit jusqu’à ${PRIX.gratuit.dossiers} dossiers, puis Essentiel ${PRIX.solo.mois} DH, Cabinet ${PRIX.cabinet.mois} DH et Premium ${PRIX.premium.mois} DH par mois.`,
      titre: 'Prix logiciel avocat au Maroc : tarifs 2026 | MalafiPro',
      description: `Logiciel pour avocat au Maroc : gratuit jusqu’à ${PRIX.gratuit.dossiers} dossiers, puis ${PRIX.solo.mois} DH/mois pour 100 dossiers et ${PRIX.cabinet.mois} DH/mois pour un cabinet. Sans carte bancaire.`,
      h1: 'Tarifs MalafiPro : le prix d’un logiciel pour avocat au Maroc',
      pastille: 'Tarifs 2026',
      lead: `Un compte gratuit pour ${PRIX.gratuit.dossiers} dossiers, sans limite de durée ni carte bancaire. Vous vous abonnez seulement quand le cabinet en a besoin.`,
      blocs: [
        {
          h2: 'Paiement et résiliation',
          puces: [
            'Pas de paiement en ligne : après votre inscription, un conseiller vous appelle et active votre compte',
            'Paiement par virement ou par chèque',
            `En annuel, ${PRIX.moisPayesParAn} mois payés pour 12`,
            `Premier abonnement annuel : remboursé en totalité si vous le demandez dans les ${PRIX.joursRemboursement} jours suivant le paiement`,
            'Sans engagement : à la fin de l’abonnement, le compte est bloqué jusqu’au renouvellement et vos données sont conservées',
            'Vos données vous appartiennent : export complet à tout moment, même compte bloqué',
          ],
        },
      ],
      limites: {
        h2: 'À savoir avant de choisir',
        puces: [
          'L’application PC hors ligne n’est pas encore disponible.',
          'Les délais calculés sont une aide : leur vérification reste celle de l’avocat.',
        ],
      },
      faq: [
        { q: 'Combien coûte un logiciel de gestion de cabinet d’avocat au Maroc ?', r: `Chez MalafiPro : gratuit jusqu’à ${PRIX.gratuit.dossiers} dossiers, ${PRIX.solo.mois} DH par mois pour ${PRIX.solo.dossiers} dossiers avec une secrétaire, ${PRIX.cabinet.mois} DH pour un cabinet jusqu’à ${PRIX.cabinet.utilisateurs} utilisateurs et ${PRIX.premium.mois} DH avec l’assistant illimité.` },
        { q: 'L’offre gratuite est-elle limitée dans le temps ?', r: `Non. Elle suit ${PRIX.gratuit.dossiers} dossiers pour un avocat, avec les délais, l’agenda et les alertes, et permet de facturer ${PRIX.gratuit.clientsFactures} clients. L’assistant IA n’y est pas compris.` },
        { q: 'Que veut dire « assistant illimité » en Premium ?', r: 'Aucun quota mensuel. L’assistant utilise notre modèle le plus intelligent, qui raisonne avant de répondre. En cas d’usage très intense dans une même journée, il continue avec le modèle habituel, et une protection évite les abus.' },
        { q: 'Que se passe-t-il si je dépasse les limites de mon offre ?', r: 'Rien n’est supprimé ni arrêté : vos dossiers restent suivis et alertés. Pour en ajouter d’autres, archivez un dossier terminé ou passez à l’offre suivante. L’assistant d’Essentiel et de Cabinet comprend un usage mensuel : s’il est épuisé, il revient au début du mois suivant.' },
        { q: 'Comment payer ?', r: 'Par virement ou par chèque. Il n’y a pas de paiement par carte sur le site.' },
        { q: 'Et si MalafiPro ne me convient pas après un paiement annuel ?', r: `Pour le premier abonnement annuel de votre cabinet, écrivez-nous par e-mail ou sur WhatsApp dans les ${PRIX.joursRemboursement} jours suivant le paiement : nous vous remboursons la totalité par virement, sans avoir à vous justifier. Les abonnements au mois, les renouvellements et l’offre sur mesure ne sont pas concernés.` },
        { q: 'Peut-on installer MalafiPro sur le serveur du cabinet ?', r: 'Oui, avec l’offre sur mesure. Écrivez-nous sur WhatsApp pour recevoir une proposition.' },
        { q: 'Comment fonctionne la fiche dans l’annuaire ?', r: 'Vous choisissez ce qui est publié : nom, barreau, ville, domaines, coordonnées. La fiche est factuelle, sans note ni classement, et n’apparaît qu’avec votre accord. Vérifiez d’abord les règles de votre barreau sur la présence en ligne.' },
      ],
      voir: ['suivi', 'alertes', 'assistant'],
    },
    ar: {
      nav: 'الأسعار',
      resume: `مجاني حتى ${PRIX.gratuit.dossiers} ملفات، ثم أساسي ${PRIX.solo.mois} ومكتب ${PRIX.cabinet.mois} وبريميوم ${PRIX.premium.mois} درهماً في الشهر.`,
      titre: 'أسعار برنامج المحامي بالمغرب 2026 | ملفاتي',
      description: `كم ثمن برنامج تسيير مكتب المحاماة بالمغرب؟ ملفاتي مجاني حتى ${PRIX.gratuit.dossiers} ملفات، ثم ${PRIX.solo.mois} درهماً في الشهر لمئة ملف و${PRIX.cabinet.mois} درهماً للمكتب. بدون بطاقة بنكية.`,
      h1: 'أسعار ملفاتي: ثمن برنامج المحامي بالمغرب',
      pastille: 'أسعار 2026',
      lead: `حساب مجاني لـ ${PRIX.gratuit.dossiers} ملفات، بلا مدة محددة وبلا بطاقة بنكية. تشتركون فقط حين يحتاج مكتبكم ذلك.`,
      blocs: [
        {
          h2: 'الأداء والتوقف',
          puces: [
            'لا أداء عبر الإنترنت: بعد تسجيلكم يتصل بكم مستشار ويفعّل حسابكم',
            'الأداء بالتحويل أو بالشيك',
            `في الأداء السنوي: ${PRIX.moisPayesParAn} أشهر بدل 12`,
            `أول اشتراك سنوي: نرجع لكم المبلغ كاملاً إن طلبتم ذلك خلال ${PRIX.joursRemboursement} يوماً من الأداء`,
            'بدون التزام: عند نهاية الاشتراك يُوقف الحساب حتى التجديد، وتبقى بياناتكم محفوظة',
            'بياناتكم ملككم: تصدّرونها كاملة من الإعدادات',
          ],
        },
      ],
      limites: {
        h2: 'قبل أن تختاروا',
        puces: [
          'تطبيق الحاسوب بدون إنترنت غير متوفر بعد.',
          'الآجال المحسوبة أداة مساعدة، والتحقق منها يبقى على عاتق المحامي.',
        ],
      },
      faq: [
        { q: 'كم ثمن برنامج تسيير مكتب المحاماة بالمغرب؟', r: `في ملفاتي: مجاني حتى ${PRIX.gratuit.dossiers} ملفات، و${PRIX.solo.mois} درهماً في الشهر لـ ${PRIX.solo.dossiers} ملف مع كاتب(ة)، و${PRIX.cabinet.mois} درهماً لمكتب حتى ${PRIX.cabinet.utilisateurs} مستعملين، و${PRIX.premium.mois} درهماً مع المساعد بلا حد.` },
        { q: 'هل العرض المجاني محدود المدة؟', r: `لا. يتابع ${PRIX.gratuit.dossiers} ملفات لمحامٍ واحد مع الآجال والأجندة والتنبيهات، ويسمح بإصدار فواتير لـ ${PRIX.gratuit.clientsFactures} موكلين. المساعد الذكي غير مشمول فيه.` },
        { q: 'ما معنى «مساعد بلا حد» في بريميوم؟', r: 'لا سقف شهرياً للطلبات. يستعمل المساعد أذكى نموذج لدينا، يفكّر قبل أن يجيب. عند استعمال مكثف جداً في اليوم نفسه يواصل بالنموذج المعتاد، مع حماية للخدمة من سوء الاستعمال.' },
        { q: 'ماذا يقع إذا تجاوزت حدود عرضي؟', r: 'لا يُحذف شيء ولا يتوقف: تبقى ملفاتكم متابَعة وتصلكم التنبيهات. لإضافة ملفات أخرى، أرشفوا ملفاً منتهياً أو انتقلوا إلى العرض الموالي. يشمل المساعد في «أساسي» و«مكتب» استعمالاً شهرياً: إذا استُنفد، يعود في أول الشهر الموالي.' },
        { q: 'كيف أؤدي؟', r: 'بالتحويل البنكي أو بالشيك. لا يوجد أداء بالبطاقة على الموقع.' },
        { q: 'ماذا لو لم يناسبني ملفاتي بعد الأداء السنوي؟', r: `في أول اشتراك سنوي لمكتبكم، راسلونا بالبريد أو على واتساب خلال ${PRIX.joursRemboursement} يوماً من الأداء: نرجع لكم المبلغ كاملاً بالتحويل البنكي، دون الحاجة إلى تبرير. لا يشمل ذلك الاشتراك الشهري ولا التجديد ولا العرض المخصص.` },
        { q: 'هل يمكن تثبيت ملفاتي على خادم المكتب؟', r: 'نعم، مع العرض المخصص. راسلونا على واتساب لتتوصلوا بعرض سعر.' },
        { q: 'كيف تشتغل بطاقة دليل المحامين؟', r: 'تختارون ما يُنشر: الاسم، الهيئة، المدينة، المجالات، ومعلومات الاتصال. البطاقة وصفية، بلا تنقيط ولا ترتيب، ولا تظهر إلا بموافقتكم. تأكدوا أولاً من قواعد هيئتكم حول الحضور على الإنترنت.' },
      ],
      voir: ['suivi', 'alertes', 'assistant'],
    },
  },
}
