import { TypeEvenement } from '@prisma/client'

export interface ClassificationResult {
  typeEvenement: TypeEvenement
  sousType?: string
  confiance: number
  methode: 'REGEX' | 'LLM' | 'FALLBACK'
}

// Patterns du plus spécifique au plus général pour éviter les faux positifs
const PATTERNS: Array<{
  pattern: RegExp
  type: TypeEvenement
  sousType?: string
  confiance: number
}> = [
  // ── Expertises (avant renvoi pour éviter faux positifs) ──────────────────
  { pattern: /تأخير.*خبرة|إحالة.*خبير|خبرة.*فنية|رُجئت.*خبرة/i,      type: TypeEvenement.RENVOI_EXPERT,       confiance: 0.92 },
  { pattern: /ندب.*خبير|تعيين.*خبير|خبرة.*مأمور بها|أمر.*بخبرة/i,     type: TypeEvenement.EXPERTISE_ORDONNEE,  confiance: 0.90 },
  { pattern: /إيداع.*تقرير.*الخبرة|تقرير.*الخبير.*مودع|أودع.*الخبير/i, type: TypeEvenement.EXPERTISE_DEPOSEE,   confiance: 0.90 },

  // ── Renvoi « pour notification » : AVANT le motif générique تبليغ, sinon il serait pris
  //    pour une notification et ferait courir un délai à tort ──────────────────
  { pattern: /تأجيل.*للتبليغ|تأخير.*للإعلام|رُجئت.*للتبليغ/i,          type: TypeEvenement.RENVOI_NOTIFICATION, confiance: 0.90 },

  // ── Notifications (avant renvoi) ─────────────────────────────────────────
  { pattern: /تبليغ.*الحكم|إعلام.*بالحكم|تبليغ.*بالمقرر/i,             type: TypeEvenement.NOTIFICATION_PARTIE, sousType: 'NOTIFICATION_JUGEMENT', confiance: 0.92 },
  { pattern: /تبليغ.*للتنفيذ|تنفيذ.*الحكم/i,                            type: TypeEvenement.SIGNIFICATION,       confiance: 0.88 },
  { pattern: /تبليغ|إعلام|إخطار|تنفيذ.*التبليغ/i,                       type: TypeEvenement.NOTIFICATION_PARTIE, confiance: 0.85 },

  // ── Renvois ──────────────────────────────────────────────────────────────
  { pattern: /تأخير|تأجيل|إرجاء|رُجئت|أُجلت|مؤجلة/i,                   type: TypeEvenement.RENVOI_SIMPLE,       confiance: 0.88 },

  // ── Délibéré & Jugements ─────────────────────────────────────────────────
  { pattern: /حجز للمداولة|احتجاز للمداولة|للمداولة|للنطق بالحكم|حجز.*للحكم|للتأمل/i, type: TypeEvenement.MISE_EN_DELIBERE,    confiance: 0.95 },
  { pattern: /صدر الحكم|صدور الحكم|حكم بتاريخ|قضت المحكمة|حكم ابتدائي/i, type: TypeEvenement.JUGEMENT_RENDU,    confiance: 0.95 },
  { pattern: /صدر الأمر|أمر قضائي|أمر استعجالي/i,                        type: TypeEvenement.ORDONNANCE_RENDUE,  confiance: 0.90 },
  // Formulations fréquentes du dispositif sur mahakim (« الحكم بأداء… », « حكمت المحكمة… », « قرار استئنافي »).
  // Sans elles, un jugement non reconnu partait au LLM et, en cas d'échec, finissait en AUTRE → aucun délai.
  { pattern: /(^|\s|—\s*)(الحكم|حكم) (ب|على|في|برفض|بعدم|بقبول|بإلغاء|بتأييد)|حكمت المحكمة|قررت المحكمة|بتت المحكمة|قرار (استئنافي|نهائي)|القرار ب/i, type: TypeEvenement.JUGEMENT_RENDU, confiance: 0.86 },

  // ── Étapes sans délai, très fréquentes sur mahakim (T-04) : classées d'office, jamais « à vérifier » ───
  { pattern: /تسجيل (المقال|الملف|الدعوى|الطلب|العريضة)|افتتاح (الملف|الدعوى)|إيداع المقال|أداء الرسوم|الرسوم القضائية/i, type: TypeEvenement.INSCRIPTION_ROLE, sousType: 'ETAPE_ADMINISTRATIVE', confiance: 0.9 },
  { pattern: /تعيين (القاضي|المستشار|الهيئة)|القاضي المقرر|المستشار المقرر|إحالة على (القاضي|المستشار)|توزيع الملف/i, type: TypeEvenement.MISE_EN_ETAT, sousType: 'ETAPE_ADMINISTRATIVE', confiance: 0.9 },
  { pattern: /(أول|الأولى) جلسة|جلسة أولى|الجلسة الأولى|تعيين (جلسة|تاريخ الجلسة)|حدد(ت)? (جلسة|تاريخ)|استدعاء الأطراف|توجيه الاستدعاء/i, type: TypeEvenement.INSCRIPTION_ROLE, sousType: 'AUDIENCE', confiance: 0.88 },
  { pattern: /مذكرة|مستنتجات|جواب|تعقيب|إدلاء ب|الإدلاء/i, type: TypeEvenement.MISE_EN_ETAT, sousType: 'ECHANGE_MEMOIRES', confiance: 0.82 },

  // ── Inscriptions ─────────────────────────────────────────────────────────
  { pattern: /إدراج|أُدرج|تسجيل.*الجلسة|إدراج في الجدول/i,              type: TypeEvenement.INSCRIPTION_ROLE,   confiance: 0.88 },
  { pattern: /وضع في حالة.*استعداد|mise en état/i,                       type: TypeEvenement.MISE_EN_ETAT,        confiance: 0.85 },

  // ── Recours ──────────────────────────────────────────────────────────────
  { pattern: /استئناف|طعن.*استئناف|محكمة الاستئناف/i,                    type: TypeEvenement.APPEL_INTERJET,     confiance: 0.93 },
  { pattern: /نقض|طعن.*بالنقض|محكمة النقض/i,                             type: TypeEvenement.POURVOI_CASSATION,  confiance: 0.93 },

  // ── Clôture ──────────────────────────────────────────────────────────────
  { pattern: /شطب|محو|طرح.*القضية|شطب.*الملف/i,                          type: TypeEvenement.RADIATION,          confiance: 0.88 },
  { pattern: /سقوط.*الدعوى|انقضاء.*الدعوى|سقط.*الحق/i,                  type: TypeEvenement.PEREMPTION,         confiance: 0.88 },
  { pattern: /تنازل|تخلٍّ.*عن|سحب.*الدعوى|تخلى/i,                       type: TypeEvenement.DESISTEMENT,        confiance: 0.88 },
]

const ETAPES_SANS_DELAI = new Set(['ETAPE_ADMINISTRATIVE', 'AUDIENCE', 'ECHANGE_MEMOIRES'])

/** Le texte peut-il ouvrir un délai (décision, notification, recours) ? Sinon, aucune question à l'avocat. */
export const peutOuvrirDelai = (t: string) => /حكم|قرار|أمر|قضت|قضى|صدر|تبليغ|إعلام|طعن|استئناف|نقض|تعرض|تنفيذ/.test(t)

export function classifyWithRules(texteArabe: string): ClassificationResult | null {
  const decision = peutOuvrirDelai(texteArabe)
  for (const { pattern, type, sousType, confiance } of PATTERNS) {
    // Une étape « sans enjeu » ne doit jamais masquer une décision ou une notification dans le même texte
    if (decision && sousType && ETAPES_SANS_DELAI.has(sousType)) continue
    if (pattern.test(texteArabe)) {
      return { typeEvenement: type, sousType, confiance, methode: 'REGEX' }
    }
  }
  return null
}
