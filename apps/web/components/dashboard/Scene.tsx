'use client'
// Haut de l'accueil : le salut, la phrase qui dit tout, l'avancement (anneau) et les sept prochains jours.
// Un jour touché ouvre son programme juste dessous ; les jours chômés sont hachurés. Rien ne clignote : les lueurs du fond
// bougent lentement et s'arrêtent avec « تقليل الحركة » (panneau d'aide) ou le réglage de l'appareil.
import { useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, Check, ChevronLeft, Clock, Moon, Scale, ShieldCheck, Sun } from 'lucide-react'
import { joursRestants, fmtDate, fmtJM, jourSemaine, heure, titreCourt, type EcheanceItem } from '@/components/legal/DeadlineCard'
import { usePhraseDuJour, type Audience } from '@/components/dashboard/Journee'
import { Anneau, Compteur } from '@/components/ui/Anime'
import { estChome, jourFerie } from '@/lib/feries'
import { useLangue } from '@/lib/langue'
import { partiesLisibles } from '@/lib/mahakimFr'

export const CSS_SCENE = `
.sc{position:relative;isolation:isolate;border-radius:24px;background:linear-gradient(135deg,#0E5A4E 0%,#083B34 72%);color:#E3F0EC;padding:26px 28px 20px;display:flex;flex-direction:column;gap:20px;box-shadow:0 26px 50px -34px rgba(8,59,52,.8)}
/* Lueurs dans leur propre cadre : si le bandeau lui-même coupait ce qui dépasse, un clic sur un jour pourrait le faire défiler */
.sc-fond{position:absolute;inset:0;z-index:-1;overflow:hidden;border-radius:inherit;pointer-events:none}
.sc-lueur{position:absolute;border-radius:50%;pointer-events:none}
.sc-lueur.a{width:520px;height:520px;top:-300px;inset-inline-start:-120px;background:radial-gradient(circle,rgba(46,139,110,.75),transparent 68%)}
.sc-lueur.b{width:460px;height:460px;bottom:-300px;inset-inline-end:8%;background:radial-gradient(circle,rgba(46,110,160,.6),transparent 68%)}
.sc-haut{display:flex;align-items:center;justify-content:space-between;gap:24px}
.sc-txt{display:flex;flex-direction:column;gap:12px;min-width:0}
.sc h1{margin:0;font-size:32px;font-weight:600;line-height:1.3;color:#FFFFFF;display:flex;align-items:center;gap:12px}
.sc h1 svg{flex:none;color:#F9C978}
.sc-meta{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;font-size:14px;color:#CFE5DD}
.sc-sync{display:inline-flex;align-items:center;gap:9px}
.sc-point{position:relative;width:9px;height:9px;border-radius:50%;background:var(--c);flex:none}
.sc-point::after{content:'';position:absolute;inset:0;border-radius:50%;background:var(--c);opacity:0}
.sc-phrase{display:flex;align-items:center;gap:12px;font-size:17px;font-weight:600;line-height:1.55;color:#FFFFFF}
.sc-phrase small{display:block;font-size:14px;font-weight:400;color:#CFE5DD}
.sc-phrase>i{flex:none;width:40px;height:40px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;background:rgba(159,224,198,.18);color:#9FE0C6}
.sc-phrase.attention>i{background:#F2A93B;color:#15201E}
.sc-anneau b{font-size:34px;font-weight:600;line-height:1;color:#FFFFFF}
.sc-anneau small{font-size:12.5px;color:#CFE5DD;max-width:86px}
.sc-jours{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px}
.sc-j{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:78px;padding:8px 4px;box-sizing:border-box;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#E3F0EC;font-family:inherit;font-size:13px;cursor:pointer;transition:background .2s,color .2s,transform .2s}
.sc-j:hover{background:rgba(255,255,255,.16);transform:translateY(-2px)}
.sc-j .court{display:none}
.sc-j b{font-size:20px;font-weight:600;line-height:1.2}
.sc-j.repos:not([aria-pressed=true]){background:repeating-linear-gradient(135deg,rgba(255,255,255,.03) 0 6px,rgba(255,255,255,.09) 6px 12px)}
.sc-j[aria-pressed=true]{background:#FFFFFF;color:#083B34;border-color:#FFFFFF}
.sc-pts{display:flex;gap:4px;min-height:8px;margin-top:3px}
.sc-pts i{width:8px;height:8px;border-radius:50%}
.sc-prog{background:#FFFFFF;color:#15201E;border-radius:16px;padding:6px 16px}
.sc-prog ul{list-style:none;margin:0;padding:0}
.sc-prog li+li{border-top:1px solid #EEEAE1}
.sc-prog a{display:flex;align-items:center;gap:12px;min-height:52px;padding:6px 0;box-sizing:border-box;color:#15201E;text-decoration:none;font-size:15px}
.sc-prog a>i{flex:none;width:34px;height:34px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center}
.sc-prog a>span{min-width:0;flex:1;line-height:1.45}
.sc-prog a strong{font-weight:600}
.sc-prog a small{display:block;font-size:13px;color:#5E6B67;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sc-prog a .chev{flex:none;color:#8C877C;transition:transform .2s}
.sc-prog p{margin:0;min-height:52px;display:flex;align-items:center;gap:10px;font-size:15px;color:#3B4A47}
@media (prefers-reduced-motion:no-preference){
.sc-lueur.a{animation:sc-derive 18s ease-in-out infinite alternate}
.sc-lueur.b{animation:sc-derive 23s ease-in-out infinite alternate-reverse}
.sc h1 svg{animation:sc-astre 1s cubic-bezier(.2,1.4,.4,1) backwards}
.sc-point::after{animation:sc-onde 2.6s ease-out infinite}
.sc-j{animation:sc-monte .5s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--i)*55ms + .15s)}
.sc-pts i{animation:sc-pop .4s cubic-bezier(.2,1.6,.4,1) backwards;animation-delay:calc(var(--i)*55ms + .5s)}
.sc-prog li,.sc-prog p{animation:sc-monte .35s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--i,0)*60ms)}
}
@keyframes sc-derive{from{transform:translate(0,0) scale(1)}to{transform:translate(70px,46px) scale(1.15)}}
@keyframes sc-astre{from{transform:translateY(22px) rotate(-50deg);opacity:0}}
@keyframes sc-onde{0%{transform:scale(1);opacity:.6}70%,100%{transform:scale(3);opacity:0}}
@keyframes sc-monte{from{opacity:0;transform:translateY(12px)}}
@keyframes sc-pop{from{transform:scale(0)}}
@media (max-width:640px){
.sc{padding:20px 16px 16px;gap:16px;border-radius:20px}
.sc h1{font-size:23px;gap:8px}.sc h1 svg{width:22px}
/* Téléphone : salut et anneau côte à côte, la phrase dessous sur toute la largeur */
.sc-haut{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px}
.sc-txt{display:contents}
.sc h1{align-self:end;justify-content:flex-start}.sc h1>span{flex:0 1 auto}.sc-meta{align-self:start;font-size:13px}
.sc-anneau{grid-column:2;grid-row:1/3;zoom:.76}
.sc-phrase{grid-column:1/-1;font-size:15.5px;margin-top:8px}
.sc-j .long{display:none}.sc-j .court{display:inline}
.sc-jours{gap:5px}.sc-j{font-size:11.5px;min-height:70px;padding:7px 0;border-radius:12px}.sc-j b{font-size:18px}
.sc-prog{padding:4px 12px}
}
`

interface Props {
  prenom?: string
  /** Minutes depuis la dernière lecture de mahakim */
  minutes: number | null
  aAgir: EcheanceItem[]
  audiences: Audience[]
  notifs: number
  /** Actions encore ouvertes / faites aujourd'hui */
  restant: number
  faits: number
  pret: boolean
  /** Compte sans dossier : seulement le salut, les premiers pas prennent la suite */
  vide?: boolean
}

export function Scene({ prenom, minutes, aAgir, audiences, notifs, restant, faits, pret, vide }: Props) {
  const { t, tx, langue } = useLangue()
  const phrase = usePhraseDuJour({ aAgir, notifs })
  const matin = new Date().getHours() < 12
  const jours = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i)
    return { d, i, aud: audiences.filter((a) => joursRestants(a.date) === i), del: aAgir.filter((e) => joursRestants(e.dateLimite) === i) }
  })
  const [choisi, setChoisi] = useState<number | null>(null)
  // Sans choix : le premier jour où il se passe quelque chose
  const ouvert = choisi ?? Math.max(0, jours.findIndex((j) => j.aud.length + j.del.length > 0))
  const jour = jours[ouvert]
  const nomJour = (i: number, d: Date) => (i === 0 ? t('اليوم') : i === 1 ? t('غداً') : jourSemaine(d))
  const total = faits + restant
  const Astre = matin ? Sun : Moon

  return (
    <section className="sc" data-fond="sombre" aria-labelledby="sc-h">
      <span className="sc-fond" aria-hidden><i className="sc-lueur a" /><i className="sc-lueur b" /></span>
      <div className="sc-haut">
        <div className="sc-txt">
          <h1 id="sc-h"><span>{matin ? t('صباح الخير') : t('مساء الخير')}{prenom && <>{t('،')}{' '}<bdi style={{ whiteSpace: 'nowrap' }}>{t('ذ. ')}{prenom}</bdi></>}</span><Astre size={28} strokeWidth={1.8} aria-hidden /></h1>
          <span className="sc-meta">
            <span>{jourSemaine(new Date())} <span className="num">{fmtDate(new Date())}</span></span>
            {minutes !== null && <span className="sc-sync"><i className="sc-point" style={{ '--c': minutes < 360 ? '#9FE0C6' : '#F2A93B' } as React.CSSProperties} aria-hidden />
              <span>{minutes < 60 ? tx('مزامنة محاكم قبل {n} دقيقة', { n: <span className="num">{minutes}</span> }) : tx('مزامنة محاكم قبل {n} ساعة', { n: <span className="num">{Math.round(minutes / 60)}</span> })}</span></span>}
          </span>
          {pret && !vide && (
            <div className={`sc-phrase${phrase.calme ? '' : ' attention'}`} role="status">
              <i aria-hidden>{phrase.calme ? <ShieldCheck size={22} /> : <AlertTriangle size={21} />}</i>
              <span>{phrase.titre}{phrase.note && <small>{phrase.note}</small>}</span>
            </div>
          )}
        </div>
        {pret && !vide && (
          <span className="sc-anneau">
            <Anneau part={total ? faits / total : 1} couleur="#9FE0C6" fond="rgba(255,255,255,.16)" taille={124}>
              {restant ? <><b className="num"><Compteur v={restant} /></b><small>{langue === 'fr' ? (restant > 1 ? 'choses à faire' : 'chose à faire') : t('للإنجاز')}</small></>
                : <><Check size={36} strokeWidth={2.6} color="#9FE0C6" aria-hidden /><small>{t('لا شيء ينتظر')}</small></>}
            </Anneau>
          </span>
        )}
      </div>

      {pret && !vide && <>
        <div className="sc-jours" role="group" aria-label={t('الأيام السبعة القادمة')}>
          {jours.map(({ d, i, aud, del }) => (
            <button key={i} type="button" className={`sc-j${estChome(d) ? ' repos' : ''}`} style={{ '--i': i } as React.CSSProperties} aria-pressed={ouvert === i} onClick={() => setChoisi(i)}
              aria-label={`${nomJour(i, d)} ${fmtJM(d)} : ${t('جلسات: {a}، آجال: {b}', { a: aud.length, b: del.length })}`}>
              <span className="long">{nomJour(i, d)}</span><span className="court">{langue === 'fr' ? (i === 0 ? 'Auj.' : d.toLocaleDateString('fr-FR', { weekday: 'short' })) : nomJour(i, d)}</span><b className="num">{d.getDate()}</b>
              <span className="sc-pts" aria-hidden>
                {del.slice(0, 3).map((e) => <i key={e.id} style={{ background: i <= 2 ? '#E8604F' : '#F2A93B' }} />)}
                {aud.slice(0, 3).map((a) => <i key={a.id} style={{ background: '#6FA8D6' }} />)}
              </span>
            </button>
          ))}
        </div>
        <div className="sc-prog" aria-live="polite">
          {jour.aud.length + jour.del.length === 0
            ? <p key={ouvert}><Check size={18} color="#0E5A4E" aria-hidden />{jourFerie(jour.d) ? `${jourFerie(jour.d)![langue]} · ` : ''}{t('لا جلسة ولا أجل في هذا اليوم.')}</p>
            : (
              <ul key={ouvert}>
                {jour.del.map((e, n) => (
                  <li key={e.id} style={{ '--i': n } as React.CSSProperties}><Link href={e.dossier.id ? `/dossiers/${e.dossier.id}` : '/echeances'}>
                    <i style={ouvert <= 2 ? { background: '#FBE3DF', color: '#9B2C20' } : { background: '#FDF1DC', color: '#7A4E06' }} aria-hidden><Clock size={18} /></i>
                    <span><strong>{t('آخر أجل')} · {titreCourt(e)}</strong><small><bdi className="num">{e.dossier.numeroDossier}</bdi>{e.dossier.titreAffaire && <> · <bdi lang="ar">{partiesLisibles(e.dossier.titreAffaire)}</bdi></>}</small></span>
                    <ChevronLeft size={16} className="chev" aria-hidden />
                  </Link></li>
                ))}
                {jour.aud.map((a, n) => (
                  <li key={a.id} style={{ '--i': jour.del.length + n } as React.CSSProperties}><Link href={`/dossiers/${a.dossierId}`}>
                    <i style={{ background: '#EAF0F5', color: '#22476A' }} aria-hidden><Scale size={18} /></i>
                    <span><strong>{t('جلسة')}{heure(a.date) && <> · <span className="num">{heure(a.date)}</span></>}</strong><small><bdi className="num">{a.numeroDossier}</bdi>{a.titreAffaire && <> · <bdi lang="ar">{partiesLisibles(a.titreAffaire)}</bdi></>}</small></span>
                    <ChevronLeft size={16} className="chev" aria-hidden />
                  </Link></li>
                ))}
              </ul>
            )}
        </div>
      </>}
    </section>
  )
}
