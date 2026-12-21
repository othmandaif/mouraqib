// Page Tarifs (arabe et français), structure inspirée d'avocatpro.ma : offres → comparatif détaillé → installation chez le
// cabinet (sur devis) → essai et paiement → FAQ. Textes de la page : components/pages/contenu.ts (PAGES.tarifs).
import { AlertTriangle, Check, Minus, MessageCircle, Phone, Plus, ShieldCheck } from 'lucide-react'
import { AR, FR, type Langue } from '@/components/landing/contenu'
import { TEL, lienWa } from '@/components/landing/commun'
import { PAGES } from '@/components/pages/contenu'
import { jsonLdPage } from '@/components/pages/seo'
import { cheminPage } from '@/lib/pagesPubliques'
import { Site, accueil } from './Site'
import { Offres } from './Offres'

type Cellule = boolean | string
const COMPARATIF: Record<Langue, { titre: string; lead: string; groupes: { nom: string; lignes: [string, Cellule, Cellule, Cellule][] }[] }> = {
  ar: {
    titre: 'قارنوا العروض بالتفصيل', lead: 'ما يشمله كل عرض. كل المزايا متوفرة في كل العروض؛ يتغير فقط عدد المستعملين والمرافقة ومكان الاستضافة.',
    groupes: [
      { nom: 'السعة والاستضافة', lignes: [
        ['المستعملون', '1', 'حتى 5', 'بلا حد'], ['الملفات', 'غير محدودة', 'غير محدودة', 'غير محدودة'],
        ['الاستضافة', 'السحابة', 'السحابة', 'خوادم مكتبكم'],
      ] },
      { nom: 'الملفات والآجال', lignes: [
        ['متابعة تلقائية على محاكم', true, true, true], ['الآجال «عليكم» و«على الخصم» وأجندة الجلسات', true, true, true], ['تنبيهات واتساب', true, true, true],
      ] },
      { nom: 'المكتب', lignes: [
        ['بطاقات الموكلين والملفات المرتبطة', true, true, true], ['الفواتير والأداءات والتسبيقات', true, true, true],
        ['المساعد القانوني بالذكاء الاصطناعي', true, true, true], ['تحرير المقالات بصيغة Word', true, true, true], ['أدوار وصلاحيات لكل عضو', false, true, true],
      ] },
      { nom: 'المرافقة', lignes: [
        ['دعم على واتساب', true, true, 'ذو أولوية'], ['مستشار يضيف ملفاتكم الأولى معكم', false, true, true],
        ['نقل بياناتكم القديمة (Excel وغيره)', false, false, true], ['تكوين الفريق في المكتب', false, false, true],
      ] },
    ],
  },
  fr: {
    titre: 'Comparez les offres en détail', lead: 'Ce que comprend chaque offre. Toutes les fonctions sont incluses partout ; seuls changent le nombre d’utilisateurs, l’accompagnement et l’hébergement.',
    groupes: [
      { nom: 'Capacité et hébergement', lignes: [
        ['Utilisateurs', '1', 'Jusqu’à 5', 'Illimités'], ['Dossiers', 'Illimités', 'Illimités', 'Illimités'],
        ['Hébergement', 'Cloud', 'Cloud', 'Serveurs du cabinet'],
      ] },
      { nom: 'Dossiers et délais', lignes: [
        ['Suivi automatique sur mahakim', true, true, true], ['Délais « à vous » / « à l’adversaire » et agenda', true, true, true], ['Alertes WhatsApp', true, true, true],
      ] },
      { nom: 'Cabinet', lignes: [
        ['Fiches clients et dossiers liés', true, true, true], ['Factures, règlements et provisions', true, true, true],
        ['Assistant juridique IA', true, true, true], ['Rédaction d’actes en Word', true, true, true], ['Rôles et droits par membre', false, true, true],
      ] },
      { nom: 'Accompagnement', lignes: [
        ['Support WhatsApp', true, true, 'Prioritaire'], ['Un conseiller ajoute vos premiers dossiers', false, true, true],
        ['Reprise de vos anciennes données (Excel…)', false, false, true], ['Formation de l’équipe sur place', false, false, true],
      ] },
    ],
  },
}

const LOCAL = {
  ar: {
    pastille: 'تثبيت لدى مكتبكم', titre: 'ملفاتي على خوادم مكتبكم', texte: 'للمكاتب التي تريد أن تبقى بياناتها داخل المكتب: نثبّت ملفاتي على خادمكم، وننقل بياناتكم القديمة، ونكوّن فريقكم في عين المكان.',
    points: ['تثبيت على خادم داخل المكتب', 'مستعملون بلا حد', 'نقل بياناتكم من Excel وغيره', 'تكوين الفريق في المكتب', 'دعم ذو أولوية'], cta: 'اطلبوا عرض سعر',
  },
  fr: {
    pastille: 'Installation au cabinet', titre: 'MalafiPro sur les serveurs de votre cabinet', texte: 'Pour les cabinets qui veulent garder leurs données chez eux : nous installons MalafiPro sur votre serveur, reprenons vos anciennes données et formons votre équipe sur place.',
    points: ['Installation sur un serveur au cabinet', 'Utilisateurs illimités', 'Reprise de vos données Excel et autres', 'Formation de l’équipe sur place', 'Support prioritaire'], cta: 'Demander un devis',
  },
}

function Case({ v }: { v: Cellule }) {
  if (v === true) return <Check size={18} strokeWidth={3} className="st-oui" aria-label="✓" />
  if (v === false) return <Minus size={18} className="st-non" aria-label="—" />
  return <span>{v}</span>
}

export function PageTarifs({ lang, restants }: { lang: Langue; restants: number | null }) {
  const p = PAGES.tarifs[lang]
  const t = lang === 'ar' ? AR : FR
  const c = COMPARATIF[lang]
  const l = LOCAL[lang]
  const ar = lang === 'ar'
  const essai = p.blocs.find((b) => b.puces && /paiement|الأداء|التجربة|Essai/i.test(b.h2))
  return (
    <Site lang={lang} autre={cheminPage('tarifs', ar ? 'fr' : 'ar')} rubrique="tarifs" json={jsonLdPage('tarifs', lang)}>
      <div className="st-page-tete" style={{ textAlign: 'center' }}>
        <div className="st-wrap" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <ol className="st-fil" aria-label={ar ? 'مسار التصفح' : 'Fil d’Ariane'} style={{ margin: 0 }}>
            <li><a href={accueil(lang)}>{ar ? 'ملفاتي' : 'MalafiPro'}</a></li><li aria-hidden>{ar ? '‹' : '›'}</li><li aria-current="page">{p.nav}</li>
          </ol>
          <span className="st-pastille">{p.pastille}</span>
          <h1 className="st-page-h1">{p.h1}</h1>
          <p className="st-lead">{p.lead}</p>
        </div>
      </div>

      <section className="st-sec" aria-label={t.tarifs.titre} style={{ paddingTop: 56 }}>
        <div className="st-wrap"><Offres lang={lang} restants={restants} /></div>
      </section>

      <section className="st-sec blanc" aria-labelledby="t-cmp">
        <div className="st-wrap">
          <div className="st-titre"><h2 id="t-cmp" className="st-h2">{c.titre}</h2><p className="st-lead">{c.lead}</p></div>
          <div className="st-table-zone">
            <table className="st-table">
              <thead>
                <tr><th scope="col">{ar ? 'المزايا' : 'Fonctionnalités'}</th>{t.tarifs.offres.map((o) => <th key={o.id} scope="col">{o.nom}</th>)}</tr>
              </thead>
              <tbody>
                {c.groupes.map((g) => [
                  <tr key={g.nom} className="groupe"><th colSpan={4} scope="colgroup">{g.nom}</th></tr>,
                  ...g.lignes.map(([nom, a, b, d]) => (
                    <tr key={nom}><th scope="row">{nom}</th><td><Case v={a} /></td><td><Case v={b} /></td><td><Case v={d} /></td></tr>
                  )),
                ])}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="st-sec" aria-labelledby="t-local">
        <div className="st-wrap">
          <div className="st-sombre">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <span className="st-pastille" style={{ alignSelf: 'flex-start', background: 'rgba(255,255,255,.1)', color: '#E3F0EC' }}>{l.pastille}</span>
              <h2 id="t-local">{l.titre}</h2>
              <p>{l.texte}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <a href={lienWa(t.wa.devis)} target="_blank" rel="noopener noreferrer" className="st-btn blanc"><MessageCircle size={18} aria-hidden />{l.cta}</a>
                <a href={`tel:${TEL.replace(/\s/g, '')}`} className="st-btn" style={{ color: '#FFFFFF', border: '1px solid rgba(255,255,255,.35)' }}><Phone size={18} aria-hidden /><span className="num">{TEL}</span></a>
              </div>
            </div>
            <ul className="st-coches">{l.points.map((x) => <li key={x}><Check size={18} strokeWidth={3} aria-hidden />{x}</li>)}</ul>
          </div>
        </div>
      </section>

      {essai?.puces && (
        <section className="st-sec blanc" aria-labelledby="t-essai" style={{ paddingTop: 56, paddingBottom: 56 }}>
          <div className="st-wrap" style={{ maxWidth: 860 }}>
            <h2 id="t-essai" className="st-h2" style={{ fontSize: 28, marginBottom: 18 }}>{essai.h2}</h2>
            <ul className="st-coches">{essai.puces.map((x) => <li key={x} style={{ fontSize: 16 }}><ShieldCheck size={18} aria-hidden />{x}</li>)}</ul>
          </div>
        </section>
      )}

      <section className="st-sec" aria-labelledby="t-faq">
        <div className="st-wrap">
          <div className="st-titre"><h2 id="t-faq" className="st-h2">{ar ? 'أسئلة شائعة' : 'Questions fréquentes'}</h2></div>
          <div className="st-faq">
            {p.faq.map(({ q, r }) => (
              <details key={q}><summary><h3>{q}</h3><Plus size={20} aria-hidden /></summary><p>{r}</p></details>
            ))}
          </div>
          <div className="st-faq" style={{ marginTop: 20 }}>
            <p className="st-avert"><AlertTriangle size={18} aria-hidden /><span>{p.limites.puces.join(' · ')}</span></p>
          </div>
        </div>
      </section>
    </Site>
  )
}
