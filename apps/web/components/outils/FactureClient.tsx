'use client'
// Page ouverte par le CLIENT de l'avocat pour voir et télécharger sa facture (lien personnel, sans compte). Langue de la facture.
import { useEffect, useState } from 'react'
import { CheckCircle2, Download, Hourglass, Mail, Phone } from 'lucide-react'
import { Logo } from '@/components/landing/commun'

type Lang = 'ar' | 'fr'
interface Vue { langue: Lang; titre: string; html: string; etat: 'A_PAYER' | 'PAYEE' | 'ANNULEE' | 'AVOIR'; reste: string; echeance: string | null; cabinet: { nom: string | null; telephone: string | null; email: string | null } }
const T = {
  ar: { attente: 'جارٍ التحميل…', ko: 'هذا الرابط لم يعد صالحاً.', ko2: 'اطلبوا رابطاً جديداً من محاميكم.', panne: 'تعذّر فتح الصفحة. تحقّقوا من الاتصال ثم أعيدوا المحاولة.', encore: 'إعادة المحاولة', reste: 'الباقي للأداء', avant: 'قبل', payee: 'مؤداة بالكامل، شكراً لكم.', annulee: 'هذه الفاتورة ملغاة، لا يجب أداؤها.', avoir: 'فاتورة مضادة: لا مبلغ للأداء.', pdf: 'تحميل PDF', appeler: 'اتصال', ecrire: 'مراسلة' },
  fr: { attente: 'Chargement…', ko: 'Ce lien n’est plus valable.', ko2: 'Demandez un nouveau lien à votre avocat.', panne: 'La page ne s’ouvre pas. Vérifiez votre connexion, puis réessayez.', encore: 'Réessayer', reste: 'Reste à payer', avant: 'avant le', payee: 'Entièrement réglée, merci.', annulee: 'Cette facture est annulée : ne la réglez pas.', avoir: 'Avoir : aucun montant à régler.', pdf: 'Télécharger le PDF', appeler: 'Appeler', ecrire: 'Écrire' },
}
const jour = (d: string) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Casablanca', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(d))

export function FactureClient({ lang, jeton }: { lang: Lang; jeton: string }) {
  const [f, setF] = useState<Vue | null>(null)
  const [erreur, setErreur] = useState<'' | 'ko' | 'panne'>('')
  const l = f?.langue ?? lang, t = T[l], base = `/api/facture-client/${encodeURIComponent(jeton)}`
  const charger = async () => {
    setErreur('')
    try {
      const r = await fetch(base, { cache: 'no-store' })
      if (r.status === 404) return setErreur('ko')
      if (!r.ok) throw new Error()
      setF(await r.json())
    } catch { setErreur('panne') }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void charger() }, [jeton])
  const du = f?.etat === 'A_PAYER'
  return (
    <div className="fc" lang={l} dir={l === 'ar' ? 'rtl' : 'ltr'}>
      <style>{CSS}</style>
      <header className="fc-tete">{f?.cabinet.nom ? <strong><bdi>{f.cabinet.nom}</bdi></strong> : <Logo sombre />}</header>
      <main className="fc-corps">
        {erreur ? <section className="fc-carte" role="alert"><h1>{erreur === 'ko' ? t.ko : t.panne}</h1>{erreur === 'ko' ? <p>{t.ko2}</p> : <button type="button" className="fc-btn p" onClick={charger}>{t.encore}</button>}</section>
          : !f ? <section className="fc-carte" aria-busy="true"><p>{t.attente}</p></section> : (
            <>
              <section className="fc-carte fc-haut">
                <div>
                  <h1>{f.titre}</h1>
                  {du ? <p><Hourglass size={18} color="#8A5A00" aria-hidden />{t.reste} <b><bdi>{f.reste}</bdi></b>{f.echeance && <> {t.avant} <bdi dir="ltr" className="num">{jour(f.echeance)}</bdi></>}</p>
                    : <p>{f.etat === 'PAYEE' && <CheckCircle2 size={18} color="#0E5A4E" aria-hidden />}{f.etat === 'PAYEE' ? t.payee : f.etat === 'ANNULEE' ? t.annulee : t.avoir}</p>}
                </div>
                <div className="fc-act">
                  <a className="fc-btn p" href={`${base}/pdf`} download><Download size={18} aria-hidden />{t.pdf}</a>
                  {f.cabinet.telephone && <a className="fc-btn" href={`tel:${f.cabinet.telephone}`}><Phone size={17} aria-hidden />{t.appeler}</a>}
                  {f.cabinet.email && <a className="fc-btn" href={`mailto:${f.cabinet.email}`}><Mail size={17} aria-hidden />{t.ecrire}</a>}
                </div>
              </section>
              <iframe className="fc-doc" title={f.titre} srcDoc={f.html} sandbox="" />
            </>
          )}
      </main>
    </div>
  )
}

const CSS = `
.fc{min-height:100vh;background:#F5F3EE;color:#15201E;display:flex;flex-direction:column}
.fc-tete{background:#083B34;color:#FFFFFF;padding:16px 20px;display:flex;justify-content:center;font-size:18px;text-align:center}
.fc-corps{flex:1;width:100%;max-width:900px;margin:0 auto;padding:18px 16px 32px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px}
.fc-carte{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:18px;padding:20px;font-size:16px;line-height:1.7}
.fc-carte h1{margin:0 0 4px;font-size:22px;line-height:1.4;color:#0B4A40}.fc-carte p{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.fc-carte b{font-size:19px}
.fc-haut{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between}
.fc-act{display:flex;flex-wrap:wrap;gap:8px}
.fc-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 18px;border-radius:999px;background:#FFFFFF;border:1px solid #8C877C;color:#15201E;font-weight:600;font-family:inherit;font-size:15px;text-decoration:none;cursor:pointer}
.fc-btn.p{background:#F69320;border-color:#F69320;font-weight:700}
.fc-doc{border:1px solid #E4E0D6;border-radius:18px;background:#FFFFFF;width:100%;height:1080px}
@media (max-width:640px){.fc-act{width:100%}.fc-act .p{flex:1 1 100%}.fc-act .fc-btn{flex:1}}
`
