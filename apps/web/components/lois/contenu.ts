// Textes de la page « Lois marocaines ». Descriptions générales, sans chiffre non vérifié ; le détail est dans les
// articles du blog liés. Les numéros de lois sont ceux des textes publiés au Bulletin officiel (à relire).
import type { Langue } from '@/components/landing/contenu'
import type { LoiId } from '@/lib/lois'

type TexteLoi = { nom: string; reference: string; resume: string; themes: string[] }

export const UI_LOIS = {
  ar: {
    nav: 'القوانين', titre: 'القوانين المغربية التي يعمل بها المحامي | ملفاتي',
    description: 'المسطرة المدنية 58.25، مدونة الأسرة، قانون الالتزامات والعقود، مدونة التجارة والشغل وقوانين الكراء: ملخص كل نص ومقالات تشرحه.',
    h1: 'القوانين المغربية التي تعملون بها كل يوم',
    lead: 'لكل نص: مرجعه، ما يغطيه، والمواضيع التي تعود في الملفات. والمقالات التي تشرحه بلغة واضحة، مع الرابط إلى النص الرسمي.',
    reference: 'المرجع', themes: 'مواضيع تتكرر في الملفات', articles: 'مقالات تشرحه', source: 'النص الرسمي على بوابة عدالة', sommaire: 'النصوص',
  },
  fr: {
    nav: 'Lois', titre: 'Les lois marocaines de l’avocat au quotidien | MalafiPro',
    description: 'Procédure civile 58-25, Moudawana, DOC, codes de commerce et du travail, baux : l’essentiel de chaque texte et les articles qui l’expliquent.',
    h1: 'Les lois marocaines que vous appliquez chaque jour',
    lead: 'Pour chaque texte : sa référence, ce qu’il couvre et les questions qui reviennent dans les dossiers. Avec les articles qui l’expliquent clairement et le lien vers le texte officiel.',
    reference: 'Référence', themes: 'Questions fréquentes dans les dossiers', articles: 'Articles qui l’expliquent', source: 'Texte officiel sur le portail Adala', sommaire: 'Les textes',
  },
} as const

export const LOIS_TEXTES: Record<Langue, Record<LoiId, TexteLoi>> = {
  ar: {
    cpc: { nom: 'قانون المسطرة المدنية', reference: 'القانون رقم 58.25 (دخل حيز التنفيذ في غشت 2026)', resume: 'ينظم سير الدعوى المدنية من رفعها إلى تنفيذ الحكم: الاختصاص، التبليغ، الآجال، طرق الطعن والتنفيذ. يعوّض ظهير 1974.', themes: ['آجال الاستئناف والتعرض والنقض', 'التبليغ وآثاره على سريان الآجال', 'الاختصاص النوعي والمحلي', 'القضاء الاستعجالي والتنفيذ'] },
    moudawana: { nom: 'مدونة الأسرة', reference: 'القانون رقم 70.03 (2004)', resume: 'تنظم الزواج وانحلاله والآثار المترتبة عنه: الطلاق والتطليق، النفقة، الحضانة، النسب والإرث.', themes: ['التطليق للشقاق', 'النفقة وتحديد مبلغها', 'الحضانة وزيارة المحضون', 'توثيق الزواج وثبوت الزوجية'] },
    doc: { nom: 'قانون الالتزامات والعقود', reference: 'ظهير 9 رمضان 1331 (12 غشت 1913)، كما تم تغييره', resume: 'الشريعة العامة للعقود والمسؤولية المدنية: تكوين العقد، آثاره، انقضاء الالتزامات والتقادم.', themes: ['التقادم وقطعه', 'المسؤولية العقدية والتقصيرية', 'بطلان العقد وإبطاله', 'الإثبات بالكتابة'] },
    commerce: { nom: 'مدونة التجارة', reference: 'القانون رقم 15.95، كما تم تغييره (منها القانون 71.24 بشأن الشيك)', resume: 'تنظم التاجر والأصل التجاري والأوراق التجارية والعقود التجارية ومساطر صعوبات المقاولة.', themes: ['الشيك بدون رصيد', 'الكمبيالة والسند لأمر', 'الأصل التجاري', 'صعوبات المقاولة'] },
    travail: { nom: 'مدونة الشغل', reference: 'القانون رقم 65.99 (2004)', resume: 'تنظم علاقات الشغل الفردية والجماعية: عقد الشغل، الأجر، مدة العمل، الفصل والتعويضات.', themes: ['الفصل التعسفي والتعويض عنه', 'مسطرة الفصل التأديبي', 'الأجر والأقدمية', 'حوادث الشغل (نص خاص)'] },
    'bail-habitation': { nom: 'كراء المحلات المعدة للسكنى أو للاستعمال المهني', reference: 'القانون رقم 67.12', resume: 'ينظم العلاقة بين المكري والمكتري في الكراء السكني والمهني: العقد، الوجيبة الكرائية ومراجعتها، الإفراغ.', themes: ['أداء الوجيبة الكرائية', 'مراجعة السومة', 'الإفراغ وأسبابه', 'إثبات العلاقة الكرائية'] },
    'bail-commercial': { nom: 'كراء العقارات أو المحلات المخصصة للاستعمال التجاري أو الصناعي أو الحرفي', reference: 'القانون رقم 49.16', resume: 'يحمي الحق في الكراء التجاري ويحدد شروط الإفراغ والتعويض عنه ومسطرته.', themes: ['الإفراغ والتعويض الكامل', 'الإنذار بالإفراغ', 'التولية والتخلي عن الكراء', 'مراجعة الوجيبة'] },
    penal: { nom: 'مجموعة القانون الجنائي', reference: 'ظهير 26 نونبر 1962، كما تم تغييره', resume: 'يحدد الجرائم والعقوبات والقواعد العامة للمسؤولية الجنائية.', themes: ['أركان الجريمة', 'ظروف التخفيف والتشديد', 'جرائم الأموال', 'العقوبات البديلة (نص خاص)'] },
    cpp: { nom: 'قانون المسطرة الجنائية', reference: 'القانون رقم 22.01، كما تم تغييره', resume: 'ينظم البحث التمهيدي والمتابعة والتحقيق والمحاكمة وطرق الطعن في المادة الجنائية.', themes: ['الحراسة النظرية وحقوق الدفاع', 'الاعتقال الاحتياطي', 'آجال الطعن الجنائية', 'المطالبة بالحق المدني'] },
    juridictions: { nom: 'قوانين المحاكم المتخصصة', reference: 'القانون 53.95 (المحاكم التجارية) والقانون 41.90 (المحاكم الإدارية)', resume: 'يحددان اختصاص المحاكم التجارية والإدارية والمساطر الخاصة أمامها.', themes: ['اختصاص المحكمة التجارية', 'دعوى الإلغاء والقضاء الشامل', 'نزع الملكية للمنفعة العامة', 'الأمر بالأداء'] },
  },
  fr: {
    cpc: { nom: 'Code de procédure civile', reference: 'Loi n° 58-25 (en vigueur depuis août 2026)', resume: 'Organise le procès civil de l’introduction de l’instance à l’exécution du jugement : compétence, notification, délais, voies de recours et exécution. Remplace le dahir de 1974.', themes: ['Délais d’appel, d’opposition et de pourvoi', 'La notification et le point de départ des délais', 'Compétence d’attribution et territoriale', 'Référés et exécution'] },
    moudawana: { nom: 'Code de la famille (Moudawana)', reference: 'Loi n° 70-03 (2004)', resume: 'Régit le mariage, sa dissolution et ses effets : divorce, pension alimentaire, garde des enfants, filiation et successions.', themes: ['Divorce pour discorde (chiqaq)', 'Pension alimentaire et son montant', 'Garde et droit de visite', 'Reconnaissance du mariage'] },
    doc: { nom: 'Dahir des obligations et contrats (DOC)', reference: 'Dahir du 12 août 1913, tel que modifié', resume: 'Droit commun des contrats et de la responsabilité civile : formation, effets, extinction des obligations et prescription.', themes: ['Prescription et interruption', 'Responsabilité contractuelle et délictuelle', 'Nullité et rescision', 'Preuve par écrit'] },
    commerce: { nom: 'Code de commerce', reference: 'Loi n° 15-95, telle que modifiée (dont la loi 71-24 sur le chèque)', resume: 'Régit le commerçant, le fonds de commerce, les effets de commerce, les contrats commerciaux et les difficultés de l’entreprise.', themes: ['Chèque sans provision', 'Lettre de change et billet à ordre', 'Fonds de commerce', 'Difficultés de l’entreprise'] },
    travail: { nom: 'Code du travail', reference: 'Loi n° 65-99 (2004)', resume: 'Régit les relations de travail individuelles et collectives : contrat, salaire, durée du travail, licenciement et indemnités.', themes: ['Licenciement abusif et indemnisation', 'Procédure disciplinaire', 'Salaire et ancienneté', 'Accidents du travail (texte spécial)'] },
    'bail-habitation': { nom: 'Baux d’habitation et à usage professionnel', reference: 'Loi n° 67-12', resume: 'Régit la relation bailleur-locataire pour l’habitation et l’usage professionnel : contrat, loyer et révision, expulsion.', themes: ['Paiement du loyer', 'Révision du loyer', 'Expulsion et ses motifs', 'Preuve du bail'] },
    'bail-commercial': { nom: 'Baux commerciaux, industriels et artisanaux', reference: 'Loi n° 49-16', resume: 'Protège le droit au bail commercial et fixe les conditions, l’indemnité et la procédure d’éviction.', themes: ['Éviction et indemnité', 'Mise en demeure d’évacuer', 'Cession et sous-location', 'Révision du loyer'] },
    penal: { nom: 'Code pénal', reference: 'Dahir du 26 novembre 1962, tel que modifié', resume: 'Définit les infractions, les peines et les règles générales de la responsabilité pénale.', themes: ['Éléments de l’infraction', 'Circonstances atténuantes et aggravantes', 'Infractions contre les biens', 'Peines alternatives (texte spécial)'] },
    cpp: { nom: 'Code de procédure pénale', reference: 'Loi n° 22-01, telle que modifiée', resume: 'Organise l’enquête, les poursuites, l’instruction, le jugement et les voies de recours en matière pénale.', themes: ['Garde à vue et droits de la défense', 'Détention préventive', 'Délais de recours pénaux', 'Constitution de partie civile'] },
    juridictions: { nom: 'Lois sur les juridictions spécialisées', reference: 'Loi 53-95 (tribunaux de commerce) et loi 41-90 (tribunaux administratifs)', resume: 'Fixent la compétence des juridictions de commerce et administratives et les procédures propres à chacune.', themes: ['Compétence du tribunal de commerce', 'Recours en annulation et plein contentieux', 'Expropriation pour utilité publique', 'Injonction de payer'] },
  },
}
