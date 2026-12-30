'use client'
// Contenu d'une alerte (titre, contexte, action) : partagé par la page Alertes et le menu déroulant des notifications
// (components/layout/MenuNotifications.tsx), pour qu'une alerte dise la même chose et propose la même action partout.
import Link from 'next/link'
import { Gavel, Clock, Eye, CalendarDays, RefreshCw, MessageCircle, Bell } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { useTribunaux } from '@/hooks/useTribunaux'
import { useToast } from '@/components/Toast'
import { joursRestants, fmtJM, heure, unitJours, titreDelai, titreCourt, JOUR_MS } from '@/components/legal/DeadlineCard'
import { useEnvoi, Attente } from '@/components/ui/Chargement'
import { motDossiers, t as tr } from '@/lib/langue'
import { NOM_ETAPE, type StatutSuivi } from '@/lib/suivis'
import { acteLisible, partiesLisibles } from '@/lib/mahakimFr'

export interface Alerte {
  id: string; canal: 'IN_APP' | 'WHATSAPP'; typeAlerte: string; message: string; messageAr?: string | null; statut: string; luAt: string | null; createdAt: string
  dossier?: { id: string; numeroDossier: string; tribunal: string; titreAffaire: string | null } | null
  echeance?: { id: string; descriptionAr: string | null; description: string; dateLimite: string; camp: 'AGIR' | 'SURVEILLER'; typeDelai: string } | null
  evenement?: { id: string; typeEvenement: string | null; natureJugement: string | null; dateAudience: string | null; texteArabe?: string; dateNotification?: string | null; premiereAudience?: boolean } | null
  suivi?: { id: string; type: 'PV' | 'ASSURANCE'; numero: string | null } | null
}

export const ICONE = { jugement: { I: Gavel, bg: '#FBEAE7', fg: '#9B2C20' }, delai: { I: Clock, bg: '#FDF1DC', fg: '#7A4E06' }, adverse: { I: Eye, bg: '#F1EFEA', fg: '#4D5B57' }, audience: { I: CalendarDays, bg: '#E3F0EC', fg: '#0B4A40' }, sync: { I: RefreshCw, bg: '#FBEAE7', fg: '#9B2C20' }, digest: { I: MessageCircle, bg: '#E3F0EC', fg: '#0B4A40' }, autre: { I: Bell, bg: '#E3F0EC', fg: '#0B4A40' } }
export const jourLabel = (d: string) => { const x = new Date(d); const auj = new Date(); auj.setHours(0, 0, 0, 0); const diff = Math.round((auj.getTime() - new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()) / JOUR_MS); return diff <= 0 ? tr('اليوم') : diff === 1 ? tr('أمس') : diff < 7 ? tr('هذا الأسبوع') : tr('أقدم') }

export const CSS_ALERTE = `
.al-btn{display:inline-flex;align-items:center;gap:4px;font-family:inherit;font-size:14px;font-weight:600;background:#FFFFFF;color:#15201E;border:1px solid #8C877C;border-radius:999px;padding:0 16px;min-height:44px;box-sizing:border-box;cursor:pointer;text-decoration:none;white-space:nowrap}
.al-btn.p{background:var(--mp-action);color:var(--mp-action-texte);border-color:var(--mp-action)}
`

export function familleAlerte(a: Alerte): keyof typeof ICONE {
    if (a.message === 'sync:publie') return 'audience' // dossier saisi à la main, enfin publié : bonne nouvelle
  if (a.typeAlerte === 'RAPPORT_SYNC') return 'sync'
  if (a.typeAlerte === 'DIGEST_QUOTIDIEN') return 'digest'
  if (a.echeance) return a.echeance.camp === 'SURVEILLER' ? 'adverse' : 'delai'
  if (a.evenement?.typeEvenement === 'JUGEMENT_RENDU' || a.evenement?.typeEvenement === 'ORDONNANCE_RENDUE') return 'jugement'
  if (a.evenement?.dateAudience || /RENVOI|INSCRIPTION|DELIBERE/.test(a.evenement?.typeEvenement ?? '')) return 'audience'
  return 'autre'
}

/** `marquerLu` : appelé quand une action a traité l'alerte (la liste qui l'affiche la retire). */
export function useContenuAlerte(marquerLu: (a: Alerte) => void) {
  const { toast } = useToast()
  const { tribunalAr } = useTribunaux()
  const { cle, occupe, lancer } = useEnvoi()
  const famille = familleAlerte
  const btn = (k: string, label: React.ReactNode, onClick: () => void, primaire?: boolean, texte = tr('جارٍ الحفظ…')) => (
    <button type="button" className={primaire ? 'al-btn p mp-action' : 'al-btn'} onClick={onClick} disabled={occupe} aria-busy={cle === k}>
      <Attente actif={cle === k} texte={texte} sombre={!primaire}>{label}</Attente>
    </button>
  )
  const rappel = (a: Alerte) => lancer(`${a.id}:rappel`, async () => {
    if (!a.echeance) return
    const d = new Date(new Date(a.echeance.dateLimite).getTime() + JOUR_MS); d.setHours(8, 0, 0, 0)
    try {
      await apiFetch(`/echeances/${a.echeance.id}/rappel`, { method: 'PATCH', body: JSON.stringify({ date: d.toISOString() }) })
      toast(tr('سنذكّركم يوم {v0}.', { v0: fmtJM(d) }), 'success'); marquerLu(a)
    } catch { toast(tr('تعذّر حفظ التذكير. أعيدوا المحاولة.'), 'error') }
  })
  const resync = (a: Alerte) => lancer(`${a.id}:sync`, async () => {
    if (!a.dossier) return
    try {
      await apiFetch(`/dossiers/${a.dossier.id}/scraper`, { method: 'POST' })
      toast(tr('أُعيدت محاولة المزامنة.'), 'success'); marquerLu(a)
    } catch { toast(tr('تعذّرت إعادة المحاولة الآن.'), 'error') }
  })

  const contenu = (a: Alerte) => {
    const f = famille(a)
    const num = a.dossier ? <>{tr('ملف')}{' '}<span className="num">{a.dossier.numeroDossier}</span></> : null
    const trib = a.dossier ? ` · ${tribunalAr(a.dossier.tribunal)}` : ''
    const at = <>{' '}{tr('· رُصد')}{' '}<span className="num">{heure(a.createdAt) || fmtJM(a.createdAt)}</span></>
    if (a.typeAlerte === 'ABONNEMENT') {
      const pourCommercial = a.message.split(':').length > 3
      return { titre: a.messageAr ?? tr('تذكير بالاشتراك'), sous: <>{at}</>, hint: '', action: <Link href={pourCommercial ? '/admin' : '/abonnement'} className="al-btn">{pourCommercial ? tr('الحسابات') : tr('اشتراكي')}</Link> }
    }
    if (a.message === 'verif:classification' && a.evenement && a.dossier) {
      const fixer = (type: string, msg: string) => lancer(`${a.id}:${type}`, async () => {
        try {
          await apiFetch(`/dossiers/${a.dossier!.id}/evenements/${a.evenement!.id}/type`, { method: 'PATCH', body: JSON.stringify({ typeEvenement: type }) })
          toast(msg, 'success'); marquerLu(a)
        } catch { toast(tr('تعذّر الحفظ. أعيدوا المحاولة.'), 'error') }
      })
      return {
        titre: tr('إجراء جديد يحتاج مراجعتكم'),
        sous: <>{num}{trib}{at}</>,
        hint: tr('لم نتمكن من تصنيفه تلقائياً: «{v0}». هل يفتح أجلاً؟', { v0: acteLisible(a.evenement.texteArabe ?? '', a.evenement.typeEvenement) }),
        action: <span style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {/* Réponse la plus fréquente d'abord ; aucun bouton mis en avant : l'avocat choisit, on ne suggère pas */}
          {btn(`${a.id}:AUTRE`, tr('لا أجل'), () => fixer('AUTRE', tr('سُجّل: لا أجل لهذا الإجراء.')))}
          {btn(`${a.id}:NOTIFICATION_PARTIE`, tr('تبليغ'), () => fixer('NOTIFICATION_PARTIE', tr('سُجّل كتبليغ. يُقترح تاريخه في الملف.')))}
          {btn(`${a.id}:JUGEMENT_RENDU`, tr('حكم'), () => fixer('JUGEMENT_RENDU', tr('سُجّل كحكم. سجّلوا تاريخ تبليغه لنحسب الآجال.')))}
        </span>,
      }
    }
    if (a.typeAlerte === 'SUIVI') {
      const pv = a.suivi?.type === 'PV', numero = a.suivi?.numero ? <> <span className="num">{a.suivi.numero}</span></> : null
      const lien = <Link href={`/suivis?type=${a.suivi?.type ?? 'PV'}`} className="al-btn">{tr('فتح المتابعة')}</Link>
      if (a.message.startsWith('suivi:maj:')) return { titre: NOM_ETAPE[a.message.split(':')[2] as StatutSuivi], sous: <>{pv ? tr('محضر') : tr('ملف التنفيذ')}{numero}{at}</>, hint: a.messageAr ?? '', action: lien }
      return {
        titre: pv ? tr('محضر يحتاج مراجعة') : tr('تنفيذ على شركة التأمين يحتاج متابعة'), sous: <>{pv ? tr('محضر') : tr('ملف التنفيذ')}{numero}{at}</>,
        hint: pv ? tr('تحققوا على mahakim.ma أو لدى النيابة العامة هل فُتح ملف، ثم سجّلوا النتيجة.') : tr('تحققوا أين وصل الأداء، ثم سجّلوا المرحلة.'),
        action: lien,
      }
    }
    // Lu sur la fiche mahakim (recours, dossier d'appel ouvert) : le texte dit déjà ce qui s'est passé et ce que nous avons fait
    if ((a.evenement?.typeEvenement === 'APPEL_INTERJET' || a.evenement?.typeEvenement === 'POURVOI_CASSATION') && a.dossier) return {
      titre: a.evenement.typeEvenement === 'APPEL_INTERJET' ? tr('استئناف في ملفكم') : tr('طعن بالنقض في ملفكم'), sous: <>{num}{trib}{at}</>, hint: acteLisible(a.evenement.texteArabe ?? '', a.evenement.typeEvenement),
      action: <Link href={`/dossiers/${a.dossier.id}?onglet=lies`} className="al-btn">{tr('عرض')}</Link>,
    }
    if (a.message === 'sync:publie') return {
      titre: tr('نُشر ملفكم على محاكم'), sous: <>{num}{trib}{at}</>,
      hint: tr('أكملنا مساره وأطرافه، وتُحسب آجاله تلقائياً من الآن.'),
      action: a.dossier ? <Link href={`/dossiers/${a.dossier.id}`} className="al-btn">{tr('فتح الملف')}</Link> : null,
    }
    if (a.message.startsWith('sync:non-verifies:')) {
      const n = Number(a.message.split(':')[2]) || 0
      return {
        titre: tr('ملفات لم نتمكن من مراجعتها على محاكم'), sous: <><span className="num">{n}</span> {motDossiers(n)}{at}</>,
        hint: tr('قد يكون نُشر إجراء لا علم لنا به: راجعوا بأنفسكم على mahakim.ma إلى أن ننجح في القراءة.'),
        action: <Link href="/dossiers?onglet=nonverifies" className="al-btn">{tr('عرض الملفات')}</Link>,
      }
    }
    if (f === 'sync') return { titre: tr('تعذّرت مزامنة ملف'), sous: <>{num}{' '}{tr('· محاكم لا يستجيب')}</>, hint: tr('آخر نسخة معروفة من الملف ما زالت معروضة.'), action: btn(`${a.id}:sync`, tr('إعادة المحاولة الآن'), () => resync(a), false, tr('جارٍ الطلب…')) }
    if (f === 'digest') {
      const [, n, m] = a.message.split(':')
      return { titre: a.statut === 'ENVOYEE' ? tr('أُرسل الملخص اليومي على واتساب') : tr('تعذّر إرسال الملخص اليومي'), sous: <><span className="num">{heure(a.createdAt)}</span> · <span className="num">{n ?? 0}</span>{' '}{tr('آجال و')}<span className="num">{m ?? 0}</span>{' '}{tr('جلسات')}</>, hint: '', action: null }
    }
    if (a.echeance) {
      const e = a.echeance
      const j = joursRestants(e.dateLimite)
      const t = titreCourt(e)
      if (a.typeAlerte === 'NOUVEAU_DELAI') return {
        titre: e.camp === 'SURVEILLER' ? tr('بدأ {t} للخصم', { t }) : tr('بدأ {v0}', { v0: titreDelai(e) }),
        sous: <>{num}{' '}{tr('· آخر أجل')}{' '}<span className="num">{fmtJM(e.dateLimite)}</span></>,
        hint: e.camp === 'SURVEILLER' ? tr('لا شيء مطلوب منكم. سننبهكم عند انتهائه.') : '',
        action: <Link href="/echeances" className="al-btn">{tr('عرض الأجل')}</Link>,
      }
      if (e.camp === 'SURVEILLER') return {
        titre: tr('{t} الخصم ينتهي {v1}', { t, v1: j <= 0 ? tr('اليوم') : j === 1 ? tr('غداً') : j === 2 ? tr('بعد يومين') : tr('بعد {j} {v1}', { j, v1: unitJours(j) }) }),
        sous: <>{a.dossier?.titreAffaire ? partiesLisibles(a.dossier.titreAffaire.split(/\s+[—-]\s+/)[0]) : num} · <span className="num">{fmtJM(e.dateLimite)}</span>{' '}{tr('· لا شيء مطلوب منكم')}</>,
        hint: e.typeDelai === 'OPPOSITION' ? tr('إذا لم يتعرّض الخصم، يصبح الحكم قابلاً للتنفيذ.') : '',
        action: btn(`${a.id}:rappel`, <>{tr('ذكّروني يوم')}{' '}<span className="num">{fmtJM(new Date(new Date(e.dateLimite).getTime() + JOUR_MS))}</span></>, () => rappel(a)),
      }
      return {
        titre: a.typeAlerte === 'RAPPEL_DELAI' ? tr('تذكير: {v0}', { v0: titreDelai(e) }) : tr('آخر أجل {v0} · {t}', { v0: j <= 0 ? tr('اليوم') : tr('بعد {j} {v1}', { j, v1: unitJours(j) }), t }),
        sous: <>{num}{' '}{tr('· آخر أجل')}{' '}<span className="num">{fmtJM(e.dateLimite)}</span></>, hint: '',
        action: <Link href="/echeances" className={j <= 2 ? 'al-btn p mp-action' : 'al-btn'}>{tr('عرض الأجل')}</Link>,
      }
    }
    if (f === 'jugement') {
      const enAttente = !a.evenement?.dateNotification
      return {
        titre: a.evenement?.natureJugement === 'DEFAUT' ? tr('صدر حكم غيابي في ملفكم') : tr('صدر حكم في ملفكم'),
        sous: <>{num}{trib}{at}</>,
        // Le fait, puis l'action : les délais de recours ne courent qu'à partir de la notification
        hint: enAttente ? tr('آجال الطعن تبدأ من تاريخ التبليغ: سجّلوه عند توصّلكم به ونحسبها فوراً.') : tr('سُجّل التبليغ: الآجال محسوبة في الملف.'),
        action: a.dossier ? <Link href={`/dossiers/${a.dossier.id}`} className="al-btn">{enAttente ? tr('تسجيل تاريخ التبليغ') : tr('فتح الملف')}</Link> : null,
      }
    }
    if (f === 'audience') return {
      titre: a.evenement?.premiereAudience ? tr('أول جلسة استئنافية') : a.evenement?.dateAudience ? tr('جلسة جديدة مُدرجة') : tr('مستجد في الملف'),
      sous: <>{num}{a.evenement?.dateAudience ? <> · <span className="num">{fmtJM(a.evenement.dateAudience)}</span>{heure(a.evenement.dateAudience) ? <>{' '}{tr('على')}{' '}<span className="num">{heure(a.evenement.dateAudience)}</span></> : null}</> : null}{trib}</>,
      hint: a.message,
      action: <Link href="/calendrier" className="al-btn">{tr('عرض في الأجندة')}</Link>,
    }
    return { titre: tr('مستجد في ملفكم'), sous: <>{num}{trib}{at}</>, hint: a.message, action: a.dossier ? <Link href={`/dossiers/${a.dossier.id}`} className="al-btn">{tr('فتح الملف')}</Link> : null }
  }

  return { contenu, cle, occupe, lancer }
}
