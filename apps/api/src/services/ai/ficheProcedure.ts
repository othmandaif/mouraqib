/**
 * T-05 : fiche des délais de recours les plus demandés, injectée dans le contexte de l'assistant quand la question
 * porte sur un délai. Mêmes règles que services/deadlines/delaiRules.ts (relecture : docs/DELAIS_VALIDATION.md).
 * Ces lignes sont des repères courts ; le corpus complet doit être chargé dans chunk_juridique (voir README).
 * ⚠️ À faire relire par un avocat inscrit.
 */
export interface RepereDelai { loi: string; article: string; texte: string }

const NOUVEAU = 'القانون 58.25 (قانون المسطرة المدنية الجديد)'
const ANCIEN = 'قانون المسطرة المدنية القديم (ظهير 1974)'
export const REPERES_DELAIS: RepereDelai[] = [
  { loi: NOUVEAU, article: '643', texte: 'طرق الطعن في الأحكام الصادرة قبل 24 غشت 2026 تبقى خاضعة للقانون القديم ولو بُلّغت بعده: المعيار هو تاريخ صدور الحكم.' },
  { loi: NOUVEAU, article: '204', texte: 'الاستئناف: ثلاثون يوماً من تاريخ التبليغ (لا من تاريخ الصدور)، بما في ذلك قضايا الأسرة.' },
  { loi: NOUVEAU, article: '200', texte: 'التعرض: خمسة عشر يوماً من التبليغ، وفقط ضد الأحكام الغيابية غير القابلة للاستئناف.' },
  { loi: NOUVEAU, article: '230', texte: 'الأوامر الاستعجالية: الاستئناف داخل خمسة عشر يوماً من التبليغ، ولا تقبل التعرض.' },
  { loi: NOUVEAU, article: '225', texte: 'رفض الأمر المبني على طلب: الاستئناف داخل سبعة أيام من تاريخ النطق.' },
  { loi: NOUVEAU, article: '239', texte: 'الأمر بالأداء: التعرض داخل خمسة عشر يوماً من التبليغ.' },
  { loi: NOUVEAU, article: '380', texte: 'الطعن بالنقض: ثلاثون يوماً من تبليغ القرار (رقم المادة من مصادر ثانوية).' },
  { loi: ANCIEN, article: '134', texte: 'للأحكام الصادرة قبل 24 غشت 2026: الاستئناف ثلاثون يوماً من التبليغ، وخمسة عشر يوماً في قضايا الأسرة.' },
  { loi: ANCIEN, article: '130', texte: 'للأحكام الصادرة قبل 24 غشت 2026: التعرض عشرة أيام من التبليغ.' },
  { loi: 'القانون 53.95 المحدث للمحاكم التجارية', article: '18', texte: 'للأحكام التجارية الصادرة قبل 24 غشت 2026: الاستئناف خمسة عشر يوماً من التبليغ. بعد هذا التاريخ: ثلاثون يوماً حسب المادة 204، مع التنبيه إلى استهداف 15 يوماً احتياطاً.' },
]

export const NOTE_SEMANTIQUE = `ملاحظات إجرائية ثابتة:
- في بوابة محاكم، وصف «حكم قطعي» يقابل «حكم تمهيدي» (فصل في الجوهر مقابل إجراء تحقيق)، ولا يعني أن الحكم غير قابل للطعن. لا تقترحوا «تصحيح» هذا الوصف.
- الآجال تُحسب من تاريخ التبليغ الفعلي، لا من تاريخ صدور الحكم. إن لم يكن التبليغ قد تم، قولوا ذلك واقترحوا طلب التبليغ.
- قانون المسطرة المدنية الجديد هو القانون رقم 58.25 (الجاري به العمل منذ 24 غشت 2026، وكان مشروعه يحمل رقم 02.23). اسألوا دائماً عن تاريخ صدور الحكم قبل ذكر الأجل.
- الأجل كامل: لا يُحسب يوم التبليغ ولا اليوم الأخير، وإذا صادف الأخير يوم عطلة امتد إلى أول يوم عمل. انصحوا دائماً بعدم التعويل على هذا الامتداد.`

const MOTS_DELAI = /أجل|آجال|اجل|استئناف|تعرض|تعرّض|نقض|طعن|إعادة النظر|délai|appel|opposition|cassation|recours/i

export const questionSurDelai = (q: string) => MOTS_DELAI.test(q)

export function blocReperes(): string {
  return '\n\n=== مراجع إجرائية أساسية (للآجال) ===\n'
    + REPERES_DELAIS.map((r) => `- ${r.loi}، الفصل/المادة ${r.article}: ${r.texte}`).join('\n')
    + '\n' + NOTE_SEMANTIQUE
}

/** Titre lisible d'une source (les fichiers importés portaient « … compressed », « .pdf », des tirets bas). */
export function titreSourcePropre(t: string | null): string | null {
  if (!t) return t
  return t.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').replace(/\b(compressed|compress|final|v\d+)\b/gi, '').replace(/\s{2,}/g, ' ').trim() || t
}
