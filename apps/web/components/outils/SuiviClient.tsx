'use client'
// Page ouverte par le CLIENT de l'avocat (lien personnel, sans compte). Mots simples, aucune donnée de stratégie : l'API ne les envoie pas.
import { useEffect, useState } from 'react'
import { CalendarDays, FileText, Phone } from 'lucide-react'
import { Logo } from '@/components/landing/commun'
import { nomFrancais } from '@/lib/juridictions/noms'

type Lang = 'ar' | 'fr'
type Suivi = {
  numeroDossier: string; tribunal: string; titre: string | null; etat: 'EN_COURS' | 'EN_DELIBERE' | 'JUGE' | 'CLOS'; prochaineAudience: string | null
  etapes: { type: string; date: string }[]; majLe: string | null; message: string | null; pieces: { id: string; nom: string; mime: string; createdAt: string }[]
  avocat: { nom: string; cabinet: string | null; barreau: string | null; telephone: string | null }
}
const T = {
  ar: {
    dossier: 'ملفكم', etat: { EN_COURS: ['القضية جارية', 'المحكمة ما زالت تنظر في الملف.'], EN_DELIBERE: ['في المداولة', 'المحكمة تحضّر قرارها.'], JUGE: ['صدر حكم', 'اتصلوا بمحاميكم لمعرفة مضمونه وما يليه.'], CLOS: ['الملف منتهٍ', 'لا إجراء جارياً في هذا الملف.'] },
    prochaine: 'الجلسة المقبلة', aucune: 'لا جلسة محددة حالياً.', etapes: 'مراحل الملف', mot: 'كلمة من محاميكم', pieces: 'مستندات', ouvrir: 'فتح', avocat: 'محاميكم', maitre: 'الأستاذ(ة)', appeler: 'اتصال', maj: 'آخر تحقق على محاكم:', num: 'رقم الملف',
    types: { RENVOI: 'تأجيل إلى جلسة', EXPERTISE: 'خبرة', JUGEMENT: 'صدور قرار', DELIBERE: 'حجز للمداولة', NOTIFICATION: 'تبليغ', OUVERTURE: 'تسجيل الملف', APPEL: 'استئناف', CASSATION: 'طعن بالنقض', RADIATION: 'تشطيب' } as Record<string, string>,
    ko: 'هذا الرابط لم يعد صالحاً.', ko2: 'اطلبوا رابطاً جديداً من محاميكم.', panne: 'تعذّر فتح الصفحة. تحققوا من الاتصال ثم أعيدوا المحاولة.', encore: 'إعادة المحاولة', note: 'معلومات من بوابة محاكم للاطلاع فقط. محاميكم وحده يؤكد لكم ما يجب فعله.', attente: 'جارٍ التحميل…',
  },
  fr: {
    dossier: 'Votre dossier', etat: { EN_COURS: ['Affaire en cours', 'Le tribunal examine encore le dossier.'], EN_DELIBERE: ['En délibéré', 'Le tribunal prépare sa décision.'], JUGE: ['Décision rendue', 'Contactez votre avocat pour en connaître le contenu et la suite.'], CLOS: ['Dossier terminé', 'Aucune procédure en cours dans ce dossier.'] },
    prochaine: 'Prochaine audience', aucune: 'Aucune audience fixée pour le moment.', etapes: 'Étapes du dossier', mot: 'Un mot de votre avocat', pieces: 'Documents', ouvrir: 'Ouvrir', avocat: 'Votre avocat', maitre: 'Maître', appeler: 'Appeler', maj: 'Dernière vérification sur mahakim :', num: 'Numéro du dossier',
    types: { RENVOI: 'Renvoi à une audience', EXPERTISE: 'Expertise', JUGEMENT: 'Décision rendue', DELIBERE: 'Mise en délibéré', NOTIFICATION: 'Notification', OUVERTURE: 'Enregistrement du dossier', APPEL: 'Appel', CASSATION: 'Pourvoi en cassation', RADIATION: 'Radiation' } as Record<string, string>,
    ko: 'Ce lien n’est plus valable.', ko2: 'Demandez un nouveau lien à votre avocat.', panne: 'La page ne s’ouvre pas. Vérifiez votre connexion, puis réessayez.', encore: 'Réessayer', note: 'Informations issues du portail mahakim, pour consultation. Seul votre avocat peut vous confirmer ce qu’il faut faire.', attente: 'Chargement…',
  },
}
const jour = (d: string) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Casablanca', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(d))
const heure = (d: string) => { const h = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Casablanca', hour: '2-digit', minute: '2-digit' }).format(new Date(d)); return h === '00:00' || h === '12:00' ? '' : h }
const nomJour = (d: string, l: Lang) => new Intl.DateTimeFormat(l === 'ar' ? 'ar-MA' : 'fr-FR', { timeZone: 'Africa/Casablanca', weekday: 'long' }).format(new Date(d))

export function SuiviClient({ lang, jeton }: { lang: Lang; jeton: string }) {
  const t = T[lang]
  const [s, setS] = useState<Suivi | null>(null)
  const [erreur, setErreur] = useState<'' | 'ko' | 'panne'>('')
  const charger = async () => {
    setErreur('')
    try {
      const r = await fetch(`/api/suivi/${encodeURIComponent(jeton)}`, { cache: 'no-store' })
      if (r.status === 404) return setErreur('ko')
      if (!r.ok) throw new Error()
      setS(await r.json())
    } catch { setErreur('panne') }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void charger() }, [jeton])

  return (
    <div className="sc" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <style>{CSS}</style>
      <header className="sc-tete"><Logo sombre /></header>
      <main className="sc-corps">
        {erreur ? (
          <section className="sc-carte" role="alert"><h1>{erreur === 'ko' ? t.ko : t.panne}</h1>{erreur === 'ko' ? <p>{t.ko2}</p> : <button type="button" className="sc-btn" onClick={charger}>{t.encore}</button>}</section>
        ) : !s ? <section className="sc-carte" aria-busy="true"><p>{t.attente}</p></section> : (
          <>
            <section className="sc-carte sc-etat">
              <span className="sc-petit">{t.dossier}</span>
              <h1>{t.etat[s.etat][0]}</h1>
              <p>{t.etat[s.etat][1]}</p>
              <dl>
                <div><dt>{t.num}</dt><dd><bdi className="num" dir="ltr">{s.numeroDossier}</bdi></dd></div>
                <div><dt>{lang === 'ar' ? 'المحكمة' : 'Tribunal'}</dt><dd><bdi>{(lang === 'fr' && nomFrancais(s.tribunal)) || s.tribunal}</bdi></dd></div>
              </dl>
            </section>
            <section className="sc-carte">
              <h2><CalendarDays size={20} aria-hidden />{t.prochaine}</h2>
              {s.prochaineAudience ? <p className="sc-date">{nomJour(s.prochaineAudience, lang)} <b className="num">{jour(s.prochaineAudience)}</b>{heure(s.prochaineAudience) && <> · <span className="num">{heure(s.prochaineAudience)}</span></>}</p> : <p>{t.aucune}</p>}
            </section>
            {s.message && <section className="sc-carte"><h2>{t.mot}</h2><p dir="auto" style={{ whiteSpace: 'pre-wrap' }}>{s.message}</p></section>}
            {s.pieces.length > 0 && (
              <section className="sc-carte"><h2><FileText size={20} aria-hidden />{t.pieces}</h2>
                <ul className="sc-pieces">{s.pieces.map((p) => <li key={p.id}><a href={`/api/suivi/${encodeURIComponent(jeton)}/pieces/${p.id}`} target="_blank" rel="noopener noreferrer"><bdi>{p.nom}</bdi><span>{t.ouvrir}</span></a></li>)}</ul>
              </section>
            )}
            {s.etapes.length > 0 && (
              <section className="sc-carte"><h2>{t.etapes}</h2>
                <ol className="sc-etapes">{s.etapes.map((e, i) => <li key={i}><span className="num">{jour(e.date)}</span><b>{t.types[e.type] ?? e.type}</b></li>)}</ol>
              </section>
            )}
            <section className="sc-carte"><h2>{t.avocat}</h2>
              <p style={{ fontWeight: 600 }}>{t.maitre} <bdi>{s.avocat.nom}</bdi></p>
              {(s.avocat.cabinet || s.avocat.barreau) && <p><bdi>{[s.avocat.cabinet, s.avocat.barreau].filter(Boolean).join(' · ')}</bdi></p>}
              {s.avocat.telephone && <a className="sc-btn" href={`tel:${s.avocat.telephone}`}><Phone size={17} aria-hidden />{t.appeler} <bdi className="num" dir="ltr">{s.avocat.telephone}</bdi></a>}
            </section>
            <p className="sc-note">{t.note}{s.majLe && <> {t.maj} <span className="num">{jour(s.majLe)}</span>.</>}</p>
          </>
        )}
      </main>
    </div>
  )
}

const CSS = `
.sc{min-height:100vh;background:#F5F3EE;color:#15201E}
.sc-tete{background:#083B34;padding:16px 20px;display:flex;justify-content:center}
.sc-corps{max-width:620px;margin:0 auto;padding:20px 16px 48px;display:flex;flex-direction:column;gap:14px}
.sc-carte{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:18px;padding:20px;display:flex;flex-direction:column;gap:10px;font-size:16px;line-height:1.8}
.sc-carte h1{margin:0;font-size:26px;line-height:1.4;color:#0B4A40}.sc-carte h2{margin:0;font-size:17px;display:flex;gap:8px;align-items:center;color:#0B4A40}.sc-carte p{margin:0}
.sc-petit{font-size:14px;color:#5E6B67;font-weight:600}
.sc-carte dl{margin:6px 0 0;display:flex;flex-direction:column;gap:6px;border-top:1px solid #EEEAE1;padding-top:12px}.sc-carte dl div{display:flex;flex-wrap:wrap;gap:4px 12px}.sc-carte dt{color:#5E6B67;min-width:130px}.sc-carte dd{margin:0;font-weight:600}
.sc-date{font-size:19px}
.sc-pieces,.sc-etapes{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.sc-pieces a{display:flex;justify-content:space-between;gap:12px;min-height:48px;align-items:center;color:#15201E;text-decoration:none;border-top:1px solid #EEEAE1;overflow-wrap:anywhere}.sc-pieces a span{color:#0E5A4E;font-weight:600;flex:none}
.sc-etapes li{display:flex;gap:14px;padding:8px 0;border-top:1px solid #EEEAE1}.sc-etapes li span{color:#5E6B67;flex:none}
.sc-btn{align-self:flex-start;display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 20px;border-radius:12px;background:#F69320;color:#15201E;font-weight:700;text-decoration:none;border:0;font-family:inherit;font-size:16px;cursor:pointer}
.sc-note{font-size:13.5px;color:#5E6B67;line-height:1.8;margin:0;text-align:center}
`
