// Textes de la landing en deux langues (arabe = / , français = /fr).
// Prix : @/lib/prix (copie de apps/api/src/services/abonnements/offres.ts, source de vérité). Les changer aux deux endroits.
// Pas de faux témoignages ni de chiffres inventés.
import { PRIX } from '@/lib/prix'

export type Langue = 'ar' | 'fr'

/** Fonctions annoncées mais pas encore livrées : badge « قريباً / Bientôt ». Passer à false à la mise en ligne. */
export const BIENTOT = { crm: false, horsLigne: true }

export { PRIX }

type Paire = { pb: string; pbDetail: string; sol: string; solDetail: string; icone: string; bientot?: boolean }
type Carte = { icone: string; titre: string; texte: string; bientot?: boolean; large?: boolean }
type Offre = { id: 'gratuit' | 'solo' | 'cabinet' | 'premium'; nom: string; pour: string; avant?: string; inclus: string[]; sans?: string; cta: string; populaire?: boolean }

export type Contenu = {
  lang: Langue; dir: 'rtl' | 'ltr'; autreLangue: { href: string; label: string; court: string }
  nav: { probleme: string; fonctions: string; donnees: string; tarifs: string; faq: string; connexion: string }
  hero: { badge: string; titre1: string; titre2: string; sousTitre: string; ctaEssai: string; ctaDemo: string; confiance: string[] }
  mock: { titre: string; acte: string; ia: string; delai: string; question: string; reponse: string; source: string; wa: string; waTexte: string; agir: string; surveiller: string }
  bientot: string
  pb: { pastille: string; titre: string; sousTitre: string; motPb: string; motSol: string; paires: Paire[] }
  fonctions: { pastille: string; titre: string; sousTitre: string; cartes: Carte[] }
  crm: { pastille: string; titre: string; texte: string; points: string[]; fiche: { nom: string; type: string; dossiers: string; honoraires: string; regle: string; reste: string; dernier: string; conflit: string } }
  donnees: { pastille: string; titre: string; texte: string; options: { titre: string; texte: string; pour: string; bientot?: boolean }[]; dossierBureau: string; fichiers: string[]; synchro: string }
  tarifs: {
    pastille: string; titre: string; sousTitre: string; mensuel: string; annuel: string; economie: string
    parMois: string; parAn: string; dh: string; offres: Offre[]
    surMesure: { schema: string; prix: string; prixNote: string; pastille: string; titre: string; texte: string; points: string[]; cta: string }
  }
  flux: { pastille: string; titre: string; texte: string; mahakim: string; app: string; avocat: string; etapes: [string, string][]; vous: string; frequence: string }
  ia: { pastille: string; titre: string; texte: string; cartes: { icone: string; titre: string; texte: string }[]; garde: string }
  docs: { pastille: string; titre: string; texte: string; liste: string[]; ia: string }
  ecrans: { pastille: string; titre: string; texte: string; items: { src: string; titre: string; alt: string }[] }
  compare: { titre: string; sans: string; avec: string; lignes: [string, string, string][] }
  faq: { titre: string; sousTitre: string; items: { q: string; r: string }[] }
  fin: { titre: string; texte: string }
  pied: { slogan: string; liens: [string, string][]; droits: string }
  wa: { demo: string; devis: string }
  avertissement: string
}

export const AR: Contenu = {
  lang: 'ar', dir: 'rtl', autreLangue: { href: '/fr', label: 'Français', court: 'FR' },
  nav: { probleme: 'المشاكل والحلول', fonctions: 'المزايا', donnees: 'بياناتكم', tarifs: 'الأسعار', faq: 'الأسئلة', connexion: 'الدخول' },
  hero: {
    badge: 'برنامج تسيير مكتب المحاماة بالمغرب',
    titre1: 'مكتبكم كاملاً في مكان واحد.',
    titre2: 'ولا أجل يفوتكم بعد اليوم.',
    // « sans Internet » seulement quand l'application hors ligne est livrée (BIENTOT.horsLigne = false)
    sousTitre: `ملفاتي يتابع ملفاتكم على محاكم، يحسب آجال الطعن، ينبّهكم على واتساب، ويجمع موكليكم ووثائقكم في مكان واحد. على الهاتف وعلى الحاسوب${BIENTOT.horsLigne ? '' : '، وحتى بدون إنترنت'}.`,
    ctaEssai: 'ابدؤوا مجاناً',
    ctaDemo: 'عرض مجاني على واتساب',
    confiance: ['بدون بطاقة بنكية', 'لا نطلب حسابكم على محاكم', 'بياناتكم ملككم، ويمكنكم تصديرها'],
  },
  mock: {
    titre: 'إجراء جديد على محاكم', acte: '«صدر الحكم وتم تبليغه للطرف المدعى عليه»', ia: 'الذكاء الاصطناعي: تبليغ حكم', delai: 'أجل الاستئناف',
    question: 'متى ينتهي أجل الاستئناف في هذا الملف؟', reponse: 'آخر أجل لهذا الملف:', source: 'قانون المسطرة المدنية',
    wa: 'واتساب · ملفاتي', waTexte: 'بقي يومان على أجل الاستئناف في الملف', agir: 'عليكم', surveiller: 'على الخصم',
  },
  bientot: 'قريباً',
  pb: {
    pastille: 'يوم المحامي', titre: 'نعرف يومكم. لهذا صنعنا ملفاتي.', sousTitre: 'ثماني مشاكل يعيشها كل محامٍ في المغرب، وجواب واضح لكل واحدة.', motPb: 'المشكلة', motSol: 'مع ملفاتي',
    paires: [
      { icone: 'search', pb: 'تفتحون محاكم ملفاً ملفاً، كل يوم', pbDetail: 'ساعة أو أكثر يومياً للبحث عن تأجيل أو حكم جديد.', sol: 'نتابع كل ملفاتكم تلقائياً', solDetail: 'عدة مرات في اليوم. لا نخبركم إلا عندما يتحرك ملف.' },
      { icone: 'clock', pb: 'أجل طعن يمرّ دون انتباه', pbDetail: 'تبليغ لم يُلاحظ، فيضيع حق الموكل وتُثار مسؤوليتكم.', sol: 'الأجل محسوب وتنبيه على واتساب', solDetail: 'قبل 7 أيام، ثم قبل 48 ساعة، ثم صباح آخر يوم.' },
      { icone: 'calendar', pb: 'الجلسات في المذكرة والهاتف والرسائل', pbDetail: 'لا مكان واحد يجمع كل الجلسات، والخطأ في التاريخ وارد.', sol: 'أجندة واحدة تمتلئ وحدها', solDetail: 'من محاكم مباشرة، وكل جديد يصلكم على واتساب.' },
      { icone: 'phone', pb: '«فين وصل الملف ديالي؟»', pbDetail: 'الموكلون يتصلون طوال اليوم، والمعلومة متفرقة.', sol: 'ملف كل موكل في شاشة واحدة', solDetail: 'ملفاته، آخر إجراء، وملخص جاهز ترسلونه له في ثانية.', bientot: true },
      { icone: 'wallet', pb: 'أتعاب غير مؤدّاة لا يتابعها أحد', pbDetail: 'التسبيقات والباقي في دفتر أو في الذاكرة.', sol: 'الأتعاب والتسبيقات والباقي', solDetail: 'لكل موكل ولكل ملف: الفواتير والأداءات والباقي في مكان واحد.', bientot: true },
      { icone: 'folder', pb: 'وثائق في الورق وواتساب وقرص USB', pbDetail: 'البحث عن مقال أو حكم يأخذ وقتاً، والضياع وارد.', sol: 'مجلد لكل ملف على سطح المكتب', solDetail: 'مرتب تلقائياً، قابل للبحث، ومحفوظ في نسخة احتياطية.', bientot: true },
      { icone: 'wifi', pb: 'لا إنترنت في المحكمة', pbDetail: 'تحتاجون معلومة الملف أمام القاضي، والشبكة مقطوعة.', sol: 'يعمل بدون إنترنت', solDetail: 'كل ملفاتكم على حاسوبكم، وتتزامن عند عودة الاتصال.', bientot: true },
      { icone: 'pen', pb: 'نفس المعطيات تُكتب في كل مقال', pbDetail: 'الأطراف ورقم الملف والمحكمة… والبحث في النصوص يأخذ ساعات.', sol: 'مسودات جاهزة ومساعد قانوني', solDetail: 'مقالات من معطيات الملف، وأجوبة مع فصول القانون المغربي.' },
    ],
  },
  fonctions: {
    pastille: 'كل المزايا', titre: 'كل ما يحتاجه مكتبكم، في برنامج واحد', sousTitre: 'تبدؤون مجاناً بخمسة ملفات، وتغيّرون العرض حين يكبر مكتبكم.',
    cartes: [
      { icone: 'search', titre: 'متابعة محاكم تلقائياً', texte: 'المحاكم الابتدائية ومحاكم الاستئناف. يكفي رقم الملف: لا نطلب حسابكم.', large: true },
      { icone: 'clock', titre: 'آجال «عليكم» و«على الخصم»', texte: 'ما عليكم بلون وزر إجراء. آجال الخصم تحت المراقبة دون إزعاج.' },
      { icone: 'bell', titre: 'تنبيهات واتساب', texte: 'دون أسماء الأطراف، مع ساعات هدوء تختارونها.' },
      { icone: 'users', titre: 'إدارة الموكلين (CRM)', texte: 'بطاقة الموكل، ملفاته، الأتعاب، سجل التواصل، وكشف تعارض المصالح.', bientot: true, large: true },
      { icone: 'sparkles', titre: 'مساعد قانوني بالعربية', texte: 'أجوبة مع الإحالة على النصوص، لتتحققوا بأنفسكم.' },
      { icone: 'file', titre: 'تحرير المقالات والإنذارات', texte: 'من معطيات الملف، ثم تحميل بصيغة Word.' },
      { icone: 'laptop', titre: 'تطبيق الحاسوب بدون إنترنت', texte: 'وثائقكم في مجلد على سطح المكتب، ونسخة احتياطية يومية.', bientot: true, large: true },
      { icone: 'team', titre: 'فريق المكتب', texte: 'محامون، متمرنون، كتابة: كل واحد بدوره وصلاحياته.' },
      { icone: 'shield', titre: 'سرّية وأمان', texte: 'اتصال مشفّر، تحقق بخطوتين، وصلاحيات لكل مستعمل.' },
    ],
  },
  crm: {
    pastille: 'جديد · إدارة الموكلين', titre: 'موكلوكم، ملفاتهم، وأتعابكم في شاشة واحدة',
    texte: 'كل ما يخص الموكل في بطاقة واحدة: لا بحث في الدفاتر ولا في الرسائل.',
    points: ['بطاقة الموكل: شخص أو شركة، الهاتف، العنوان، الوثائق', 'كل ملفاته مرتبطة تلقائياً بمحاكم', 'الأتعاب: المتفق عليه، التسبيقات، الباقي', 'سجل المكالمات والمواعيد والرسائل', 'كشف تعارض المصالح قبل قبول ملف جديد', 'ملخص وضعية الملف جاهز للإرسال إلى الموكل'],
    fiche: { nom: 'شركة الأطلس للتوزيع', type: 'شركة · موكل منذ 2024', dossiers: 'ملفات نشطة', honoraires: 'الأتعاب', regle: 'مؤدّى', reste: 'الباقي', dernier: 'آخر تواصل: مكالمة، أمس', conflit: 'لا تعارض مصالح' },
  },
  donnees: {
    pastille: 'بياناتكم', titre: 'بياناتكم حيث تريدون',
    texte: 'السر المهني ليس تفصيلاً. اختاروا أين تُحفظ ملفاتكم ووثائقكم.',
    options: [
      { titre: 'في السحابة', texte: 'من الهاتف والحاسوب، في أي مكان. اتصال مشفّر ونسخ احتياطية.', pour: 'للمحامي المتنقل' },
      { titre: 'على حاسوبكم', texte: 'تطبيق للحاسوب يعمل بدون إنترنت. الوثائق في مجلد على سطح المكتب.', pour: 'لمن يريد بياناته عنده', bientot: true },
      { titre: 'الاثنان معاً', texte: 'تعملون بدون إنترنت، والتزامن يتم وحده عند عودة الاتصال.', pour: 'الأكثر أماناً وراحة', bientot: true },
    ],
    dossierBureau: 'سطح المكتب ‹ ملفاتي ‹ 2026-1801-77', fichiers: ['مقال افتتاحي.docx', 'الحكم الابتدائي.pdf', 'محضر التبليغ.pdf'], synchro: BIENTOT.horsLigne ? 'متزامن · بدون إنترنت قريباً' : 'متزامن · يعمل بدون إنترنت',
  },
  tarifs: {
    pastille: 'الأسعار', titre: 'ابدؤوا مجاناً، واشتركوا حين تحتاجون', sousTitre: 'العرض المجاني بلا مدة محددة وبلا بطاقة بنكية.',
    mensuel: 'شهري', annuel: 'سنوي', economie: 'شهران مجاناً',
    parMois: 'درهم / شهر', parAn: 'درهم / سنة', dh: 'درهم',
    offres: [
      { id: 'gratuit', nom: 'مجاني', pour: 'لتبدؤوا دون أن تؤدوا شيئاً', cta: 'أنشئوا حسابكم المجاني',
        inclus: [`${PRIX.gratuit.dossiers} ملفات متابَعة على محاكم`, 'محامٍ واحد', 'الآجال والأجندة وتنبيهات واتساب', `فواتير لـ ${PRIX.gratuit.clientsFactures} موكلين`, 'بطاقة في دليل المحامين، ظاهرة على Google'], sans: 'بدون مساعد ذكي' },
      { id: 'solo', nom: 'أساسي', pour: 'لمحامٍ مع كتابته', avant: 'كل ما في «مجاني»، مع:', cta: 'اختاروا «أساسي»',
        inclus: [`${PRIX.solo.dossiers} ملف`, 'محامٍ وكاتب(ة)', 'المساعد القانوني الذكي', 'فواتير لكل موكليكم', 'تحرير المقالات بصيغة Word', 'قراءة الوثائق الممسوحة بالعربية والفرنسية'] },
      { id: 'cabinet', nom: 'مكتب', pour: 'للمكاتب والشركاء', populaire: true, avant: 'كل ما في «أساسي»، مع:', cta: 'اختاروا «مكتب»',
        inclus: ['ملفات غير محدودة', `${PRIX.cabinet.utilisateurs} مستعملين (محامون وكتابة)`, 'المساعد الذكي لكل أعضاء المكتب', 'أدوار وصلاحيات لكل عضو', 'مستشار يضيف ملفاتكم الأولى معكم'] },
      { id: 'premium', nom: 'بريميوم', pour: 'للمكاتب التي تعمل يومياً مع المساعد', avant: 'كل ما في «مكتب»، مع:', cta: 'اختاروا «بريميوم»',
        inclus: ['مساعد بلا حد، بأذكى نموذج لدينا', 'يفكّر قبل الجواب في المسائل المعقدة', `${PRIX.premium.utilisateurs} مستعملاً`, 'دعم ذو أولوية'] },
    ],
    surMesure: {
      pastille: 'تثبيت عندكم', titre: 'ملفاتي على خوادم مكتبكم',
      texte: 'تفضّلون أن تبقى ملفات موكليكم داخل المكتب؟ نثبّت ملفاتي على خادمكم ونكيّفه مع طريقة عملكم.',
      points: ['ملفاتكم ووثائقكم تُحفظ على خادمكم', 'التثبيت والإعداد من طرف فريقنا', 'عدد المستعملين والوظائف حسب حاجتكم', 'نقل بياناتكم القديمة وتكوين الفريق'],
      prix: 'ثمن حسب الطلب', prixNote: 'نتصل بكم، نفهم حاجتكم، ثم نرسل عرض السعر.', cta: 'اطلبوا عرض سعر', schema: 'خادم مكتبكم',
    },
  },
  flux: {
    pastille: 'كيف يشتغل', titre: 'ملفاتي يزور محاكم مكانكم. أنتم تنظرون فقط إلى هاتفكم.', texte: 'لا حاجة لفتح البوابة ملفاً ملفاً: البرنامج يتحقق باستمرار، وأنتم ترون النتيجة جاهزة.',
    mahakim: 'بوابة محاكم', app: 'ملفاتي', avocat: 'المحامي',
    etapes: [['يتحقق تلقائياً', 'من كل ملفاتكم، عدة مرات في اليوم'], ['يقرأ ويحسب', 'الذكاء الاصطناعي يصنّف الإجراء ويحسب الأجل'], ['ينبّهكم', 'واتساب + الأجندة على الهاتف والحاسوب']],
    vous: 'أنتم: نظرة على الأجندة والمستجدات', frequence: 'كل ساعتين للملفات المستعجلة · كل 6 ساعات للباقي',
  },
  ia: {
    pastille: 'الذكاء الاصطناعي', titre: 'ذكاء اصطناعي يعرف القانون المغربي وملفاتكم', texte: 'ليس روبوت محادثة عاماً: يشتغل على نصوص القانون المغربي وعلى معطيات ملفاتكم.',
    cartes: [
      { icone: 'scan', titre: 'يقرأ كل إجراء جديد', texte: 'حكم، تبليغ، تأجيل… يصنّفه ويستخرج الأجل الذي بدأ يسري.' },
      { icone: 'sparkles', titre: 'يجيب على أسئلتكم القانونية', texte: 'اسألوه كزميل: يجيب مع الإحالة على النصوص لتتحققوا بأنفسكم.' },
      { icone: 'file', titre: 'يحرّر المقالات', texte: 'مقال استئنافي، مذكرة جوابية، طلب تنفيذ… من معطيات الملف مباشرة.' },
      { icone: 'list', titre: 'يلخّص الملف', texte: 'أين وصل، آخر إجراء، وما المطلوب منكم: في سطرين قبل الجلسة.' },
    ],
    garde: 'الذكاء الاصطناعي يقترح، والمحامي يقرّر: كل جواب مع مراجعه، وكل مسودة للمراجعة قبل الإيداع.',
  },
  docs: {
    pastille: 'تحضير ملف العمل', titre: 'كل وثائق الملف بنقرة واحدة، بصيغة Word', texte: 'معطيات الموكل والملف تُملأ تلقائياً. تحمّلون الكل في ملف مضغوط وتعدّلون في Word.',
    liste: ['اتفاقية تحديد الأتعاب', 'وكالة خاصة', 'ورقة غلاف الملف وسجل الجلسات', 'وصل تسلّم تسبيق', 'حافظة مستندات', 'رسالة إخبار الموكل', 'مذكرة الأتعاب والفاتورة'],
    ia: '+ الأعمال الإجرائية حسب مرحلة الملف: مقال استئنافي، طلب تبليغ، طلب تنفيذ… بالذكاء الاصطناعي.',
  },
  ecrans: {
    pastille: 'من داخل التطبيق', titre: 'بسيط، بالعربية، على الحاسوب والهاتف', texte: 'هذه شاشات حقيقية من ملفاتي (بمعطيات تجريبية).',
    items: [
      { src: '/landing/ecrans/dossier-travail-ar-2312-1200.webp', titre: 'ملف العمل', alt: 'شاشة ملف العمل: وثائق المكتب والأعمال الإجرائية' },
      { src: '/landing/ecrans/fiche-client-ar-2312-1200.webp', titre: 'بطاقة الموكل', alt: 'شاشة بطاقة الموكل: الملفات والفواتير والأداءات' },
      { src: '/landing/ecrans/facture-ar-2312-1200.webp', titre: 'الفاتورة', alt: 'شاشة فاتورة مرقمة مع الأداءات' },
      { src: '/landing/ecrans/agenda-ar-2312-1200.webp', titre: 'الأجندة', alt: 'أجندة الجلسات والآجال لشهر دجنبر' },
    ],
  },
  compare: {
    titre: 'قبل ملفاتي وبعده', sans: 'اليوم', avec: 'مع ملفاتي',
    lignes: [
      ['متابعة محاكم', 'يدوياً، ملفاً ملفاً', 'تلقائياً، عدة مرات يومياً'],
      ['آجال الطعن', 'حساب يدوي', 'محسوبة مع تنبيه واتساب'],
      ['الموكلون والأتعاب', 'دفتر وإكسيل', 'بطاقة واحدة لكل موكل'],
      ['الوثائق', 'ورق، واتساب، USB', 'مجلد مرتب لكل ملف'],
      ['بدون إنترنت', 'لا شيء', BIENTOT.horsLigne ? 'تطبيق الحاسوب (قريباً)' : 'كل الملفات على الحاسوب'],
      ['المقالات', 'من الصفر كل مرة', 'مسودة من معطيات الملف'],
    ],
  },
  faq: {
    titre: 'الأسئلة الشائعة', sousTitre: 'أجوبة عن أكثر ما يسأل عنه المحامون قبل البدء.',
    items: [
      { q: 'كم الثمن بالضبط؟', r: `مجاني حتى ${PRIX.gratuit.dossiers} ملفات، بلا مدة محددة. ثم أساسي ${PRIX.solo.mois} درهماً في الشهر (${PRIX.solo.dossiers} ملف، محامٍ وكاتب)، ومكتب ${PRIX.cabinet.mois} درهماً (ملفات غير محدودة، ${PRIX.cabinet.utilisateurs} مستعملين)، وبريميوم ${PRIX.premium.mois} درهماً (مساعد ذكي بلا حد). الأداء السنوي: ${PRIX.moisPayesParAn} أشهر بدل 12.` },
      { q: 'هل ملفاتي هو بوابة محاكم؟', r: 'لا. ملفاتي برنامج خاص ومستقل موجّه للمحامين. بوابة محاكم الرسمية التابعة لوزارة العدل تبقى مجانية ومتاحة للجميع، وملفاتي يقرأ المعطيات العمومية التي تعرضها لينبّهكم.' },
      { q: 'هل تحتاجون إلى حسابي على محاكم؟', r: 'لا. يكفي رقم الملف والمحكمة: نقرأ المعطيات العمومية كما تظهر على بوابة محاكم.' },
      { q: 'كيف تُحسب الآجال؟', r: 'حسب قانون المسطرة المدنية، انطلاقاً من الإجراءات المنشورة (حكم، تبليغ…). نختار دائماً التاريخ الأقرب احتياطاً. التنبيه وسيلة مساعدة، ويبقى التحقق النهائي من الأجل للمحامي.' },
      { q: 'هل يعمل بدون إنترنت؟', r: 'تطبيق الحاسوب (قريباً) يحفظ ملفاتكم ووثائقكم على جهازكم ويعمل بدون إنترنت. تحتاجون الاتصال فقط لمتابعة محاكم وإرسال التنبيهات، والتزامن يتم وحده.' },
      { q: 'أين تُحفظ وثائقي؟', r: 'كما تختارون: في السحابة، أو في مجلد «ملفاتي» على سطح مكتب حاسوبكم (قريباً)، أو في الاثنين. ملف لكل قضية، مرتب تلقائياً.' },
      { q: 'هل بياناتي محمية؟', r: 'الاتصال مشفّر، كلمات المرور محفوظة بشكل آمن، والتحقق بخطوتين متاح. تُعالَج أسئلة المساعد الذكي لدى مزوّد خارجي للذكاء الاصطناعي، ولا ترسل تنبيهات واتساب أسماء الأطراف.' },
      { q: 'ماذا يحدث إذا توقفت عن الاشتراك؟', r: 'عند انتهاء الاشتراك المدفوع أو الفترة المجانية لعرض مدفوع، يُوقف الحساب حتى التجديد. بياناتكم محفوظة، لكن متابعة ملفاتكم وتنبيهات آجالها تتوقف إلى حين التجديد. ويمكنكم تحميل نسخة كاملة من بياناتكم في أي وقت، ولو بعد التوقف.' },
      { q: 'كيف أبدأ؟', r: `سجّلوا في دقيقة: نتصل بكم خلال يوم عمل، نفعّل الحساب، ويضيف معكم مستشارنا ملفاتكم الأولى. حتى ${PRIX.gratuit.dossiers} ملفات، الحساب مجاني.` },
    ],
  },
  fin: { titre: 'لا تتركوا أجلاً للصدفة.', texte: `ملفاتكم تحت المراقبة من الليلة. مجاناً حتى ${PRIX.gratuit.dossiers} ملفات.` },
  pied: { slogan: 'ملفاتي برنامج مغربي لتسيير مكاتب المحاماة، مستقل عن وزارة العدل وعن بوابة محاكم الرسمية.', liens: [['#المشاكل', 'المشاكل والحلول'], ['#المزايا', 'المزايا'], ['#الأسعار', 'الأسعار'], ['#الأسئلة', 'الأسئلة'], ['/register', 'التسجيل'], ['/login', 'الدخول']], droits: 'كل الحقوق محفوظة' },
  wa: { demo: 'السلام عليكم، أنا محامٍ وأريد عرضاً مجانياً لملفاتي.', devis: 'السلام عليكم، أريد عرض سعر لعرض ملفاتي المخصص.' },
  avertissement: 'ملفاتي أداة مساعدة: الحساب والتنبيه لا يعوّضان تحقق المحامي من الأجل.',
}

export const FR: Contenu = {
  lang: 'fr', dir: 'ltr', autreLangue: { href: '/', label: 'العربية', court: 'ع' },
  nav: { probleme: 'Problèmes', fonctions: 'Fonctions', donnees: 'Vos données', tarifs: 'Tarifs', faq: 'FAQ', connexion: 'Connexion' },
  hero: {
    badge: 'Logiciel de gestion de cabinet d’avocat au Maroc',
    titre1: 'Tout votre cabinet au même endroit.',
    titre2: 'Et plus aucun délai manqué.',
    // « sans internet » seulement quand l'application hors ligne est livrée (BIENTOT.horsLigne = false)
    sousTitre: `MalafiPro suit vos dossiers sur mahakim, calcule vos délais de recours, vous prévient sur WhatsApp et réunit vos clients et vos documents. Sur mobile et sur ordinateur${BIENTOT.horsLigne ? '' : ', et même sans internet'}.`,
    ctaEssai: 'Commencer gratuitement',
    ctaDemo: 'Démo gratuite sur WhatsApp',
    confiance: ['Sans carte bancaire', 'Pas besoin de votre compte mahakim', 'Vos données vous appartiennent, et vous pouvez les exporter'],
  },
  mock: {
    titre: 'Nouvel acte sur mahakim', acte: '« صدر الحكم وتم تبليغه للطرف المدعى عليه »', ia: 'IA : notification de jugement', delai: 'Délai d’appel',
    question: 'Quand expire le délai d’appel dans ce dossier ?', reponse: 'Date limite pour ce dossier :', source: 'Code de procédure civile',
    wa: 'WhatsApp · MalafiPro', waTexte: 'Plus que 2 jours pour faire appel, dossier', agir: 'À vous', surveiller: 'À l’adversaire',
  },
  bientot: 'Bientôt',
  pb: {
    pastille: 'Le quotidien de l’avocat', titre: 'On connaît vos journées. C’est pour ça qu’on a créé MalafiPro.', sousTitre: 'Huit problèmes que vit chaque avocat au Maroc, et une réponse claire pour chacun.', motPb: 'Le problème', motSol: 'Avec MalafiPro',
    paires: [
      { icone: 'search', pb: 'Ouvrir mahakim dossier par dossier, chaque jour', pbDetail: 'Une heure ou plus par jour à chercher un renvoi ou un jugement.', sol: 'Tous vos dossiers suivis automatiquement', solDetail: 'Plusieurs fois par jour. On vous prévient seulement quand un dossier bouge.' },
      { icone: 'clock', pb: 'Un délai de recours qui passe inaperçu', pbDetail: 'Une notification ratée, le droit du client perdu, votre responsabilité engagée.', sol: 'Délai calculé, alerte WhatsApp', solDetail: '7 jours avant, puis 48 h avant, puis le matin du dernier jour.' },
      { icone: 'calendar', pb: 'Audiences dans l’agenda, le téléphone, les messages', pbDetail: 'Aucun endroit unique. Une erreur de date est vite arrivée.', sol: 'Un agenda qui se remplit seul', solDetail: 'Directement depuis mahakim, et chaque nouveauté arrive sur WhatsApp.' },
      { icone: 'phone', pb: '« Où en est mon dossier ? »', pbDetail: 'Les clients appellent toute la journée, l’information est éparpillée.', sol: 'Chaque client sur un seul écran', solDetail: 'Ses dossiers, le dernier acte, et un point prêt à lui envoyer en une seconde.', bientot: true },
      { icone: 'wallet', pb: 'Des honoraires impayés que personne ne suit', pbDetail: 'Provisions et reliquats notés dans un cahier, ou de mémoire.', sol: 'Honoraires, provisions, reste à payer', solDetail: 'Par client et par dossier : factures, règlements et reste à payer au même endroit.', bientot: true },
      { icone: 'folder', pb: 'Documents sur papier, WhatsApp et clé USB', pbDetail: 'Retrouver une requête ou un jugement prend du temps, et on perd des pièces.', sol: 'Un dossier par affaire sur votre bureau', solDetail: 'Rangé automatiquement, consultable, sauvegardé.', bientot: true },
      { icone: 'wifi', pb: 'Pas d’internet au tribunal', pbDetail: 'Vous avez besoin du dossier devant le juge, et le réseau ne passe pas.', sol: 'Fonctionne sans internet', solDetail: 'Tous vos dossiers sur votre PC, synchronisés au retour de la connexion.', bientot: true },
      { icone: 'pen', pb: 'Les mêmes informations retapées à chaque acte', pbDetail: 'Parties, numéro, tribunal… et des heures de recherche juridique.', sol: 'Brouillons prêts et assistant juridique', solDetail: 'Actes générés depuis le dossier, réponses citant les textes marocains.' },
    ],
  },
  fonctions: {
    pastille: 'Toutes les fonctions', titre: 'Tout ce dont votre cabinet a besoin, dans un seul logiciel', sousTitre: 'Commencez gratuitement avec 5 dossiers, changez d’offre quand le cabinet grandit.',
    cartes: [
      { icone: 'search', titre: 'Suivi mahakim automatique', texte: 'Tribunaux de première instance et cours d’appel. Le numéro du dossier suffit : pas besoin de votre compte.', large: true },
      { icone: 'clock', titre: 'Délais « à vous » et « à l’adversaire »', texte: 'Vos délais en couleur avec un bouton d’action. Ceux de l’adversaire sous surveillance, sans bruit.' },
      { icone: 'bell', titre: 'Alertes WhatsApp', texte: 'Sans le nom des parties, avec des heures calmes que vous choisissez.' },
      { icone: 'users', titre: 'Gestion des clients (CRM)', texte: 'Fiche client, dossiers liés, honoraires, historique des échanges et détection des conflits d’intérêts.', bientot: true, large: true },
      { icone: 'sparkles', titre: 'Assistant juridique en arabe', texte: 'Des réponses qui citent les textes, pour vérifier vous-même.' },
      { icone: 'file', titre: 'Rédaction des actes', texte: 'Requêtes et mises en demeure depuis le dossier, export Word.' },
      { icone: 'laptop', titre: 'Application PC hors ligne', texte: 'Vos documents dans un dossier sur le bureau, sauvegarde quotidienne.', bientot: true, large: true },
      { icone: 'team', titre: 'Équipe du cabinet', texte: 'Avocats, stagiaires, secrétariat : chacun son rôle et ses droits.' },
      { icone: 'shield', titre: 'Confidentialité et sécurité', texte: 'Connexion chiffrée, double authentification, droits par utilisateur.' },
    ],
  },
  crm: {
    pastille: 'Nouveau · Gestion des clients', titre: 'Vos clients, leurs dossiers et vos honoraires sur un seul écran',
    texte: 'Tout ce qui concerne un client sur une seule fiche : fini les cahiers et les messages éparpillés.',
    points: ['Fiche client : personne ou société, téléphone, adresse, pièces', 'Tous ses dossiers liés automatiquement à mahakim', 'Honoraires : convenu, provisions, reste à payer', 'Historique des appels, rendez-vous et messages', 'Détection des conflits d’intérêts avant d’accepter un dossier', 'Point d’avancement prêt à envoyer au client'],
    fiche: { nom: 'Atlas Distribution SARL', type: 'Société · cliente depuis 2024', dossiers: 'Dossiers actifs', honoraires: 'Honoraires', regle: 'Réglé', reste: 'Reste', dernier: 'Dernier échange : appel, hier', conflit: 'Aucun conflit d’intérêts' },
  },
  donnees: {
    pastille: 'Vos données', titre: 'Vos données, là où vous le voulez',
    texte: 'Le secret professionnel n’est pas un détail. Choisissez où sont gardés vos dossiers et vos documents.',
    options: [
      { titre: 'Dans le cloud', texte: 'Sur mobile et PC, partout. Connexion chiffrée et sauvegardes.', pour: 'Pour l’avocat mobile' },
      { titre: 'Sur votre PC', texte: 'Une application qui marche sans internet. Les documents dans un dossier sur le bureau.', pour: 'Pour garder ses données chez soi', bientot: true },
      { titre: 'Les deux', texte: 'Vous travaillez hors ligne, la synchronisation se fait seule au retour du réseau.', pour: 'Le plus sûr et le plus pratique', bientot: true },
    ],
    dossierBureau: 'Bureau › MalafiPro › 2026-1801-77', fichiers: ['Requête introductive.docx', 'Jugement 1re instance.pdf', 'PV de notification.pdf'], synchro: BIENTOT.horsLigne ? 'Synchronisé · hors ligne bientôt' : 'Synchronisé · fonctionne hors ligne',
  },
  tarifs: {
    pastille: 'Tarifs', titre: 'Commencez gratuitement, abonnez-vous quand il le faut', sousTitre: 'L’offre gratuite n’a ni durée limitée ni carte bancaire.',
    mensuel: 'Mensuel', annuel: 'Annuel', economie: '2 mois offerts',
    parMois: 'DH / mois', parAn: 'DH / an', dh: 'DH',
    offres: [
      { id: 'gratuit', nom: 'Gratuit', pour: 'Pour commencer sans rien payer', cta: 'Créer mon compte gratuit',
        inclus: [`${PRIX.gratuit.dossiers} dossiers suivis sur mahakim`, '1 avocat', 'Délais, agenda et alertes WhatsApp', `Factures pour ${PRIX.gratuit.clientsFactures} clients`, 'Fiche dans l’annuaire, visible sur Google'], sans: 'Sans assistant IA' },
      { id: 'solo', nom: 'Essentiel', pour: 'Pour un avocat et son secrétariat', avant: 'Tout le Gratuit, avec :', cta: 'Choisir Essentiel',
        inclus: [`${PRIX.solo.dossiers} dossiers`, '1 avocat et 1 secrétaire', 'Assistant juridique IA', 'Factures pour tous vos clients', 'Rédaction d’actes en Word', 'Lecture des scans en arabe et en français'] },
      { id: 'cabinet', nom: 'Cabinet', pour: 'Pour les cabinets et associés', populaire: true, avant: 'Tout Essentiel, avec :', cta: 'Choisir Cabinet',
        inclus: ['Dossiers illimités', `${PRIX.cabinet.utilisateurs} utilisateurs (avocats et secrétariat)`, 'Assistant IA pour toute l’équipe', 'Rôles et droits par membre', 'Un conseiller ajoute vos premiers dossiers avec vous'] },
      { id: 'premium', nom: 'Premium', pour: 'Pour ceux qui travaillent chaque jour avec l’assistant', avant: 'Tout Cabinet, avec :', cta: 'Choisir Premium',
        inclus: ['Assistant illimité, avec notre modèle le plus intelligent', 'Il raisonne avant de répondre aux questions complexes', `${PRIX.premium.utilisateurs} utilisateurs`, 'Support prioritaire'] },
    ],
    surMesure: {
      pastille: 'Hébergé chez vous', titre: 'MalafiPro sur les serveurs de votre cabinet',
      texte: 'Vous préférez garder les dossiers de vos clients au cabinet ? Nous installons MalafiPro sur votre serveur et l’adaptons à votre façon de travailler.',
      points: ['Dossiers et documents enregistrés sur votre serveur', 'Installation et réglages par notre équipe', 'Utilisateurs et fonctions selon vos besoins', 'Reprise de vos données et formation de l’équipe'],
      prix: 'Prix sur mesure', prixNote: 'Un appel pour comprendre vos besoins, puis un devis.', cta: 'Demander un devis', schema: 'Le serveur de votre cabinet',
    },
  },
  flux: {
    pastille: 'Comment ça marche', titre: 'MalafiPro consulte mahakim à votre place. Vous regardez juste votre téléphone.', texte: 'Plus besoin d’ouvrir le portail dossier par dossier : l’application vérifie en continu, vous voyez le résultat prêt.',
    mahakim: 'Portail mahakim', app: 'MalafiPro', avocat: 'L’avocat',
    etapes: [['Vérifie automatiquement', 'Tous vos dossiers, plusieurs fois par jour'], ['Lit et calcule', 'L’IA classe l’acte et calcule le délai'], ['Vous prévient', 'WhatsApp + agenda sur mobile et PC']],
    vous: 'Vous : un coup d’œil à l’agenda et aux nouveautés', frequence: 'Toutes les 2 h pour les dossiers urgents · toutes les 6 h pour les autres',
  },
  ia: {
    pastille: 'Intelligence artificielle', titre: 'Une IA qui connaît le droit marocain et vos dossiers', texte: 'Pas un chatbot générique : elle travaille sur les textes marocains et sur les données de vos dossiers.',
    cartes: [
      { icone: 'scan', titre: 'Lit chaque nouvel acte', texte: 'Jugement, notification, renvoi… elle le classe et en déduit le délai qui court.' },
      { icone: 'sparkles', titre: 'Répond à vos questions juridiques', texte: 'Posez vos questions comme à un confrère : réponses avec les textes cités.' },
      { icone: 'file', titre: 'Rédige les actes', texte: 'Requête d’appel, mémoire en réponse, demande d’exécution… depuis le dossier.' },
      { icone: 'list', titre: 'Résume le dossier', texte: 'Où il en est, le dernier acte, ce qu’on attend de vous : en deux lignes.' },
    ],
    garde: 'L’IA propose, l’avocat décide : chaque réponse cite ses sources, chaque brouillon se relit avant dépôt.',
  },
  docs: {
    pastille: 'Préparer le dossier', titre: 'Tous les documents du dossier en un clic, en Word', texte: 'Les données du client et du dossier sont remplies automatiquement. Téléchargez tout en .zip et modifiez dans Word.',
    liste: ['Convention d’honoraires', 'Procuration spéciale', 'Page de garde et registre des audiences', 'Reçu de provision', 'Bordereau de pièces', 'Lettre d’information au client', 'Note d’honoraires et facture'],
    ia: '+ Les actes de procédure selon l’étape du dossier : appel, demande de notification, d’exécution… rédigés par l’IA.',
  },
  ecrans: {
    pastille: 'Dans l’application', titre: 'Simple, en arabe, sur ordinateur et téléphone', texte: 'Captures réelles de MalafiPro (données de démonstration).',
    items: [
      { src: '/landing/ecrans/dossier-travail-fr-2312-1200.webp', titre: 'Dossier de travail', alt: 'Écran dossier de travail : documents et actes' },
      { src: '/landing/ecrans/fiche-client-fr-2312-1200.webp', titre: 'Fiche client', alt: 'Écran fiche client : dossiers, factures, règlements' },
      { src: '/landing/ecrans/facture-fr-2312-1200.webp', titre: 'Facture', alt: 'Écran facture numérotée avec règlements' },
      { src: '/landing/ecrans/agenda-fr-2312-1200.webp', titre: 'Agenda', alt: 'Agenda des audiences et délais du mois de décembre' },
    ],
  },
  compare: {
    titre: 'Avant et après MalafiPro', sans: 'Aujourd’hui', avec: 'Avec MalafiPro',
    lignes: [
      ['Suivi mahakim', 'À la main, dossier par dossier', 'Automatique, plusieurs fois par jour'],
      ['Délais de recours', 'Calcul manuel', 'Calculés, alerte WhatsApp'],
      ['Clients et honoraires', 'Cahier et Excel', 'Une fiche par client'],
      ['Documents', 'Papier, WhatsApp, clé USB', 'Un dossier rangé par affaire'],
      ['Sans internet', 'Rien', BIENTOT.horsLigne ? 'Application PC (bientôt)' : 'Tous les dossiers sur le PC'],
      ['Actes', 'Repartir de zéro', 'Brouillon depuis le dossier'],
    ],
  },
  faq: {
    titre: 'Questions fréquentes', sousTitre: 'Les réponses aux questions que posent les avocats avant de commencer.',
    items: [
      { q: 'Combien ça coûte, exactement ?', r: `Gratuit jusqu’à ${PRIX.gratuit.dossiers} dossiers, sans limite de durée. Ensuite, Essentiel à ${PRIX.solo.mois} DH par mois (${PRIX.solo.dossiers} dossiers, un avocat et une secrétaire), Cabinet à ${PRIX.cabinet.mois} DH (dossiers illimités, ${PRIX.cabinet.utilisateurs} utilisateurs) et Premium à ${PRIX.premium.mois} DH (assistant IA illimité). En annuel : ${PRIX.moisPayesParAn} mois payés au lieu de 12.` },
      { q: 'MalafiPro est-il le portail mahakim ?', r: 'Non. MalafiPro est un logiciel privé et indépendant pour les avocats. Le portail officiel mahakim, du ministère de la Justice, reste gratuit et ouvert à tous ; MalafiPro lit les informations publiques qu’il affiche pour vous alerter.' },
      { q: 'Avez-vous besoin de mon compte mahakim ?', r: 'Non. Le numéro du dossier et le tribunal suffisent : nous lisons les informations publiques affichées sur mahakim.' },
      { q: 'Comment les délais sont-ils calculés ?', r: 'Selon le Code de procédure civile, à partir des actes publiés (jugement, notification…). Nous retenons toujours la date la plus prudente. L’alerte est une aide : la vérification finale du délai reste celle de l’avocat.' },
      { q: 'Ça marche sans internet ?', r: 'L’application PC (bientôt) garde vos dossiers et documents sur votre ordinateur et fonctionne hors ligne. La connexion sert seulement au suivi mahakim et à l’envoi des alertes ; la synchronisation est automatique.' },
      { q: 'Où sont stockés mes documents ?', r: 'Comme vous voulez : dans le cloud, dans un dossier « MalafiPro » sur le bureau de votre PC (bientôt), ou les deux. Un dossier par affaire, rangé automatiquement.' },
      { q: 'Mes données sont-elles protégées ?', r: 'Connexion chiffrée, mots de passe protégés, double authentification disponible. Les questions posées à l’assistant IA sont traitées par un fournisseur d’IA externe. Les alertes WhatsApp ne contiennent jamais le nom des parties.' },
      { q: 'Et si j’arrête mon abonnement ?', r: 'À la fin d’un abonnement payé, ou de l’essai d’une offre payante, le compte est bloqué jusqu’au paiement. Vos données sont conservées, mais le suivi de vos dossiers et leurs alertes s’arrêtent jusque-là. Vous pouvez télécharger une copie complète de vos données à tout moment, même après l’arrêt.' },
      { q: 'Comment commencer ?', r: `Inscrivez-vous en une minute : nous vous appelons sous un jour ouvré, nous activons le compte et notre conseiller ajoute vos premiers dossiers avec vous. Le compte est gratuit jusqu’à ${PRIX.gratuit.dossiers} dossiers.` },
    ],
  },
  fin: { titre: 'Ne laissez plus aucun délai au hasard.', texte: `Vos dossiers surveillés dès ce soir. Gratuit jusqu’à ${PRIX.gratuit.dossiers} dossiers.` },
  pied: { slogan: 'MalafiPro est un logiciel marocain de gestion de cabinet d’avocat, indépendant du ministère de la Justice et du portail officiel mahakim.', liens: [['#problemes', 'Problèmes'], ['#fonctions', 'Fonctions'], ['#tarifs', 'Tarifs'], ['#faq', 'FAQ'], ['/register', 'Inscription'], ['/login', 'Connexion']], droits: 'Tous droits réservés' },
  wa: { demo: 'Bonjour, je suis avocat et je souhaite une démo gratuite de MalafiPro.', devis: 'Bonjour, je souhaite un devis pour une offre MalafiPro sur mesure.' },
  avertissement: 'MalafiPro est un outil d’aide : le calcul et l’alerte ne remplacent pas la vérification du délai par l’avocat.',
}

/** Ancres des sections (en arabe sur /, en français sur /fr). */
export const ANCRES: Record<Langue, { pb: string; fonctions: string; donnees: string; tarifs: string; faq: string }> = {
  ar: { pb: 'المشاكل', fonctions: 'المزايا', donnees: 'بياناتكم', tarifs: 'الأسعار', faq: 'الأسئلة' },
  fr: { pb: 'problemes', fonctions: 'fonctions', donnees: 'donnees', tarifs: 'tarifs', faq: 'faq' },
}
