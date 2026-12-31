// Dialogue avec l'assistant, partagé par la page « المساعد » et l'espace IA de l'accueil : envoi, lecture du flux, étapes lisibles.
import { authHeaders } from '@/lib/api'
import { t as tr } from '@/lib/langue'
import type { Action } from '@/components/assistant/CarteAction'

export interface Source { titre: string | null; article: string | null; url: string | null }
export interface EvenementIA {
  conversationId?: string; etape?: string; outils?: string[]; delta?: string; correction?: string; sources?: Source[]; sourcesCitees?: Source[]
  actions?: Action[]; memoire?: { id: string; texte: string }[]; error?: string; done?: boolean; messageId?: string; suite?: string
}

export const ETAPES: Record<string, string> = { thinking: tr('أفكّر…'), searching: tr('أبحث في القوانين…'), analyzing: tr('أحلّل المواد…'), writing: tr('أحرّر الجواب…'), checking: tr('أراجع الجواب قانونياً…'), reading: tr('أقرأ معطيات مكتبكم…'), preparing: tr('أحضّر ما طلبتموه…') }
const LECTURES: Record<string, string> = {
  chercher_clients: tr('أبحث عن الموكل…'), chercher_dossiers: tr('أبحث في ملفاتكم…'), lire_dossier: tr('أقرأ الملف…'),
  lister_factures: tr('أراجع الفواتير…'), lire_agenda: tr('أراجع الأجندة…'), lire_reglages: tr('أراجع الإعدادات…'),
}
/** Ce que l'assistant est en train de faire, en mots simples (une ligne par outil utilisé). */
export const etapesDe = (p: EvenementIA): string[] => {
  const lues = (p.outils ?? []).map((o) => LECTURES[o] ?? ETAPES.preparing)
  return lues.length ? Array.from(new Set(lues)) : p.etape && ETAPES[p.etape] ? [ETAPES[p.etape]] : []
}

/** Refus expliqué à l'avocat (offre sans assistant, quota du mois atteint) : son texte s'affiche tel quel. */
export class RefusIA extends Error {}

/** Envoie une demande et transmet chaque événement du flux dès son arrivée. */
export async function demanderAssistant(corps: { message: string; conversationId?: string | null; dossierId?: string; agent?: boolean }, surEvenement: (p: EvenementIA) => void, signal?: AbortSignal): Promise<void> {
  const res = await fetch('/api/assistant/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() }, body: JSON.stringify(corps), signal })
  if (res.status === 403) {
    const code = (await res.json().catch(() => null))?.code
    if (code === 'OFFRE_SANS_IA') throw new RefusIA(tr('المساعد غير متاح في عرضكم الحالي. ملفاتكم وآجالكم ما زالت تحت المتابعة. غيّروا العرض من صفحة «اشتراكي».'))
    if (code === 'QUOTA_IA') throw new RefusIA(tr('بلغتم عدد طلبات المساعد لهذا الشهر. يعود في أول الشهر القادم، أو غيّروا العرض من صفحة «اشتراكي».'))
  }
  if (!res.ok || !res.body) throw new Error('no stream')
  const lecteur = res.body.getReader(), decodeur = new TextDecoder()
  let tampon = ''
  while (true) {
    const { done, value } = await lecteur.read()
    if (done) return
    tampon += decodeur.decode(value, { stream: true })
    const lignes = tampon.split('\n'); tampon = lignes.pop() ?? ''
    for (const ligne of lignes) {
      if (!ligne.startsWith('data:')) continue
      let p: EvenementIA
      try { p = JSON.parse(ligne.slice(5)) } catch { continue }
      surEvenement(p)
    }
  }
}

/** Demande en plusieurs temps : une fois toutes les cartes approuvées ou refusées (au moins une faite), le reste à demander. */
export const suitePrete = (m: { suite?: string; actions?: Action[] }): string | null =>
  m.suite && m.actions?.length && m.actions.every((a) => a.statut !== 'PROPOSEE' && a.statut !== 'EN_COURS') && m.actions.some((a) => a.statut === 'EXECUTEE') ? m.suite : null
