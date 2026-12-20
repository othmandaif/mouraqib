// Page de confiance (À propos, mentions légales, confidentialité, CGU), en arabe ou en français.
// Composant serveur, sans JavaScript client. Contenu : ./legal.ts.
import Link from 'next/link'
import { Globe, UserRound } from 'lucide-react'
import { AR, FR, type Langue } from '@/components/landing/contenu'
import { Logo, WA, EMAIL, TEL, lienWa } from '@/components/landing/commun'
import { CSS } from '@/components/landing/styles'
import { PAGES_CONFIANCE } from '@/lib/pagesPubliques'
import { PAGES_LEGALES, EDITEUR, MAJ_LEGAL, type PageLegaleId } from './legal'
import { CSS_PAGE } from './styles'

const POLICE = {
  ar: "var(--font-plex-ar), var(--font-plex), sans-serif",
  fr: "var(--font-plex), var(--font-plex-ar), sans-serif",
}

function lignesEditeur(ar: boolean): string[] {
  const l: [string, string, string][] = [
    ['الاسم التجاري', 'Raison sociale', [EDITEUR.raisonSociale, EDITEUR.forme].filter(Boolean).join(', ')],
    ['المقر', 'Siège', EDITEUR.siege],
    ['السجل التجاري', 'RC', EDITEUR.rc],
    ['التعريف الموحد للمقاولة', 'ICE', EDITEUR.ice],
    ['التعريف الضريبي', 'IF', EDITEUR.if],
    ['مدير النشر', 'Directeur de la publication', EDITEUR.directeur],
  ]
  const res = l.filter(([, , v]) => v).map(([a, f, v]) => `${ar ? a : f} : ${v}`)
  return res.length ? res : [ar ? 'MalafiPro — ملفاتي، برنامج يُنشر من المغرب.' : 'MalafiPro — ملفاتي, logiciel édité au Maroc.']
}

export function PageLegale({ id, lang }: { id: PageLegaleId; lang: Langue }) {
  const p = PAGES_LEGALES[id][lang]
  const ar = lang === 'ar'
  const t = ar ? AR : FR
  const autre = ar ? 'fr' : 'ar'
  const conf = PAGES_CONFIANCE.find((x) => x.ar === `/${id}`)!
  const accueil = ar ? '/' : '/fr'
  const remplacer = (para: string): string[] => {
    if (para === '__EDITEUR__') return lignesEditeur(ar)
    if (para === '__CONTACT__') return [`${ar ? 'البريد' : 'E-mail'} : ${EMAIL}`, `${ar ? 'الهاتف وواتساب' : 'Téléphone et WhatsApp'} : ${TEL}`]
    if (para === '__CNDP__') return EDITEUR.cndp ? [ar ? `رقم التصريح أو الإذن لدى اللجنة الوطنية: ${EDITEUR.cndp}` : `Déclaration ou autorisation CNDP n° ${EDITEUR.cndp}`] : []
    return [para]
  }

  return (
    <div className="lp" lang={lang} dir={ar ? 'rtl' : 'ltr'} style={{ background: '#F5F3EE', color: '#15201E', fontFamily: POLICE[lang], minHeight: '100vh' }}>
      <style>{CSS}</style>
      <style>{CSS_PAGE}</style>
      <header className="lp-hero lp-sec pg-hero">
        <div className="lp-wrap" style={{ position: 'relative' }}>
          <nav aria-label={ar ? 'القائمة' : 'Menu'} className="lp-barre">
            <Link href={accueil} aria-label="MalafiPro"><Logo sombre /></Link>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Link href={ar ? conf.fr : conf.ar} hrefLang={autre} lang={autre} className="lp-langue" aria-label={t.autreLangue.label}>
                <Globe size={17} aria-hidden /><span className="lp-langue-long">{t.autreLangue.label}</span><span className="lp-langue-court">{t.autreLangue.court}</span>
              </Link>
              <Link href={ar ? '/login' : '/fr/login'} rel="nofollow" className="lp-connexion"><UserRound size={18} aria-hidden /><span>{t.nav.connexion}</span></Link>
            </div>
          </nav>
          <div className="pg-corps">
            <h1 className="lp-h1" style={{ fontSize: 'clamp(30px, 4.2vw, 44px)' }}>{p.titre}</h1>
            <p className="lp-sous" style={{ margin: 0 }}>{p.intro}</p>
          </div>
        </div>
      </header>

      <main>
        <article className="lp-wrap pg-article" style={{ display: 'flex', flexDirection: 'column', gap: 28, padding: '40px 0 56px' }}>
          {p.sections.map((s) => {
            const paras = s.paras.flatMap(remplacer)
            return (
              <section key={s.titre} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h2 className="lp-h2" style={{ fontSize: 24 }}>{s.titre}</h2>
                {paras.map((x, i) => <p key={i} style={{ margin: 0, fontSize: 17, lineHeight: 1.9 }}>{x.split(/(\S+@\S+\.\w+|\+\d{9,})/).map((m, j) => /@|^\+\d/.test(m) ? <span key={j} dir="ltr" className="num">{m}</span> : m)}</p>)}
              </section>
            )
          })}
          <p style={{ margin: 0, fontSize: 14, color: '#5E6B67' }}>{ar ? 'آخر تحديث' : 'Dernière mise à jour'} : <span className="num">{MAJ_LEGAL.split('-').reverse().join('/')}</span></p>
        </article>
      </main>

      <footer className="lp-pied">
        <div className="lp-wrap" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16 }}>
          <nav aria-label={ar ? 'روابط' : 'Liens'} style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 20px' }}>
            <Link href={accueil}>{ar ? 'الرئيسية' : 'Accueil'}</Link>
            {PAGES_CONFIANCE.map((x) => <Link key={x.ar} href={ar ? x.ar : x.fr} aria-current={x.ar === conf.ar ? 'page' : undefined}>{ar ? x.titreAr : x.titreFr}</Link>)}
          </nav>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <a href={`mailto:${EMAIL}`}><span dir="ltr">{EMAIL}</span></a>
            <a href={lienWa(t.wa.demo)} target="_blank" rel="noopener noreferrer">{WA}<span className="num" dir="ltr">{TEL}</span></a>
          </div>
        </div>
      </footer>
    </div>
  )
}
