'use client'

import { ChampDate } from '@/components/ui/ChampDate'
import { confirmer } from '@/components/ui/confirmer'
import { useEffect, useMemo, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  Plus, Copy, MessageCircle, X, Search, AlertTriangle, CheckCircle2, Inbox, Users, Wallet, Activity, ShieldCheck, KeyRound, UserRound, Phone, Power,
  ChevronLeft, ChevronRight, BarChart3, Receipt, Banknote, Trash2, Eye, Unlock, FolderOpen, Contact, ExternalLink, EyeOff,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { lienWhatsapp, type EtatAbonnement } from '@/lib/abonnement'
import { useToast, useActionAnnulable } from '@/components/Toast'
import { fmtDate } from '@/components/legal/DeadlineCard'
import { IconeRonde, EtatVide } from '@/components/ui/Visuels'
import { Indicateur, useEnvoi as useActionLigne, Attente } from '@/components/ui/Chargement'
import { langueCourante, t as tr } from '@/lib/langue'
import { partiesLisibles } from '@/lib/mahakimFr'
import { SPECIALITES, JOURS, MOMENTS } from '@/lib/inscription'
import { PLANS, nomOffre, type Plan } from '@/lib/prix'
import { cheminFiche, villeParCode } from '@/lib/annuaire'

type Compte = {
  id: string; email: string; nom: string; prenom: string; telephone: string | null; barreau: string | null; role: string
  whatsappVerifie: boolean; whatsappActif: boolean; createdAt: string; dossiers: number; dossiersCabinet: number | null; derniereConnexion: string | null; cabinet: { nom: string } | null
  parrain?: { prenom: string; nom: string } | null
  statut: 'EN_ATTENTE' | 'ACTIF' | 'DESACTIVE'; motifDesactivation: string | null; doitChangerMdp?: boolean
  demande: { ville?: string; structure?: string; nbDossiers?: string; message?: string; cabinet?: string; specialites?: string[]; jours?: string[]; moment?: string; offre?: Plan; annuaire?: { ville?: string } } | null
  abonnement: null | { id: string; plan: Plan; estFondateur: boolean; prixMensuel: number | null; note: string | null; maxDossiers: number | null; essaiJusquAu: string | null; payeJusquAu: string | null; etat: EtatAbonnement; fin: string | null; joursRestants: number | null }
}
type Sante = {
  ok: boolean; workers: { nom: string; dernierPassage: string | null; enRetard: boolean }[]
  dossiersNonSynchronises: number; evenementsEnAttente: number; evenementsAVerifier: number; alertesWhatsappEchouees24h: number; whatsappConnecte?: boolean
  mahakim?: { panneDepuis: string | null; echecsConsecutifs: number; enPause: boolean }
  fileSynchro?: { enAttente: number; parMinute: number; heuresPourVider: number }
  delaisUrgentsSansWhatsapp: { userId: string; nom: string; telephone: string | null; delais: number }[]
  sauvegarde?: { date: string; horsServeur: boolean; enRetard: boolean } | null
  erreurs?: { derniere24h: number; recentes: { quand: string; source: 'serveur' | 'navigateur'; message: string; ou: string }[] }
}
// Membres fondateurs (programme fermé) : prix bloqué, mêmes valeurs que apps/api/src/services/abonnements/offres.ts
const PRIX_FONDATEUR: Partial<Record<Plan, number>> = { SOLO: 149, CABINET: 349 }
const prixPlan = (plan: Plan, fondateur = false) => (fondateur ? PRIX_FONDATEUR[plan] : undefined) ?? PLANS.find((p) => p.code === plan)?.prix ?? null
const prixCompte = (a: { plan: Plan; prixMensuel: number | null; estFondateur: boolean }) => a.prixMensuel ?? prixPlan(a.plan, a.estFondateur)
const ETAT: Record<EtatAbonnement, { t: string; bg: string; fg: string }> = {
  GRATUIT: { t: tr('مجاني'), bg: '#F1EFEA', fg: '#4D5B57' },
  ATTENTE_PAIEMENT: { t: tr('في انتظار الدفعة الأولى'), bg: '#FDF1DC', fg: '#7A4E06' },
  ESSAI: { t: tr('فترة مهداة'), bg: '#E3F0EC', fg: '#0B4A40' },
  PAYE: { t: tr('مدفوع'), bg: '#E3F0EC', fg: '#0B4A40' },
  A_RENOUVELER: { t: tr('ينتهي قريباً'), bg: '#FDF1DC', fg: '#7A4E06' },
  GRACE: { t: tr('منتهٍ (مهلة)'), bg: '#FBEAE7', fg: '#9B2C20' },
  BLOQUE: { t: tr('موقوف'), bg: '#FBEAE7', fg: '#9B2C20' },
  EXPIRE: { t: tr('منتهٍ'), bg: '#FBEAE7', fg: '#9B2C20' },
}
const WORKER_AR: Record<string, string> = { scraper: tr('مزامنة محاكم'), nlp: tr('تصنيف الإجراءات'), alerts: tr('إرسال التنبيهات'), deadlines: tr('حساب الآجال') }

const CSS = `
/* Textes saisis par les avocats (nom, ville, message…) : un mot très long ne doit jamais élargir la page */
.ad-racine{min-width:0;overflow-wrap:anywhere}
.ad-card{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;padding:20px 22px;display:flex;flex-direction:column;gap:14px}
.ad-in{font-family:inherit;font-size:15px;color:#15201E;background:#FFFFFF;border:1px solid #8C877C;border-radius:10px;min-height:46px;padding:0 12px;box-sizing:border-box;width:100%;min-width:0}
.ad-l{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600}
.ad-btn{display:inline-flex;align-items:center;gap:6px;font-family:inherit;font-size:14px;font-weight:600;background:#FFFFFF;color:#15201E;border:1px solid #8C877C;border-radius:999px;padding:0 14px;min-height:40px;cursor:pointer;text-decoration:none;white-space:nowrap}
.ad-btn.p{background:var(--mp-action);color:var(--mp-action-texte);border-color:var(--mp-action)}
.ad-tbl{width:100%;border-collapse:collapse;font-size:14px}
.ad-tbl th{font-size:13px;font-weight:600;color:#5E6B67;text-align:start;padding:10px 12px;border-bottom:1px solid #E4E0D6;white-space:nowrap}
.ad-tbl td{padding:8px 10px;border-bottom:1px solid #EEEAE1;vertical-align:middle}
.ad-tbl td.num{white-space:nowrap}
.ad-plus{position:relative}
.ad-plus>summary{list-style:none;min-width:40px;justify-content:center;font-size:18px;line-height:1}
.ad-plus>summary::-webkit-details-marker{display:none}
.ad-plus>div{position:absolute;inset-inline-end:0;top:calc(100% + 4px);z-index:20;display:flex;flex-direction:column;gap:6px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:12px;padding:8px;box-shadow:0 14px 30px -18px rgba(8,59,52,.35);min-width:190px}
.ad-plus>div .ad-btn{justify-content:flex-start;width:100%}
.ad-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.ad-seg{display:inline-flex;background:#EEEAE1;border-radius:999px;padding:4px;gap:4px}
.ad-seg button{font-family:inherit;font-size:14px;font-weight:600;background:transparent;color:#3B4A47;border:0;border-radius:999px;padding:0 14px;min-height:36px;cursor:pointer}
.ad-seg button[aria-pressed="true"]{background:var(--mp-choix-fond);color:var(--mp-choix-texte);border-color:var(--mp-choix-bord);box-shadow:inset 0 0 0 1px var(--mp-choix-bord)}
.ad-demandes{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:14px}
.ad-dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0;font-size:14px}
.ad-dl dt{color:#5E6B67}
.ad-dl dd{margin:0;font-weight:600}
.ad-leg{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#3B4A47}
.ad-leg i{width:10px;height:10px;border-radius:3px}
.ad-btn:disabled{opacity:.5;cursor:not-allowed}
.ad-cartes{display:none;list-style:none;margin:0;padding:0;flex-direction:column;gap:12px}
.ad-carte-c{border:1px solid #E4E0D6;border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:12px}
.ad-tblw{overflow-x:auto}
/* Tableau compact sur ordinateur et tablette ; cartes seulement sur téléphone */
@media (max-width: 760px){.ad-tblw.ad-comptes{display:none}.ad-cartes{display:flex}}
`

type Onglet = 'demandes' | 'comptes' | 'annuaire' | 'compta' | 'sante' | 'admins'
type Compta = {
  annee: number; mois: { mois: number; recettes: number; depenses: number; resultat: number }[]; parCategorie: Record<string, number>
  totaux: { recettes: number; depenses: number; resultat: number }
  paiements: { id: string; montant: number; methode: string; reference: string | null; date: string; avocat: string | null; plan: string }[]
}
type Depense = { id: string; date: string; categorie: string; libelle: string; montant: number; recurrente: boolean; note: string | null }

const MOIS_AR = [tr('يناير'), tr('فبراير'), tr('مارس'), tr('أبريل'), tr('ماي'), tr('يونيو'), tr('يوليوز'), tr('غشت'), tr('شتنبر'), tr('أكتوبر'), tr('نونبر'), tr('دجنبر')]
const CATEGORIES: Record<string, string> = { HEBERGEMENT: tr('الاستضافة (VPS)'), WHATSAPP: tr('واتساب (Meta)'), IA: tr('الذكاء الاصطناعي'), DOMAINE: tr('النطاق والبريد'), MARKETING: tr('التسويق'), LOGICIEL: tr('برامج واشتراكات'), AUTRE: tr('أخرى') }
const STRUCTURE: Record<string, string> = { SEUL: tr('محامٍ بمفرده'), CABINET: tr('مكتب (عدة محامين)') }
const NB_DOSSIERS: Record<string, string> = { MOINS_50: tr('أقل من 50 ملفاً'), '50_200': tr('من 50 إلى 200'), '200_500': tr('من 200 إلى 500'), PLUS_500: tr('أكثر من 500') }
// Champs de l'inscription en deux étapes (components/auth/FormulaireInscription.tsx)
const libelles = (liste: [string, string][], codes?: string[]) => (codes ?? []).map((c) => tr(liste.find(([k]) => k === c)?.[1] ?? c)).join(langueCourante() === 'fr' ? ', ' : '، ')
const creneau = (d: { jours?: string[]; moment?: string }) => [libelles(JOURS, d.jours), d.moment ? libelles(MOMENTS, [d.moment]) : ''].filter(Boolean).join(' · ')
const METHODE: Record<string, string> = { VIREMENT: tr('تحويل'), CHEQUE: tr('شيك'), ESPECES: tr('نقداً') }
// Espace comme séparateur de milliers (« 1.939 » se lisait comme un nombre décimal)
const dh = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F')
const depuis = (d: string) => { const j = Math.floor((Date.now() - new Date(d).getTime()) / 86_400_000); return j <= 0 ? tr('اليوم') : j === 1 ? tr('أمس') : tr('منذ {j} أيام', { j }) }
const URL_CONNEXION = typeof window !== 'undefined' ? `${window.location.origin}/login` : '/login'

export default function AdminPage() {
  const { user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const estAdmin = user?.role === 'ADMIN'
  const pathname = usePathname()
  const [q, setQ] = useState('')
  const [qServeur, setQServeur] = useState('') // recherche envoyée au serveur, 300 ms après la frappe
  useEffect(() => { const t = setTimeout(() => { setQServeur(q.trim()); setPage(1) }, 300); return () => clearTimeout(t) }, [q])
  const [filtre, setFiltre] = useState<'tous' | 'actifs' | 'bloques' | 'desactives'>('tous')
  const [page, setPage] = useState(1)
  // Liste paginée côté serveur ; demandes et chiffres à part (la liste ne contient qu'une page)
  const { data: comptes, refetch: refetchDemandes } = useApi<Compte[]>(estAdmin ? '/admin/comptes?vue=demandes' : null)
  const { data: pageComptes, refetch: refetchListe } = useApi<{ comptes: Compte[]; total: number; page: number; taille: number }>(
    estAdmin ? `/admin/comptes?page=${page}&taille=${TAILLE_PAGE}&filtre=${filtre}&q=${encodeURIComponent(qServeur)}` : null)
  const { data: statsServeur, refetch: refetchStats } = useApi<{ total: number; bloques: number; desactives: number; gratuits: number; essai: number; payes: number; aRelancer: number; mensuel: number }>(estAdmin ? '/admin/comptes/stats' : null)
  const refetch = () => Promise.all([refetchDemandes(), refetchListe(), refetchStats()]).then(() => {})
  const [fiche, setFiche] = useState<Compte | null>(null) // fiche complète d'un avocat
  const [nouveau, setNouveau] = useState(false)
  const [edition, setEdition] = useState<Compte | null>(null)
  const [paiement, setPaiement] = useState<Compte | null>(null)
  const [activation, setActivation] = useState<Compte | null>(null)
  const [deblocage, setDeblocage] = useState<Compte | null>(null)
  const [desactivation, setDesactivation] = useState<Compte | null>(null)
  const [acces, setAcces] = useState<Acces | null>(null) // identifiants provisoires à transmettre
  const [active, setActive] = useState<Compte | null>(null) // message « compte activé » à envoyer

  const { masques, differer } = useActionAnnulable()
  const demandes = useMemo(() => (comptes ?? []).filter((c) => c.statut === 'EN_ATTENTE' && !masques.has(c.id)), [comptes, masques])
  const stats = statsServeur ?? { total: 0, bloques: 0, desactives: 0, gratuits: 0, essai: 0, payes: 0, aRelancer: 0, mensuel: 0 }
  // Une section par adresse (/admin, /admin/comptes, /admin/compta, /admin/sante) : le menu latéral sert d'onglets
  const seg = pathname.split('/')[2]
  const ongletActif: Onglet = seg === 'comptes' || seg === 'annuaire' || seg === 'compta' || seg === 'sante' || seg === 'admins' ? seg : 'demandes'

  useEffect(() => { if (user && !estAdmin) router.replace('/dashboard') }, [user, estAdmin, router])
  if (user && !estAdmin) return null

  const liste = pageComptes?.comptes ?? []
  const nbPages = Math.max(1, Math.ceil((pageComptes?.total ?? 0) / TAILLE_PAGE))
  // Actions de ligne : une à la fois, indicateur sur le bouton cliqué (« <action>:<compte> »)
  const { cle: envoi, occupe, lancer } = useActionLigne()
  const reinitialiserMdp = async (c: Compte) => {
    if (!(await confirmer({ message: tr('إعادة تعيين كلمة مرور ذ. {prenom} {nom}؟ ستُغلق جلساته، وسيُطلب منه اختيار كلمة جديدة عند الدخول.', { prenom: c.prenom, nom: c.nom }), action: tr('إعادة التعيين') }))) return
    await lancer(`mdp:${c.id}`, async () => { try {
      const r = await apiFetch<{ motDePasseProvisoire: string }>(`/admin/comptes/${c.id}/reinitialiser-mdp`, { method: 'POST' })
      setAcces({ titre: tr('كلمة مرور مؤقتة'), prenom: c.prenom, telephone: c.telephone, email: c.email, mdp: r.motDePasseProvisoire })
    } catch (e: any) { toast(erreurAr(e?.message), 'error') } })
  }
  const refuser = (c: Compte) => differer([c.id], tr('رُفض طلب ذ. {prenom} {nom}.', { prenom: c.prenom, nom: c.nom }), () => apiFetch(`/admin/demandes/${c.id}`, { method: 'DELETE' }), refetch)
  const reactiver = (c: Compte) => lancer(`react:${c.id}`, async () => {
    try { await apiFetch(`/admin/comptes/${c.id}/reactiver`, { method: 'POST' }); toast(tr('أُعيد تفعيل الحساب.'), 'success'); await refetch() } catch (e: any) { toast(erreurAr(e?.message), 'error') }
  })

  const actions = (c: Compte) => {
    // Compte bloqué : le déblocage prend la place des boutons courants, qui passent dans le menu « ⋯ »
    const bloque = c.abonnement?.etat === 'BLOQUE'
    const voir = <>
      <button type="button" className="ad-btn" onClick={() => setFiche(c)}><Eye size={15} aria-hidden />{tr('التفاصيل')}</button>
      <button type="button" className="ad-btn" onClick={() => setEdition(c)}>{tr('العرض')}</button>
    </>
    return c.statut === 'DESACTIVE'
    ? <button type="button" className="ad-btn p mp-action" onClick={() => reactiver(c)} disabled={occupe} aria-busy={envoi === `react:${c.id}`}><Attente actif={envoi === `react:${c.id}`} texte={tr('جارٍ التفعيل…')}><Power size={15} aria-hidden />{tr('إعادة التفعيل')}</Attente></button>
    : <>
      {bloque && <button type="button" className="ad-btn p mp-action" onClick={() => setDeblocage(c)}><Unlock size={15} aria-hidden />{tr('فك التوقيف')}</button>}
      {!bloque && voir}
      {/* Actions moins fréquentes : menu « ⋯ » (la ligne reste sur une hauteur) */}
      <details className="ad-plus">
        <summary className="ad-btn" aria-label={tr('إجراءات أخرى')}>⋯</summary>
        <div onClick={(e) => { (e.currentTarget.parentElement as HTMLDetailsElement).open = false }}>
      {bloque && voir}
      <button type="button" className="ad-btn" onClick={() => setPaiement(c)} disabled={!c.abonnement || c.abonnement.plan === 'GRATUIT'} title={c.abonnement?.plan === 'GRATUIT' ? tr('اختاروا أولاً عرضاً مدفوعاً') : undefined}>{tr('دفعة')}</button>
      <button type="button" className="ad-btn" onClick={() => reinitialiserMdp(c)} disabled={occupe} aria-busy={envoi === `mdp:${c.id}`}><Attente actif={envoi === `mdp:${c.id}`} texte={tr('جارٍ الإنشاء…')} sombre><KeyRound size={15} aria-hidden />{tr('كلمة مرور مؤقتة')}</Attente></button>
      <button type="button" className="ad-btn" style={{ color: '#9B2C20' }} onClick={() => setDesactivation(c)}><Power size={15} aria-hidden />{tr('تعطيل')}</button>
      <button type="button" className="ad-btn" style={{ color: '#9B2C20' }} onClick={() => setFiche(c)}><Trash2 size={15} aria-hidden />{tr('حذف نهائي')}</button>
        </div>
      </details>
    </>
  }

  const TITRES: Record<Onglet, { t: string; sous: string; Icon: typeof Inbox }> = {
    demandes: { t: tr('طلبات التسجيل'), sous: tr('المحامون الذين ملؤوا استمارة التسجيل: اتصلوا بهم ثم فعّلوا الحساب بالعرض المتفق عليه.'), Icon: Inbox },
    comptes: { t: tr('الحسابات والاشتراكات'), sous: tr('العروض، الدفعات، التجديد، وتعطيل الحسابات أو إعادة تفعيلها.'), Icon: Users },
    annuaire: { t: tr('دليل المحامين'), sous: tr('بطاقات المحامين المنشورة على الموقع. تحققوا من التسجيل في جدول الهيئة قبل إظهار أي بطاقة.'), Icon: Contact },
    compta: { t: tr('المحاسبة'), sous: tr('مداخيل الاشتراكات ومصاريف الخدمة، شهراً بشهر.'), Icon: Wallet },
    sante: { t: tr('سلامة النظام'), sous: tr('المزامنة مع محاكم، حساب الآجال وإرسال التنبيهات.'), Icon: Activity },
    admins: { t: tr('المشرفون'), sous: tr('حسابات فريق الإدارة والمبيعات: إضافة مشرف، حذفه، وتغيير كلمة مروركم.'), Icon: ShieldCheck },
  }
  const T = TITRES[ongletActif]

  return (
    <div className="ad-racine" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <h1 style={{ margin: 0, fontSize: 30, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>
          <T.Icon size={28} strokeWidth={1.8} color="#0E5A4E" aria-hidden />{T.t}
          {ongletActif === 'demandes' && demandes.length > 0 && <span className="num" style={{ fontSize: 14, fontWeight: 700, background: '#F2A93B', color: '#15201E', borderRadius: 999, padding: '2px 10px' }}>{demandes.length}</span>}
        </h1>
        <p style={{ margin: 0, fontSize: 16, color: '#3B4A47', lineHeight: 1.7 }}>{T.sous}</p>
      </div>

      {ongletActif === 'demandes' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-label={tr('طلبات التسجيل')}>
          {comptes && demandes.length === 0 && <div className="ad-card"><EtatVide Icon={Inbox} texte={tr('لا طلبات جديدة.')} /></div>}
          <div className="ad-demandes">
            {demandes.map((c) => {
              const d = c.demande ?? {}
              return (
                <article key={c.id} className="ad-card" style={{ gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <IconeRonde Icon={UserRound} taille={44} />
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <strong style={{ fontSize: 17, fontWeight: 600 }}>{tr('ذ.')}{' '}{c.prenom} {c.nom}</strong>
                      <span dir="ltr" style={{ fontSize: 13, color: '#5E6B67', textAlign: 'start', overflowWrap: 'anywhere' }}>{c.email}</span>
                    </div>
                    <span style={{ fontSize: 12, color: '#5E6B67', whiteSpace: 'nowrap' }}>{depuis(c.createdAt)}</span>
                  </div>
                  <dl className="ad-dl">
                    {c.telephone && <><dt>{tr('الهاتف')}</dt><dd><span className="num">{c.telephone}</span></dd></>}
                    {c.barreau && <><dt>{tr('الهيئة')}</dt><dd>{c.barreau}</dd></>}
                    {d.cabinet && <><dt>{tr('المكتب')}</dt><dd>{d.cabinet}</dd></>}
                    {c.parrain && <><dt>{tr('بدعوة من')}</dt><dd>{c.parrain.prenom} {c.parrain.nom}</dd></>}
                    {d.ville && <><dt>{tr('المدينة')}</dt><dd>{d.ville}</dd></>}
                    {!!d.specialites?.length && <><dt>{tr('التخصصات')}</dt><dd>{libelles(SPECIALITES, d.specialites)}</dd></>}
                    {d.offre && <><dt>{tr('العرض المطلوب')}</dt><dd>{tr(nomOffre(d.offre))}</dd></>}
                    {d.annuaire?.ville && <><dt>{tr('دليل المحامين')}</dt><dd>{tr('بطاقة مطلوبة · {ville}', { ville: nomVille(d.annuaire.ville) })}</dd></>}
                    {creneau(d) && <><dt>{tr('موعد الاتصال')}</dt><dd>{creneau(d)}</dd></>}
                    {d.structure && <><dt>{tr('الهيكلة')}</dt><dd>{STRUCTURE[d.structure] ?? d.structure}</dd></>}
                    {d.nbDossiers && <><dt>{tr('الملفات')}</dt><dd>{NB_DOSSIERS[d.nbDossiers] ?? d.nbDossiers}</dd></>}
                  </dl>
                  {d.message && <p style={{ margin: 0, fontSize: 14, background: '#F7F5F0', borderRadius: 10, padding: '10px 12px', lineHeight: 1.7 }}>{d.message}</p>}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 'auto' }}>
                    <button type="button" className="ad-btn p mp-action" onClick={() => setActivation(c)}><CheckCircle2 size={16} aria-hidden />{tr('تفعيل الحساب')}</button>
                    {c.telephone && <a className="ad-btn" href={`tel:${c.telephone}`}><Phone size={16} aria-hidden />{tr('اتصال')}</a>}
                    {c.telephone && <a className="ad-btn" target="_blank" rel="noopener noreferrer" href={lienWhatsapp(c.telephone, tr('مرحباً ذ. {prenom}، شكراً على تسجيلكم في ملفاتي. متى يناسبكم أن نتواصل لتقديم الخدمة وتفعيل حسابكم؟', { prenom: c.prenom }))}><MessageCircle size={16} aria-hidden />{tr('واتساب')}</a>}
                    <button type="button" className="ad-btn" style={{ marginInlineStart: 'auto', color: '#9B2C20' }} onClick={() => refuser(c)}>{tr('رفض')}</button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {ongletActif === 'comptes' && (
        <>
          <div className="ad-g" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
            <Chiffre t={tr('الحسابات')} v={stats.total} />
            <Chiffre t={tr('العرض المجاني')} v={stats.gratuits} />
            <Chiffre t={tr('فترة مهداة')} v={stats.essai} />
            <Chiffre t={tr('مدفوعة')} v={stats.payes} />
            <Chiffre t={tr('للمتابعة (تجديد)')} v={stats.aRelancer} alerte={stats.aRelancer > 0} />
            <Chiffre t={tr('موقوفة')} v={stats.bloques} alerte={stats.bloques > 0} />
            <Chiffre t={tr('معطّلة')} v={stats.desactives} />
          </div>
          <section className="ad-card">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <label style={{ flex: '1 1 260px', display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #8C877C', borderRadius: 999, padding: '0 14px', maxWidth: 420 }}>
                <Search size={18} color="#5E6B67" aria-hidden /><span className="sr-only-ar">{tr('بحث')}</span>
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('اسم، بريد، هاتف، هيئة…')} style={{ flex: 1, border: 0, outline: 0, minHeight: 42, fontFamily: 'inherit', fontSize: 15, background: 'transparent', boxShadow: 'none' }} />
              </label>
              <div className="ad-seg" role="group" aria-label={tr('تصفية')}>
                {([['tous', tr('الكل')], ['actifs', tr('نشطة')], ['bloques', tr('موقوفة')], ['desactives', tr('معطّلة')]] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={filtre === k} onClick={() => { setFiltre(k); setPage(1) }}>{t}</button>)}
              </div>
              <button type="button" className="ad-btn" style={{ marginInlineStart: 'auto' }} onClick={() => setNouveau(true)}><Plus size={16} aria-hidden />{' '}{tr('حساب يدوي')}</button>
            </div>
            <div className="ad-tblw ad-comptes">
              <table className="ad-tbl">
                <thead><tr><th>{tr('المحامي')}</th><th>{tr('الاشتراك')}</th><th>{tr('الملفات')}</th><th>{tr('آخر دخول')}</th><th /></tr></thead>
                <tbody>
                  {liste.map((c) => {
                    const a = c.abonnement
                    const off = c.statut === 'DESACTIVE'
                    return (
                      <tr key={c.id} style={off ? { background: '#FAF8F4' } : undefined}>
                        <td><span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button type="button" onClick={() => setFiche(c)} style={{ all: 'unset', cursor: 'pointer', flex: 1, minWidth: 130 }} aria-label={tr('تفاصيل {prenom} {nom}', { prenom: c.prenom, nom: c.nom })}><Identite c={c} /></button>
                          {c.whatsappActif ? <span title={tr('واتساب مفعّل')}><CheckCircle2 size={16} color="#0E5A4E" aria-label={tr('واتساب مفعّل')} /></span> : <span title={tr('واتساب غير مفعّل')} style={{ color: '#9B2C20', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>WA ✕</span>}
                          <BadgeCompte c={c} />
                        </span></td>
                        <td><span style={{ display: 'inline-flex', flexDirection: 'column', gap: 2, alignItems: 'flex-start' }}><span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><Offre a={a} /><BadgeEtat a={a} /></span>{a?.fin && <span style={{ fontSize: 12, color: '#5E6B67', whiteSpace: 'nowrap' }}>{tr('حتى')}{' '}<span className="num">{fmtDate(a.fin)}</span></span>}</span></td>
                        <td><Dossiers c={c} /></td>
                        <td style={{ color: '#5E6B67' }}>{c.derniereConnexion ? <span className="num">{fmtDate(c.derniereConnexion)}</span> : tr('لم يدخل')}</td>
                        <td><div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>{actions(c)}</div></td>
                      </tr>
                    )
                  })}
                  {pageComptes && liste.length === 0 && <tr><td colSpan={5} style={{ color: '#5E6B67', padding: 20 }}>{tr('لا حسابات.')}</td></tr>}
                </tbody>
              </table>
            </div>
            {/* Écrans étroits (tablette, téléphone) : une carte par avocat au lieu du tableau */}
            <ul className="ad-cartes" aria-label={tr('الحسابات')}>
              {liste.map((c) => {
                const a = c.abonnement
                return (
                  <li key={c.id} className="ad-carte-c" style={c.statut === 'DESACTIVE' ? { background: '#FAF8F4' } : undefined}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{ flex: 1, minWidth: 0 }}><Identite c={c} /></div>
                      <BadgeCompte c={c} />
                    </div>
                    <dl className="ad-dl">
                      <dt>{tr('العرض')}</dt><dd><Offre a={a} /></dd>
                      <dt>{tr('الاشتراك')}</dt><dd style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><BadgeEtat a={a} />{a?.fin && <span style={{ fontWeight: 400, color: '#5E6B67' }}>{tr('حتى')}{' '}<span className="num">{fmtDate(a.fin)}</span></span>}</dd>
                      <dt>{tr('الملفات')}</dt><dd><Dossiers c={c} /></dd>
                      <dt>{tr('واتساب')}</dt><dd>{c.whatsappActif ? tr('مفعّل') : <span style={{ color: '#9B2C20' }}>{tr('غير مفعّل')}</span>}</dd>
                      <dt>{tr('آخر دخول')}</dt><dd style={{ fontWeight: 400 }}>{c.derniereConnexion ? <span className="num">{fmtDate(c.derniereConnexion)}</span> : tr('لم يدخل')}</dd>
                    </dl>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{actions(c)}</div>
                  </li>
                )
              })}
              {pageComptes && liste.length === 0 && <li style={{ color: '#5E6B67', padding: 12 }}>{tr('لا حسابات.')}</li>}
            </ul>
            {pageComptes && pageComptes.total > 0 && (
              <nav aria-label={tr('صفحات الحسابات')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', fontSize: 14, color: '#3B4A47' }}>
                <span>{tr('{de}–{a} من {total}', { de: (page - 1) * TAILLE_PAGE + 1, a: Math.min(page * TAILLE_PAGE, pageComptes.total), total: pageComptes.total })}</span>
                <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button type="button" className="ad-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronRight size={16} aria-hidden />{tr('السابق')}</button>
                  <span className="num">{page} / {nbPages}</span>
                  <button type="button" className="ad-btn" disabled={page >= nbPages} onClick={() => setPage((p) => p + 1)}>{tr('التالي')}<ChevronLeft size={16} aria-hidden /></button>
                </span>
              </nav>
            )}
          </section>
        </>
      )}

      {ongletActif === 'annuaire' && <OngletAnnuaire />}
      {ongletActif === 'compta' && <OngletCompta mensuel={stats.mensuel} />}
      {ongletActif === 'sante' && <OngletSante />}
      {ongletActif === 'admins' && <OngletAdmins />}

      {nouveau && <FormNouveau onFermer={() => setNouveau(false)} onCree={(a) => { setNouveau(false); setAcces(a); refetch() }} />}
      {edition && <FormOffre compte={edition} onFermer={() => setEdition(null)} onOk={() => { setEdition(null); refetch() }} />}
      {paiement && <FormPaiement compte={paiement} onFermer={() => setPaiement(null)} onOk={() => { setPaiement(null); refetch() }} />}
      {activation && <FormActivation compte={activation} onFermer={() => setActivation(null)} onOk={() => { setActive(activation); setActivation(null); refetch() }} />}
      {deblocage && <FormDeblocage compte={deblocage} onFermer={() => setDeblocage(null)} onPaiement={() => { setPaiement(deblocage); setDeblocage(null) }} onOk={() => { setDeblocage(null); refetch() }} />}
      {desactivation && <FormDesactivation compte={desactivation} onFermer={() => setDesactivation(null)} onOk={() => { setDesactivation(null); refetch() }} />}
      {active && (
        <Panneau titre={tr('الحساب مفعّل')} onFermer={() => setActive(null)}>
          <p style={{ margin: 0, fontSize: 15, color: '#3B4A47', lineHeight: 1.7 }}>{tr('أخبروا ذ.')}{' '}{active.prenom} {active.nom}{tr(': يمكنه الدخول الآن بالبريد وكلمة المرور اللذين اختارهما عند التسجيل.')}</p>
          {active.telephone && <a className="ad-btn p mp-action" style={{ alignSelf: 'flex-start', minHeight: 46 }} target="_blank" rel="noopener noreferrer" href={lienWhatsapp(active.telephone, tr('مرحباً ذ. {prenom}، تم تفعيل حسابكم على ملفاتي. يمكنكم الدخول الآن: {URL_CONNEXION}', { prenom: active.prenom, URL_CONNEXION }))}><MessageCircle size={16} aria-hidden />{' '}{tr('إرسال الخبر عبر واتساب')}</a>}
        </Panneau>
      )}
      {acces && <PanneauAcces acces={acces} onFermer={() => setAcces(null)} />}
      {fiche && <FicheCompte compte={fiche} onFermer={() => setFiche(null)} onSupprime={() => { setFiche(null); refetch() }} />}
    </div>
  )
}

const TAILLE_PAGE = 25

type Fiche = Compte & {
  whatsappNumero: string | null; deuxFacteurs: boolean; langue: string; suppressionDemandeeAt: string | null; motDePasseChangeAt: string | null; droitsRetires: string[]
  cabinet: { nom: string; membres: { id: string; prenom: string; nom: string; email: string; role: string; statut: string }[] } | null
  sessions: { createdAt: string; userAgent: string | null }[]
  totaux: { dossiers: number; dossiersActifs: number; documents: number; conversations: number }
  paiements: { id: string; montant: number; methode: string; referenceExterne: string | null; createdAt: string }[]
}

/** Fiche complète d'un avocat : informations, dossiers (à la demande) et suppression définitive confirmée par écrit. */
function FicheCompte({ compte, onFermer, onSupprime }: { compte: Compte; onFermer: () => void; onSupprime: () => void }) {
  const { toast } = useToast()
  const { data: f, refetch } = useApi<Fiche>(`/admin/comptes/${compte.id}`)
  const retirerTel = async () => {
    if (!(await confirmer({ message: tr('حذف رقم هذا الحساب؟ تتوقف رسائل واتساب إليه فوراً.'), action: tr('حذف رقم الهاتف (رقم خاطئ)') }))) return
    try { await apiFetch(`/admin/comptes/${compte.id}/telephone`, { method: 'DELETE' }); toast(tr('حُذف الرقم وتوقفت رسائل واتساب'), 'success'); refetch() }
    catch (e: any) { toast(erreurAr(e?.message), 'error') }
  }
  const [voirDossiers, setVoirDossiers] = useState(false)
  const [pageD, setPageD] = useState(1)
  const { data: d } = useApi<{ dossiers: { id: string; numeroDossier: string; tribunal: string; titreAffaire: string | null; estActif: boolean; createdAt: string; derniereVerif: string | null }[]; total: number; taille: number }>(voirDossiers ? `/admin/comptes/${compte.id}/dossiers?page=${pageD}` : null)
  const [mot, setMot] = useState('')
  const [enCours, setEnCours] = useState(false)
  const motOk = ['supprimer', 'حذف'].includes(mot.trim().toLowerCase())
  const supprimer = async () => {
    if (!motOk) return
    setEnCours(true)
    try { await apiFetch(`/admin/comptes/${compte.id}`, { method: 'DELETE', body: JSON.stringify({ confirmation: mot.trim() }) }); toast(tr('حُذف الحساب وكل بياناته نهائياً.'), 'success'); onSupprime() }
    catch (e: any) { toast(erreurAr(e?.message), 'error') } finally { setEnCours(false) }
  }
  const L = ({ t, v }: { t: string; v: React.ReactNode }) => (v === null || v === undefined || v === '' ? null : <><dt>{tr(t)}</dt><dd>{v}</dd></>)
  const dem = f?.demande ?? {}
  return (
    <Panneau titre={tr('ذ. {prenom} {nom}', { prenom: compte.prenom, nom: compte.nom })} onFermer={onFermer}>
      {!f ? <span style={{ color: '#5E6B67' }}>{tr('جارٍ التحميل…')}</span> : <>
        <dl className="ad-dl">
          <L t="البريد الإلكتروني" v={<span dir="ltr">{f.email}</span>} />
          <L t="الهاتف" v={f.telephone && <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><span className="num" dir="ltr">{f.telephone}</span>{!f.whatsappVerifie && <button type="button" className="ad-btn" onClick={retirerTel}>{tr('حذف رقم الهاتف (رقم خاطئ)')}</button>}</span>} />
          <L t="رقم واتساب" v={f.whatsappNumero && <span className="num" dir="ltr">{f.whatsappNumero}{f.whatsappVerifie ? ' ✓' : ''}</span>} />
          <L t="الهيئة" v={f.barreau} />
          <L t="المدينة" v={dem.ville} />
          <L t="المكتب المصرّح به" v={dem.cabinet} />
          <L t="التخصصات" v={libelles(SPECIALITES, dem.specialites) || null} />
          <L t="العرض المطلوب" v={dem.offre && tr(nomOffre(dem.offre))} />
          <L t="موعد الاتصال" v={creneau(dem) || null} />
          <L t="الهيكلة" v={dem.structure && (STRUCTURE[dem.structure] ?? dem.structure)} />
          <L t="الحساب" v={<BadgeCompte c={f} />} />
          <L t="الدور" v={f.role} />
          <L t="المكتب" v={f.cabinet?.nom} />
          <L t="اللغة" v={f.langue === 'fr' ? 'Français' : 'العربية'} />
          <L t="التحقق بخطوتين" v={f.deuxFacteurs ? tr('مفعّل') : tr('غير مفعّل')} />
          <L t="تاريخ التسجيل" v={<span className="num">{fmtDate(f.createdAt)}</span>} />
          <L t="آخر دخول" v={f.derniereConnexion ? <span className="num">{fmtDate(f.derniereConnexion)}</span> : tr('لم يدخل')} />
          <L t="العرض" v={<><Offre a={f.abonnement} /> <BadgeEtat a={f.abonnement} /></>} />
          <L t="الملفات" v={<span className="num">{f.totaux.dossiersActifs} / {f.totaux.dossiers}</span>} />
          <L t="الوثائق" v={<span className="num">{f.totaux.documents}</span>} />
          <L t="المحادثات" v={<span className="num">{f.totaux.conversations}</span>} />
          <L t="سبب التعطيل" v={f.motifDesactivation} />
          <L t="طلب حذف الحساب" v={f.suppressionDemandeeAt && <span className="num">{fmtDate(f.suppressionDemandeeAt)}</span>} />
        </dl>
        {dem.message && <p style={{ margin: 0, fontSize: 14, background: '#F7F5F0', borderRadius: 10, padding: '10px 12px', lineHeight: 1.7 }}>{dem.message}</p>}
        {f.cabinet && f.cabinet.membres.length > 1 && <div style={{ fontSize: 14 }}><strong>{tr('أعضاء المكتب')}</strong>
          <ul style={{ margin: '6px 0 0', paddingInlineStart: 18, lineHeight: 1.8 }}>{f.cabinet.membres.map((m) => <li key={m.id}>{m.prenom} {m.nom} · <span dir="ltr">{m.email}</span> · {m.role}</li>)}</ul></div>}
        {f.paiements.length > 0 && <div style={{ fontSize: 14 }}><strong>{tr('الدفعات المسجّلة')}</strong>
          <ul style={{ margin: '6px 0 0', paddingInlineStart: 18, lineHeight: 1.8 }}>{f.paiements.map((p) => <li key={p.id}><span className="nb">{fmtDate(p.createdAt)} · {dh(p.montant)} DH</span> · {METHODE[p.methode] ?? p.methode}{p.referenceExterne ? ` · ${p.referenceExterne}` : ''}</li>)}</ul></div>}

        <button type="button" className="ad-btn" style={{ alignSelf: 'flex-start' }} aria-expanded={voirDossiers} onClick={() => setVoirDossiers((v) => !v)}>
          <FolderOpen size={15} aria-hidden />{voirDossiers ? tr('إخفاء الملفات') : tr('عرض الملفات ({n})', { n: f.totaux.dossiers })}
        </button>
        {voirDossiers && (d ? <div className="ad-tblw"><table className="ad-tbl">
          <thead><tr><th>{tr('رقم الملف')}</th><th>{tr('المحكمة')}</th><th>{tr('الموضوع')}</th><th>{tr('آخر مزامنة')}</th></tr></thead>
          <tbody>
            {d.dossiers.map((x) => <tr key={x.id} style={x.estActif ? undefined : { color: '#8C877C' }}>
              <td className="num" dir="ltr">{x.numeroDossier}</td><td>{x.tribunal}</td><td>{x.titreAffaire ? partiesLisibles(x.titreAffaire) : '—'}{!x.estActif && ` · ${tr('مؤرشف')}`}</td>
              <td className="num">{x.derniereVerif ? fmtDate(x.derniereVerif) : '—'}</td></tr>)}
            {d.dossiers.length === 0 && <tr><td colSpan={4} style={{ color: '#5E6B67' }}>{tr('لا ملفات.')}</td></tr>}
          </tbody></table>
          {d.total > d.taille && <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="ad-btn" disabled={pageD <= 1} onClick={() => setPageD((p) => p - 1)}>{tr('السابق')}</button>
            <span className="num" style={{ alignSelf: 'center' }}>{pageD} / {Math.ceil(d.total / d.taille)}</span>
            <button type="button" className="ad-btn" disabled={pageD >= Math.ceil(d.total / d.taille)} onClick={() => setPageD((p) => p + 1)}>{tr('التالي')}</button>
          </div>}
        </div> : <span style={{ color: '#5E6B67' }}>{tr('جارٍ التحميل…')}</span>)}

        <div style={{ borderTop: '1px solid #EEEAE1', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong style={{ color: '#9B2C20' }}>{tr('حذف الحساب نهائياً')}</strong>
          <span style={{ fontSize: 13, color: '#3B4A47', lineHeight: 1.7 }}>{tr('يُحذف الحساب وملفاته وآجاله وتنبيهاته واشتراكه فوراً، ولا يمكن التراجع. للتأكيد، اكتبوا كلمة «supprimer» (أو «حذف»).')}</span>
          <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input className="ad-in" value={mot} onChange={(e) => setMot(e.target.value)} placeholder="supprimer" aria-label={tr('كلمة التأكيد')} dir="ltr" style={{ flex: '1 1 160px' }} />
            <button type="button" className="ad-btn" disabled={!motOk || enCours} aria-busy={enCours} onClick={supprimer} style={motOk ? { background: '#C0392B', color: '#FFFFFF', borderColor: '#C0392B' } : { color: '#9B2C20' }}>
              <Trash2 size={15} aria-hidden /><Attente actif={enCours} texte={tr('جارٍ الحذف…')}>{tr('حذف نهائي')}</Attente>
            </button>
          </span>
        </div>
      </>}
    </Panneau>
  )
}

function OngletSante() {
  const { data: sante, refetch } = useApi<Sante>('/admin/sante')
  if (!sante) return <div className="ad-card mp-skeleton" style={{ minHeight: 160 }} />
  return (
    <section className="ad-card" aria-label={tr('سلامة الآجال')} style={{ borderColor: sante.ok ? '#E4E0D6' : '#F0C9C2' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        {sante.ok ? <CheckCircle2 size={20} color="#0E5A4E" aria-hidden /> : <AlertTriangle size={20} color="#9B2C20" aria-hidden />}
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{sante.ok ? tr('سلسلة الآجال تعمل بشكل طبيعي') : tr('انتباه: نقطة تحتاج تدخلاً')}</h2>
        <button type="button" className="ad-btn" style={{ marginInlineStart: 'auto' }} onClick={refetch}>{tr('تحديث')}</button>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {sante.workers.map((w) => (
          <span key={w.nom} style={{ fontSize: 13, fontWeight: 600, borderRadius: 999, padding: '4px 12px', background: w.enRetard ? '#FBEAE7' : '#E3F0EC', color: w.enRetard ? '#9B2C20' : '#0B4A40' }}>
            {WORKER_AR[w.nom] ?? w.nom} · {w.dernierPassage ? <span className="num">{new Date(w.dernierPassage).toLocaleTimeString('fr-MA', { hour: '2-digit', minute: '2-digit' })}</span> : tr('لم يشتغل بعد')}
          </span>
        ))}
      </div>
      {sante.mahakim?.panneDepuis && (
        <div role="alert" style={{ background: '#FBF1EF', border: '1px solid #F0C9C2', borderRadius: 12, padding: '12px 14px', fontSize: 14, color: '#6E1D14', lineHeight: 1.7 }}>
          <strong>{tr('بوابة محاكم لا تستجيب منذ')}{' '}<span className="num">{new Date(sante.mahakim.panneDepuis).toLocaleTimeString('fr-MA', { hour: '2-digit', minute: '2-digit' })}</span>.</strong>{' '}{tr('المزامنة متوقفة مؤقتاً وتُستأنف تلقائياً عند عودة البوابة. لا تُرسل تنبيهات «تعذّرت المزامنة» للمحامين خلال العطل.')}
        </div>
      )}
      {sante.whatsappConnecte === false && (
        <div role="alert" style={{ background: '#FBF1EF', border: '1px solid #F0C9C2', borderRadius: 12, padding: '12px 14px', fontSize: 14, color: '#6E1D14', lineHeight: 1.7 }}>
          <strong>{tr('واتساب غير متصل.')}</strong>{' '}{tr('لا تُرسل التنبيهات ولا رموز الدخول. أعيدوا ربط الهاتف بمسح رمز QR في لوحة WAHA.')}
        </div>
      )}
      {sante.fileSynchro && sante.fileSynchro.heuresPourVider > 2 && (
        <div role="alert" style={{ background: '#FDF1DC', border: '1px solid #F2D29B', borderRadius: 12, padding: '12px 14px', fontSize: 14, color: '#5C3B05', lineHeight: 1.7 }}>
          {tr('المزامنة متأخرة:')}{' '}<span className="num">{sante.fileSynchro.enAttente}</span>{' '}{tr('ملفاً في الانتظار، أي حوالي')}{' '}<span className="num">{sante.fileSynchro.heuresPourVider}</span>{' '}{tr('ساعة بالوتيرة الحالية (')}<span className="num">{sante.fileSynchro.parMinute}</span>{' '}{tr('ملفاً في الدقيقة). ارفعوا SCRAPER_PAR_MINUTE أو أضيفوا خادماً للمزامنة.')}
        </div>
      )}
      {(!sante.sauvegarde || sante.sauvegarde.enRetard || !sante.sauvegarde.horsServeur) && (
        <div role="alert" style={{ background: '#FDF1DC', border: '1px solid #F2D29B', borderRadius: 12, padding: '12px 14px', fontSize: 14, color: '#5C3B05', lineHeight: 1.7 }}>
          {!sante.sauvegarde ? tr('لم تُسجَّل أي نسخة احتياطية على هذا الخادم. شغّلوا deploy/sauvegarde.sh.')
            : sante.sauvegarde.enRetard ? tr('آخر نسخة احتياطية قديمة: {date}. تحققوا من المهمة الليلية.', { date: fmtDate(sante.sauvegarde.date) })
            : tr('النسخة الاحتياطية تبقى على الخادم نفسه. فعّلوا النسخ الخارجي (SAUVEGARDE_DISTANTE).')}
        </div>
      )}
      {sante.sauvegarde && !sante.sauvegarde.enRetard && sante.sauvegarde.horsServeur && (
        <p style={{ margin: 0, fontSize: 14, color: '#3B4A47' }}>{tr('آخر نسخة احتياطية: {date}، مع نسخة مشفرة خارج الخادم.', { date: fmtDate(sante.sauvegarde.date) })}</p>
      )}
      <div className="ad-g">
        <Chiffre t={tr('ملفات غير مُزامنة منذ 48 ساعة')} v={sante.dossiersNonSynchronises} alerte={sante.dossiersNonSynchronises > 0} />
        {sante.fileSynchro && <Chiffre t={tr('ملفات في انتظار المزامنة')} v={sante.fileSynchro.enAttente} alerte={sante.fileSynchro.heuresPourVider > 2} />}
        <Chiffre t={tr('إجراءات في انتظار التصنيف')} v={sante.evenementsEnAttente} alerte={sante.evenementsEnAttente > 0} />
        <Chiffre t={tr('إجراءات يراجعها المحامي')} v={sante.evenementsAVerifier} />
        <Chiffre t={tr('رسائل واتساب فاشلة (24 ساعة)')} v={sante.alertesWhatsappEchouees24h} alerte={sante.alertesWhatsappEchouees24h > 0} />
        {sante.erreurs && <Chiffre t={tr('أخطاء مسجّلة (24 ساعة)')} v={sante.erreurs.derniere24h} alerte={sante.erreurs.derniere24h > 0} />}
      </div>
      {sante.erreurs && sante.erreurs.recentes.length > 0 && (
        <details style={{ background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 12, padding: '10px 14px' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 15, minHeight: 32 }}>{tr('آخر الأخطاء (الخادم والمتصفح)')}{' '}(<span className="num">{sante.erreurs.recentes.length}</span>)</summary>
          <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {sante.erreurs.recentes.slice(0, 20).map((e, i) => (
              <li key={i} dir="ltr" style={{ fontSize: 13, color: '#3B4A47', borderTop: i ? '1px solid #EEEAE1' : 0, paddingTop: i ? 8 : 0, overflowWrap: 'anywhere', textAlign: 'start' }}>
                <span className="num">{new Date(e.quand).toLocaleString('fr-MA')}</span> · <strong>{e.source}</strong> · {e.ou} — {e.message}
              </li>
            ))}
          </ul>
        </details>
      )}
      {sante.delaisUrgentsSansWhatsapp.length > 0 && (
        <div role="alert" style={{ background: '#FBF1EF', border: '1px solid #F0C9C2', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong style={{ color: '#6E1D14', fontSize: 15 }}>{tr('اتصلوا بهؤلاء المحامين: أجل خلال 48 ساعة وواتساب غير مفعّل')}</strong>
          {sante.delaisUrgentsSansWhatsapp.map((a) => (
            <span key={a.userId} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', fontSize: 14 }}>
              {tr('ذ.')}{' '}{a.nom} · <span className="num">{a.delais}</span>{' '}{tr('أجل')}
              {a.telephone && <a className="ad-btn" href={`tel:${a.telephone}`}><span className="num">{a.telephone}</span></a>}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}

function OngletCompta({ mensuel }: { mensuel: number }) {
  const { toast } = useToast()
  const [annee, setAnnee] = useState(new Date().getFullYear())
  const { data: c, refetch } = useApi<Compta>(`/admin/compta?annee=${annee}`)
  const { data: depenses, refetch: refetchDep } = useApi<Depense[]>(`/admin/depenses?annee=${annee}`)
  const [form, setForm] = useState(false)
  const maj = () => { refetch(); refetchDep() }
  const { masques, differer } = useActionAnnulable()
  const supprimer = (d: Depense) => differer([d.id], tr('حُذف «{libelle}».', { libelle: d.libelle }), () => apiFetch(`/admin/depenses/${d.id}`, { method: 'DELETE' }), maj)
  const max = Math.max(1, ...(c?.mois ?? []).flatMap((m) => [m.recettes, m.depenses]))
  const moisCourant = annee === new Date().getFullYear() ? new Date().getMonth() : 11
  // Lignes affichées : du premier mois avec une opération jusqu'au mois en cours (pas de douze lignes à zéro)
  const premierMois = Math.min(moisCourant, ...(c?.mois ?? []).filter((m) => m.recettes || m.depenses).map((m) => m.mois - 1))

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }} aria-label={tr('المحاسبة')}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <button type="button" className="ad-btn" style={{ width: 40, padding: 0, justifyContent: 'center' }} aria-label={tr('السنة السابقة')} onClick={() => setAnnee(annee - 1)}><ChevronRight size={16} aria-hidden /></button>
        <strong className="num" style={{ fontSize: 20, fontWeight: 600 }}>{annee}</strong>
        <button type="button" className="ad-btn" style={{ width: 40, padding: 0, justifyContent: 'center' }} aria-label={tr('السنة التالية')} onClick={() => setAnnee(annee + 1)} disabled={annee >= new Date().getFullYear()}><ChevronLeft size={16} aria-hidden /></button>
        <button type="button" className="ad-btn p mp-action" style={{ marginInlineStart: 'auto', minHeight: 44 }} onClick={() => setForm(true)}><Plus size={16} aria-hidden />{tr('مصروف جديد')}</button>
      </div>

      <div className="ad-g">
        <Chiffre t={tr('المداخيل (درهم)')} v={c ? dh(c.totaux.recettes) : '…'} />
        <Chiffre t={tr('المصاريف (درهم)')} v={c ? dh(c.totaux.depenses) : '…'} />
        <Chiffre t={tr('النتيجة (درهم)')} v={c ? dh(c.totaux.resultat) : '…'} alerte={!!c && c.totaux.resultat < 0} />
        <Chiffre t={tr('المداخيل الشهرية المتوقعة')} v={dh(mensuel)} />
      </div>

      <div className="ad-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <IconeRonde Icon={BarChart3} taille={36} />
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, flex: 1 }}>{tr('شهراً بشهر')}</h2>
          <span className="ad-leg"><i style={{ background: '#0E5A4E' }} />{tr('مداخيل')}</span>
          <span className="ad-leg"><i style={{ background: '#9FB5AE' }} />{tr('مصاريف')}</span>
        </div>
        <div className="ad-tblw">
          <table className="ad-tbl">
            <thead><tr><th>{tr('الشهر')}</th><th>{tr('المداخيل')}</th><th>{tr('المصاريف')}</th><th>{tr('النتيجة')}</th><th style={{ width: '38%' }} /></tr></thead>
            <tbody>
              {(c?.mois ?? []).filter((m) => m.mois - 1 <= moisCourant && m.mois - 1 >= premierMois).map((m) => (
                <tr key={m.mois}>
                  <td>{MOIS_AR[m.mois - 1]}</td>
                  <td className="nb">{dh(m.recettes)}</td>
                  <td className="nb">{dh(m.depenses)}</td>
                  <td className="nb" style={{ fontWeight: 600, color: m.resultat < 0 ? '#9B2C20' : '#0B4A40' }}>{dh(m.resultat)}</td>
                  <td aria-hidden><div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span style={{ height: 7, borderRadius: 4, background: '#0E5A4E', width: `${(m.recettes / max) * 100}%` }} />
                    <span style={{ height: 7, borderRadius: 4, background: '#9FB5AE', width: `${(m.depenses / max) * 100}%` }} />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 16, alignItems: 'start' }}>
        <div className="ad-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <IconeRonde Icon={Receipt} taille={36} />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{tr('المصاريف')}</h2>
          </div>
          {c && Object.keys(c.parCategorie).length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {Object.entries(c.parCategorie).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
                <span key={k} style={{ fontSize: 13, background: '#F1EFEA', color: '#3B4A47', borderRadius: 999, padding: '4px 12px' }}>{CATEGORIES[k] ?? k} · <span className="nb">{dh(v)}</span></span>
              ))}
            </div>
          )}
          {depenses && depenses.length === 0 && <EtatVide Icon={Receipt} texte={tr('لا مصاريف مسجّلة لهذه السنة.')} />}
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' }}>
            {(depenses ?? []).filter((d) => !masques.has(d.id)).map((d, i, arr) => (
              <li key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: i < arr.length - 1 ? '1px solid #EEEAE1' : 0 }}>
                <span className="num" style={{ fontSize: 13, color: '#5E6B67', width: 74, flex: 'none' }}>{fmtDate(d.date)}</span>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{d.libelle}{d.recurrente && <span style={{ marginInlineStart: 6, fontSize: 11, fontWeight: 600, color: '#0B4A40', background: '#E3F0EC', borderRadius: 999, padding: '1px 8px' }}>{tr('شهري')}</span>}</span>
                  <span style={{ fontSize: 12, color: '#5E6B67' }}>{CATEGORIES[d.categorie] ?? d.categorie}{d.note ? ` · ${d.note}` : ''}</span>
                </span>
                <span className="nb" style={{ fontWeight: 600 }}>{dh(d.montant)}</span>
                <button type="button" aria-label={tr('حذف {libelle}', { libelle: d.libelle })} className="ad-btn" style={{ width: 36, minHeight: 36, padding: 0, justifyContent: 'center' }} onClick={() => supprimer(d)}><Trash2 size={15} aria-hidden /></button>
              </li>
            ))}
          </ul>
        </div>

        <div className="ad-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <IconeRonde Icon={Banknote} taille={36} />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{tr('الدفعات المسجّلة')}</h2>
          </div>
          {c && c.paiements.length === 0 && <EtatVide Icon={Banknote} texte={tr('لا دفعات هذه السنة. تُسجَّل من تبويب الحسابات (زر «دفعة»).')} />}
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' }}>
            {(c?.paiements ?? []).map((p, i, arr) => (
              <li key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: i < arr.length - 1 ? '1px solid #EEEAE1' : 0 }}>
                <span className="num" style={{ fontSize: 13, color: '#5E6B67', width: 74, flex: 'none' }}>{fmtDate(p.date)}</span>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{p.avocat ? tr('ذ. {avocat}', { avocat: p.avocat }) : '—'}</span>
                  <span style={{ fontSize: 12, color: '#5E6B67' }}>{tr(nomOffre(p.plan))} · {METHODE[p.methode] ?? p.methode}{p.reference ? ` · ${p.reference}` : ''}</span>
                </span>
                <span className="nb" style={{ fontWeight: 600, color: '#0B4A40' }}>+{dh(p.montant)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {form && <FormDepense onFermer={() => setForm(false)} onOk={() => { setForm(false); maj() }} />}
    </section>
  )
}

function Chiffre({ t, v, alerte }: { t: string; v: React.ReactNode; alerte?: boolean }) {
  return (
    <div style={{ background: '#FFFFFF', border: `1px solid ${alerte ? '#F0C9C2' : '#E4E0D6'}`, borderRadius: 14, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 13, color: '#5E6B67' }}>{t}</span>
      <strong className="num" style={{ fontSize: 24, fontWeight: 600, color: alerte ? '#9B2C20' : '#15201E', textAlign: 'start' }}>{v}</strong>
    </div>
  )
}

function Panneau({ titre, onFermer, children }: { titre: string; onFermer: () => void; children: React.ReactNode }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={titre} onKeyDown={(e) => { if (e.key === 'Escape') onFermer() }} style={{ position: 'fixed', inset: 0, zIndex: 70, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '8vh 16px 16px', overflowY: 'auto' }}>
      <div onClick={onFermer} style={{ position: 'fixed', inset: 0, background: 'rgba(21,32,30,.45)' }} />
      <div style={{ position: 'relative', width: 'min(560px, 100%)', background: '#FFFFFF', borderRadius: 18, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>{titre}</h2>
          <button type="button" onClick={onFermer} aria-label={tr('إغلاق')} className="ad-btn" style={{ width: 40, padding: 0, justifyContent: 'center' }}><X size={16} aria-hidden /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function useEnvoi() {
  const { toast } = useToast()
  const [enCours, setEnCours] = useState(false)
  const envoyer = async (fn: () => Promise<void>, ok: string) => {
    setEnCours(true)
    try { await fn(); toast(ok, 'success') } catch (e: any) { toast(erreurAr(e?.message), 'error') } finally { setEnCours(false) }
  }
  return { enCours, envoyer }
}

function FormNouveau({ onFermer, onCree }: { onFermer: () => void; onCree: (a: Acces) => void }) {
  const [f, setF] = useState({ prenom: '', nom: '', email: '', telephone: '', barreau: '', plan: 'GRATUIT' as Plan, prix: '', essaiJours: '0', note: '', limite: '' })
  const { enCours, envoyer } = useEnvoi()
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })
  const soumettre = (e: React.FormEvent) => {
    e.preventDefault()
    envoyer(async () => {
      const r = await apiFetch<{ motDePasseProvisoire: string }>('/admin/comptes', { method: 'POST', body: JSON.stringify({
        prenom: f.prenom, nom: f.nom, email: f.email, telephone: f.telephone, barreau: f.barreau || undefined,
        plan: f.plan, prixMensuel: f.plan !== 'GRATUIT' && f.prix ? Number(f.prix) : null, essaiJours: f.plan === 'GRATUIT' ? 0 : Number(f.essaiJours), note: f.note || undefined,
        maxDossiers: versLimite(f.limite, f.plan),
      }) })
      onCree({ titre: tr('الحساب جاهز'), prenom: f.prenom, telephone: f.telephone, email: f.email.trim().toLowerCase(), mdp: r.motDePasseProvisoire })
    }, tr('أُنشئ الحساب.'))
  }
  return (
    <Panneau titre={tr('حساب جديد')} onFermer={onFermer}>
      <form onSubmit={soumettre} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="ad-g">
          <label className="ad-l">{tr('الاسم الشخصي')}<input className="ad-in" required minLength={2} value={f.prenom} onChange={set('prenom')} /></label>
          <label className="ad-l">{tr('الاسم العائلي')}<input className="ad-in" required minLength={2} value={f.nom} onChange={set('nom')} /></label>
          <label className="ad-l">{tr('البريد الإلكتروني')}<input className="ad-in" type="email" required dir="ltr" value={f.email} onChange={set('email')} /></label>
          <label className="ad-l">{tr('الهاتف')}<input className="ad-in num" type="tel" dir="ltr" required minLength={9} placeholder="06…" value={f.telephone} onChange={set('telephone')} /></label>
          <label className="ad-l">{tr('هيئة المحامين')}<input className="ad-in" value={f.barreau} onChange={set('barreau')} placeholder={tr('هيئة الدار البيضاء')} /></label>
          <label className="ad-l">{tr('العرض')}<select className="ad-in" value={f.plan} onChange={set('plan')}><OptionsOffre actuelle={f.plan} /></select></label>
        </div>
        <div className="ad-g">
          {f.plan !== 'GRATUIT' && <>
            <label className="ad-l">{tr('الثمن الشهري (درهم)')}<input className="ad-in num" type="number" min={0} value={f.prix} onChange={set('prix')} placeholder={prixPlan(f.plan)?.toString() ?? tr('حسب عرض السعر')} /></label>
            <label className="ad-l">{tr('أيام مهداة (اختياري)')}<input className="ad-in num" type="number" min={0} max={365} value={f.essaiJours} onChange={set('essaiJours')} /></label>
          </>}
          <ChampLimite plan={f.plan} valeur={f.limite} onChange={(v) => setF({ ...f, limite: v })} />
        </div>
        <label className="ad-l">{tr('ملاحظة داخلية')}<textarea className="ad-in" rows={2} style={{ padding: 10, minHeight: 60 }} value={f.note} onChange={set('note')} /></label>
        <button type="submit" className="ad-btn p mp-action" style={{ minHeight: 48, justifyContent: 'center' }} disabled={enCours} aria-busy={enCours}>{enCours && <Indicateur taille={16} courant />}{enCours ? tr('جارٍ الإنشاء…') : tr('إنشاء الحساب')}</button>
      </form>
    </Panneau>
  )
}

const versDate = (iso: string | null) => (iso ? iso.slice(0, 10) : '')
const versIso = (d: string) => (d ? new Date(`${d}T23:59:59`).toISOString() : null)

function FormOffre({ compte, onFermer, onOk }: { compte: Compte; onFermer: () => void; onOk: () => void }) {
  const a = compte.abonnement
  const [f, setF] = useState({ plan: (a?.plan ?? 'GRATUIT') as Plan, estFondateur: a?.estFondateur ?? false, prix: a?.prixMensuel?.toString() ?? '', essai: versDate(a?.essaiJusquAu ?? null), paye: versDate(a?.payeJusquAu ?? null), note: a?.note ?? '', limite: !a || a.maxDossiers === limitePlan(a.plan) ? '' : a.maxDossiers == null ? '0' : String(a.maxDossiers) })
  const limiteChoisie = versLimite(f.limite, f.plan)
  const { enCours, envoyer } = useEnvoi()
  const soumettre = (e: React.FormEvent) => {
    e.preventDefault()
    envoyer(async () => {
      await apiFetch(`/admin/comptes/${compte.id}/abonnement`, { method: 'PATCH', body: JSON.stringify({
        plan: f.plan, estFondateur: f.estFondateur, prixMensuel: f.prix ? Number(f.prix) : null,
        essaiJusquAu: versIso(f.essai), payeJusquAu: versIso(f.paye), note: f.note || null, maxDossiers: versLimite(f.limite, f.plan),
      }) })
      onOk()
    }, tr('حُفظ العرض.'))
  }
  return (
    <Panneau titre={tr('عرض ذ. {prenom} {nom}', { prenom: compte.prenom, nom: compte.nom })} onFermer={onFermer}>
      <form onSubmit={soumettre} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="ad-g">
          <label className="ad-l">{tr('العرض')}<select className="ad-in" value={f.plan} onChange={(e) => setF({ ...f, plan: e.target.value as Plan, prix: '', limite: '' })}><OptionsOffre actuelle={f.plan} /></select></label>
          <label className="ad-l">{tr('الثمن الشهري (درهم)')}<input className="ad-in num" type="number" min={0} value={f.prix} onChange={(e) => setF({ ...f, prix: e.target.value })} placeholder={prixPlan(f.plan, f.estFondateur)?.toString() ?? tr('حسب عرض السعر')} /></label>
          <label className="ad-l">{tr('فترة مهداة حتى')}<ChampDate className="ad-in num" value={f.essai} onChange={(v) => setF({ ...f, essai: v })} /></label>
          <label className="ad-l">{tr('مدفوع حتى')}<ChampDate className="ad-in num" value={f.paye} onChange={(v) => setF({ ...f, paye: v })} /></label>
          <ChampLimite plan={f.plan} valeur={f.limite} onChange={(v) => setF({ ...f, limite: v })} />
        </div>
        {limiteChoisie != null && limiteChoisie < (compte.dossiersCabinet ?? compte.dossiers) && (
          <p role="alert" style={{ margin: 0, fontSize: 13, color: '#7A4E06', background: '#FDF1DC', borderRadius: 10, padding: '8px 12px' }}>
            {tr('يتابع هذا الحساب')}{' '}<span className="num">{compte.dossiersCabinet ?? compte.dossiers}</span>{' '}{tr('ملفاً، أكثر من الحد. تبقى ملفاته الحالية متابَعة، لكن لن يستطيع إضافة ملف جديد.')}
          </p>
        )}
        {a?.estFondateur && <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 15, minHeight: 44 }}><input type="checkbox" checked={f.estFondateur} onChange={(e) => setF({ ...f, estFondateur: e.target.checked })} style={{ width: 22, height: 22, accentColor: '#0E5A4E' }} />{tr('عضو مؤسس')}</label>}
        <label className="ad-l">{tr('ملاحظة داخلية')}<textarea className="ad-in" rows={2} style={{ padding: 10, minHeight: 60 }} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <button type="submit" className="ad-btn p mp-action" style={{ minHeight: 48, justifyContent: 'center' }} disabled={enCours} aria-busy={enCours}>{enCours && <Indicateur taille={16} courant />}{tr('حفظ')}</button>
      </form>
    </Panneau>
  )
}

function FormPaiement({ compte, onFermer, onOk }: { compte: Compte; onFermer: () => void; onOk: () => void }) {
  const a = compte.abonnement!
  const prix = prixCompte(a) ?? 0
  const [f, setF] = useState({ mois: '1', montant: String(prix), methode: 'VIREMENT', reference: '' })
  const { enCours, envoyer } = useEnvoi()
  const soumettre = (e: React.FormEvent) => {
    e.preventDefault()
    envoyer(async () => {
      await apiFetch(`/admin/comptes/${compte.id}/paiements`, { method: 'POST', body: JSON.stringify({ montant: Number(f.montant), mois: Number(f.mois), methode: f.methode, reference: f.reference || undefined }) })
      onOk()
    }, tr('سُجّلت الدفعة ومُدّد الاشتراك.'))
  }
  return (
    <Panneau titre={tr('دفعة · ذ. {prenom} {nom}', { prenom: compte.prenom, nom: compte.nom })} onFermer={onFermer}>
      <form onSubmit={soumettre} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="ad-g">
          <label className="ad-l">{tr('عدد الأشهر')}<select className="ad-in" value={f.mois} onChange={(e) => { const m = Number(e.target.value); setF({ ...f, mois: e.target.value, montant: String(m === 12 ? prix * 10 : prix * m) }) }}>
            {[1, 3, 6, 12].map((m) => <option key={m} value={m}>{m === 12 ? tr('12 شهراً (10 مدفوعة)') : `${m} ${m === 1 ? tr('شهر') : tr('أشهر')}`}</option>)}
          </select></label>
          <label className="ad-l">{tr('المبلغ (درهم)')}<input className="ad-in num" type="number" min={1} required value={f.montant} onChange={(e) => setF({ ...f, montant: e.target.value })} /></label>
          <label className="ad-l">{tr('طريقة الأداء')}<select className="ad-in" value={f.methode} onChange={(e) => setF({ ...f, methode: e.target.value })}><option value="VIREMENT">{tr('تحويل بنكي')}</option><option value="CHEQUE">{tr('شيك')}</option><option value="ESPECES">{tr('نقداً')}</option></select></label>
          <label className="ad-l">{tr('المرجع')}<input className="ad-in" value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} placeholder={tr('رقم الشيك أو التحويل')} /></label>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: '#5E6B67' }}>{tr('يُمدَّد الاشتراك ابتداءً من')}{' '}{a.payeJusquAu && new Date(a.payeJusquAu) > new Date() ? <>{tr('نهاية الفترة المدفوعة (')}<span className="num">{fmtDate(a.payeJusquAu)}</span>)</> : tr('اليوم')}.</p>
        <button type="submit" className="ad-btn p mp-action" style={{ minHeight: 48, justifyContent: 'center' }} disabled={enCours} aria-busy={enCours}>{enCours && <Indicateur taille={16} courant />}{tr('تسجيل الدفعة')}</button>
      </form>
    </Panneau>
  )
}

/** Compte bloqué (abonnement terminé) : paiement reçu, quelques jours accordés, ou retour à l'offre gratuite. */
function FormDeblocage({ compte, onFermer, onPaiement, onOk }: { compte: Compte; onFermer: () => void; onPaiement: () => void; onOk: () => void }) {
  const [jours, setJours] = useState('7')
  const { enCours, envoyer } = useEnvoi()
  const accorder = () => envoyer(async () => {
    await apiFetch(`/admin/comptes/${compte.id}/debloquer`, { method: 'POST', body: JSON.stringify({ jours: Number(jours) }) })
    onOk()
  }, tr('أُعيد فتح الحساب.'))
  const gratuit = async () => {
    if (!(await confirmer({ message: tr('نقل حساب ذ. {prenom} {nom} إلى العرض المجاني؟ تبقى ملفاته متابَعة، وتُطبّق حدود العرض المجاني على الإضافات.', { prenom: compte.prenom, nom: compte.nom }), action: tr('النقل إلى المجاني') }))) return
    envoyer(async () => {
      await apiFetch(`/admin/comptes/${compte.id}/abonnement`, { method: 'PATCH', body: JSON.stringify({ plan: 'GRATUIT', prixMensuel: null }) })
      onOk()
    }, tr('أُعيد فتح الحساب.'))
  }
  const LIGNE: React.CSSProperties = { border: '1px solid #E4E0D6', borderRadius: 12, padding: 14, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }
  const TEXTE: React.CSSProperties = { flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: 2, fontSize: 14, color: '#3B4A47', lineHeight: 1.6 }
  return (
    <Panneau titre={tr('إعادة فتح حساب ذ. {prenom} {nom}', { prenom: compte.prenom, nom: compte.nom })} onFermer={onFermer}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {compte.abonnement?.fin && <p style={{ margin: 0, fontSize: 14, color: '#3B4A47' }}>{tr('انتهى الاشتراك يوم')}{' '}<span className="num">{fmtDate(compte.abonnement.fin)}</span></p>}
        <div style={LIGNE}>
          <span style={TEXTE}><strong style={{ fontSize: 15, color: '#15201E' }}>{tr('توصلتم بالدفعة')}</strong>{tr('سجّلوها: يُفتح الحساب ويُمدَّد الاشتراك.')}</span>
          <button type="button" className="ad-btn p mp-action" style={{ minHeight: 44 }} onClick={onPaiement} disabled={enCours}><Banknote size={16} aria-hidden />{tr('تسجيل دفعة')}</button>
        </div>
        <div style={LIGNE}>
          <span style={TEXTE}><strong style={{ fontSize: 15, color: '#15201E' }}>{tr('الدفعة في الطريق')}</strong>{tr('يُفتح الحساب بكل مزايا عرضه لهذه المدة، ثم يُوقف من جديد.')}</span>
          <span style={{ display: 'inline-flex', gap: 8 }}>
            <select className="ad-in" style={{ width: 'auto' }} value={jours} onChange={(e) => setJours(e.target.value)} aria-label={tr('عدد الأيام')}>{[3, 7, 15, 30].map((j) => <option key={j} value={j}>{j === 15 || j === 30 ? tr('{j} يوماً', { j }) : tr('{j} أيام', { j })}</option>)}</select>
            <button type="button" className="ad-btn" style={{ minHeight: 44 }} onClick={accorder} disabled={enCours} aria-busy={enCours}><Unlock size={16} aria-hidden />{tr('فتح')}</button>
          </span>
        </div>
        <div style={LIGNE}>
          <span style={TEXTE}><strong style={{ fontSize: 15, color: '#15201E' }}>{tr('لن يجدّد الآن')}</strong>{tr('يُفتح الحساب بحدود العرض المجاني، بلا مدة محددة.')}</span>
          <button type="button" className="ad-btn" style={{ minHeight: 44 }} onClick={gratuit} disabled={enCours}>{tr('العرض المجاني')}</button>
        </div>
      </div>
    </Panneau>
  )
}

function FormActivation({ compte, onFermer, onOk }: { compte: Compte; onFermer: () => void; onOk: () => void }) {
  const [f, setF] = useState({ plan: compte.demande?.offre ?? ('GRATUIT' as Plan), prix: '', essaiJours: '0', note: '', limite: '' })
  const { enCours, envoyer } = useEnvoi()
  const soumettre = (e: React.FormEvent) => {
    e.preventDefault()
    envoyer(async () => {
      await apiFetch(`/admin/comptes/${compte.id}/activer`, { method: 'POST', body: JSON.stringify({
        plan: f.plan, prixMensuel: f.plan !== 'GRATUIT' && f.prix ? Number(f.prix) : null, essaiJours: f.plan === 'GRATUIT' ? 0 : Number(f.essaiJours), note: f.note || undefined,
        maxDossiers: versLimite(f.limite, f.plan),
      }) })
      onOk()
    }, tr('فُعّل الحساب.'))
  }
  return (
    <Panneau titre={tr('تفعيل حساب ذ. {prenom} {nom}', { prenom: compte.prenom, nom: compte.nom })} onFermer={onFermer}>
      <form onSubmit={soumettre} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="ad-g">
          <label className="ad-l">{tr('العرض')}<select className="ad-in" value={f.plan} onChange={(e) => setF({ ...f, plan: e.target.value as Plan })}><OptionsOffre actuelle={f.plan} /></select></label>
          {f.plan !== 'GRATUIT' && <>
            <label className="ad-l">{tr('الثمن الشهري (درهم)')}<input className="ad-in num" type="number" min={0} value={f.prix} onChange={(e) => setF({ ...f, prix: e.target.value })} placeholder={prixPlan(f.plan)?.toString() ?? tr('حسب عرض السعر')} /></label>
            <label className="ad-l">{tr('أيام مهداة (اختياري)')}<input className="ad-in num" type="number" min={0} max={365} value={f.essaiJours} onChange={(e) => setF({ ...f, essaiJours: e.target.value })} /></label>
          </>}
          <ChampLimite plan={f.plan} valeur={f.limite} onChange={(v) => setF({ ...f, limite: v })} />
        </div>
        <label className="ad-l">{tr('ملاحظة داخلية')}<textarea className="ad-in" rows={2} style={{ padding: 10, minHeight: 60 }} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={tr('مثال: اتصال يوم 24/10، مهتم بعرض المكتب')} /></label>
        <button type="submit" className="ad-btn p mp-action" style={{ minHeight: 48, justifyContent: 'center' }} disabled={enCours} aria-busy={enCours}>{enCours && <Indicateur taille={16} courant />}{enCours ? tr('جارٍ التفعيل…') : tr('تفعيل الحساب')}</button>
      </form>
    </Panneau>
  )
}

function FormDesactivation({ compte, onFermer, onOk }: { compte: Compte; onFermer: () => void; onOk: () => void }) {
  const [motif, setMotif] = useState('')
  const { enCours, envoyer } = useEnvoi()
  const soumettre = (e: React.FormEvent) => {
    e.preventDefault()
    envoyer(async () => {
      await apiFetch(`/admin/comptes/${compte.id}/desactiver`, { method: 'POST', body: JSON.stringify({ motif: motif || undefined }) })
      onOk()
    }, tr('عُطّل الحساب.'))
  }
  return (
    <Panneau titre={tr('تعطيل حساب ذ. {prenom} {nom}', { prenom: compte.prenom, nom: compte.nom })} onFermer={onFermer}>
      <form onSubmit={soumettre} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="alert" style={{ background: '#FBF1EF', border: '1px solid #F0C9C2', borderRadius: 12, padding: '12px 14px', fontSize: 14, color: '#6E1D14', lineHeight: 1.7 }}>
          {tr('يُغلق الدخول فوراً وتتوقف مزامنة ملفاته وتنبيهاته (ومنها تنبيهات الآجال). تبقى بياناته محفوظة ويمكن إعادة التفعيل في أي وقت.')}
        </div>
        <label className="ad-l">{tr('السبب (داخلي، اختياري)')}<input className="ad-in" value={motif} maxLength={300} onChange={(e) => setMotif(e.target.value)} placeholder={tr('مثال: عدم الأداء بعد المهلة')} /></label>
        <button type="submit" className="ad-btn p" style={{ minHeight: 48, justifyContent: 'center', background: '#9B2C20', borderColor: '#9B2C20', color: '#FFFFFF' }} disabled={enCours} aria-busy={enCours}>{enCours && <Indicateur taille={16} courant />}{tr('تعطيل الحساب')}</button>
      </form>
    </Panneau>
  )
}

function FormDepense({ onFermer, onOk }: { onFermer: () => void; onOk: () => void }) {
  const [f, setF] = useState({ date: new Date().toISOString().slice(0, 10), categorie: 'HEBERGEMENT', libelle: '', montant: '', recurrente: false, note: '' })
  const { enCours, envoyer } = useEnvoi()
  const soumettre = (e: React.FormEvent) => {
    e.preventDefault()
    envoyer(async () => {
      await apiFetch('/admin/depenses', { method: 'POST', body: JSON.stringify({ ...f, montant: Number(f.montant), note: f.note || undefined }) })
      onOk()
    }, tr('سُجّل المصروف.'))
  }
  return (
    <Panneau titre={tr('مصروف جديد')} onFermer={onFermer}>
      <form onSubmit={soumettre} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="ad-g">
          <label className="ad-l">{tr('التاريخ')}<ChampDate className="ad-in num" required value={f.date} onChange={(v) => setF({ ...f, date: v })} /></label>
          <label className="ad-l">{tr('الصنف')}<select className="ad-in" value={f.categorie} onChange={(e) => setF({ ...f, categorie: e.target.value })}>{Object.entries(CATEGORIES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          <label className="ad-l">{tr('البيان')}<input className="ad-in" required minLength={2} value={f.libelle} onChange={(e) => setF({ ...f, libelle: e.target.value })} placeholder={tr('مثال: VPS Contabo — أكتوبر')} /></label>
          <label className="ad-l">{tr('المبلغ (درهم)')}<input className="ad-in num" type="number" min={0.01} step="0.01" required value={f.montant} onChange={(e) => setF({ ...f, montant: e.target.value })} /></label>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 15, minHeight: 44 }}>
          <input type="checkbox" checked={f.recurrente} onChange={(e) => setF({ ...f, recurrente: e.target.checked })} style={{ width: 22, height: 22, accentColor: '#0E5A4E' }} />{tr('مصروف شهري متكرر')}
        </label>
        <label className="ad-l">{tr('ملاحظة')}<input className="ad-in" value={f.note} maxLength={500} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <button type="submit" className="ad-btn p mp-action" style={{ minHeight: 48, justifyContent: 'center' }} disabled={enCours} aria-busy={enCours}>{enCours && <Indicateur taille={16} courant />}{tr('تسجيل')}</button>
      </form>
    </Panneau>
  )
}

function Identite({ c }: { c: Compte }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
      <strong style={{ fontWeight: 600 }}>{tr('ذ.')}{' '}{c.prenom} {c.nom}</strong>
      <span dir="ltr" style={{ fontSize: 13, color: '#5E6B67', textAlign: 'start', overflowWrap: 'anywhere' }}>{c.email}</span>
      {c.barreau && <span style={{ fontSize: 12, color: '#5E6B67' }}>{c.barreau}</span>}
      {c.doitChangerMdp && <span style={{ alignSelf: 'flex-start', fontSize: 11, fontWeight: 600, background: '#F1EFEA', color: '#4D5B57', borderRadius: 999, padding: '1px 8px' }}>{tr('كلمة مرور مؤقتة لم تُغيَّر')}</span>}
    </div>
  )
}

function BadgeCompte({ c }: { c: Compte }) {
  return c.statut === 'DESACTIVE'
    ? <span title={c.motifDesactivation ?? ''} style={{ fontSize: 12, fontWeight: 600, borderRadius: 999, padding: '3px 10px', background: '#F1EFEA', color: '#4D5B57', whiteSpace: 'nowrap' }}>{tr('معطّل')}{c.motifDesactivation ? ` · ${c.motifDesactivation}` : ''}</span>
    : <span style={{ fontSize: 12, fontWeight: 600, borderRadius: 999, padding: '3px 10px', background: '#E3F0EC', color: '#0B4A40', whiteSpace: 'nowrap' }}>{tr('نشط')}</span>
}

/** Dossiers suivis / limite fixée par l'administrateur (« بلا حد » par défaut) ; ambre à 90 %, rouge à la limite. */
function Dossiers({ c }: { c: Compte }) {
  const max = c.abonnement?.maxDossiers ?? null
  const total = c.dossiersCabinet ?? c.dossiers // la limite porte sur tout le cabinet
  const plein = max != null && total >= max
  const ton = max == null ? '#15201E' : plein ? '#9B2C20' : total >= max * 0.9 ? '#7A4E06' : '#15201E'
  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 2, whiteSpace: 'nowrap' }} title={max == null ? tr('بلا حد') : tr('الحد: {max}', { max })}>
      <span><span className="num" style={{ fontWeight: 600 }}>{c.dossiers}</span>{' '}{tr('ملف')}</span>
      <span style={{ fontSize: 12, color: ton }}>
        {c.dossiersCabinet != null && <>{tr('المكتب')}{' '}<span className="num">{c.dossiersCabinet}</span></>}
        {max == null ? (c.dossiersCabinet != null ? tr(' · بلا حد') : tr('بلا حد')) : <>{c.dossiersCabinet != null ? ' / ' : tr('الحد ')}<span className="num">{max}</span>{plein && tr(' · بلغ الحد')}</>}
      </span>
    </span>
  )
}

const limitePlan = (plan: Plan) => PLANS.find((p) => p.code === plan)?.maxDossiers ?? null
/** Champ « حد الملفات » : vide = limite de l'offre, 0 = illimité. */
function ChampLimite({ plan, valeur, onChange }: { plan: Plan; valeur: string; onChange: (v: string) => void }) {
  return (
    <label className="ad-l">{tr('حد الملفات')}
      <input className="ad-in num" type="number" min={0} step={1} inputMode="numeric" value={valeur} onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, ''))} placeholder={limitePlan(plan)?.toString() ?? tr('بلا حد')} />
      <span style={{ fontSize: 12, fontWeight: 400, color: '#5E6B67' }}>{tr('اتركوه فارغاً لحد العرض، أو اكتبوا 0 لعدد غير محدود. يُحتسب لكل المكتب.')}</span>
    </label>
  )
}
const versLimite = (v: string, plan: Plan) => (v === '' ? limitePlan(plan) : Number(v) || null)

/** Offres vendues ; une ancienne offre n'apparaît que pour le compte qui l'a encore. */
const OptionsOffre = ({ actuelle }: { actuelle: Plan }) => <>
  {!PLANS.some((p) => p.code === actuelle) && <option value={actuelle}>{tr(nomOffre(actuelle))}</option>}
  {PLANS.map((p) => <option key={p.code} value={p.code}>{tr(p.nom)}{p.prix ? ` · ${p.prix} ${tr('درهم')}` : ''}</option>)}
</>

const nomVille = (code: string) => { const v = villeParCode(code); return v ? (langueCourante() === 'fr' ? v.fr : v.ar) : code }

type FicheAdmin = { id: string; slug: string; nomAr: string | null; nomFr: string | null; barreau: string | null; ville: string; telephone: string | null; presentation: string | null; verifieeAt: string | null; masqueeAt: string | null; user: { id: string; email: string; statut: string } }
/** Fiches publiées par les avocats : vérifier (tableau de l'Ordre) avant de rendre public, ou retirer du site. */
function OngletAnnuaire() {
  const { toast } = useToast()
  const { data, refetch } = useApi<FicheAdmin[]>('/admin/annuaire')
  const { cle, occupe, lancer } = useActionLigne()
  const agir = (f: FicheAdmin, action: 'verifier' | 'masquer' | 'reafficher', ok: string) => lancer(`${action}:${f.id}`, async () => {
    try { await apiFetch(`/admin/annuaire/${f.id}/${action}`, { method: 'POST' }); toast(ok, 'success'); await refetch() } catch (e: any) { toast(erreurAr(e?.message), 'error') }
  })
  if (!data) return <span style={{ color: '#5E6B67' }}>{tr('جارٍ التحميل…')}</span>
  if (!data.length) return <div className="ad-card"><EtatVide Icon={Contact} texte={tr('لا بطاقات منشورة بعد.')} /></div>
  return (
    <div className="ad-demandes">
      {data.map((f) => {
        const [t, bg, fg] = f.masqueeAt ? [tr('محجوبة'), '#FBEAE7', '#9B2C20'] : f.verifieeAt ? [tr('ظاهرة للعموم'), '#E3F0EC', '#0B4A40'] : [tr('تنتظر التحقق'), '#FDF1DC', '#7A4E06']
        return (
          <article key={f.id} className="ad-card" style={{ gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <IconeRonde Icon={UserRound} taille={44} />
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <strong style={{ fontSize: 17, fontWeight: 600 }}>{(langueCourante() === 'fr' ? f.nomFr ?? f.nomAr : f.nomAr ?? f.nomFr)}</strong>
                <span dir="ltr" style={{ fontSize: 13, color: '#5E6B67', textAlign: 'start', overflowWrap: 'anywhere' }}>{f.user.email}</span>
              </div>
              <span style={{ fontSize: 12, fontWeight: 600, borderRadius: 999, padding: '3px 10px', background: bg, color: fg, whiteSpace: 'nowrap' }}>{t}</span>
            </div>
            <dl className="ad-dl">
              <dt>{tr('الهيئة')}</dt><dd>{f.barreau ?? '—'}</dd>
              <dt>{tr('المدينة')}</dt><dd>{nomVille(f.ville)}</dd>
              {f.telephone && <><dt>{tr('الهاتف')}</dt><dd><span className="num">{f.telephone}</span></dd></>}
            </dl>
            {f.presentation && <p dir="auto" style={{ margin: 0, fontSize: 14, background: '#F7F5F0', borderRadius: 10, padding: '10px 12px', lineHeight: 1.7, overflowWrap: 'anywhere' }}>{f.presentation}</p>}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 'auto' }}>
              {!f.verifieeAt && !f.masqueeAt && <button type="button" className="ad-btn p mp-action" disabled={occupe} onClick={() => agir(f, 'verifier', tr('أصبحت البطاقة ظاهرة للعموم.'))}><Attente actif={cle === `verifier:${f.id}`} texte={tr('جارٍ الحفظ…')}><CheckCircle2 size={16} aria-hidden />{tr('تم التحقق، إظهار')}</Attente></button>}
              {f.verifieeAt && !f.masqueeAt && <a className="ad-btn" target="_blank" rel="noopener" href={cheminFiche(langueCourante() === 'fr' ? 'fr' : 'ar', f.slug)}><ExternalLink size={15} aria-hidden />{tr('عرض الصفحة')}</a>}
              {f.masqueeAt
                ? <button type="button" className="ad-btn" disabled={occupe} onClick={() => agir(f, 'reafficher', tr('أُعيد إظهار البطاقة.'))}><Eye size={15} aria-hidden />{tr('إعادة الإظهار')}</button>
                : <button type="button" className="ad-btn" style={{ color: '#9B2C20' }} disabled={occupe} onClick={() => agir(f, 'masquer', tr('حُجبت البطاقة عن الموقع.'))}><EyeOff size={15} aria-hidden />{tr('حجب')}</button>}
            </div>
          </article>
        )
      })}
    </div>
  )
}

function Offre({ a }: { a: Compte['abonnement'] }) {
  if (!a) return <span style={{ color: '#5E6B67', fontWeight: 400 }}>{tr('عضو مكتب')}</span>
  const prix = prixCompte(a)
  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 2, whiteSpace: 'nowrap' }}>
      <span>{tr(nomOffre(a.plan))}{a.estFondateur && <span style={{ marginInlineStart: 6, fontSize: 12, fontWeight: 700, background: '#F2A93B', color: '#15201E', borderRadius: 999, padding: '2px 8px' }}>{tr('مؤسس')}</span>}</span>
      <span style={{ fontSize: 12, color: '#5E6B67', fontWeight: 400 }}>{prix != null ? <><span className="num">{prix}</span>{' '}{tr('درهم/شهر')}</> : tr('عرض سعر')}</span>
    </span>
  )
}

function BadgeEtat({ a }: { a: Compte['abonnement'] }) {
  if (!a) return null
  const e = ETAT[a.etat]
  return <span style={{ fontSize: 12, fontWeight: 600, borderRadius: 999, padding: '3px 10px', background: e.bg, color: e.fg, whiteSpace: 'nowrap' }}>{e.t}</span>
}

type Admin = { id: string; prenom: string; nom: string; email: string; telephone: string | null; moi: boolean; derniereConnexion: string | null; doitChangerMdp?: boolean }
type Acces = { titre: string; prenom: string; telephone: string | null; email: string; mdp: string }

function OngletAdmins() {
  const { toast } = useToast()
  const { data: admins, refetch } = useApi<Admin[]>('/admin/admins')
  const [ajout, setAjout] = useState(false)
  const [mdp, setMdp] = useState(false)
  const [acces, setAcces] = useState<Acces | null>(null)
  const { cle: envoi, occupe, lancer } = useActionLigne()
  const reinitialiser = async (a: Admin) => {
    if (!(await confirmer({ message: tr('إعادة تعيين كلمة مرور {prenom} {nom}؟', { prenom: a.prenom, nom: a.nom }), action: tr('إعادة التعيين') }))) return
    await lancer(a.id, async () => { try {
      const r = await apiFetch<{ motDePasseProvisoire: string }>(`/admin/comptes/${a.id}/reinitialiser-mdp`, { method: 'POST' })
      setAcces({ titre: tr('كلمة مرور مؤقتة'), prenom: a.prenom, telephone: a.telephone, email: a.email, mdp: r.motDePasseProvisoire })
    } catch (e: any) { toast(erreurAr(e?.message), 'error') } })
  }
  const { masques, differer } = useActionAnnulable()
  const retirer = (a: Admin) => differer([a.id], tr('حُذف المشرف {prenom} {nom}.', { prenom: a.prenom, nom: a.nom }), () => apiFetch(`/admin/admins/${a.id}`, { method: 'DELETE' }), refetch)
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }} aria-label={tr('المشرفون')}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button type="button" className="ad-btn p mp-action" style={{ minHeight: 44 }} onClick={() => setAjout(true)}><Plus size={16} aria-hidden />{tr('مشرف جديد')}</button>
        <button type="button" className="ad-btn" style={{ minHeight: 44 }} onClick={() => setMdp(true)}><KeyRound size={16} aria-hidden />{tr('تغيير كلمة مروري')}</button>
      </div>
      <ul className="ad-card" style={{ listStyle: 'none', margin: 0, gap: 0, padding: '6px 20px' }}>
        {!admins && <li className="mp-skeleton" style={{ height: 60 }} />}
        {(admins ?? []).filter((a) => !masques.has(a.id)).map((a, i, arr) => (
          <li key={a.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: '14px 0', borderBottom: i < arr.length - 1 ? '1px solid #EEEAE1' : 0 }}>
            <IconeRonde Icon={ShieldCheck} ton={a.moi ? 'vert' : 'menthe'} taille={40} />
            <div style={{ flex: '1 1 200px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <strong style={{ fontWeight: 600 }}>{a.prenom} {a.nom}{a.moi && <span style={{ marginInlineStart: 8, fontSize: 12, fontWeight: 600, background: '#E3F0EC', color: '#0B4A40', borderRadius: 999, padding: '2px 8px' }}>{tr('أنتم')}</span>}</strong>
              <span dir="ltr" style={{ fontSize: 13, color: '#5E6B67', textAlign: 'start' }}>{a.email}</span>
            </div>
            <span style={{ fontSize: 13, color: '#5E6B67' }}>{a.derniereConnexion ? <>{tr('آخر دخول')}{' '}<span className="num">{fmtDate(a.derniereConnexion)}</span></> : tr('لم يدخل بعد')}</span>
            {!a.moi && <button type="button" className="ad-btn" onClick={() => reinitialiser(a)} disabled={occupe} aria-busy={envoi === a.id}><Attente actif={envoi === a.id} texte={tr('جارٍ الإنشاء…')} sombre><KeyRound size={15} aria-hidden />{tr('كلمة مرور مؤقتة')}</Attente></button>}
            {!a.moi && <button type="button" className="ad-btn" style={{ color: '#9B2C20' }} onClick={() => retirer(a)}><Trash2 size={15} aria-hidden />{tr('حذف')}</button>}
          </li>
        ))}
      </ul>
      {ajout && <FormAdmin onFermer={() => setAjout(false)} onCree={(a) => { setAjout(false); setAcces(a); refetch() }} />}
      {mdp && <FormMotDePasse onFermer={() => setMdp(false)} />}
      {acces && <PanneauAcces acces={acces} onFermer={() => setAcces(null)} admin />}
    </section>
  )
}

function FormAdmin({ onFermer, onCree }: { onFermer: () => void; onCree: (a: Acces) => void }) {
  const [f, setF] = useState({ prenom: '', nom: '', email: '', telephone: '' })
  const { enCours, envoyer } = useEnvoi()
  const soumettre = (e: React.FormEvent) => {
    e.preventDefault()
    envoyer(async () => {
      const r = await apiFetch<{ motDePasseProvisoire: string }>('/admin/admins', { method: 'POST', body: JSON.stringify({ ...f, telephone: f.telephone || undefined }) })
      onCree({ titre: tr('حساب المشرف جاهز'), prenom: f.prenom, telephone: f.telephone || null, email: f.email.trim().toLowerCase(), mdp: r.motDePasseProvisoire })
    }, tr('أُنشئ حساب المشرف.'))
  }
  return (
    <Panneau titre={tr('مشرف جديد')} onFermer={onFermer}>
      <form onSubmit={soumettre} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="ad-g">
          <label className="ad-l">{tr('الاسم الشخصي')}<input className="ad-in" required minLength={2} value={f.prenom} onChange={(e) => setF({ ...f, prenom: e.target.value })} /></label>
          <label className="ad-l">{tr('الاسم العائلي')}<input className="ad-in" required minLength={2} value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} /></label>
          <label className="ad-l">{tr('البريد الإلكتروني')}<input className="ad-in" type="email" required dir="ltr" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label className="ad-l">{tr('الهاتف')}{' '}<span style={{ fontWeight: 400, color: '#5E6B67' }}>{tr('(اختياري)')}</span><input className="ad-in num" type="tel" dir="ltr" value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} placeholder="06…" /></label>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: '#5E6B67', lineHeight: 1.7 }}>{tr('للمشرف نفس صلاحياتكم: الطلبات، الحسابات، المحاسبة وإضافة مشرفين آخرين.')}</p>
        <button type="submit" className="ad-btn p mp-action" style={{ minHeight: 48, justifyContent: 'center' }} disabled={enCours} aria-busy={enCours}>{enCours && <Indicateur taille={16} courant />}{tr('إنشاء الحساب')}</button>
      </form>
    </Panneau>
  )
}

function FormMotDePasse({ onFermer }: { onFermer: () => void }) {
  const [f, setF] = useState({ actuel: '', nouveau: '' })
  const { enCours, envoyer } = useEnvoi()
  const soumettre = (e: React.FormEvent) => {
    e.preventDefault()
    envoyer(async () => { await apiFetch('/auth/mot-de-passe', { method: 'POST', body: JSON.stringify(f) }); onFermer() }, tr('غُيّرت كلمة المرور، وأُغلقت الجلسات الأخرى.'))
  }
  return (
    <Panneau titre={tr('تغيير كلمة المرور')} onFermer={onFermer}>
      <form onSubmit={soumettre} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label className="ad-l">{tr('كلمة المرور الحالية')}<input className="ad-in" type="password" dir="ltr" autoComplete="current-password" required value={f.actuel} onChange={(e) => setF({ ...f, actuel: e.target.value })} /></label>
        <label className="ad-l">{tr('كلمة المرور الجديدة')}<input className="ad-in" type="password" dir="ltr" autoComplete="new-password" required minLength={12} value={f.nouveau} onChange={(e) => setF({ ...f, nouveau: e.target.value })} />
          <span style={{ fontSize: 13, fontWeight: 400, color: '#5E6B67' }}><span className="num">12</span>{' '}{tr('حرفاً على الأقل لحساب الإدارة')}</span></label>
        <button type="submit" className="ad-btn p mp-action" style={{ minHeight: 48, justifyContent: 'center' }} disabled={enCours} aria-busy={enCours}>{enCours && <Indicateur taille={16} courant />}{tr('حفظ')}</button>
      </form>
    </Panneau>
  )
}

// Identifiants provisoires à transmettre : e-mail + mot de passe, à changer à la première connexion
function PanneauAcces({ acces, onFermer, admin }: { acces: Acces; onFermer: () => void; admin?: boolean }) {
  const { toast } = useToast()
  const url = typeof window !== 'undefined' ? `${window.location.origin}/login` : '/login'
  const message = tr('مرحباً {v0}{prenom}، هذه معلومات الدخول إلى ملفاتي:\nالرابط: {url}\nالبريد: {email}\nكلمة المرور المؤقتة: {mdp}\nسيُطلب منكم اختيار كلمة مرور جديدة عند أول دخول.', { v0: admin ? '' : tr('ذ. '), prenom: acces.prenom, url, email: acces.email, mdp: acces.mdp })
  const copier = async (t: string) => { await navigator.clipboard?.writeText(t).catch(() => {}); toast(tr('نُسخ.'), 'success') }
  return (
    <Panneau titre={acces.titre} onFermer={onFermer}>
      <p style={{ margin: 0, fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>{tr('أرسلوا هذه المعلومات للمعني بالأمر. كلمة المرور مؤقتة:')}{' '}<strong>{tr('يجب تغييرها عند أول دخول')}</strong>{tr('، ولن تظهر هنا مرة أخرى.')}</p>
      <dl className="ad-dl" style={{ background: '#F7F5F0', borderRadius: 12, padding: '12px 14px' }}>
        <dt>{tr('البريد')}</dt><dd dir="ltr" style={{ textAlign: 'start' }}>{acces.email}</dd>
        <dt>{tr('كلمة المرور')}</dt><dd><span className="num" style={{ fontSize: 18, letterSpacing: 1 }}>{acces.mdp}</span></dd>
      </dl>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {acces.telephone && <a className="ad-btn p mp-action" target="_blank" rel="noopener noreferrer" href={lienWhatsapp(acces.telephone, message)}><MessageCircle size={16} aria-hidden />{' '}{tr('إرسال عبر واتساب')}</a>}
        <button type="button" className={acces.telephone ? 'ad-btn' : 'ad-btn p'} onClick={() => copier(message)}><Copy size={16} aria-hidden />{' '}{tr('نسخ الرسالة')}</button>
        <button type="button" className="ad-btn" onClick={() => copier(acces.mdp)}>{tr('نسخ كلمة المرور فقط')}</button>
      </div>
    </Panneau>
  )
}
