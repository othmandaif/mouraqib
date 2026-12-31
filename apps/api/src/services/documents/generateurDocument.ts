import { prisma } from '../../utils/prisma'
import { askDeepseek, limiterTexte } from '../ai/deepseek'
import { getTypeActe, TypeActe } from './typesActes'
import { trouverModeleStyle } from './modeleImport'
import { logger } from '../../utils/logger'
import { lireProfil } from '../facturation/profil'


const DISCLAIMER_AR = '⚠️ هذه وثيقة مُولّدة آلياً كمسوّدة استرشادية فقط. يجب على المحامي مراجعتها وتدقيقها قانونياً قبل أي استعمال أو توقيع. لا تُغني عن المسؤولية المهنية.'
const DISCLAIMER_FR = '⚠️ Projet généré automatiquement, à titre indicatif. L\'avocat doit le relire et le valider juridiquement avant toute utilisation ou signature. Il ne remplace pas la responsabilité professionnelle.'

/** Marqueur d'une donnée manquante : le même dans les deux langues, repéré et surligné par l'éditeur. */
export const MARQUEUR_MANQUANT = /\[\[([^\]]{1,80})\]\]/g

/** Liste des champs encore à compléter dans un texte généré (sans doublons). */
export function champsManquants(texte: string): string[] {
  return [...new Set([...texte.matchAll(MARQUEUR_MANQUANT)].map((m) => m[1].trim()))]
}

/* System prompt de base : impose rigueur, droit marocain, pas d'invention. */
function systemePrompt(type?: TypeActe, langue: 'AR' | 'FR' = 'AR'): string {
  const base = langue === 'FR'
    ? `Tu es un juriste-rédacteur expert en droit marocain. Tu rédiges des actes juridiques précis, structurés et conformes au droit marocain en vigueur.
Règles strictes :
- N'invente JAMAIS de faits, noms, montants ou dates : utilise uniquement les données fournies. Pour toute donnée manquante, insère son nom entre doubles crochets, par exemple [[Adresse du client]] : jamais d'autre forme de marqueur.
- Rédige ENTIÈREMENT en français, y compris les titres et les mentions.
- Cite les bases légales marocaines pertinentes (D.O.C., Code du travail, Code de commerce, C.P.C., etc.).
- Structure l'acte avec des articles numérotés et un langage juridique formel.
- N'utilise PAS de Markdown (pas de ** pour le gras, ni de # pour les titres). Texte brut uniquement : un titre va seul sur sa ligne, les articles sont numérotés.
- N'ajoute aucune garantie de validité : c'est une trame à valider par l'avocat.`
    : `أنت محرّر قانوني خبير في القانون المغربي. تحرّر وثائق ومحرّرات قانونية دقيقة ومهيكلة ومطابقة للقانون المغربي الجاري به العمل.
قواعد صارمة:
- لا تختلق أبداً وقائع أو أسماء أو مبالغ أو تواريخ: استعمل فقط المعطيات المقدّمة. لكل معطى ناقص، اكتب اسمه بين معقوفتين مزدوجتين، مثلاً [[عنوان الموكل]]، ولا تستعمل أي شكل آخر.
- حرّر الوثيقة كاملة بالعربية.
- استند إلى الأسانيد القانونية المغربية ذات الصلة (ق.ل.ع، مدونة الشغل، مدونة التجارة، ق.م.م...).
- هيكل الوثيقة بفصول/بنود مرقّمة وبلغة قانونية رسمية.
- لا تستعمل تنسيق Markdown (لا ** للتشديد ولا # للعناوين). اكتب نصاً عادياً فقط: العنوان في سطر مستقل والبنود مرقّمة.
- لا تضمن صحة الوثيقة: هي مسوّدة يجب أن يدقّقها المحامي.`
  const consignes = type ? `\n\nنوع الوثيقة: ${type.titreAr}\nالتعليمات القانونية الخاصة:\n${type.consignes}` : ''
  return base + consignes
}

/* Données connues du cabinet, du client et du dossier : l'acte est pré-rempli au lieu d'être laissé en blanc. */
async function contexteConnu(userId: string, cabinetId: string | null, dossierId: string | undefined, langue: 'AR' | 'FR'): Promise<string> {
  const lignes: string[] = []
  const fr = langue === 'FR'
  const ajouter = (ar: string, frl: string, v: unknown) => { if (v) lignes.push(`- ${fr ? frl : ar}: ${v}`) }
  const p = await lireProfil(cabinetId ?? userId, userId)
  ajouter('المحامي / المكتب', 'Avocat / cabinet', p.nom)
  ajouter('هيئة المحامين', 'Barreau', p.barreau)
  ajouter('عنوان المكتب', 'Adresse du cabinet', [p.adresse, p.ville].filter(Boolean).join('، '))
  ajouter('هاتف المكتب', 'Téléphone du cabinet', p.telephone)
  if (dossierId) {
    const equipe = cabinetId ? (await prisma.user.findMany({ where: { cabinetId }, select: { id: true } })).map((u) => u.id) : [userId]
    const d = await prisma.dossier.findFirst({
      where: { id: dossierId, userId: { in: equipe } },
      select: {
        numeroDossier: true, tribunal: true, titreAffaire: true, partieAdverse: true, roleClient: true, rawData: true,
        client: { select: { nom: true, cin: true, ice: true, rc: true, representant: true, adresse: true, ville: true, telephone: true } },
      },
    })
    if (d) {
      const raw = (d.rawData ?? {}) as any
      ajouter('رقم الملف', 'Numéro du dossier', d.numeroDossier)
      ajouter('المحكمة', 'Juridiction', d.tribunal)
      ajouter('موضوع القضية', 'Objet', d.titreAffaire)
      ajouter('صفة الموكل', 'Qualité du client', d.roleClient)
      ajouter('الطرف الخصم', 'Partie adverse', d.partieAdverse)
      if (Array.isArray(raw.parties)) ajouter('الأطراف', 'Parties', raw.parties.map((x: any) => `${x.qualite}: ${x.nom}`).join(' / '))
      const c = d.client
      if (c) {
        ajouter('الموكل', 'Client', c.nom)
        ajouter('رقم البطاقة الوطنية', 'CIN', c.cin)
        ajouter('ICE', 'ICE', c.ice)
        ajouter('السجل التجاري', 'RC', c.rc)
        ajouter('الممثل القانوني', 'Représentant légal', c.representant)
        ajouter('عنوان الموكل', 'Adresse du client', [c.adresse, c.ville].filter(Boolean).join('، '))
        ajouter('هاتف الموكل', 'Téléphone du client', c.telephone)
      }
    }
  }
  if (!lignes.length) return ''
  return fr
    ? `\n\nDonnées connues (à utiliser telles quelles, sans les traduire si ce sont des noms propres) :\n${lignes.join('\n')}`
    : `\n\nمعطيات معروفة (استعملها كما هي في مكانها):\n${lignes.join('\n')}`
}

interface GenererParams {
  premium?: boolean
  userId: string
  cabinetId?: string | null
  typeActe?: string         // clé du registre (mode modèle/structuré)
  promptLibre?: string      // mode libre
  variables?: Record<string, any>
  dossierId?: string
  langue?: 'AR' | 'FR'
  modeleContenu?: string    // contenu d'un ModeleDocument à adapter (optionnel)
}

export interface ResultatGeneration {
  titre: string
  contenu: string
  typeActe: string
  langue: 'AR' | 'FR'
  disclaimer: string
  /** Données encore absentes, à compléter par l'avocat (marquées [[…]] dans le texte) */
  champsManquants: string[]
}

/**
 * Génère un document juridique.
 * - Si typeActe fourni → génération structurée selon le registre (+ variables + dossier).
 * - Si promptLibre fourni → génération libre encadrée par le system prompt.
 */
export async function genererDocument(params: GenererParams): Promise<ResultatGeneration | null> {
  const langue = params.langue ?? 'AR'
  const type = params.typeActe ? getTypeActe(params.typeActe) : undefined

  // Construire la demande utilisateur.
  let userPrompt = ''
  if (type) {
    const vars = params.variables ?? {}
    const fr = langue === 'FR'
    const lignesVars = type.variables
      .map((v) => `- ${v.label} (${v.cle}): ${String(vars[v.cle] ?? '').trim() || `[[${v.label}]]`}`)
      .join('\n')
    userPrompt = fr
      ? `Rédige en français l'acte « ${type.titreAr} » à partir des données suivantes :\n${lignesVars}`
      : `حرّر «${type.titreAr}» بالاعتماد على المعطيات التالية:\n${lignesVars}`
    if (params.modeleContenu) {
      userPrompt += fr
        ? `\n\nPrends le modèle suivant comme base et adapte-le aux données :\n${limiterTexte([params.modeleContenu], 4000)}`
        : `\n\nاعتمد القالب التالي كأساس وكيّفه مع المعطيات:\n${limiterTexte([params.modeleContenu], 4000)}`
    }
    if (params.promptLibre) userPrompt += `\n\n${fr ? "Demande et faits donnés par l'avocat" : 'طلب المحامي والوقائع التي قدّمها'}:\n${params.promptLibre}`
  } else if (params.promptLibre) {
    userPrompt = langue === 'FR'
      ? `Rédige en français le document juridique suivant :\n${params.promptLibre}`
      : `حرّر الوثيقة القانونية التالية حسب الطلب:\n${params.promptLibre}`
    if (params.variables && Object.keys(params.variables).length) {
      userPrompt += `\n\n${langue === 'FR' ? 'Données complémentaires' : 'معطيات إضافية'}:\n${Object.entries(params.variables).map(([k, v]) => `- ${k}: ${v}`).join('\n')}`
    }
  } else {
    return null // ni type ni prompt libre
  }

  userPrompt += await contexteConnu(params.userId, params.cabinetId ?? null, params.dossierId, langue)

  // ─── STYLE DE L'AVOCAT (few-shot automatique) ───
  // Si l'avocat a importé un modèle du même type, on l'injecte comme exemple
  // de style + son résumé de style. Sinon : AUCUN changement (comportement normal).
  if (params.typeActe && params.typeActe !== 'LIBRE') {
    try {
      const modeleStyle = await trouverModeleStyle(params.userId, params.typeActe)
      if (modeleStyle) {
        if (modeleStyle.styleResume) {
          userPrompt += `\n\nأسلوب المحامي المطلوب احترامه:\n${modeleStyle.styleResume}`
        }
        userPrompt += `\n\nنموذج سابق للمحامي (احتذِ بأسلوبه وهيكلته، لكن استعمل المعطيات الجديدة أعلاه ولا تنسخ بياناته):\n${limiterTexte([modeleStyle.contenu], 3500)}`
      }
    } catch (err) {
      logger.warn('Récupération du style avocat échouée (ignorée):', err)
    }
  }

  try {
    const contenu = await askDeepseek<string>(systemePrompt(type, langue), userPrompt, {
      json: false,
      temperature: 0.3,        // factuel, peu créatif
      maxTokens: 4000,
      premium: params.premium,
    })
    const texte = (contenu || '').trim()
    if (!texte) return null

    // Les anciens marqueurs éventuels sont ramenés à la forme unique [[…]]
    const propre = texte
      .replace(/\[(?:يُستكمل|يستكمل|À COMPLÉTER|A COMPLETER)\s*:?\s*([^\]]*)\]/gi, (_m, x) => `[[${String(x).trim() || '…'}]]`)
      .replace(/\[غير محدد\]/g, '[[…]]')
    const disclaimer = langue === 'FR' ? DISCLAIMER_FR : DISCLAIMER_AR
    return {
      titre: langue === 'FR' ? (type?.titreFr ?? 'Document juridique') : (type?.titreAr ?? 'وثيقة قانونية'),
      contenu: `${propre}\n\n${disclaimer}`,
      typeActe: params.typeActe ?? 'LIBRE',
      langue,
      disclaimer,
      champsManquants: champsManquants(propre),
    }
  } catch (err) {
    logger.error('Échec génération document:', err)
    return null
  }
}