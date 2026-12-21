// FAQ de l'annuaire des juridictions : affichée sur la page ET reprise telle quelle dans le JSON-LD (FAQPage).
import type { Langue } from '@/components/landing/contenu'
import { TYPES, duType, enfants, juridiction, type Juridiction, type TypeJur } from '@/lib/juridictions'

/** « devant la cour d’appel de Casablanca », « devant le tribunal de commerce d’Agadir » (article selon le genre). */
export const devant = (nomFr: string) => `devant ${/^(Cour|Section)/i.test(nomFr) ? 'la' : 'le'} ${nomFr.charAt(0).toLowerCase()}${nomFr.slice(1)}`
export const feminin = (nomFr: string) => /^(Cours?|Sections?)\b/i.test(nomFr)

export function faqHub(lang: Langue) {
  return lang === 'ar' ? [
    { q: 'كيف أتتبع ملفي في المحاكم المغربية؟', r: 'من خدمة «تتبع الملفات» في بوابة محاكم الرسمية: أدخلوا رقم الملف (السنة/الرمز/الرقم)، ثم اختاروا محكمة الاستئناف والمحكمة من اللائحة التي يقترحها الرمز. صفحة كل محكمة هنا تعطي الاسم الدقيق كما في البوابة.' },
    { q: 'لماذا لا تظهر محكمتي في اللائحة؟', r: 'لأن اللائحة تتغير حسب رمز الملف: ملف تجاري لا يظهر في لائحة المحاكم الابتدائية، وملف زجري يعرض لائحة خاصة. تحققوا من الرمز أولاً.' },
    { q: 'هل هذه الصفحات هي البوابة الرسمية؟', r: 'لا. ملفاتي برنامج مستقل. هذه الصفحات تساعدكم على إيجاد الاسم الصحيح للمحكمة، والبحث نفسه يتم في البوابة الرسمية mahakim.ma.' },
  ] : [
    { q: 'Comment suivre mon dossier dans un tribunal marocain ?', r: 'Avec le service « suivi des dossiers » du portail officiel mahakim : saisissez le numéro (année/code/numéro), puis choisissez la cour d’appel et la juridiction dans la liste correspondant au code. Chaque page de cet annuaire donne le libellé exact du portail.' },
    { q: 'Pourquoi mon tribunal n’apparaît-il pas dans la liste ?', r: 'Parce que la liste dépend du code du dossier : un dossier commercial n’apparaît pas dans la liste des tribunaux de première instance, et un dossier pénal a sa propre liste. Vérifiez d’abord le code.' },
    { q: 'Ces pages sont-elles le portail officiel ?', r: 'Non. MalafiPro est un logiciel indépendant. Ces pages aident à trouver le bon libellé ; la recherche elle-même se fait sur le portail officiel mahakim.ma.' },
  ]
}

export function faqType(type: TypeJur, lang: Langue) {
  const ty = TYPES[type]
  return lang === 'ar' ? [
    { q: `كيف أتتبع ملفاً في ${ty.ar}؟`, r: 'أدخلوا رقم الملف كاملاً (السنة/الرمز/الرقم) في خدمة «تتبع الملفات» ببوابة محاكم، ثم اختاروا محكمة الاستئناف ثم المحكمة بالاسم الدقيق المعروض في صفحتها هنا.' },
    { q: `كم عدد ${ty.ar} في بوابة محاكم؟`, r: `تعرض البوابة ${duType(type).length} في لوائحها عند جمع هذه المعطيات (ديسمبر 2026).` },
    { q: 'هل يمكن التوصل بتنبيه عند كل جديد في الملف؟', r: 'البوابة لا ترسل تنبيهات. ملفاتي، وهو برنامج مؤدى عنه للمحامين، يطّلع على البوابة بانتظام وينبّه على واتساب عند كل إجراء جديد.' },
  ] : [
    { q: `Comment suivre un dossier devant ${feminin(ty.un.fr) ? 'une' : 'un'} ${ty.un.fr} ?`, r: 'Saisissez le numéro complet (année/code/numéro) dans le service « suivi des dossiers » du portail mahakim, puis choisissez la cour d’appel et la juridiction avec le libellé exact indiqué sur sa page ici.' },
    { q: `Combien de ${ty.fr.toLowerCase()} le portail mahakim liste-t-il ?`, r: `Le portail en listait ${duType(type).length} lors de la collecte de ces données (décembre 2026).` },
    { q: 'Peut-on être prévenu à chaque nouveauté dans un dossier ?', r: 'Le portail n’envoie pas d’alertes. MalafiPro, logiciel payant pour avocats, consulte le portail régulièrement et prévient sur WhatsApp à chaque nouvel acte.' },
  ]
}

export function faqJuridiction(j: Juridiction, lang: Langue) {
  const parent = j.parent ? juridiction(j.parent) : undefined
  const sous = enfants(j.id)
  const premiere = j.apparitions.find((a) => a.libelle) ?? j.apparitions[0]
  if (lang === 'ar') {
    return [
      { q: `كيف أتتبع ملفي في ${j.nomAr}؟`, r: `من خدمة «تتبع الملفات» في بوابة محاكم: أدخلوا رقم الملف (السنة/الرمز/الرقم)، ثم اختاروا «${premiere.cour}»${premiere.libelle ? ` ثم «${premiere.libelle}»` : ''}.` },
      parent
        ? { q: `ما هي محكمة الاستئناف التي تتبع لها ${j.nomAr}؟`, r: `تظهر ${j.nomAr} في لوائح بوابة محاكم تحت «${parent.nomAr}».` }
        : { q: `ما هي المحاكم التابعة لـ${j.nomAr}؟`, r: sous.length ? `تعرض البوابة ${sous.length} محكمة أو مركزاً قضائياً تحتها، منها: ${sous.slice(0, 5).map((x) => x.nomAr).join('، ')}.` : 'لا تعرض البوابة لائحة المحاكم التابعة لها عند جمع هذه المعطيات.' },
      { q: `هل يمكن التوصل بتنبيه عند كل جديد في ملف لدى ${j.nomAr}؟`, r: 'البوابة لا ترسل تنبيهات. ملفاتي، برنامج مؤدى عنه للمحامين، يطّلع على البوابة بانتظام ويسجّل كل إجراء جديد وينبّه على واتساب.' },
    ]
  }
  return [
    { q: `Comment suivre mon dossier ${devant(j.nomFr)} ?`, r: `Avec le service « suivi des dossiers » du portail mahakim : saisissez le numéro (année/code/numéro), puis choisissez « ${premiere.cour} »${premiere.libelle ? ` puis « ${premiere.libelle} »` : ''}.` },
    parent
      ? { q: `De quelle cour d’appel dépend ${feminin(j.nomFr) ? 'la' : 'le'} ${j.nomFr.charAt(0).toLowerCase()}${j.nomFr.slice(1)} ?`, r: `Sur le portail mahakim, cette juridiction figure sous ${parent.nomFr} (« ${parent.nomAr} »).` }
      : { q: `Quelles juridictions dépendent ${feminin(j.nomFr) ? 'de la' : 'du'} ${j.nomFr.charAt(0).toLowerCase()}${j.nomFr.slice(1)} ?`, r: sous.length ? `Le portail en liste ${sous.length}, dont : ${sous.slice(0, 5).map((x) => x.nomFr).join(', ')}.` : 'Le portail ne listait pas de juridiction rattachée lors de la collecte de ces données.' },
    { q: 'Peut-on être prévenu à chaque nouveauté dans le dossier ?', r: 'Le portail n’envoie pas d’alertes. MalafiPro, logiciel payant pour avocats, consulte le portail régulièrement, enregistre chaque nouvel acte et prévient sur WhatsApp.' },
  ]
}
