/**
 * Lecture en français des textes publiés par mahakim (actes du greffe, fiche du dossier, qualités des parties).
 *
 * Le portail n'existe qu'en arabe. En interface française on affiche l'équivalent français des formules CONNUES, sans
 * jamais inventer : formule reconnue en partie → seulement la partie reconnue (`complet: false`) ; formule inconnue →
 * libellé du type d'acte déjà classé par l'API, sinon « Acte du greffe ». L'écran donne alors accès au texte original.
 * Les noms propres (parties, avocats) restent dans leur écriture d'origine.
 */
import { langueCourante } from '@/lib/langue'
import { cle, nomFrancais } from '@/lib/juridictions/noms'

const ARABE = /[\u0600-\u06FF]/
const nettoyer = (s: string) => s.replace(/[\u064B-\u0652\u0640]/g, '').replace(/\s+/g, ' ').replace(/^[\s:.،«»"]+|[\s:.،«»"]+$/g, '')

/* ─── Mots et formules exactes (comparés sans hamza, ta marbouta ni espaces) ─── */

const EXACT: Record<string, string> = {
  // Fiche du dossier : intitulés
  'رقم الملف': 'N° de dossier', 'رقم الملف بالمحكمة': 'N° de dossier au tribunal', 'الرقم الوطني': 'N° national', 'الرقم الوطني للملف': 'N° national du dossier',
  'الرقم الكامل للملف': 'N° complet du dossier', 'رقم الملف الكامل': 'N° complet du dossier', 'نوع الملف': 'Type de dossier', 'نوع القضية': 'Type d’affaire',
  'الموضوع': 'Objet', 'موضوع الملف': 'Objet du dossier', 'موضوع القضية': 'Objet de l’affaire', 'الشعبة': 'Section', 'الغرفة': 'Chambre', 'الهيئة': 'Formation',
  'المحكمة': 'Tribunal', 'تاريخ التسجيل': 'Date d’enregistrement', 'تاريخ تسجيل الملف': 'Date d’enregistrement', 'تاريخ التسجيل بالمحكمة': 'Date d’enregistrement au tribunal',
  'تاريخ فتح الملف': 'Date d’ouverture', 'القاضي المقرر': 'Juge rapporteur', 'المستشار المقرر': 'Conseiller rapporteur', 'القاضي': 'Juge', 'القاضي المكلف': 'Juge chargé du dossier',
  'قاضي التحقيق': 'Juge d’instruction', 'الحالة': 'État', 'حالة الملف': 'État du dossier', 'وضعية الملف': 'État du dossier', 'مآل الملف': 'Issue du dossier',
  'آخر إجراء': 'Dernier acte', 'تاريخ آخر إجراء': 'Date du dernier acte', 'آخر حكم': 'Dernier jugement', 'آخر قرار': 'Dernière décision', 'آخر حكم/قرار': 'Dernier jugement / arrêt',
  'تاريخ آخر حكم/قرار': 'Date du dernier jugement / arrêt', 'آخر حكم / قرار': 'Dernier jugement / arrêt', 'تاريخ آخر حكم': 'Date du dernier jugement', 'رقم الحكم': 'N° du jugement',
  'رقم القرار': 'N° de l’arrêt', 'رقم الحكم/القرار': 'N° du jugement / arrêt', 'تاريخ الحكم': 'Date du jugement', 'تاريخ القرار': 'Date de l’arrêt', 'منطوق الحكم': 'Dispositif du jugement',
  'الجلسة المقبلة': 'Prochaine audience', 'الجلسة القادمة': 'Prochaine audience', 'تاريخ الجلسة المقبلة': 'Date de la prochaine audience', 'القاعة': 'Salle',
  'الملف الابتدائي': 'Dossier de première instance', 'رقم الملف الابتدائي': 'N° du dossier de première instance', 'المحكمة الابتدائية': 'Tribunal de première instance',
  'المحكمة المصدرة': 'Tribunal d’origine', 'الأطراف': 'Parties', 'المدعي': 'Demandeur', 'مدعي': 'Demandeur', 'مدع': 'Demandeur', 'المدعية': 'Demanderesse', 'مدعية': 'Demanderesse',
  // Qualités
  'المدعى عليه': 'Défendeur', 'مدعى عليه': 'Défendeur', 'المدعى عليها': 'Défenderesse', 'مدعى عليها': 'Défenderesse', 'المستأنف': 'Appelant', 'مستأنف': 'Appelant',
  'المستأنفة': 'Appelante', 'مستأنفة': 'Appelante', 'المستأنف عليه': 'Intimé', 'مستأنف عليه': 'Intimé', 'المستأنف عليها': 'Intimée', 'مستأنف عليها': 'Intimée',
  'الطالب': 'Requérant', 'طالب': 'Requérant', 'الطالبة': 'Requérante', 'طالبة': 'Requérante', 'المطلوب': 'Requis', 'مطلوب': 'Requis', 'مطلوب ضده': 'Requis',
  'المطلوب ضده': 'Requis', 'الملتمس': 'Requérant', 'ملتمس': 'Requérant', 'المتعرض': 'Opposant', 'متعرض': 'Opposant', 'المتعرض عليه': 'Défendeur à l’opposition',
  'المتدخل': 'Intervenant', 'متدخل': 'Intervenant', 'متدخل في الدعوى': 'Intervenant à l’instance', 'مدخل في الدعوى': 'Appelé en cause', 'المدخل في الدعوى': 'Appelé en cause',
  'مطالب بالحق المدني': 'Partie civile', 'المطالب بالحق المدني': 'Partie civile', 'الطرف المدني': 'Partie civile', 'المتهم': 'Prévenu', 'متهم': 'Prévenu', 'المشتكي': 'Plaignant',
  'مشتكي': 'Plaignant', 'المشتكى به': 'Mis en cause', 'مشتكى به': 'Mis en cause', 'الضحية': 'Victime', 'النيابة العامة': 'Ministère public', 'شاهد': 'Témoin', 'خبير': 'Expert',
  'طالب التنفيذ': 'Poursuivant (exécution)', 'المنفذ عليه': 'Débiteur saisi', 'منفذ عليه': 'Débiteur saisi', 'طالب التبليغ': 'Requérant (notification)', 'المبلغ إليه': 'Destinataire de la notification',
  // Matières et types
  'مدني': 'Civil', 'تجاري': 'Commercial', 'إداري': 'Administratif', 'زجري': 'Pénal', 'جنحي': 'Correctionnel', 'جنائي': 'Criminel', 'جنحي عادي': 'Correctionnel ordinaire',
  'جنحي تلبسي': 'Flagrant délit', 'اجتماعي': 'Social', 'أسرة': 'Famille', 'قضاء الأسرة': 'Justice de la famille', 'استعجالي': 'Référé', 'اجتماعي (نزاعات الشغل)': 'Social (litiges du travail)',
  'مدني عام': 'Civil général', 'عقاري': 'Foncier', 'عقار': 'Foncier', 'أكرية': 'Baux', 'الأكرية': 'Baux', 'خبرة': 'Expertise', 'خبرة حسابية': 'Expertise comptable', 'خبرة طبية': 'Expertise médicale', 'خبرة عقارية': 'Expertise immobilière', 'الكراء': 'Bail', 'كراء': 'Bail', 'حوادث السير': 'Accidents de la circulation',
  'حادثة سير': 'Accident de la circulation', 'حوادث الشغل': 'Accidents du travail', 'حادثة شغل': 'Accident du travail', 'نزاعات الشغل': 'Litiges du travail', 'نزاع شغل': 'Litige du travail',
  'قضاء الموضوع': 'Juge du fond', 'الأمر بالأداء': 'Injonction de payer', 'أمر بالأداء': 'Injonction de payer', 'أوامر الأداء': 'Injonctions de payer', 'صعوبات المقاولة': 'Difficultés de l’entreprise',
  'تنفيذ': 'Exécution', 'التنفيذ': 'Exécution', 'ملف تنفيذ': 'Dossier d’exécution', 'ملف تنفيذي': 'Dossier d’exécution', 'ملف التنفيذ': 'Dossier d’exécution', 'ملف تبليغ': 'Dossier de notification',
  'ملف التبليغ': 'Dossier de notification', 'ابتدائي': 'Première instance', 'استئنافي': 'Appel', 'ملف ابتدائي': 'Dossier de première instance', 'ملف استئنافي': 'Dossier d’appel',
  // Objets fréquents
  'أداء': 'Paiement', 'الأداء': 'Paiement', 'أداء مبلغ': 'Paiement d’une somme', 'أداء دين': 'Paiement d’une créance', 'أداء الكراء': 'Paiement du loyer', 'أداء واجبات الكراء': 'Paiement des loyers',
  'إفراغ': 'Expulsion', 'الإفراغ': 'Expulsion', 'أداء وإفراغ': 'Paiement et expulsion', 'الأداء والإفراغ': 'Paiement et expulsion', 'تعويض': 'Indemnisation', 'التعويض': 'Indemnisation',
  'طلاق': 'Divorce', 'الطلاق': 'Divorce', 'تطليق': 'Divorce judiciaire', 'التطليق': 'Divorce judiciaire', 'التطليق للشقاق': 'Divorce pour discorde (chiqaq)', 'تطليق للشقاق': 'Divorce pour discorde (chiqaq)',
  'طلاق الشقاق': 'Divorce pour discorde (chiqaq)', 'نفقة': 'Pension alimentaire', 'النفقة': 'Pension alimentaire', 'حضانة': 'Garde des enfants', 'الحضانة': 'Garde des enfants',
  'ثبوت الزوجية': 'Reconnaissance de mariage', 'إراثة': 'Succession', 'قسمة': 'Partage', 'القسمة': 'Partage', 'شفعة': 'Préemption', 'استحقاق': 'Revendication', 'فسخ عقد': 'Résiliation de contrat',
  'فسخ العقد': 'Résiliation du contrat', 'فسخ عقد الكراء': 'Résiliation du bail', 'بطلان': 'Nullité', 'إبطال عقد': 'Annulation de contrat', 'إتمام البيع': 'Réalisation de la vente',
  'مراجعة السومة الكرائية': 'Révision du loyer', 'المسؤولية المدنية': 'Responsabilité civile', 'طرد تعسفي': 'Licenciement abusif', 'الطرد التعسفي': 'Licenciement abusif', 'إلغاء قرار إداري': 'Annulation d’une décision administrative',
  'نزاع تجاري': 'Litige commercial', 'رفع الحجز': 'Mainlevée de saisie', 'تصحيح الحجز': 'Validation de saisie', 'الاعتداء المادي': 'Voie de fait', 'نزع الملكية': 'Expropriation',
  // États
  'جار': 'En cours', 'جارية': 'En cours', 'جاري': 'En cours', 'رائج': 'En cours', 'الملف رائج': 'Dossier en cours', 'محكوم': 'Jugé', 'محكومة': 'Jugée', 'الملف محكوم': 'Dossier jugé', 'مدرج': 'Inscrit au rôle',
  'منتهي': 'Terminé', 'منته': 'Terminé', 'منتهية': 'Terminée', 'مؤرشف': 'Archivé', 'محفوظ': 'Classé', 'مشطب عليه': 'Radié', 'نعم': 'Oui', 'لا': 'Non', 'غير محدد': 'Non précisé', 'لا يوجد': 'Aucun',
  // Recours
  'استئناف': 'Appel', 'الاستئناف': 'Appel', 'طعن بالاستئناف': 'Appel', 'تعرض': 'Opposition', 'التعرض': 'Opposition', 'نقض': 'Cassation', 'النقض': 'Cassation', 'الطعن بالنقض': 'Pourvoi en cassation',
  'طعن بالنقض': 'Pourvoi en cassation', 'عريضة نقض': 'Pourvoi en cassation', 'تعرض الغير الخارج عن الخصومة': 'Tierce opposition', 'إعادة النظر': 'Demande en révision',
}
const DICO = new Map(Object.entries(EXACT).map(([ar, fr]) => [cle(nettoyer(ar)), fr]))

/* ─── Actes du greffe ─── */

// Motifs du plus précis au plus général ; `reste` = ce qui peut suivre sans rien changer au sens (date, numéro).
type Regle = [motif: RegExp, fr: string]
const ACTES: Regle[] = [
  [/^تمديد (?:أجل )?المداولة/, 'Délibéré prorogé'],
  [/^إخراج (?:الملف |القضية )?من المداولة/, 'Affaire sortie du délibéré'],
  [/^(?:تأخير|تأجيل|أجلت|أخرت)(?: (?:الملف|القضية|الجلسة))? للنطق بال(?:حكم|قرار)/, 'Renvoi pour prononcé de la décision'],
  [/^(?:تأخير|تأجيل|أجلت|أخرت)(?: (?:الملف|القضية|الجلسة))? (?:للمداولة|للتأمل)/, 'Renvoi en délibéré'],
  [/^(?:تأخير|تأجيل|أجلت|أخرت)(?: (?:الملف|القضية|الجلسة))? (?:للتبليغ|للإعلام)/, 'Renvoi pour notification'],
  [/^(?:تأخير|تأجيل|أجلت|أخرت)(?: (?:الملف|القضية|الجلسة))? (?:للاستدعاء|لاستدعاء الأطراف|لإعادة الاستدعاء)/, 'Renvoi pour convocation des parties'],
  [/^(?:تأخير|تأجيل|أجلت|أخرت)(?: (?:الملف|القضية|الجلسة))? (?:للجواب|لجواب المدعى عليه)/, 'Renvoi pour réponse'],
  [/^(?:تأخير|تأجيل|أجلت|أخرت)(?: (?:الملف|القضية|الجلسة))? (?:للتعقيب)/, 'Renvoi pour réplique'],
  [/^(?:تأخير|تأجيل|أجلت|أخرت)(?: (?:الملف|القضية|الجلسة))? (?:للصلح|لإجراء الصلح|لإجراء محاولة الصلح)/, 'Renvoi pour tentative de conciliation'],
  [/^(?:تأخير|تأجيل|أجلت|أخرت)(?: (?:الملف|القضية|الجلسة))? (?:للاطلاع)/, 'Renvoi pour prise de connaissance'],
  [/^(?:تأخير|تأجيل|أجلت|أخرت)(?: (?:الملف|القضية|الجلسة))? (?:للبحث|لإجراء بحث)/, 'Renvoi pour enquête'],
  [/^(?:تأخير|تأجيل|أجلت|أخرت)(?: (?:الملف|القضية|الجلسة))? (?:للخبرة|لإجراء خبرة|لإجراء الخبرة|لإنجاز الخبرة|بسبب إجراء خبرة فنية|بسبب إحالة للخبير)/, 'Renvoi pour expertise'],
  [/^(?:تأخير|تأجيل|أجلت|أخرت)(?: (?:الملف|القضية|الجلسة))? (?:للإدلاء بالوثائق|لإدلاء بالوثائق)/, 'Renvoi pour production de pièces'],
  [/^(?:تأخير|تأجيل|أجلت|أخرت|إرجاء|القضية مؤجلة|مؤجلة)(?: (?:الملف|القضية|الجلسة|النظر في القضية))?/, 'Renvoi d’audience'],
  [/^(?:حجز|احتجاز|حجزت)(?: (?:الملف|القضية))? للنطق بال(?:حكم|قرار)/, 'Mise en délibéré pour prononcé de la décision'],
  [/^(?:(?:حجز|احتجاز|حجزت|إدراج)(?: (?:الملف|القضية))? )?(?:للمداولة|للتأمل|بالمداولة)/, 'Mise en délibéré'],
  [/^مداولة/, 'Délibéré'],
  [/^حكم تمهيدي/, 'Jugement avant dire droit'], [/^قرار تمهيدي/, 'Arrêt avant dire droit'],
  [/^حكم (?:قطعي|بات في الموضوع)/, 'Jugement sur le fond'], [/^قرار قطعي/, 'Arrêt sur le fond'],
  [/^حكم غيابي/, 'Jugement par défaut'], [/^حكم حضوري/, 'Jugement contradictoire'], [/^حكم ابتدائي/, 'Jugement de première instance'],
  [/^قرار استئنافي/, 'Arrêt d’appel'],
  [/^(?:صدر |صدور )?(?:الأمر الاستعجالي|أمر استعجالي)/, 'Ordonnance de référé rendue'],
  [/^(?:صدر |صدور )(?:الأمر|أمر)/, 'Ordonnance rendue'],
  [/^(?:صدر |صدور )(?:الحكم|حكم)(?: الابتدائي)?/, 'Jugement rendu'], [/^(?:صدر |صدور )(?:القرار|قرار)/, 'Arrêt rendu'],
  [/^النطق بالحكم/, 'Prononcé du jugement'], [/^النطق بالقرار/, 'Prononcé de l’arrêt'],
  [/^تبليغ (?:الحكم|القرار)(?: للأطراف)?/, 'Notification de la décision'], [/^تبليغ للتنفيذ/, 'Notification pour exécution'], [/^تنفيذ الحكم/, 'Exécution du jugement'],
  [/^(?:إعادة )?(?:استدعاء|توجيه الاستدعاء|توجيه استدعاء)(?: (?:الأطراف|للأطراف|الطرفين))?/, 'Convocation des parties'], [/^تبليغ/, 'Notification'],
  [/^(?:إيداع|وضع) تقرير(?: ال)?خبرة|^إيداع تقرير الخبرة|^إيداع تقرير الخبير/, 'Dépôt du rapport d’expertise'],
  [/^(?:ندب|تعيين|انتداب) (?:ال)?خبير(?: فني)?/, 'Désignation d’un expert'], [/^(?:إحالة على الخبرة|أمر بخبرة|الأمر بإجراء خبرة|إجراء خبرة)/, 'Expertise ordonnée'],
  [/^(?:إجراء )?بحث/, 'Enquête'], [/^(?:إجراء )?معاينة/, 'Constat sur les lieux'],
  // Actes que nous écrivons nous-mêmes d'après la fiche (API : services/dossiers/liens.ts)
  [/^فتح ملف الاستئناف/, 'Dossier d’appel ouvert'], [/^فتح ملف نقض/, 'Dossier de cassation ouvert'], [/^فتح ملف تبليغ/, 'Dossier de notification ouvert'], [/^فتح ملف تنفيذ/, 'Dossier d’exécution ouvert'], [/^فتح ملف مرتبط/, 'Dossier lié ouvert'],
  [/^وضعت عريضة (?:ال)?[إا]ستئناف/, 'Appel interjeté'], [/^وضعت عريضة (?:ال)?(?:طعن بال)?نقض/, 'Pourvoi en cassation'], [/^وضعت عريضة/, 'Recours déposé'],
  [/^تسجيل (?:المقال|الدعوى|الطلب|العريضة)|^إيداع المقال/, 'Enregistrement de la requête'], [/^تسجيل الملف|^فتح الملف|^افتتاح الملف/, 'Ouverture du dossier'],
  [/^أداء الرسوم القضائية/, 'Paiement des taxes judiciaires'],
  [/^(?:تعيين|إحالة على|إحالة الملف على) (?:القاضي|قاض)(?: ال?مقرر)?/, 'Désignation du juge rapporteur'], [/^(?:تعيين|إحالة على|إحالة الملف على) (?:المستشار|مستشار)(?: ال?مقرر)?/, 'Désignation du conseiller rapporteur'],
  [/^تعيين (?:الهيئة|هيئة)/, 'Désignation de la formation de jugement'], [/^(?:تعيين|تحديد) (?:أول )?(?:جلسة|تاريخ الجلسة)/, 'Fixation de l’audience'],
  [/^(?:أول جلسة|الجلسة الأولى|جلسة أولى)/, 'Première audience'], [/^(?:إدراج|أدرج)(?: (?:الملف|القضية))?(?: (?:بالجلسة|بجلسة|في الجلسة|بجدول الجلسات|في الجدول))?/, 'Inscription au rôle'],
  [/^إدلاء بمذكرة|^الإدلاء بمذكرة|^إيداع مذكرة|^إيداع المذكرة/, 'Dépôt d’un mémoire'], [/^إيداع مستنتجات|^الإدلاء بمستنتجات/, 'Dépôt de conclusions'], [/^جواب/, 'Réponse'], [/^تعقيب/, 'Réplique'],
  [/^جلسة/, 'Audience'],
  [/^إعادة إدراج/, 'Réinscription au rôle'], [/^ضم (?:الملف|الملفين|الملفات)/, 'Jonction de dossiers'],
  [/^(?:تقديم |تسجيل )?(?:ال)?استئناف(?: ضد الحكم)?/, 'Appel interjeté'], [/^طعن بالنقض(?: أمام محكمة النقض)?|^الطعن بالنقض/, 'Pourvoi en cassation'], [/^(?:تسجيل )?تعرض/, 'Opposition formée'],
  [/^(?:التشطيب|تشطيب|شطب)(?: على)?(?: (?:الملف|القضية|الدعوى))?(?: من الجدول)?/, 'Radiation'], [/^(?:التنازل|تنازل)(?: عن الدعوى)?/, 'Désistement'], [/^الإشهاد (?:على |ب)(?:ال)?تنازل/, 'Désistement constaté'],
  [/^(?:إرسال|إحالة) الملف (?:إلى|على) محكمة الاستئناف/, 'Transmission du dossier à la cour d’appel'], [/^إحالة الملف/, 'Renvoi du dossier'],
  // Dispositif : seulement les formules sans ambiguïté
  [/^(?:الحكم |حكمت المحكمة |قضت المحكمة |قررت المحكمة )?ب?(?:رفض|برفض) (?:ال)?(?:طلب|دعوى)$/, 'Rejet de la demande'],
  [/^(?:الحكم |حكمت المحكمة |قضت المحكمة |قررت المحكمة )?ب?عدم قبول (?:ال)?(?:طلب|دعوى)(?: شكلا)?$/, 'Demande irrecevable'],
  [/^(?:الحكم |حكمت المحكمة |قضت المحكمة )?ب?عدم الاختصاص(?: النوعي| المكاني)?$/, 'Incompétence'],
  [/^(?:الحكم |قررت المحكمة )?ب?تأييد (?:الحكم|القرار|الأمر) المستأنف$/, 'Confirmation de la décision attaquée'],
  [/^(?:الحكم |قررت المحكمة )?ب?إلغاء (?:الحكم|القرار|الأمر) المستأنف$/, 'Infirmation de la décision attaquée'],
  [/^(?:الحكم|حكمت المحكمة|قضت المحكمة|حكم)/, 'Jugement rendu'], [/^(?:قررت المحكمة|قرار)/, 'Décision rendue'], [/^أمر/, 'Ordonnance'],
]
const REGLES = ACTES.map(([m, fr]) => [new RegExp(sansHamza(m.source)), fr] as const)
const RESTE = new RegExp(sansHamza('^(?:\\s*(?:رقم|عدد|بتاريخ|يوم|لجلسة|بجلسة|إلى جلسة|لجلسة يوم|بجلسة يوم|إلى جلسة قادمة|على الساعة|الساعة)?\\s*[\\d/:.\\-]*)*$'))

function sansHamza(s: string) { return s.replace(/[أإآ]/g, 'ا') }

const TYPES: Record<string, string> = {
  RENVOI_SIMPLE: 'Renvoi d’audience', RENVOI_EXPERT: 'Renvoi pour expertise', RENVOI_NOTIFICATION: 'Renvoi pour notification', JUGEMENT_RENDU: 'Jugement rendu',
  MISE_EN_DELIBERE: 'Mise en délibéré', ORDONNANCE_RENDUE: 'Ordonnance rendue', NOTIFICATION_PARTIE: 'Notification', SIGNIFICATION: 'Signification', INSCRIPTION_ROLE: 'Inscription au rôle',
  MISE_EN_ETAT: 'Mise en état', EXPERTISE_ORDONNEE: 'Expertise ordonnée', EXPERTISE_DEPOSEE: 'Rapport d’expertise déposé', APPEL_INTERJET: 'Appel interjeté', POURVOI_CASSATION: 'Pourvoi en cassation',
  RADIATION: 'Radiation', PEREMPTION: 'Péremption d’instance', DESISTEMENT: 'Désistement',
}

function segment(brut: string): { fr: string; complet: boolean } | null {
  const s = nettoyer(brut)
  if (!ARABE.test(s)) return { fr: s, complet: true }
  const exact = DICO.get(cle(s))
  if (exact) return { fr: exact, complet: true }
  const n = sansHamza(s)
  for (const [motif, fr] of REGLES) {
    const m = n.match(motif)
    // Mot entier seulement : « حكم » ne doit pas reconnaître « حكمت »
    if (!m || /^[\u0600-\u06FF]/.test(n.slice(m[0].length))) continue
    const reste = n.slice(m[0].length)
    const num = reste.match(/(?:رقم|عدد)\s*([\d/]+)/)?.[1]
    const jour = reste.match(/(?:جلسة|بتاريخ|يوم)\s*(?:يوم\s*)?(\d{1,2}\/\d{1,2}\/\d{4})/)?.[1]
    return { fr: `${fr}${num ? ` n° ${num}` : ''}${jour ? ` (${jour})` : ''}`, complet: RESTE.test(reste) }
  }
  return null
}

/** Acte du greffe en français. `complet` = tout le texte a été rendu ; sinon l'écran propose l'original. */
export function lireActe(texte: string, type?: string | null): { fr: string; complet: boolean } {
  const lus = texte.split(/\s+[—–-]\s+/).filter((s) => s.trim()).map(segment)
  const connus = lus.filter((x): x is { fr: string; complet: boolean } => !!x)
  if (!connus.length) return { fr: (type && TYPES[type]) || 'Acte du greffe', complet: false }
  return { fr: [...new Set(connus.map((x) => x.fr))].join(' · '), complet: connus.length === lus.length && connus.every((x) => x.complet) }
}

/** Acte du greffe dans la langue de l'interface. */
export const acteLisible = (texte: string, type?: string | null) => (langueCourante() === 'fr' && ARABE.test(texte) ? lireActe(texte, type).fr : texte)

/** Attributs de langue d'un acte affiché par acteLisible(). */
export const langueActe = () => (langueCourante() === 'fr' ? {} : ({ lang: 'ar', dir: 'rtl' } as const))

/** Mot ou intitulé du portail (étiquette, qualité, type, objet, tribunal) ; valeur inconnue ou nom propre : inchangé. */
export function motMahakim(texte: string): string {
  if (langueCourante() !== 'fr' || !ARABE.test(texte)) return texte
  const s = nettoyer(texte)
  return DICO.get(cle(s)) ?? nomFrancais(s) ?? texte
}

/** Valeur de la fiche du dossier : mot connu, sinon formule du greffe entièrement reconnue, sinon texte d'origine. */
export function valeurMahakim(texte: string): string {
  const mot = motMahakim(texte)
  if (mot !== texte || langueCourante() !== 'fr' || !ARABE.test(texte)) return mot
  const a = lireActe(texte)
  return a.complet ? a.fr : texte
}

/** « X ضد Y — أداء » : en français « X c/ Y — Paiement » (les noms restent en arabe). */
export const partiesLisibles = (titre: string) => (langueCourante() === 'fr'
  ? titre.split(/\s+[—-]\s+/).map((p) => motMahakim(p.replace(/\s+ضد\s+/g, ' c/ '))).join(' — ')
  : titre)

/** Libellé d'un dossier dans une liste déroulante : en français, numéro d'abord et titre lisible. */
export function libelleDossier(d: { numeroDossier: string; titreAffaire?: string | null }): string {
  if (!d.titreAffaire) return d.numeroDossier
  if (langueCourante() === 'fr') return `${d.numeroDossier} · ${partiesLisibles(d.titreAffaire)}`
  return `${d.titreAffaire} · ${d.numeroDossier}`
}
