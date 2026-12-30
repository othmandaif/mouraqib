import { NOM_STATUT } from '../suivis/etapes'
import type { StatutSuivi, TypeEvenement, TypeSuivi } from '@prisma/client'
import { dernierJourOuvrable, fuseauMaroc, joursCalendaires } from '../../utils/dateMaroc'
import { nbAr } from '../../utils/nombreAr'
import { cssPolices } from '../facturation/documentFacture'
import type { Langue } from '../facturation/langue'
import { numeroCourt } from './preferences'

/**
 * Notification WhatsApp d'un avocat : toutes ses nouvelles en un seul message, sous forme de carte illustrée
 * (`html`, dessinée en image) avec une courte légende, ou en texte seul si l'image est impossible.
 * Jamais le nom des parties ni l'objet du litige, seulement la fin du numéro de dossier.
 */
export interface Nouvelle {
  dossierId: string; numero: string; tribunal: string
  /** Délai qui vient de s'ouvrir (sinon : rappel). */
  nouveau?: boolean
  /** Délai à agir sous 48 h. */
  urgent?: boolean
  echeance?: { description: string; dateLimite: Date; camp: string } | null
  evenement?: { typeEvenement: TypeEvenement | null; dateAudience: Date | null; dateNotification: Date | null; premiereAudience?: boolean } | null
  /** Procès-verbal ou exécution (`dossierId` = son identifiant, `numero` = son numéro). `statut` : étape lue sur mahakim ; sans lui, simple relance. */
  suivi?: { type: TypeSuivi; statut?: StatutSuivi }
}
export interface Bulletin {
  urgent: boolean
  texte: string
  legende: string
  html: string
  /** Paramètres du modèle Meta (délai si urgent, sinon résumé). */
  params: string[]
}

type Genre = 'delai' | 'verif' | 'jugement' | 'audience' | 'suivi' | 'acte' | 'surveiller'
const ORDRE: Genre[] = ['delai', 'verif', 'jugement', 'audience', 'suivi', 'acte', 'surveiller']
const EMOJI: Record<Genre, string> = { delai: '⏳', verif: '⚠️', jugement: '⚖️', audience: '📅', suivi: '🔎', acte: '📄', surveiller: '👁️' }
const COULEUR: Record<Genre, { fond: string; texte: string }> = {
  delai: { fond: '#FDF1DC', texte: '#7A4E06' }, verif: { fond: '#FDF1DC', texte: '#7A4E06' }, jugement: { fond: '#E3F0EC', texte: '#0E5A4E' }, audience: { fond: '#EAF0F5', texte: '#22476A' },
  suivi: { fond: '#FDF1DC', texte: '#7A4E06' }, acte: { fond: '#E3F0EC', texte: '#0E5A4E' }, surveiller: { fond: '#F1EFEA', texte: '#4D5B57' },
}
const ROUGE = { fond: '#FBEAE7', texte: '#9B2C20' }
// Tracés lucide (Clock, TriangleAlert, Gavel, CalendarDays, Search, FileText, Eye)
const TRACE: Record<Genre, string> = {
  delai: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  verif: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  jugement: '<path d="m14 13-8.4 8.4a1 1 0 0 1-3-3L11 10"/><path d="m16 16 6-6"/><path d="m8 8 6-6"/><path d="m9 7 8 8"/><path d="m21 11-8-8"/>',
  audience: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M8 2v4M16 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
  suivi: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  acte: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v5h6M8 13h8M8 17h6"/>',
  surveiller: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7"/><circle cx="12" cy="12" r="3"/>',
}

const ACTES: Partial<Record<TypeEvenement, [string, string]>> = {
  RENVOI_SIMPLE: ['تأخير الملف', 'Renvoi'], RENVOI_EXPERT: ['إحالة على الخبرة', 'Renvoi pour expertise'], RENVOI_NOTIFICATION: ['تأخير للتبليغ', 'Renvoi pour notification'],
  MISE_EN_DELIBERE: ['حجز للمداولة', 'Mise en délibéré'], NOTIFICATION_PARTIE: ['تبليغ جديد', 'Nouvelle notification'], SIGNIFICATION: ['تبليغ جديد', 'Nouvelle signification'],
  EXPERTISE_ORDONNEE: ['أمر بإجراء خبرة', 'Expertise ordonnée'], EXPERTISE_DEPOSEE: ['إيداع تقرير الخبرة', "Rapport d'expertise déposé"],
  APPEL_INTERJET: ['طعن بالاستئناف', 'Appel interjeté'], POURVOI_CASSATION: ['طعن بالنقض', 'Pourvoi en cassation'],
}

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
/** Isole numéros et dates de gauche à droite : sinon « …/1801/77 » s'inverse dans une phrase arabe. */
const ltr = (t: string) => `\u2066${t}\u2069`
const jjmm = (d: Date) => ltr(new Intl.DateTimeFormat('fr-FR', { timeZone: fuseauMaroc(d), day: '2-digit', month: '2-digit' }).format(d))
const JOURS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const JOURS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
function jour(d: Date, fr: boolean): string {
  const court = new Intl.DateTimeFormat('en-US', { timeZone: fuseauMaroc(d), weekday: 'short' }).format(d)
  const i = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(court)
  return `${(fr ? JOURS_FR : JOURS_AR)[i]} ${jjmm(d)}`
}
const heure = (d: Date) => new Intl.DateTimeFormat('fr-FR', { timeZone: fuseauMaroc(d), hour: '2-digit', minute: '2-digit' }).format(d)

function dans(j: number, fr: boolean): string {
  if (fr) return j < 0 ? 'dépassé' : j === 0 ? "aujourd'hui" : j === 1 ? 'demain' : `dans ${j} jours`
  return j < 0 ? 'انتهى' : j === 0 ? 'اليوم' : j === 1 ? 'غداً' : j === 2 ? 'بعد يومين' : j <= 10 ? `بعد ${j} أيام` : `بعد ${j} يوماً`
}

interface Ligne { genre: Genre; titre: string; detail: string; dossier: string; delai?: string; urgent?: boolean }

/** Suivi à vérifier, ou nouvelle étape lue sur mahakim : [titre, détail]. Même texte sur WhatsApp, par e-mail et dans l'application. */
export function texteSuivi(type: TypeSuivi, numero: string | null, fr: boolean, statut?: StatutSuivi): [string, string] {
  const n = numero ? ` ${ltr(numero)}` : ''
  if (statut) return [`${type === 'PV' ? (fr ? 'Procès-verbal' : 'محضر') : fr ? 'Exécution assurance' : 'تنفيذ على شركة التأمين'}${n}${fr ? ' :' : ':'} ${NOM_STATUT[statut][fr ? 1 : 0]}`, fr ? 'Du nouveau lu sur mahakim.' : 'مستجد على محاكم.']
  return type === 'PV'
    ? fr ? [`Procès-verbal${n} à vérifier`, 'Regardez sur mahakim.ma ou au parquet si un dossier a été ouvert, puis notez-le.'] : [`محضر${n} يحتاج مراجعة`, 'تحققوا على mahakim.ma أو لدى النيابة العامة هل فُتح ملف، ثم سجّلوا النتيجة.']
    : fr ? [`Exécution assurance${n} à relancer`, 'Vérifiez où en est le paiement, puis notez l’étape.'] : [`تنفيذ على شركة التأمين${n} يحتاج متابعة`, 'تحققوا أين وصل الأداء، ثم سجّلوا المرحلة.']
}

function ligne(n: Nouvelle, fr: boolean): Ligne {
  if (n.suivi) {
    const [titre, detail] = texteSuivi(n.suivi.type, n.numero || null, fr, n.suivi.statut)
    return { genre: 'suivi', titre, detail, dossier: '' }
  }
  const dossier = `${fr ? 'Dossier' : 'ملف'} ${ltr(numeroCourt(n.numero))} · ${n.tribunal}`
  if (n.echeance) {
    const e = { ...n.echeance, description: n.echeance.description.split(/\s+[—-]\s+/)[0] }, limite = e.dateLimite, adverse = e.camp === 'SURVEILLER'
    const utile = dernierJourOuvrable(limite)
    // Dernier jour un week-end ou un jour férié : il faut déposer avant
    const avant = !adverse && joursCalendaires(utile, limite) < 0 ? (fr ? ` · à déposer au plus tard ${jour(utile, fr)}` : ` · الإيداع في أقصى أجل ${jour(utile, fr)}`) : ''
    return {
      genre: adverse ? 'surveiller' : 'delai',
      titre: adverse ? (fr ? `Adversaire : ${e.description}` : `الخصم: ${e.description}`) : n.nouveau ? (fr ? `Nouveau délai : ${e.description}` : `بدأ ${e.description}`) : e.description,
      detail: `${fr ? 'Dernier jour :' : 'آخر يوم:'} ${jour(limite, fr)}${avant}`,
      delai: dans(joursCalendaires(limite), fr), dossier,
    }
  }
  const e = n.evenement, type = e?.typeEvenement
  if (type === 'JUGEMENT_RENDU' || type === 'ORDONNANCE_RENDUE') return {
    genre: 'jugement', titre: type === 'JUGEMENT_RENDU' ? (fr ? 'Jugement rendu' : 'صدر حكم') : (fr ? 'Ordonnance rendue' : 'صدر أمر'), dossier,
    detail: e?.dateNotification ? (fr ? 'Délais de recours calculés dans le dossier.' : 'آجال الطعن محسوبة في الملف.') : (fr ? 'Notez la date de notification : nous calculons le délai de recours.' : 'سجّلوا تاريخ التبليغ لنحسب أجل الطعن.'),
  }
  const acte = type ? ACTES[type]?.[fr ? 1 : 0] : undefined
  if (e?.dateAudience) {
    const avecHeure = e.dateAudience.getUTCHours() !== 0 || e.dateAudience.getUTCMinutes() !== 0 // 00:00 UTC = date sans heure
    return { genre: 'audience', titre: `${e.premiereAudience ? (fr ? 'Première audience en appel' : 'أول جلسة استئنافية') : fr ? 'Audience' : 'جلسة'} ${jour(e.dateAudience, fr)}${avecHeure ? (fr ? ` à ${heure(e.dateAudience)}` : ` على ${ltr(heure(e.dateAudience))}`) : ''}`, detail: acte ?? '', dossier }
  }
  return { genre: 'acte', titre: acte ?? (fr ? 'Nouvel acte' : 'إجراء جديد'), detail: '', dossier }
}

const s = (n: number, un: string, pl: string) => `${n} ${n > 1 ? pl : un}`
/** Dossiers que mahakim n'a pas laissé lire : [titre, ce que cela veut dire]. Même texte sur WhatsApp et par e-mail. */
export const texteNonVerifies = (n: number, fr: boolean): [string, string] => fr
  ? [`${s(n, 'dossier non vérifié', 'dossiers non vérifiés')} sur mahakim depuis plus de deux jours`, `Un acte a pu être publié sans que nous le sachions. Consultez ${n > 1 ? 'ces dossiers' : 'ce dossier'} sur mahakim.ma ; nous réessayons sans arrêt.`]
  : [`${nbAr(n, 'ملف واحد', 'ملفان', 'ملفات', 'ملفاً')} دون مراجعة على محاكم منذ أكثر من يومين`, `قد يكون نُشر إجراء لا علم لنا به. راجعوا ${n === 1 ? 'هذا الملف' : n === 2 ? 'هذين الملفين' : 'هذه الملفات'} على mahakim.ma، ونحن نعيد المحاولة باستمرار.`]

const COMPTE: Record<Genre, [(n: number) => string, (n: number) => string]> = {
  verif: [() => 'ملفات دون مراجعة', () => 'dossiers non vérifiés'],
  delai: [(n) => nbAr(n, 'أجل', 'أجلان', 'آجال', 'أجلاً'), (n) => s(n, 'délai', 'délais')],
  jugement: [(n) => nbAr(n, 'حكم', 'حكمان', 'أحكام', 'حكماً'), (n) => s(n, 'décision', 'décisions')],
  audience: [(n) => (n === 1 ? 'جلسة واحدة' : nbAr(n, 'جلسة', 'جلستان', 'جلسات', 'جلسةً')), (n) => s(n, 'audience', 'audiences')],
  suivi: [(n) => nbAr(n, 'متابعة', 'متابعتان', 'متابعات', 'متابعةً'), (n) => s(n, 'suivi', 'suivis')],
  acte: [(n) => nbAr(n, 'إجراء', 'إجراءان', 'إجراءات', 'إجراءً'), (n) => s(n, 'acte', 'actes')],
  surveiller: [(n) => `${nbAr(n, 'أجل', 'أجلان', 'آجال', 'أجلاً')} للخصم`, (n) => s(n, 'délai adverse', 'délais adverses')],
}

const MAX_CARTE = 4
const MAX_TEXTE = 8

export function composerBulletin(p: { langue: Langue; nouvelles: Nouvelle[]; audiencesDuJour?: number; nonVerifies?: number; maintenant?: Date }): Bulletin {
  const fr = p.langue === 'fr', maintenant = p.maintenant ?? new Date()
  const limite = (n: Nouvelle) => n.echeance?.dateLimite.getTime() ?? n.evenement?.dateAudience?.getTime() ?? 0
  const triees = [...p.nouvelles].sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent) || limite(a) - limite(b))
  const premier = triees[0]
  const nonVerifies = p.nonVerifies ?? 0
  const [verifTitre, verifDetail] = texteNonVerifies(nonVerifies, fr)
  const lignes: Ligne[] = [...triees.map((n) => ({ ...ligne(n, fr), urgent: n.urgent })), ...(nonVerifies ? [{ genre: 'verif' as const, titre: verifTitre, detail: verifDetail, dossier: '' }] : [])]
  lignes.sort((a, b) => ORDRE.indexOf(a.genre) - ORDRE.indexOf(b.genre)) // tri stable : la date la plus proche d'abord dans chaque genre
  const nb = lignes.length, nbUrgents = lignes.filter((l) => l.urgent).length, urgent = nbUrgents > 0
  const date = jour(maintenant, fr)
  const titre = urgent
    ? nbUrgents === 1 ? `${fr ? 'Dernier jour :' : 'آخر أجل'} ${lignes[0].delai}` : fr ? `${nbUrgents} délais urgents` : `آجال مستعجلة: ${nbUrgents}`
    : !triees.length ? verifTitre
    : fr ? `${s(nb, 'nouveauté', 'nouveautés')} dans vos dossiers` : `${nbAr(nb, 'مستجد', 'مستجدان', 'مستجدات', 'مستجداً')} في ملفاتكم`
  const compte = ORDRE.map((g) => [g, lignes.filter((l) => l.genre === g).length] as const).filter(([, n]) => n).map(([g, n]) => COMPTE[g][fr ? 1 : 0](n)).join(' · ')
  const audiences = p.audiencesDuJour ? (fr ? `Aujourd'hui : ${s(p.audiencesDuJour, 'audience', 'audiences')}` : `اليوم: ${COMPTE.audience[0](p.audiencesDuJour)}`) : ''
  const autres = (n: number) => (fr ? `+ ${s(n, 'autre', 'autres')} dans l'application` : `+${n} في التطبيق`)

  const dossiers = new Set(p.nouvelles.map((n) => n.dossierId))
  const web = process.env.WEB_URL || 'https://malafipro.com'
  const suivis = p.nouvelles.filter((n) => n.suivi)
  const url = suivis.length && suivis.length === nb ? `${web}/suivis?type=${suivis[0].suivi!.type}` : `${web}${!triees.length ? '/dossiers?onglet=nonverifies' : dossiers.size === 1 && !nonVerifies && !suivis.length ? `/dossiers/${p.nouvelles[0].dossierId}` : nb === nbUrgents ? '/echeances' : '/alertes'}`
  const lien = `👉 ${dossiers.size === 1 && !nonVerifies && !suivis.length ? (fr ? 'Ouvrir le dossier' : 'فتح الملف') : fr ? 'Voir le détail' : 'عرض التفاصيل'}\n${url}`

  const entete = `${urgent ? '🔴' : '🔔'} *${titre}*`
  const corps = !triees.length ? [verifDetail] : lignes.slice(0, MAX_TEXTE).map((l) => [`${EMOJI[l.genre]} *${l.titre}*`, l.dossier, l.detail].filter(Boolean).join('\n'))
  if (nb > MAX_TEXTE) corps.push(autres(nb - MAX_TEXTE))
  if (audiences) corps.push(`📍 ${audiences}`)
  const resume = urgent ? `${lignes[0].titre}\n${lignes[0].dossier}${nb > nbUrgents ? `\n${fr ? `+ ${s(nb - nbUrgents, 'autre nouveauté', 'autres nouveautés')}` : `+ ${nbAr(nb - nbUrgents, 'مستجد', 'مستجدان', 'مستجدات', 'مستجداً')}`}` : ''}` : !triees.length ? verifDetail : [compte, audiences && `📍 ${audiences}`].filter(Boolean).join('\n')

  return {
    urgent,
    texte: [entete, ...corps, lien].join('\n\n'),
    legende: [`${entete}\n${resume}`, lien].join('\n\n'),
    html: carte({ fr, urgent, titre, date, lignes, audiences, autres }),
    params: urgent && premier?.echeance ? [lignes[0].delai ?? '', lignes[0].titre, numeroCourt(premier.numero), jour(premier.echeance.dateLimite, fr)] : [date, compte, audiences || lignes[0].titre],
  }
}

const LOGO = '<svg viewBox="30 48 196 160" width="44" height="36" aria-hidden="true"><path fill="#fff" fill-rule="evenodd" d="M56.44 60.16L99.19 60.16L127.07 88.04L157.55 88.04C161 105.01 176 117.78 193.98 117.78C201.53 117.78 208.56 115.53 214.42 111.66L214.42 180.97C214.42 192.26 205.27 201.41 193.98 201.41L56.44 201.41C45.15 201.41 36 192.26 36 180.97L36 80.61C36 69.31 45.15 60.16 56.44 60.16Z"/><rect x="64" y="136" width="74" height="36" rx="6" fill="none" stroke="#0E5A4E" stroke-width="7"/><circle cx="194" cy="80.6" r="26" fill="#F2A93B"/><path d="m182 81 8 8 15-17" fill="none" stroke="#15201E" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>'

const CSS = `
*{box-sizing:border-box}body{margin:0;width:540px;background:#F5F3EE;color:#15201E;font:400 18px/1.5 'Plex Latin','Plex Arabe',Tahoma,Arial,sans-serif;font-variant-numeric:tabular-nums}
header{background:linear-gradient(135deg,#0E5A4E,#083B34);color:#fff;padding:22px 26px 24px}.urgent header{background:#9B2C20}
.marque{display:flex;align-items:center;gap:10px;font-size:17px;font-weight:600}.marque span:last-child{margin-inline-start:auto;font-weight:400;font-size:16px;color:#E3F0EC}.urgent .marque span:last-child{color:#FBEAE7}
h1{margin:16px 0 0;font-size:31px;font-weight:600;line-height:1.3}
main{padding:18px 18px 20px;display:grid;gap:12px}
article{background:#fff;border:1px solid #E4E0D6;border-radius:16px;padding:14px 16px;display:flex;gap:14px;align-items:flex-start}
.i{flex:none;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center}.c{flex:1;min-width:0}
.t{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;font-size:20px;font-weight:600;line-height:1.4}.s{color:#3B4A47;font-size:16.5px}.d{color:#5E6B67;font-size:16px}
.j{flex:none;border-radius:999px;padding:3px 12px;font-size:15.5px;font-weight:600;white-space:nowrap}
.p{display:flex;justify-content:space-between;gap:12px;font-size:16.5px;font-weight:600;color:#0E5A4E;padding:2px 6px 0}`

function carte(c: { fr: boolean; urgent: boolean; titre: string; date: string; lignes: Ligne[]; audiences: string; autres: (n: number) => string }): string {
  const articles = c.lignes.slice(0, MAX_CARTE).map((l) => {
    const t = l.urgent ? ROUGE : COULEUR[l.genre]
    return `<article><span class="i" style="background:${t.fond}"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="${t.texte}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TRACE[l.genre]}</svg></span><div class="c"><div class="t"><span>${esc(l.titre)}</span>${l.delai ? `<span class="j" style="background:${t.fond};color:${t.texte}">${esc(l.delai)}</span>` : ''}</div>${l.dossier ? `<div class="s">${esc(l.dossier)}</div>` : ''}${l.detail ? `<div class="d">${esc(l.detail)}</div>` : ''}</div></article>`
  }).join('')
  const reste = c.lignes.length - MAX_CARTE
  const pied = [c.audiences, reste > 0 ? c.autres(reste) : ''].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('')
  return `<!doctype html><html lang="${c.fr ? 'fr' : 'ar'}" dir="${c.fr ? 'ltr' : 'rtl'}"><head><meta charset="utf-8"><style>${cssPolices()}${CSS}</style></head><body class="${c.urgent ? 'urgent' : ''}"><header><div class="marque">${LOGO}<span>${c.fr ? 'MalafiPro' : 'ملفاتي'}</span><span>${esc(c.date)}</span></div><h1>${esc(c.titre)}</h1></header><main>${articles}${pied ? `<div class="p">${pied}</div>` : ''}</main></body></html>`
}
