import { langueCourante } from '@/lib/langue'
// Messages d'erreur de l'API (en français) → texte arabe affiché dans l'interface.
const AR: [RegExp, string | ((m: RegExpMatchArray) => string)][] = [
  [/Identifiants incorrects \((\d+) essais restants\)/i, (m) => m[1] === '0'
    ? 'البريد أو كلمة المرور غير صحيحين. أُوقف الدخول مؤقتاً لمدة 15 دقيقة.'
    : `البريد أو كلمة المرور غير صحيحين. تبقّت ${m[1]} محاولات قبل إيقاف مؤقت.`],
  [/Identifiants incorrects/i, 'البريد أو كلمة المرور غير صحيحين.'],
  [/Compte en attente d'activation/i, 'طلبكم قيد المعالجة: سنتصل بكم قريباً لتفعيل حسابكم.'],
  [/Compte bloqué/i, 'حسابكم موقوف: انتهى الاشتراك. تواصلوا معنا للتجديد.'],
  [/n.est pas bloqué/i, 'هذا الحساب غير موقوف.'],
  [/Compte désactivé/i, 'هذا الحساب معطّل. تواصلوا معنا على واتساب لإعادة تفعيله.'],
  [/Adresse e-mail non acceptée/i, 'استعملوا بريداً من مزوّد معروف (Gmail، Outlook، Hotmail، Yahoo، iCloud…).'],
  [/différent du mot de passe provisoire/i, 'اختاروا كلمة مرور مختلفة عن الكلمة المؤقتة.'],
  [/différent de l'actuel/i, 'اختاروا كلمة مرور مختلفة عن الحالية.'],
  [/Mot de passe provisoire à changer/i, 'اختاروا كلمة مرور جديدة للمتابعة.'],
  [/Changez votre propre mot de passe/i, 'غيّروا كلمة مروركم من قسم المشرفين.'],
  [/Impossible de retirer votre propre compte/i, 'لا يمكنكم حذف حسابكم الخاص.'],
  [/Réservé aux avocats/i, 'هذه الخاصية خاصة بحسابات المحامين.'],
  [/Compte déjà traité/i, 'هذا الطلب عولج من قبل.'],
  [/Demande introuvable/i, 'الطلب غير موجود أو عولج من قبل.'],
  [/Trop de tentatives/i, 'محاولات كثيرة. أعيدوا المحاولة بعد 15 دقيقة.'],
  [/Code expiré, reconnectez-vous/i, 'انتهت صلاحية الرمز. أعيدوا تسجيل الدخول.'],
  [/Pas de connexion internet/i, 'لا اتصال بالإنترنت. أعيدوا المحاولة عند عودة الشبكة.'],
  [/Connexion impossible/i, 'تعذّر الاتصال بالخادم. تحققوا من الإنترنت ثم أعيدوا المحاولة.'],
  [/Trop de requêtes/i, 'طلبات كثيرة في وقت قصير. انتظروا قليلاً ثم أعيدوا المحاولة.'],
  [/Contenu trop volumineux/i, 'المحتوى كبير جداً.'],
  [/Erreur interne du serveur/i, 'حدث خطأ في الخادم. أعيدوا المحاولة بعد لحظات.'],
  [/Juridiction incompatible avec le code/i, 'المحكمة المختارة لا تطابق رمز الملف. اختاروا المحكمة من القائمة المقترحة.'],
  [/Limite de dossiers atteinte/i, 'بلغتم الحد الأقصى لعدد الملفات في عرضكم. غيّروا العرض من صفحة «اشتراكي».'],
  [/Assistant non compris/i, 'المساعد غير متاح في عرضكم الحالي. غيّروا العرض من صفحة «اشتراكي».'],
  [/Quota mensuel/i, 'بلغتم عدد طلبات المساعد لهذا الشهر. يعود في أول الشهر القادم، أو غيّروا العرض من صفحة «اشتراكي».'],
  [/permet de facturer (\d+) clients/i, (m) => `عرضكم يسمح بالفوترة لـ ${m[1]} موكلين. غيّروا العرض من صفحة «اشتراكي» لفوترة غيرهم.`],
  [/Stockage momentanément indisponible/i, 'رفع الملفات متوقف مؤقتاً على الخادم. أعيدوا المحاولة لاحقاً أو تواصلوا مع الدعم.'],
  [/Choisissez d.abord une offre payante/i, 'اختاروا أولاً عرضاً مدفوعاً لهذا الحساب.'],
  [/Offre payante requise/i, 'العرض المجاني لمحامٍ واحد. اختاروا عرض «أساسي» لإضافة كاتب أو «مكتب» لإضافة محامين.'],
  [/Offre Essentiel : une secrétaire seulement/i, 'عرض «أساسي» يشمل حساباً لكاتب. لإضافة محامٍ، اختاروا عرض «مكتب».'],
  [/Accord du bâtonnier requis/i, 'أكّدوا ترخيص النقيب قبل نشر البطاقة.'],
  [/Nom requis/i, 'اكتبوا الاسم بالعربية أو بالفرنسية.'],
  [/Lien expiré/i, 'انتهت صلاحية الرابط. اطلبوا رابطاً جديداً من مستشارنا.'],
  [/Email déjà utilisé/i, 'هذا البريد مستعمل في حساب آخر.'],
  [/Code invalide/i, 'الرمز غير صحيح.'],
  [/Code expiré/i, 'انتهت صلاحية الرمز، اطلبوا رمزاً جديداً.'],
  [/Patientez une minute/i, 'انتظروا دقيقة قبل طلب رمز جديد.'],
  [/Échec d'envoi WhatsApp : service non configuré/i, 'خدمة واتساب غير مفعّلة حالياً. تواصلوا مع الدعم.'],
  [/Échec d'envoi WhatsApp : service déconnecté/i, 'خدمة واتساب متوقفة مؤقتاً. أعيدوا المحاولة بعد قليل أو تواصلوا مع الدعم.'],
  [/Échec d'envoi WhatsApp : ce numéro n'a pas WhatsApp/i, 'هذا الرقم غير مسجّل في واتساب. تحققوا من الرقم.'],
  [/Échec d'envoi WhatsApp : jeton Meta expiré/i, 'خدمة واتساب متوقفة مؤقتاً (إعدادات). تواصلوا مع الدعم.'],
  [/Échec d'envoi WhatsApp : numéro non autorisé/i, 'هذا الرقم غير مسموح به بعد في حساب واتساب التجريبي. تواصلوا مع الدعم.'],
  [/Échec d'envoi WhatsApp : modèle/i, 'خدمة واتساب قيد الإعداد (نموذج الرسالة). تواصلوا مع الدعم.'],
  [/Échec d'envoi/i, 'تعذّر إرسال الرمز على واتساب. تحققوا من الرقم.'],
  [/Mot de passe actuel incorrect/i, 'كلمة المرور الحالية غير صحيحة.'],
  [/au moins 8 caractères/i, 'كلمة المرور الجديدة يجب أن تتضمن 8 أحرف على الأقل.'],
  [/Confirmez d'abord votre numéro WhatsApp/i, 'أكّدوا رقم واتساب أولاً.'],
  [/Réservé au responsable/i, 'هذا الإجراء خاص بمسؤول المكتب.'],
  [/Dossier déjà ajouté/i, 'هذا الملف مضاف من قبل.'],
  [/trop de temps/i, 'الخادم تأخر في الرد. أعيدوا المحاولة.'],
  [/Limite d'utilisateurs atteinte/i, 'بلغتم عدد المستخدمين المسموح به في عرضكم (مع الدعوات المعلّقة).'],
  [/Invitation destinée à une autre adresse/i, 'هذه الدعوة موجّهة إلى بريد آخر. سجّلوا بالبريد الذي وصلته الدعوة.'],
  [/Invitation expirée/i, 'انتهت صلاحية الدعوة. اطلبوا دعوة جديدة من مسؤول المكتب.'],
  [/Numéro de téléphone invalide/i, 'رقم الهاتف غير صحيح.'],
  [/at most 80 character/i, 'الاسم طويل جداً (80 حرفاً على الأكثر).'],
  [/Date invalide/i, 'تاريخ غير صحيح.'],
  [/Rendez-vous introuvable/i, 'الموعد غير موجود أو حُذف من قبل.'],
  [/Réservé à l'avocat/i, 'هذا الإجراء خاص بالمحامي (غير متاح لحساب الكتابة).'],
  [/^\{"formErrors"/, 'تحققوا من المعطيات المدخلة.'],
  [/Type de fichier non accepté/i, 'نوع الملف غير مقبول. المقبول: PDF وصور JPG أو PNG أو WebP وملفات Word (docx).'],
  [/Fichier trop lourd/i, 'الملف كبير جداً (الحد الأقصى 20 ميغابايت).'],
  [/Espace de stockage plein/i, 'امتلأت مساحة التخزين. احذفوا مستندات قديمة أو تواصلوا معنا.'],
  [/Dictée non configurée/i, 'التدوين الصوتي غير مفعّل على هذا الخادم.'],
  [/Transcription indisponible/i, 'تعذّر تحويل الصوت إلى نص. أعيدوا المحاولة بعد قليل.'],
  [/Aucune parole reconnue/i, 'لم نتعرف على أي كلام. اقتربوا من الميكروفون وأعيدوا التسجيل.'],
  [/Enregistrement illisible/i, 'تعذّرت قراءة التسجيل. أعيدوا المحاولة.'],
  [/non trouvée?|introuvable/i, 'العنصر المطلوب غير موجود أو حُذف.'],
  [/Mot de passe incorrect/i, 'كلمة المرور غير صحيحة.'],
  [/Session invalide ou expirée/i, 'انتهت الجلسة. سجّلوا الدخول من جديد.'],
]

export function erreurAr(message: string | null | undefined): string {
  // Interface en français : l'API répond déjà en français, on affiche son message tel quel
  if (langueCourante() === 'fr') return message || 'Une erreur est survenue. Réessayez.'
  if (!message) return 'حدث خطأ. أعيدوا المحاولة.'
  for (const [re, ar] of AR) {
    const m = message.match(re)
    if (m) return typeof ar === 'string' ? ar : ar(m)
  }
  // T-07 : jamais de message technique en français dans l'interface arabe
  return /[\u0600-\u06FF]/.test(message) ? message : 'حدث خطأ غير متوقع. أعيدوا المحاولة؛ وقد أُبلغ فريقنا.'
}
