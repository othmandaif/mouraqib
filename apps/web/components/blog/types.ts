// Types et textes d'interface du blog juridique.
//
// RÈGLES DE RÉDACTION (comme les guides, components/guides/contenu.ts) :
// - Un article explique la loi en langage clair ; il ne remplace pas une consultation.
// - Chaque point de droit chiffré (délai, montant, article) figure dans docs/BLOG_VALIDATION.md et doit être relu par
//   un avocat avant la mise en ligne. Ce qui n'est pas sûr est écrit comme une vérification à faire.
// - Sources : sites officiels marocains uniquement. Aucun témoignage ni chiffre inventé.
import type { Langue } from '@/components/landing/contenu'
import type { PageId } from '@/lib/pagesPubliques'

export type SectionArticle = { h2: string; paras?: string[]; puces?: string[] }
export type Article = {
  nav: string // titre court (liens du pied de page, fil d'Ariane)
  titre: string // balise <title>, ≤ 60 caractères
  description: string // ≤ 160 caractères
  h1: string
  resume: string // une ou deux lignes (cartes)
  lecture: number // minutes de lecture
  aRetenir: string[]
  sections: SectionArticle[]
  faq: { q: string; r: string }[]
  sources: { nom: string; url: string }[]
  fonction?: PageId // page MalafiPro liée (encart en fin d'article)
}

export const SOURCES = {
  adala: { ar: 'بوابة عدالة (وزارة العدل): النصوص القانونية', fr: 'Portail Adala (ministère de la Justice) : textes juridiques', url: 'https://adala.justice.gov.ma' },
  sgg: { ar: 'الأمانة العامة للحكومة: الجريدة الرسمية', fr: 'Secrétariat général du gouvernement : Bulletin officiel', url: 'https://www.sgg.gov.ma' },
  mahakim: { ar: 'بوابة محاكم الرسمية', fr: 'Portail officiel mahakim.ma', url: 'https://www.mahakim.ma' },
} as const
export const source = (k: keyof typeof SOURCES, lang: Langue) => ({ nom: SOURCES[k][lang], url: SOURCES[k].url })

export const UI_BLOG: Record<Langue, {
  nav: string; titre: string; description: string; h1: string; lead: string; tous: string; lire: string; minutes: (n: number) => string
  publie: string; maj: string; aRetenir: string; faq: string; sources: string; sourcesTexte: string; avertissement: string
  lies: string; ctaTitre: string; ctaTexte: string; essai: string; fonction: string; accueil: string; fil: string; sommaire: string
}> = {
  ar: {
    nav: 'المدونة',
    titre: 'مدونة ملفاتي: القانون المغربي بلغة واضحة',
    description: 'مقالات تشرح القانون المغربي بلغة بسيطة: المسطرة المدنية، مدونة الأسرة، الشيك، الشغل، الكراء والتقادم. للمحامين ولكل من يريد فهم حقوقه.',
    h1: 'القانون المغربي، بلغة واضحة',
    lead: 'مقالات قصيرة تشرح النصوص التي يعمل بها المحامي كل يوم: ما يقوله القانون، الآجال المهمة، وما يجب الانتباه إليه.',
    tous: 'كل المقالات', lire: 'اقرؤوا المقال', minutes: (n) => `${n} دقائق قراءة`,
    publie: 'نُشر في', maj: 'آخر تحديث', aRetenir: 'ما يجب تذكّره', faq: 'أسئلة شائعة',
    sources: 'المصادر الرسمية', sourcesTexte: 'النص المنشور في الجريدة الرسمية هو المرجع الوحيد. راجعوه للتحقق من الصيغة الجارية.',
    avertissement: 'هذا المقال معلومات عامة وليس استشارة قانونية. القوانين تتغير: تحققوا من النص الرسمي الجاري أو استشيروا محامياً قبل أي قرار.',
    lies: 'مقالات أخرى', ctaTitre: 'لا تتركوا أجلاً للصدفة', ctaTexte: 'ملفاتي يتابع ملفاتكم على محاكم، ويحسب الآجال، وينبّهكم على واتساب.',
    essai: 'جرّبوا مجاناً', fonction: 'في ملفاتي', accueil: 'الرئيسية', fil: 'مسار التصفح', sommaire: 'في هذا المقال',
  },
  fr: {
    nav: 'Blog',
    titre: 'Le droit marocain expliqué clairement : le blog | MalafiPro',
    description: 'Des articles qui expliquent le droit marocain simplement : procédure civile, Moudawana, chèque, travail, baux, prescription. Pour avocats et justiciables.',
    h1: 'Le droit marocain, expliqué clairement',
    lead: 'Des articles courts sur les textes que l’avocat utilise chaque jour : ce que dit la loi, les délais importants et les points de vigilance.',
    tous: 'Tous les articles', lire: 'Lire l’article', minutes: (n) => `${n} min de lecture`,
    publie: 'Publié le', maj: 'Mis à jour le', aRetenir: 'À retenir', faq: 'Questions fréquentes',
    sources: 'Sources officielles', sourcesTexte: 'Seul le texte publié au Bulletin officiel fait foi. Consultez-le pour la version en vigueur.',
    avertissement: 'Cet article donne une information générale, pas un conseil juridique. Les lois évoluent : vérifiez le texte officiel en vigueur ou consultez un avocat avant toute décision.',
    lies: 'À lire aussi', ctaTitre: 'Ne laissez aucun délai au hasard', ctaTexte: 'MalafiPro suit vos dossiers sur mahakim, calcule les délais et vous alerte sur WhatsApp.',
    essai: 'Essai gratuit', fonction: 'Dans MalafiPro', accueil: 'Accueil', fil: 'Fil d’Ariane', sommaire: 'Dans cet article',
  },
}
