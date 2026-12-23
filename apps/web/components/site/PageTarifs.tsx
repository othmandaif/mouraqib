// Page Tarifs (arabe et français), structure inspirée d'avocatpro.ma : offres et sur mesure → comparatif détaillé →
// paiement → FAQ. Textes de la page : components/pages/contenu.ts (PAGES.tarifs).
import { Check, Minus, Plus, ShieldCheck } from 'lucide-react'
import { AR, FR, PRIX, type Langue } from '@/components/landing/contenu'
import { PAGES } from '@/components/pages/contenu'
import { jsonLdPage } from '@/components/pages/seo'
import { cheminPage } from '@/lib/pagesPubliques'
import { Site, accueil } from './Site'
import { Offres } from './Offres'

type Cellule = boolean | string
const P = PRIX
// Colonnes : gratuit, essentiel, cabinet, premium
const COMPARATIF: Record<Langue, { titre: string; lead: string; groupes: { nom: string; lignes: [string, Cellule, Cellule, Cellule, Cellule][] }[] }> = {
  ar: {
    titre: 'قارنوا العروض بالتفصيل', lead: 'متابعة محاكم وحساب الآجال والتنبيهات متوفرة في كل العروض، بما فيها المجاني.',
    groupes: [
      { nom: 'السعة', lignes: [
        ['الملفات المتابَعة', String(P.gratuit.dossiers), String(P.solo.dossiers), 'بلا حد', 'بلا حد'], ['المستعملون', '1', 'محامٍ وكاتب(ة)', String(P.cabinet.utilisateurs), String(P.premium.utilisateurs)],
        ['تخزين الوثائق', `${P.gratuit.stockageMo} ميغا`, `${P.solo.stockageGo} جيغا`, `${P.cabinet.stockageGo} جيغا`, `${P.premium.stockageGo} جيغا`],
      ] },
      { nom: 'الملفات والآجال', lignes: [
        ['متابعة تلقائية على محاكم', true, true, true, true], ['الآجال «عليكم» و«على الخصم» وأجندة الجلسات', true, true, true, true], ['تنبيهات واتساب', true, true, true, true],
        ['البحث داخل الوثائق', true, true, true, true], ['قراءة متقدمة للوثائق الممسوحة (عربية وفرنسية)', false, true, true, true],
      ] },
      { nom: 'المساعد القانوني بالذكاء الاصطناعي', lignes: [
        ['الطلبات في الشهر', false, String(P.solo.ia), String(P.cabinet.ia), 'بلا حد'], ['تحرير المقالات بصيغة Word وتحليل الملف', false, true, true, true],
        ['النموذج الأذكى، يفكّر قبل الجواب', false, false, false, true],
      ] },
      { nom: 'المكتب', lignes: [
        ['بطاقات الموكلين والملفات المرتبطة', true, true, true, true], ['موكلون يمكن إصدار فواتير لهم', String(P.gratuit.clientsFactures), 'بلا حد', 'بلا حد', 'بلا حد'],
        ['بطاقة في دليل المحامين', true, true, true, true], ['صلاحيات لكل عضو', false, true, true, true],
      ] },
      { nom: 'المرافقة', lignes: [
        ['دعم على واتساب', true, true, true, 'ذو أولوية'], ['مستشار يضيف ملفاتكم الأولى معكم', false, false, true, true],
      ] },
    ],
  },
  fr: {
    titre: 'Comparez les offres en détail', lead: 'Le suivi mahakim, le calcul des délais et les alertes sont compris partout, même dans l’offre gratuite.',
    groupes: [
      { nom: 'Capacité', lignes: [
        ['Dossiers suivis', String(P.gratuit.dossiers), String(P.solo.dossiers), 'Illimités', 'Illimités'], ['Utilisateurs', '1', '1 avocat et 1 secrétaire', String(P.cabinet.utilisateurs), String(P.premium.utilisateurs)],
        ['Stockage des pièces', `${P.gratuit.stockageMo} Mo`, `${P.solo.stockageGo} Go`, `${P.cabinet.stockageGo} Go`, `${P.premium.stockageGo} Go`],
      ] },
      { nom: 'Dossiers et délais', lignes: [
        ['Suivi automatique sur mahakim', true, true, true, true], ['Délais « à vous » / « à l’adversaire » et agenda', true, true, true, true], ['Alertes WhatsApp', true, true, true, true],
        ['Recherche dans les pièces', true, true, true, true], ['Lecture avancée des scans (arabe et français)', false, true, true, true],
      ] },
      { nom: 'Assistant juridique IA', lignes: [
        ['Demandes par mois', false, String(P.solo.ia), P.cabinet.ia.toLocaleString('fr-FR'), 'Illimitées'], ['Rédaction d’actes en Word et analyse du dossier', false, true, true, true],
        ['Modèle le plus intelligent, qui raisonne avant de répondre', false, false, false, true],
      ] },
      { nom: 'Cabinet', lignes: [
        ['Fiches clients et dossiers liés', true, true, true, true], ['Clients que vous pouvez facturer', String(P.gratuit.clientsFactures), 'Illimités', 'Illimités', 'Illimités'],
        ['Fiche dans l’annuaire des avocats', true, true, true, true], ['Droits par membre', false, true, true, true],
      ] },
      { nom: 'Accompagnement', lignes: [
        ['Support WhatsApp', true, true, true, 'Prioritaire'], ['Un conseiller ajoute vos premiers dossiers', false, false, true, true],
      ] },
    ],
  },
}

function Case({ v, ar }: { v: Cellule; ar: boolean }) {
  if (v === true) return <Check size={18} strokeWidth={3} className="st-oui" role="img" aria-label={ar ? 'مشمول' : 'Inclus'} />
  if (v === false) return <Minus size={18} className="st-non" role="img" aria-label={ar ? 'غير مشمول' : 'Non inclus'} />
  return <span className={/^[\d\s\u202f]+$/.test(v) ? 'num' : undefined}>{v}</span>
}

export function PageTarifs({ lang }: { lang: Langue }) {
  const p = PAGES.tarifs[lang]
  const t = lang === 'ar' ? AR : FR
  const c = COMPARATIF[lang]
  const ar = lang === 'ar'
  const essai = p.blocs.find((b) => b.puces && /paiement|الأداء/i.test(b.h2))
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
        <div className="st-wrap"><Offres lang={lang} /></div>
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
                  <tr key={g.nom} className="groupe"><th colSpan={5} scope="colgroup">{g.nom}</th></tr>,
                  ...g.lignes.map(([nom, ...cases]) => (
                    <tr key={nom}><th scope="row">{nom}</th>{cases.map((v, i) => <td key={i}><Case v={v} ar={ar} /></td>)}</tr>
                  )),
                ])}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {essai?.puces && (
        <section className="st-sec" aria-labelledby="t-essai" style={{ paddingTop: 56, paddingBottom: 56 }}>
          <div className="st-wrap" style={{ maxWidth: 860 }}>
            <h2 id="t-essai" className="st-h2" style={{ fontSize: 28, marginBottom: 18 }}>{essai.h2}</h2>
            <ul className="st-coches">{essai.puces.map((x) => <li key={x} style={{ fontSize: 16 }}><ShieldCheck size={18} aria-hidden />{x}</li>)}</ul>
          </div>
        </section>
      )}

      <section className="st-sec blanc" aria-labelledby="t-faq">
        <div className="st-wrap">
          <div className="st-titre"><h2 id="t-faq" className="st-h2">{ar ? 'أسئلة شائعة' : 'Questions fréquentes'}</h2></div>
          <div className="st-faq">
            {p.faq.map(({ q, r }) => (
              <details key={q}><summary><h3>{q}</h3><Plus size={20} aria-hidden /></summary><p>{r}</p></details>
            ))}
          </div>
        </div>
      </section>
    </Site>
  )
}
