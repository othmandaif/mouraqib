'use client'
// Calculateur public : le calcul est fait par l'API avec les MÊMES règles que l'application (services/outils/calculateur.ts). Rien n'est enregistré.
import { useState } from 'react'
import { AlertTriangle, CalendarCheck } from 'lucide-react'
import { ChampDate } from '@/components/ui/ChampDate'

type Lang = 'ar' | 'fr'
type Delai = {
  type: string; jours: number; article: Record<Lang, string>; certitude: 'TEXTE_LU' | 'SOURCES' | 'A_CONFIRMER'; libelle: Record<Lang, string>
  depart: string; departDe: 'NOTIFICATION' | 'PRONONCE'; limite: string; depot: string; ferie: Record<Lang, string> | null; finLegale: string
}
type Reponse = { regime: 'CPC_1974' | 'LOI_58_25' | 'PENAL'; delais: Delai[] }

const T = {
  ar: {
    matiere: 'المادة', decision: 'نوع القرار', rendu: 'تاريخ صدور القرار', notif: 'تاريخ التبليغ', aide: 'التاريخ الذي تسلّمتم فيه الحكم رسمياً. اتركوه فارغاً إذا لم يتم التبليغ بعد.', calculer: 'احسبوا الأجل', calcul: 'جارٍ الحساب…',
    matieres: { CIVILE: 'مدني', FAMILLE: 'أسرة', COMMERCIALE: 'تجاري', TRAVAIL: 'اجتماعي (شغل)', ADMINISTRATIVE: 'إداري', ETAT_CIVIL: 'الحالة المدنية', DIFFICULTES: 'صعوبات المقاولة', PENALE: 'زجري' },
    decisions: { JUGEMENT: 'حكم ابتدائي', JUGEMENT_DEFAUT: 'حكم غيابي', ARRET: 'قرار استئنافي', REFERE: 'أمر استعجالي', INJONCTION: 'أمر بالأداء', JUGEMENT_INJONCTION: 'حكم في التعرض على أمر بالأداء', COMPETENCE: 'حكم في الاختصاص النوعي' },
    regime: { CPC_1974: 'القانون المطبق: المسطرة المدنية لسنة 1974، لأن القرار صدر قبل 24 غشت 2026.', LOI_58_25: 'القانون المطبق: القانون 58.25، لأن القرار صدر ابتداءً من 24 غشت 2026.', PENAL: 'القانون المطبق: قانون المسطرة الجنائية.' },
    rien: 'لا أجل يمكن حسابه بهذه المعطيات. في المادة المدنية يبدأ الأجل من تاريخ التبليغ: أدخلوه متى تم.', agir: 'تحركوا قبل', depose: 'آخر يوم عمل للإيداع', fin: 'نهاية الأجل القانوني للعلم فقط', jours: 'يوماً', dep: { NOTIFICATION: 'من التبليغ', PRONONCE: 'من يوم صدور القرار' },
    cert: { TEXTE_LU: 'المادة قُرئت في النص الرسمي', SOURCES: 'حسب مصادر قانونية متطابقة', A_CONFIRMER: 'يجب التأكد منه' }, passe: 'انقضى هذا التاريخ. استشيروا محامياً فوراً: قد تبقى طرق أخرى.', chome: 'هذا التاريخ يوم عطلة', incomplet: 'أدخلوا تاريخ صدور القرار بصيغة يوم/شهر/سنة.',
    avant: 'لا يمكن أن يكون التبليغ سابقاً لصدور القرار.', futur: 'تاريخ صدور القرار في المستقبل.', erreur: 'تعذّر الحساب. أعيدوا المحاولة بعد قليل.',
    note: 'حساب إرشادي، وقد تغيّر وقائع ملفكم الأجل. تأكدوا من محامٍ قبل أي قرار.',
  },
  fr: {
    matiere: 'Matière', decision: 'Type de décision', rendu: 'Date de la décision', notif: 'Date de notification', aide: 'Le jour où vous avez reçu officiellement la décision. Laissez vide si elle n’est pas encore notifiée.', calculer: 'Calculer le délai', calcul: 'Calcul…',
    matieres: { CIVILE: 'Civil', FAMILLE: 'Famille', COMMERCIALE: 'Commercial', TRAVAIL: 'Social (travail)', ADMINISTRATIVE: 'Administratif', ETAT_CIVIL: 'État civil', DIFFICULTES: 'Difficultés des entreprises', PENALE: 'Pénal' },
    decisions: { JUGEMENT: 'Jugement de première instance', JUGEMENT_DEFAUT: 'Jugement par défaut', ARRET: 'Arrêt d’appel', REFERE: 'Ordonnance de référé', INJONCTION: 'Injonction de payer', JUGEMENT_INJONCTION: 'Jugement sur opposition à une injonction de payer', COMPETENCE: 'Jugement sur la compétence matérielle' },
    regime: { CPC_1974: 'Loi appliquée : code de procédure civile de 1974, car la décision a été rendue avant le 24 août 2026.', LOI_58_25: 'Loi appliquée : loi 58.25, car la décision a été rendue à partir du 24 août 2026.', PENAL: 'Loi appliquée : code de procédure pénale.' },
    rien: 'Aucun délai ne peut être calculé avec ces éléments. En matière civile, le délai part de la notification : saisissez sa date dès qu’elle a lieu.', agir: 'Agissez avant le', depose: 'Dernier jour ouvrable pour déposer', fin: 'Fin légale, pour information', jours: 'jours', dep: { NOTIFICATION: 'à partir de la notification', PRONONCE: 'à partir du prononcé' },
    cert: { TEXTE_LU: 'article lu dans le texte officiel', SOURCES: 'd’après des sources juridiques concordantes', A_CONFIRMER: 'à confirmer' }, passe: 'Cette date est passée. Consultez un avocat sans attendre : d’autres voies peuvent exister.', chome: 'Cette date est un jour férié', incomplet: 'Saisissez la date de la décision au format JJ/MM/AAAA.',
    avant: 'La notification ne peut pas précéder la décision.', futur: 'La date de la décision est dans le futur.', erreur: 'Le calcul n’a pas abouti. Réessayez dans un instant.',
    note: 'Calcul indicatif : les faits de votre dossier peuvent changer le délai. Faites vérifier par un avocat avant toute décision.',
  },
} as const

const deux = { ar: ': ', fr: ' : ' }
const fmt = (iso: string) => iso.split('-').reverse().join('/')
const aujourdhui = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date())

export function CalculDelais({ lang }: { lang: Lang }) {
  const t = T[lang]
  const [matiere, setMatiere] = useState<keyof typeof t.matieres>('CIVILE')
  const [decision, setDecision] = useState<keyof typeof t.decisions>('JUGEMENT')
  const [rendu, setRendu] = useState('')
  const [notif, setNotif] = useState('')
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState('')
  const [res, setRes] = useState<Reponse | null>(null)
  const sansMatiere = decision === 'REFERE' || decision === 'INJONCTION' || decision === 'JUGEMENT_INJONCTION'

  const calculer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur(''); setRes(null)
    if (!rendu) return setErreur(t.incomplet)
    if (rendu > aujourdhui()) return setErreur(t.futur)
    if (notif && notif < rendu) return setErreur(t.avant)
    setOccupe(true)
    try {
      const p = new URLSearchParams({ matiere, decision, dateDecision: rendu, ...(notif ? { dateNotification: notif } : {}) })
      const r = await fetch(`/api/outils/delais?${p}`)
      if (!r.ok) throw new Error()
      setRes(await r.json())
    } catch { setErreur(t.erreur) } finally { setOccupe(false) }
  }
  const change = <V,>(f: (v: V) => void) => (v: V) => { f(v); setRes(null); setErreur('') }

  return (
    <div className="cd">
      <style>{CSS}</style>
      <form onSubmit={calculer} noValidate className="cd-form">
        <label>{t.decision}<select className="cd-champ" value={decision} onChange={(e) => change(setDecision)(e.target.value as typeof decision)}>{Object.entries(t.decisions).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        {!sansMatiere && <label>{t.matiere}<select className="cd-champ" value={matiere} onChange={(e) => change(setMatiere)(e.target.value as typeof matiere)}>{Object.entries(t.matieres).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>}
        <label>{t.rendu}<ChampDate className="cd-champ" value={rendu} onChange={change(setRendu)} required /></label>
        <label>{t.notif}<ChampDate className="cd-champ" value={notif} onChange={change(setNotif)} /></label>
        <p className="cd-aide">{t.aide}</p>
        <button type="submit" className="cd-btn" disabled={occupe} aria-busy={occupe}>{occupe ? t.calcul : t.calculer}</button>
      </form>
      <div aria-live="polite">
        {erreur && <p className="cd-err">{erreur}</p>}
        {res && (
          <div className="cd-res">
            {res.delais.length === 0 ? <p style={{ margin: 0 }}>{t.rien}</p> : (
              <>
                {res.delais.map((d) => {
                  const passe = d.finLegale < aujourdhui()
                  return (
                    <div key={d.type} className="cd-delai">
                      <h3>{d.libelle[lang]}</h3>
                      <p className="cd-grand"><CalendarCheck size={24} aria-hidden /><span>{t.agir} <b className="num">{fmt(d.depot)}</b></span></p>
                      <p><span className="num">{d.jours}</span> {t.jours} {t.dep[d.departDe]} (<span className="num">{fmt(d.depart)}</span>){d.depot !== d.limite && <> · {d.ferie ? `${t.chome}${deux[lang]}${d.ferie[lang]}` : null}{d.ferie ? ' · ' : ''}{t.depose}{deux[lang]}<b className="num">{fmt(d.depot)}</b></>}</p>
                      <p className="cd-aide">{t.fin}{deux[lang]}<span className="num">{fmt(d.finLegale)}</span> · {d.article[lang]} ({t.cert[d.certitude]})</p>
                      {passe && <p className="cd-err">{t.passe}</p>}
                    </div>
                  )
                })}
                <p className="cd-aide">{t.regime[res.regime]}</p>
              </>
            )}
          </div>
        )}
      </div>
      <p className="cd-note"><AlertTriangle size={18} aria-hidden style={{ flex: 'none', marginTop: 3 }} />{t.note}</p>
    </div>
  )
}

const CSS = `
.cd{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:18px;padding:22px;display:flex;flex-direction:column;gap:16px;max-width:880px;box-shadow:0 20px 50px -36px rgba(8,59,52,.45)}
.cd-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;align-items:end}
.cd-form label{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600;color:#083B34}
.cd-champ{min-height:48px;border:1px solid #CFCAC0;border-radius:10px;padding:0 12px;font-size:16px;background:#FBFAF7;color:#15201E;font-family:inherit;width:100%}
.cd-champ:focus{outline:3px solid #F69320;outline-offset:1px;border-color:#C2620C}
.cd-aide{margin:0;font-size:14px;color:#5E6B67;line-height:1.7;font-weight:400}
.cd-form .cd-aide{grid-column:1/-1}
.cd-btn{justify-self:start;min-height:48px;padding:0 26px;border:0;border-radius:12px;background:#F69320;color:#15201E;font-weight:700;font-size:16px;font-family:inherit;cursor:pointer}
.cd-err{margin:0;color:#9B2C20;font-weight:600;font-size:15px}
.cd-res{display:flex;flex-direction:column;gap:14px;border-top:1px solid #EEEAE1;padding-top:16px;font-size:16px;line-height:1.8;color:#15201E}
.cd-delai{background:#E3F0EC;border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:6px}
.cd-delai h3{margin:0;font-size:17px;color:#0B4A40}.cd-delai p{margin:0}.cd-delai .cd-aide{color:#3B4A47}
.cd-grand{display:flex;align-items:center;gap:10px;font-size:20px;color:#083B34}.cd-grand b{font-size:24px}
.cd-note{margin:0;display:flex;gap:10px;background:#FDF1DC;border:1px solid #F2A93B;border-radius:12px;padding:12px 14px;font-size:14px;line-height:1.7;color:#5C3A04}
`
