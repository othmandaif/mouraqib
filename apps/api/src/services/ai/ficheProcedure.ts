/**
 * T-05 : fiche des délais de recours les plus demandés, injectée dans le contexte de l'assistant quand la question
 * porte sur un délai. La base vectorielle (chunk_juridique) ne contenait pas le Code de procédure civile : l'assistant
 * ne pouvait jamais citer l'article du délai d'appel. Ces lignes sont des repères courts ; le corpus complet (CPC, DOC,
 * Code de commerce, Code de la famille, Code du travail) doit être chargé dans chunk_juridique (voir README).
 * ⚠️ À faire valider par un avocat, comme delaiRules.ts.
 */
export interface RepereDelai { loi: string; article: string; texte: string }

export const REPERES_DELAIS: RepereDelai[] = [
  { loi: 'قانون المسطرة المدنية', article: '134', texte: 'أجل الاستئناف في القضايا المدنية: ثلاثون يوماً من تاريخ تبليغ الحكم (لا من تاريخ صدوره).' },
  { loi: 'قانون المسطرة المدنية', article: '130', texte: 'التعرض على الأحكام الغيابية: عشرة أيام من تاريخ التبليغ، وهو مفتوح للطرف المحكوم عليه غيابياً فقط.' },
  { loi: 'قانون المسطرة المدنية', article: '153', texte: 'الأوامر الاستعجالية: استئنافها داخل خمسة عشر يوماً من تاريخ التبليغ، ولا تقبل التعرض.' },
  { loi: 'قانون المسطرة المدنية', article: '358', texte: 'الطعن بالنقض: ثلاثون يوماً من تاريخ تبليغ القرار المطعون فيه.' },
  { loi: 'القانون 53.95 المحدث للمحاكم التجارية', article: '18', texte: 'استئناف أحكام المحاكم التجارية: خمسة عشر يوماً من تاريخ التبليغ أمام محكمة الاستئناف التجارية.' },
  { loi: 'قانون المسطرة المدنية', article: '402', texte: 'إعادة النظر: ثلاثون يوماً من تاريخ تبليغ الحكم أو من اكتشاف السبب حسب الحالة.' },
]

export const NOTE_SEMANTIQUE = `ملاحظات إجرائية ثابتة:
- في بوابة محاكم، وصف «حكم قطعي» يقابل «حكم تمهيدي» (فصل في الجوهر مقابل إجراء تحقيق)، ولا يعني أن الحكم غير قابل للطعن. لا تقترحوا «تصحيح» هذا الوصف.
- الآجال تُحسب من تاريخ التبليغ الفعلي، لا من تاريخ صدور الحكم. إن لم يكن التبليغ قد تم، قولوا ذلك واقترحوا طلب التبليغ.
- قانون المسطرة المدنية الجديد هو القانون رقم 58.25 (الجاري به العمل منذ 24 غشت 2026، وكان مشروعه يحمل رقم 02.23): أرقام الفصول أعلاه من ظهير 1974، فنبّهوا إلى أن الترقيم تغيّر وتحقّقوا من المادة المقابلة في القانون الجديد وأحكامه الانتقالية.`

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
