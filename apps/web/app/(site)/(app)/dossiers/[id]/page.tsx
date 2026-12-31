'use client'

import { ChampDate } from '@/components/ui/ChampDate'
import { use, useEffect, useRef, useState } from 'react'
import { noterDossierRecent } from '@/components/layout/RechercheGlobale'
import { IconeRonde, EtatVide, TitreCarte } from '@/components/ui/Visuels'
import { FolderArchive, NotebookPen, Share2, Route as IcRoute, Contact as IdCard, Microscope, Files, MessagesSquare, Users as IcUsers, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { Archive, ArchiveRestore, Check, FileText, Lock, MessageSquare, RefreshCw, Sparkles } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useAuth, aDroit } from '@/hooks/useAuth'
import { apiFetch } from '@/lib/api'
import { useTribunaux } from '@/hooks/useTribunaux'
import { useToast } from '@/components/Toast'
import { labelProcedure, PROCEDURE_AR } from '@/lib/labels'
import { SelectFrequence, aideFrequence } from '@/components/legal/Frequence'
import { JugementCarte } from '@/components/legal/JugementCarte'
import { BellPlus } from 'lucide-react'
import { SqueletteFiche, ErreurChargement, useEnvoi, Attente } from '@/components/ui/Chargement'
import { LienVerrou } from '@/components/ui/Verrou'
import { useOffre } from '@/hooks/useOffre'
import { PackDossier } from '@/components/legal/PackDossier'
import { ClientDossier } from '@/components/legal/ClientDossier'
import { PiecesDossier } from '@/components/legal/PiecesDossier'
import { NotesDossier } from '@/components/legal/NotesDossier'
import { DossiersLies } from '@/components/legal/DossiersLies'
import { SuivisListe } from '@/components/suivis/SuivisListe'
import { PartageClient } from '@/components/legal/PartageClient'
import { langueCourante, langueDuTexte, t as tr, tx } from '@/lib/langue'
import { TexteMahakim } from '@/components/legal/TexteMahakim'
import { acteLisible, motMahakim, valeurMahakim } from '@/lib/mahakimFr'
import {
  EcheanceItem, RoleClient, DeadlineCard, WatchRow, EyeIcon, useCompleteWithUndo, joursRestants, fmtDate, fmtJM, jourSemaine,
  heure, titreCourt, lireTitre, BTN, JOUR_MS,
} from '@/components/legal/DeadlineCard'

interface Evenement { id: string; texteArabe: string; typeEvenement?: string | null; natureJugement?: 'CONTRADICTOIRE' | 'DEFAUT' | null; resultat?: 'FAVORABLE' | 'DEFAVORABLE' | 'PARTIEL' | null; dateNotification?: string | null; dateAudience?: string | null; datePublicationGreffe: string; estNouvel: boolean }
interface DossierDetail {
  id: string; numeroDossier: string; codeRole: string; tribunal: string; estCourAppel?: boolean; titreAffaire?: string | null; typeProcedure: string
  estActif?: boolean; statutIA?: string; resumeIA?: string | null; analyseAt?: string | null; derniereVerif?: string | null; introuvableAt?: string | null; frequenceVerif?: number | null
  roleClient: RoleClient
  client?: { id: string; nom: string; telephone?: string | null } | null
  honorairesConvenusCentimes?: number | null
  partieAdverse?: string | null
  evenements: Evenement[]
  /** Jugement non notifié → date d'un acte « تبليغ » publié après lui (proposition) */
  notificationSuggeree?: Record<string, string>
  echeances: (Omit<EcheanceItem, 'dossier'> & { estComplete: boolean })[]
  documents: { id: string; titre: string; statut: string; updatedAt: string }[]
  conversations: { id: string; titre: string; updatedAt: string }[]
  rawData?: {
    infosCarte: Record<string, string> | null
    parties: { qualite: string; nom: string; avocats: string; delegues: string; agents: string; representants: string }[]
    expertises: string[]
    recours: { type: string; partie: string; dateDepot: string; numero: string; numeroEnvoi: string; dateEnvoi: string; tribunal: string }[]
    dossiersLies: { type: string; numeroDossier: string; dateInscription: string; tribunal: string }[]
  }
}
type Onglet = 'apercu' | 'lies' | 'procedures' | 'delais' | 'travail' | 'pieces' | 'notes' | 'documents' | 'conversations'

const STATUT: Record<string, { label: string; bg: string; fg: string }> = {
  OUVERT: { label: tr('قضية جارية'), bg: '#E3F0EC', fg: '#0B4A40' },
  EN_DELIBERE: { label: tr('حجز للمداولة'), bg: '#FDF1DC', fg: '#7A4E06' },
  CLOS: { label: tr('منتهية في هذه الدرجة'), bg: '#F1EFEA', fg: '#3B4A47' },
}
// Un jugement rendu ferme l'instance, pas le dossier : tant qu'un délai de recours peut courir (notification non saisie
// ou délai ouvert), on n'affiche jamais « terminée » (un avocat range le dossier et rate le pourvoi).
const STATUT_RECOURS = { label: tr('حكم صادر · آجال الطعن مفتوحة'), bg: '#FDF1DC', fg: '#7A4E06' }
const CARD: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 16, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }
const H2: React.CSSProperties = { margin: 0, fontSize: 18, fontWeight: 600 }
const LIEN_EDIT: React.CSSProperties = { fontFamily: 'inherit', fontSize: 13, fontWeight: 600, background: 'transparent', color: '#0E5A4E', border: 0, padding: '4px 8px', minHeight: 44, cursor: 'pointer', textDecoration: 'underline' }
const val = (s?: string) => (s && s.trim() ? s.trim() : '—')
const estJugement = (t?: string | null) => t === 'JUGEMENT_RENDU' || t === 'ORDONNANCE_RENDUE'
const ilYa = (d: string) => {
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60000)
  if (m < 60) return tr('منذ {m} دقيقة', { m })
  if (m < 60 * 24) return tr('منذ {v0} ساعة', { v0: Math.round(m / 60) })
  return tr('منذ {v0} يوماً', { v0: Math.round(m / 1440) })
}
const quandFutur = (d: string) => { const j = joursRestants(d); return j <= 0 ? tr('اليوم') : j === 1 ? tr('غداً') : j === 2 ? tr('بعد يومين') : tr('بعد {j} أيام', { j }) }

/** `attente` : valeur en cours d'envoi (indicateur sur ce bouton, les autres bloqués). */
function Choix({ options, onPick, attente, valeur }: { options: [string, string][]; onPick: (v: string) => void; attente?: string | null; valeur?: string | null }) {
  return (
    <span role="group" style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 8 }}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={valeur === v} className="mp-choix" onClick={() => onPick(v)} disabled={attente != null} aria-busy={attente === v} style={{ ...BTN, minHeight: 44, fontSize: 14 }}>
          <Attente actif={attente === v} texte={tr('جارٍ الحفظ…')} sombre><span aria-hidden className="mp-radio" />{l}</Attente>
        </button>
      ))}
    </span>
  )
}

export default function DossierDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { toast } = useToast()
  const { data: dossier, loading, error, refetch } = useApi<DossierDetail>(`/dossiers/${id}`)
  useEffect(() => { if (dossier) noterDossierRecent(id) }, [dossier, id])
  const { tribunalAr } = useTribunaux()
  const [onglet, setOnglet] = useState<Onglet>('apercu')
  // Lien direct vers un onglet (recherche dans les pièces : ?onglet=pieces)
  useEffect(() => { const o = new URLSearchParams(window.location.search).get('onglet'); if (o === 'pieces' || o === 'notes' || o === 'lies') setOnglet(o) }, [])
  const [rappelOuvert, setRappelOuvert] = useState(false)
  const [rappel, setRappel] = useState({ titre: '', date: '' })
  const [editRole, setEditRole] = useState(false)
  const { hidden, complete } = useCompleteWithUndo(refetch)
  const { cle, occupe, lancer } = useEnvoi()
  const { user } = useAuth()
  const peutArchiver = aDroit(user, 'SUPPRESSION_DOSSIERS'), peutIA = aDroit(user, 'IA')
  const offre = useOffre()
  // Lecture IA rédigée dans l'autre langue (avant un changement dans Paramètres) : jamais affichée, refaite une fois à l'ouverture
  const resumeAutreLangue = !!dossier?.resumeIA && langueDuTexte(dossier.resumeIA) !== langueCourante()
  const relu = useRef(false)
  const [relecture, setRelecture] = useState(false)
  useEffect(() => {
    if (!resumeAutreLangue || !user || !peutIA || !offre.ia || relu.current) return
    relu.current = true
    setRelecture(true)
    apiFetch(`/assistant/dossiers/${id}/analyser`, { method: 'POST', body: JSON.stringify({ force: true }) })
      .then(() => refetch()).catch(() => {}).finally(() => setRelecture(false)) // échec : bouton « تحليل الملف » affiché
  }, [resumeAutreLangue, user, peutIA, offre.ia, id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <SqueletteFiche />
  // Erreur réseau ≠ dossier introuvable (404) : on propose de réessayer
  if (!dossier && error && !/introuvable|non trouv|404/i.test(error)) return <ErreurChargement quoi={tr('الملف')} onReessayer={refetch} />
  if (!dossier) {
    return (
      <div style={{ ...CARD, alignItems: 'center', padding: '48px 24px' }}>
        <strong style={{ fontSize: 20, fontWeight: 600 }}>{tr('لم يتم العثور على الملف')}</strong>
        <Link href="/dossiers" style={{ fontSize: 15, fontWeight: 600, textDecoration: 'none' }}>{tr('العودة إلى الملفات')}</Link>
      </div>
    )
  }

  const t = lireTitre(dossier.titreAffaire)
  const client = dossier.roleClient === 'DEMANDEUR' ? t.demandeur : dossier.roleClient === 'DEFENDEUR' ? t.defendeur : ''
  const adverse = dossier.roleClient === 'DEMANDEUR' ? t.defendeur : dossier.roleClient === 'DEFENDEUR' ? t.demandeur : ''
  const dossierRef = { id: dossier.id, numeroDossier: dossier.numeroDossier, tribunal: dossier.tribunal, titreAffaire: dossier.titreAffaire, roleClient: dossier.roleClient }
  const echeances: EcheanceItem[] = dossier.echeances.filter((e) => !e.estComplete && !hidden.has(e.id)).map((e) => ({ ...e, dossier: dossierRef }))
  const ouvertes = echeances.filter((e) => joursRestants(e.dateLimite) >= 0)
  const aAgir = ouvertes.filter((e) => e.camp !== 'SURVEILLER')
  const aSurveiller = ouvertes.filter((e) => e.camp === 'SURVEILLER')
  const dernierSurv = [...aSurveiller].sort((a, b) => new Date(b.dateLimite).getTime() - new Date(a.dateLimite).getTime())[0]
  const jugement = dossier.evenements.find((e) => estJugement(e.typeEvenement))
  const recoursPossible = !!jugement && (!jugement.dateNotification || ouvertes.length > 0)
  const statut = dossier.statutIA === 'CLOS' && recoursPossible ? STATUT_RECOURS : dossier.statutIA ? STATUT[dossier.statutIA] : undefined
  const dernier = dossier.evenements[0]
  const parties = dossier.rawData?.parties ?? []
  // Titre « Partie A ضد Partie B » ; le type de procédure (titre mahakim sans parties) passe en sous-titre
  const estPartieDemande = (q: string) => /مدع[يى]?(?!\s*عليه)|طالب|مستأنف(?!\s*عليه)|ملتمس/.test(q)
  const pDem = parties.find((p) => estPartieDemande(p.qualite))?.nom
  const pDef = parties.find((p) => !estPartieDemande(p.qualite))?.nom
  const [titreA, titreB] = t.defendeur ? [t.demandeur, t.defendeur]
    : pDem && pDef ? [pDem, pDef]
    : dossier.client?.nom && dossier.partieAdverse && dossier.roleClient !== 'INCONNU'
      ? (dossier.roleClient === 'DEMANDEUR' ? [dossier.client.nom, dossier.partieAdverse] : [dossier.partieAdverse, dossier.client.nom])
      : ['', '']
  const typeSousTitre = !t.defendeur && t.demandeur ? motMahakim(t.demandeur) : ''

  // Une action à la fois ; `k` désigne le bouton qui affiche l'attente
  const action = (k: string, fn: () => Promise<unknown>, ok: string) => lancer(k, async () => {
    try { await fn(); toast(ok, 'success'); await refetch() } catch { toast(tr('تعذّر تنفيذ العملية.'), 'error') }
  })
  const changerProcedure = (typeProcedure: string) => action('procedure', () => apiFetch(`/dossiers/${id}`, { method: 'PATCH', body: JSON.stringify({ typeProcedure }) }),
    tr('سُجّل نوع القضية. أُعيد حساب الآجال.'))
  const changerFrequence = (frequenceVerif: number | null) => action('frequence', () => apiFetch(`/dossiers/${id}`, { method: 'PATCH', body: JSON.stringify({ frequenceVerif }) }), tr('سُجّلت وتيرة المراجعة.'))
  const ajouterRappel = (e: React.FormEvent) => {
    e.preventDefault()
    if (!rappel.titre.trim() || !rappel.date) return
    const d = new Date(`${rappel.date}T08:00:00`)
    action('rappel-manuel', async () => {
      await apiFetch('/alertes/rappels', { method: 'POST', body: JSON.stringify({ dossierId: id, titre: rappel.titre.trim(), date: d.toISOString() }) })
      setRappel({ titre: '', date: '' }); setRappelOuvert(false)
    }, tr('سنذكّركم يوم {v0} على الساعة 8:00.', { v0: fmtJM(d) }))
  }
  const choisirRole = async (roleClient: RoleClient) => {
    await action(`role:${roleClient}`, () => apiFetch(`/dossiers/${id}`, { method: 'PATCH', body: JSON.stringify({ roleClient }) }), tr('سُجّل موقع موكلكم. أُعيد تصنيف الآجال.'))
    setEditRole(false)
  }
  const basculer = (e: EcheanceItem) => action(
    `camp:${e.id}`, () => apiFetch(`/echeances/${e.id}/camp`, { method: 'PATCH', body: JSON.stringify({ camp: e.camp === 'SURVEILLER' ? 'AGIR' : 'SURVEILLER' }) }),
    e.camp === 'SURVEILLER' ? tr('نُقل الأجل إلى «عليكم».') : tr('نُقل الأجل إلى «على الخصم».'),
  )
  const rappeler = (e: EcheanceItem) => {
    const d = new Date(new Date(e.dateLimite).getTime() + JOUR_MS); d.setHours(8, 0, 0, 0)
    action('rappel', () => apiFetch(`/echeances/${e.id}/rappel`, { method: 'PATCH', body: JSON.stringify({ date: d.toISOString() }) }), tr('سنذكّركم يوم {v0}.', { v0: fmtJM(d) }))
  }
  const analyser = () => lancer('analyser', async () => {
    try { await apiFetch(`/assistant/dossiers/${id}/analyser`, { method: 'POST', body: JSON.stringify({ force: true }) }); await refetch() }
    catch { toast(tr('تعذّر تحليل الملف الآن.'), 'error') }
  })

  // « مسار الملف » : fins de délais à venir (pointillés) puis événements mahakim
  const futurs = [...ouvertes].sort((a, b) => new Date(b.dateLimite).getTime() - new Date(a.dateLimite).getTime())
  const resumeIA = (resumeAutreLangue ? '' : dossier.resumeIA ?? '').split(/(?<=[.؟!])\s+/).map((s) => s.trim()).filter(Boolean)

  const ONGLETS: { k: Onglet; label: string; n?: number }[] = [
    { k: 'apercu', label: tr('نظرة عامة') },
    { k: 'procedures', label: tr('الإجراءات'), n: dossier.evenements.length },
    { k: 'delais', label: tr('الآجال'), n: ouvertes.length },
    { k: 'lies', label: tr('الملفات المرتبطة') },
    { k: 'travail', label: tr('ملف العمل') },
    { k: 'pieces', label: tr('المستندات') },
    { k: 'notes', label: tr('ملاحظات ومهام') },
    { k: 'documents', label: tr('الوثائق'), n: dossier.documents.length || undefined },
    { k: 'conversations', label: tr('المحادثات'), n: dossier.conversations.length || undefined },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <nav aria-label={tr('مسار التنقل')} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, color: '#5E6B67' }}>
        <Link href="/dossiers" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, textDecoration: 'none' }}>{tr('الملفات')}</Link><span aria-hidden>‹</span><span className="num" style={{ color: '#15201E' }}>{dossier.numeroDossier}</span>
      </nav>

      <section style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 10, background: '#FFFFFF', border: '1px solid #E4E0D6', borderBottom: 0, borderRadius: '14px 14px 0 0', padding: '8px 18px 6px', marginInlineStart: 24 }}>
          <span className="num" style={{ fontSize: 15, fontWeight: 700 }}>{dossier.numeroDossier}</span>
          <span style={{ width: 1, height: 14, background: '#E4E0D6' }} />
          <span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('رمز')}{' '}<span className="num">{dossier.codeRole}</span>{t.objet ? ` · ${motMahakim(t.objet)}` : ''}</span>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 20, padding: '24px 26px', display: 'flex', flexDirection: 'column', gap: 20, boxShadow: '0 1px 0 rgba(8,59,52,.04), 0 14px 30px -18px rgba(8,59,52,.28)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 18, alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {statut && <span style={{ fontSize: 13, fontWeight: 600, background: statut.bg, color: statut.fg, borderRadius: 999, padding: '4px 12px' }}>{statut.label}</span>}
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, background: '#EAF0F5', color: '#22476A', borderRadius: 999, padding: '0 6px 0 12px' }}>
                  <span className="sr-only">{tr('نوع القضية')}</span>
                  <select aria-label={tr('نوع القضية (يحدد الآجال)')} value={dossier.typeProcedure} disabled={occupe} onChange={(e) => changerProcedure(e.target.value)}
                    style={{ fontFamily: 'inherit', fontSize: 13, fontWeight: 600, color: '#22476A', background: 'transparent', border: 0, minHeight: 32, cursor: 'pointer' }}>
                    {Object.keys(PROCEDURE_AR).map((k) => <option key={k} value={k}>{labelProcedure(k)}</option>)}
                  </select>
                </label>
                {dossier.estActif === false && <span style={{ fontSize: 13, fontWeight: 600, background: '#F1EFEA', color: '#3B4A47', borderRadius: 999, padding: '4px 12px' }}>{tr('مؤرشف')}</span>}
              </div>
              <h1 style={{ margin: 0, fontSize: 30, fontWeight: 600, lineHeight: 1.3 }}>{titreA ? tx('{demandeur} ضد {defendeur}', { demandeur: <bdi lang="ar">{titreA}</bdi>, defendeur: <bdi lang="ar">{titreB}</bdi> }) : typeSousTitre || <span className="num">{dossier.numeroDossier}</span>}</h1>
              {titreA && typeSousTitre && <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#0B4A40' }}>{typeSousTitre}</p>}
              <p style={{ margin: 0, fontSize: 16, color: '#3B4A47', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                {t.objet && <span>{motMahakim(t.objet)} ·</span>}
                {dossier.roleClient !== 'INCONNU' && !editRole ? (
                  <>{tr('موكلكم:')}{' '}<strong style={{ color: '#15201E' }}>{client || (dossier.roleClient === 'DEMANDEUR' ? tr('المدعي') : tr('المدعى عليه'))}</strong> ({dossier.roleClient === 'DEMANDEUR' ? tr('مدعٍ') : tr('مدعى عليه')})
                    <button type="button" onClick={() => setEditRole(true)} style={LIEN_EDIT}>{tr('تعديل')}</button></>
                ) : (
                  <span className={dossier.roleClient === 'INCONNU' ? 'mp-role-manquant' : undefined} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}><strong style={{ color: '#15201E' }}>{dossier.roleClient === 'INCONNU' ? tr('اختاروا صفة موكلكم: هي التي تحدد آجالكم') : tr('موكلكم في هذا الملف:')}</strong><Choix options={[['DEMANDEUR', tr('مدعٍ')], ['DEFENDEUR', tr('مدعى عليه')]]} valeur={dossier.roleClient} onPick={(v) => choisirRole(v as RoleClient)} attente={cle?.startsWith('role:') ? cle.slice(5) : null} />
                    {editRole && <button type="button" onClick={() => setEditRole(false)} style={LIEN_EDIT}>{tr('إلغاء')}</button>}
                    {editRole && <span style={{ flexBasis: '100%', fontSize: 13, color: '#5E6B67' }}>{tr('تغيير الصفة يعيد تصنيف الآجال: ما كان «عليكم» قد يصبح «على الخصم».')}</span>}</span>
                )}
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button type="button" disabled={occupe} aria-busy={cle === 'scraper'} onClick={() => action('scraper', () => apiFetch(`/dossiers/${id}/scraper`, { method: 'POST' }), tr('بدأ التحديث من محاكم.'))} style={{ ...BTN, gap: 8, fontSize: 15 }}>
                <Attente actif={cle === 'scraper'} texte={tr('جارٍ الطلب…')} sombre><RefreshCw size={18} aria-hidden />{tr('تحديث من محاكم')}</Attente>
              </button>
              {peutArchiver && (
              <button type="button" aria-label={dossier.estActif === false ? tr('استرجاع الملف') : tr('أرشفة الملف')} title={dossier.estActif === false ? tr('استرجاع') : tr('أرشفة')}
                disabled={occupe} aria-busy={cle === 'archive'}
                onClick={() => action('archive', () => apiFetch(`/dossiers/${id}/${dossier.estActif === false ? 'restaurer' : 'archiver'}`, { method: 'PATCH' }), dossier.estActif === false ? tr('استُرجع الملف.') : tr('أُرشف الملف.'))}
                style={{ ...BTN, padding: 0, width: 44, justifyContent: 'center', borderRadius: '50%' }}>
                <Attente actif={cle === 'archive'} sombre>{dossier.estActif === false ? <ArchiveRestore size={18} aria-hidden /> : <Archive size={18} aria-hidden />}</Attente>
              </button>)}
              {peutIA && <Link className="mp-action" href={`/documents?dossier=${dossier.id}`} style={{ ...BTN, gap: 8, fontSize: 15, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, padding: '0 18px' }}>{offre.ia ? <FileText size={18} aria-hidden /> : <Lock size={17} aria-hidden />}{tr('تحرير وثيقة')}</Link>}
            </div>
          </div>
          <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 16, borderTop: '1px solid #EEEAE1', paddingTop: 18 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><dt style={{ fontSize: 13, color: '#5E6B67' }}>{tr('المحكمة')}</dt><dd style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{tribunalAr(dossier.tribunal)}</dd></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><dt style={{ fontSize: 13, color: '#5E6B67' }}>{tr('آخر إجراء')}</dt><dd style={{ margin: 0, fontSize: 15, fontWeight: 600, overflowWrap: 'anywhere' }}>{dernier ? <>{acteLisible(dernier.texteArabe, dernier.typeEvenement)} · <span className="num">{fmtDate(dernier.datePublicationGreffe)}</span></> : '—'}</dd></div>
            {jugement && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><dt style={{ fontSize: 13, color: '#5E6B67' }}>{tr('التبليغ')}</dt>
                <dd style={{ margin: 0, fontSize: 15, fontWeight: 600, color: jugement.dateNotification ? '#15201E' : '#7A4E06' }}>
                  {jugement.dateNotification ? <span className="num">{fmtDate(jugement.dateNotification)}</span> : <a href={`#jug-${jugement.id}`} onClick={() => setOnglet('apercu')} style={{ color: '#7A4E06' }}>{tr('لم يُسجَّل بعد · سجّلوه أسفله')}</a>}
                </dd>
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><dt style={{ fontSize: 13, color: '#5E6B67' }}>{tr('آخر مزامنة')}</dt><dd style={{ margin: 0, fontSize: 15, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: dossier.derniereVerif ? '#2E8B6E' : '#8C877C' }} />{dossier.derniereVerif ? <>{fmtJM(dossier.derniereVerif) === fmtJM(new Date()) ? tr('اليوم') : <span className="num">{fmtDate(dossier.derniereVerif)}</span>} <span className="num">{heure(dossier.derniereVerif)}</span></> : tr('لم تتم بعد')}</dd></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><dt style={{ fontSize: 13, color: '#5E6B67' }}>{tr('مراجعة محاكم')}</dt>
              <dd style={{ margin: 0 }}><SelectFrequence aria-label={tr('وتيرة مراجعة الملف على محاكم')} title={aideFrequence()} className="mp-input" valeur={dossier.frequenceVerif} disabled={occupe} onChange={changerFrequence} style={{ minHeight: 44, fontSize: 15, fontWeight: 600, maxWidth: 280 }} />
                {!!dossier.frequenceVerif && dossier.frequenceVerif > 24 && <span style={{ display: 'block', marginTop: 4, fontSize: 13, color: '#5E6B67', lineHeight: 1.6 }}>{aideFrequence()}</span>}</dd></div>
          </dl>
        </div>
      </section>

      {dossier.introuvableAt && !dossier.derniereVerif && dossier.estActif !== false && (
        <section role="status" style={{ background: '#FBF1EF', border: '1px solid #F0C9C2', borderRadius: 16, padding: '16px 18px', fontSize: 15, lineHeight: 1.7, color: '#3B4A47' }}>
          <strong style={{ display: 'block', fontSize: 17, fontWeight: 600, color: '#6E1D14' }}>{tr('لم نجد هذا الملف على محاكم')}</strong>
          {tr('تحققوا من الرقم والمحكمة. إن كانا صحيحين فقد يكون الملف لم يُنشر بعد: نعيد البحث تلقائياً ونبلغكم فور ظهوره. وإن كان فيهما خطأ، أرشفوا هذا الملف وأضيفوه من جديد بالمعطيات الصحيحة.')}
        </section>
      )}

      <div role="tablist" aria-label={tr('أقسام الملف')} style={{ display: 'flex', gap: 4, borderBottom: '1px solid #E4E0D6', overflowX: 'auto' }}>
        {ONGLETS.map((o) => (
          <button key={o.k} type="button" role="tab" aria-selected={onglet === o.k} onClick={() => setOnglet(o.k)}
            style={{ fontFamily: 'inherit', fontSize: 15, fontWeight: onglet === o.k ? 600 : 400, background: 'transparent', color: onglet === o.k ? '#15201E' : '#3B4A47', border: 0, borderBottom: onglet === o.k ? '3px solid var(--mp-action)' : '3px solid transparent', padding: '12px 16px', minHeight: 44, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            {o.label}{o.n ? <> <span className="num">{o.n}</span></> : null}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
        <div style={{ flex: '999 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 24 }}>
          {(onglet === 'apercu' || onglet === 'delais') && <>
            {jugement && (
              <JugementCarte key={`${jugement.id}-${jugement.dateNotification ?? ''}`} dossierId={dossier.id} jugement={jugement}
                suggestion={dossier.notificationSuggeree?.[jugement.id] ?? null} roleConnu={dossier.roleClient !== 'INCONNU'} onChange={refetch} />
            )}

            <section style={CARD}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <h2 style={H2}>{tr('عليكم')}</h2>
                <button type="button" aria-expanded={rappelOuvert} onClick={() => setRappelOuvert((v) => !v)} style={{ ...BTN, gap: 6, fontSize: 14 }}><BellPlus size={16} aria-hidden />{tr('إضافة تذكير')}</button>
              </div>
              {rappelOuvert && (
                <form onSubmit={ajouterRappel} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end', background: '#F5F3EE', borderRadius: 14, padding: 14 }}>
                  <label className="mp-field" style={{ flex: '2 1 220px' }}>{tr('ماذا نذكّركم به؟')}
                    <input className="mp-input" required maxLength={200} value={rappel.titre} onChange={(e) => setRappel((r) => ({ ...r, titre: e.target.value }))} placeholder={tr('مثلاً: إيداع مذكرة الجواب')} />
                  </label>
                  <label className="mp-field" style={{ flex: '1 1 160px' }}>{tr('اليوم')}
                    <ChampDate className="mp-input num" required min={new Date().toISOString().slice(0, 10)} value={rappel.date} onChange={(v) => setRappel((r) => ({ ...r, date: v }))} />
                  </label>
                  <button type="submit" className="mp-action" disabled={occupe} aria-busy={cle === 'rappel-manuel'} style={{ ...BTN, minHeight: 48, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}>
                    <Attente actif={cle === 'rappel-manuel'} texte={tr('جارٍ الحفظ…')}>{tr('حفظ التذكير')}</Attente>
                  </button>
                </form>
              )}
              {aAgir.length === 0 ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#F5F3EE', borderRadius: 14, padding: '14px 16px' }}>
                  <span style={{ flex: 'none', width: 36, height: 36, borderRadius: '50%', background: '#E3F0EC', color: '#0E5A4E', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Check size={18} aria-hidden /></span>
                  <span style={{ fontSize: 15, color: '#3B4A47' }}>{jugement && !jugement.dateNotification ? tr('لا أجل محسوب بعد: آجال الطعن تبدأ بتسجيل تاريخ التبليغ أعلاه.') : <>{tr('لا أجل عليكم في هذا الملف.')}{aSurveiller.length > 0 ? tr(' الطعن بيد الخصم.') : ''}</>}</span>
                </div>
              ) : aAgir.map((e) => <DeadlineCard key={e.id} e={e} tribunalAr={tribunalAr} onComplete={complete} onBasculer={basculer} attente={cle === `camp:${e.id}`} />)}
            </section>

            {aSurveiller.length > 0 && (
              <section style={{ ...CARD, border: '1.5px dashed #8C877C' }}>
                <h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 8 }}><EyeIcon size={20} />{tr('تحت المراقبة · آجال الخصم')}</h2>
                {aSurveiller.map((e) => <WatchRow key={e.id} e={e} partie={adverse || undefined} onBasculer={basculer} attente={cle === `camp:${e.id}`} />)}
                {dernierSurv && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between', background: '#E3F0EC', borderRadius: 14, padding: 16 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                      <strong style={{ fontSize: 15, fontWeight: 600, color: '#0B4A40' }}>{tr('بعد')}{' '}<span className="num">{fmtJM(dernierSurv.dateLimite)}</span>{' '}{tr('دون طعن: الحكم نهائي')}</strong>
                      <span style={{ fontSize: 14, color: '#23443C' }}>{tr('الخطوة التالية: طلب الصيغة التنفيذية وفتح ملف التنفيذ.')}</span>
                    </div>
                    <button className="mp-action" type="button" disabled={occupe} aria-busy={cle === 'rappel'} onClick={() => rappeler(dernierSurv)} style={{ ...BTN, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}>
                      <Attente actif={cle === 'rappel'} texte={tr('جارٍ الحفظ…')}>{tr('ذكّروني يوم')}{' '}<span className="num">{fmtJM(new Date(new Date(dernierSurv.dateLimite).getTime() + JOUR_MS))}</span></Attente>
                    </button>
                  </div>
                )}
              </section>
            )}
          </>}

          {onglet === 'lies' && <>
            <DossiersLies key={dossier.id} dossierId={dossier.id} enAppel={!!dossier.estCourAppel} />
            <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <TitreCarte Icon={ShieldCheck} ton="bleu">{tr('التنفيذ على شركة التأمين')}</TitreCarte>
              <SuivisListe type="ASSURANCE" dossierId={dossier.id} />
            </section>
          </>}
          {onglet === 'pieces' && (
            <section style={CARD}>
              <h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={FolderArchive} taille={36} />{tr('مستندات الملف')}</h2>
              <PiecesDossier dossierId={dossier.id} />
            </section>
          )}
          {onglet === 'notes' && (
            <section style={CARD}>
              <h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={NotebookPen} ton="bleu" taille={36} />{tr('ملاحظات ومهام')}</h2>
              <NotesDossier dossierId={dossier.id} />
            </section>
          )}

          {(onglet === 'apercu' || onglet === 'procedures') && (
            <section style={CARD}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}><h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={IcRoute} taille={36} />{tr('مسار الملف')}</h2><span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('المصدر: بوابة محاكم')}</span></div>
              {dossier.evenements.length === 0 && futurs.length === 0 ? <span style={{ fontSize: 14, color: '#5E6B67' }}>{tr('لا إجراءات مسجّلة بعد.')}</span> : (
                <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' }}>
                  {futurs.map((e) => (
                    <li key={e.id} style={{ display: 'flex', gap: 16 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 20 }}><span style={{ width: 14, height: 14, borderRadius: '50%', border: '2px dashed #8C877C', boxSizing: 'border-box', marginTop: 4 }} /><span style={{ flex: 1, width: 0, borderInlineStart: '2px dashed #E4E0D6' }} /></div>
                      <div style={{ flex: 1, paddingBottom: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span style={{ fontSize: 13, color: '#5E6B67' }}><span className="num">{fmtDate(e.dateLimite)}</span> · {quandFutur(e.dateLimite)}</span>
                        <span style={{ fontSize: 15, color: '#3B4A47' }}>{tr('نهاية')}{' '}{titreCourt(e)}{e.camp === 'SURVEILLER' ? tr(' الخصم') : tr(' (عليكم)')}</span>
                      </div>
                    </li>
                  ))}
                  {(onglet === 'apercu' ? dossier.evenements.slice(0, 6) : dossier.evenements).map((ev, i, arr) => {
                    const nouveau = i === 0 && ev.estNouvel
                    const dernierItem = i === arr.length - 1
                    return (
                      <li key={ev.id} style={{ display: 'flex', gap: 16 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 20 }}>
                          <span style={{ width: 14, height: 14, borderRadius: '50%', marginTop: 4, ...(nouveau ? { background: '#0E5A4E', boxShadow: '0 0 0 4px #CDE5DD' } : { background: ev.dateAudience ? '#22476A' : '#4D5B57' }) }} />
                          {!dernierItem && <span style={{ flex: 1, width: 2, background: '#E4E0D6' }} />}
                        </div>
                        <div style={{ flex: 1, paddingBottom: dernierItem ? 0 : 20, display: 'flex', flexDirection: 'column', gap: nouveau ? 6 : 4 }}>
                          <span style={{ fontSize: 13, color: nouveau ? '#0B4A40' : '#5E6B67', fontWeight: nouveau ? 600 : 400 }}><span className="num">{fmtDate(ev.datePublicationGreffe)}</span>{nouveau ? tr(' · جديد') : ''}</span>
                          {nouveau ? <strong style={{ fontSize: 16, fontWeight: 600 }}><TexteMahakim texte={ev.texteArabe} type={ev.typeEvenement} /></strong> : <span style={{ fontSize: 15 }}><TexteMahakim texte={ev.texteArabe} type={ev.typeEvenement} /></span>}
                          {ev.dateAudience && <span style={{ fontSize: 13, color: '#22476A' }}>{tr('الجلسة:')}{' '}{jourSemaine(ev.dateAudience)} <span className="num">{fmtDate(ev.dateAudience)}{heure(ev.dateAudience) ? ` · ${heure(ev.dateAudience)}` : ''}</span></span>}
                          {estJugement(ev.typeEvenement) && ev.natureJugement && <span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('صنّفه ملفاتي:')}{' '}<strong style={{ color: '#15201E', fontWeight: 600 }}>{tr('حكم')}{' '}{ev.natureJugement === 'DEFAUT' ? tr('غيابي') : tr('حضوري')}</strong></span>}
                        </div>
                      </li>
                    )
                  })}
                </ol>
              )}
              {onglet === 'apercu' && dossier.evenements.length > 6 && <button type="button" onClick={() => setOnglet('procedures')} style={{ ...BTN, alignSelf: 'flex-start' }}>{tr('كل الإجراءات (')}<span className="num">{dossier.evenements.length}</span>)</button>}
            </section>
          )}

          {onglet === 'procedures' && <>
            {dossier.rawData?.infosCarte && Object.keys(dossier.rawData.infosCarte).length > 0 && (
              <section style={CARD}>
                <h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={IdCard} taille={36} />{tr('بطاقة الملف')}</h2>
                <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px 24px' }}>
                  {Object.entries(dossier.rawData.infosCarte).map(([k, v]) => <div key={k}><dt style={{ fontSize: 13, color: '#5E6B67' }}>{motMahakim(k)}</dt><dd style={{ margin: 0, fontSize: 15 }}>{v ? valeurMahakim(v) : '—'}</dd></div>)}
                </dl>
              </section>
            )}
            {parties.length > 0 && <Tableau titre={tr('لائحة الأطراف')} entetes={[tr('الصفة'), tr('اسم الطرف'), tr('المحامون'), tr('المفوضون القضائيون'), tr('الوكلاء'), tr('الممثلون القانونيون')]} lignes={parties.map((p) => [motMahakim(p.qualite ?? ''), p.nom, p.avocats, p.delegues, p.agents, p.representants].map(val))} />}
            {(dossier.rawData?.expertises ?? []).length > 0 && (
              <section style={CARD}><h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={Microscope} taille={36} />{tr('لائحة الخبرات')}</h2>{dossier.rawData!.expertises.map((x, i) => <div key={i} style={{ background: '#F5F3EE', borderRadius: 10, padding: 12, fontSize: 15 }}>{valeurMahakim(x)}</div>)}</section>
            )}
            {(dossier.rawData?.recours ?? []).length > 0 && <Tableau titre={tr('عرائض الطعن')} entetes={[tr('النوع'), tr('من طرف'), tr('تاريخ وضعه'), tr('رقمها'), tr('رقم الإرسال'), tr('تاريخ الإرسال'), tr('المحكمة')]} lignes={dossier.rawData!.recours.map((r) => [motMahakim(r.type ?? ''), motMahakim(r.partie ?? ''), r.dateDepot, r.numero, r.numeroEnvoi, r.dateEnvoi, motMahakim(r.tribunal ?? '')].map(val))} />}
          </>}

          {onglet === 'travail' && <PackDossier key={`${dossier.client?.id ?? ''}-${dossier.honorairesConvenusCentimes ?? ''}-${dossier.partieAdverse ?? ''}`} dossierId={dossier.id} />}

          {onglet === 'documents' && (
            <section style={CARD}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={Files} taille={36} />{tr('وثائق الملف')}</h2><Link href={`/documents?dossier=${dossier.id}`} style={{ ...BTN, background: '#0E5A4E', color: '#FFFFFF', border: 0 }}>{tr('+ وثيقة')}</Link></div>
              {dossier.documents.length === 0 ? <EtatVide Icon={FileText} texte={tr('لا وثائق بعد لهذا الملف.')} action={<Link href={`/documents?dossier=${dossier.id}`} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 16px', borderRadius: 12, border: '1px solid #CDE5DD', background: '#E3F0EC', color: '#0E5A4E', fontWeight: 600, fontSize: 14, textDecoration: 'none' }}>{tr('صياغة وثيقة للملف')}</Link>} /> : dossier.documents.map((d) => <DocLigne key={d.id} d={d} />)}
            </section>
          )}

          {onglet === 'conversations' && (
            <section style={CARD}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={MessagesSquare} taille={36} />{tr('محادثات المساعد حول الملف')}</h2><Link href={`/assistant?dossier=${dossier.id}`} style={{ ...BTN, background: '#0E5A4E', color: '#FFFFFF', border: 0 }}>{tr('سؤال جديد')}</Link></div>
              {dossier.conversations.length === 0 ? <EtatVide Icon={MessageSquare} texte={tr('لا محادثات بعد حول هذا الملف.')} action={<Link href={`/assistant?dossier=${dossier.id}`} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 16px', borderRadius: 12, border: '1px solid #CDE5DD', background: '#E3F0EC', color: '#0E5A4E', fontWeight: 600, fontSize: 14, textDecoration: 'none' }}>{tr('سؤال للمساعد')}</Link>} /> : dossier.conversations.map((c) => (
                <Link key={c.id} href={`/assistant?conversation=${c.id}`} style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#15201E', padding: 10, borderRadius: 10, background: '#F5F3EE', minHeight: 44, boxSizing: 'border-box', textDecoration: 'none' }}>
                  <MessageSquare size={18} color="#0E5A4E" aria-hidden /><span style={{ flex: 1, fontSize: 14 }}>{c.titre}</span><span className="num" style={{ fontSize: 12, color: '#5E6B67' }}>{fmtJM(c.updatedAt)}</span>
                </Link>
              ))}
            </section>
          )}
        </div>

        <div style={{ flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 24 }}>
          {peutIA && (
          <section style={{ background: '#083B34', color: '#CFE5DD', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <h2 style={{ ...H2, color: '#FFFFFF' }}>{tr('قراءة الذكاء الاصطناعي')}</h2>
              {dossier.analyseAt && <span style={{ fontSize: 12, color: '#9FC9BE' }}>{ilYa(dossier.analyseAt)}</span>}
            </div>
            {resumeIA.length > 0 ? (
              <ul style={{ margin: 0, padding: 0, paddingInlineStart: 18, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, lineHeight: 1.7 }}>
                {resumeIA.slice(0, 5).map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            ) : <span style={{ fontSize: 14, lineHeight: 1.7 }}>{!offre.ia ? tr('ملخص الملف في نقاط، وضعه الحالي، والخطوة التالية.') : relecture ? tr('جارٍ التحليل…') : tr('لم يُحلَّل هذا الملف بعد.')}</span>}
            <span style={{ fontSize: 12, color: '#9FC9BE', borderTop: '1px solid #1F5A4E', paddingTop: 10 }}>{tr('تحليل إرشادي لا يغني عن مراجعة الوثائق الأصلية.')}</span>
            {!offre.ia ? <LienVerrou style={{ alignSelf: 'flex-start' }}>{tr('تحليل الملف')}</LienVerrou> : <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <Link href={`/assistant?dossier=${dossier.id}`} style={{ ...BTN, flex: '1 1 160px', justifyContent: 'center', background: '#F5F3EE', color: '#083B34', border: 0 }}>{tr('اسأل عن هذا الملف')}</Link>
              <button type="button" onClick={analyser} disabled={occupe || relecture} aria-busy={cle === 'analyser'} style={{ ...BTN, background: 'transparent', color: '#FFFFFF', border: '1px solid #6E9C90' }}>
                <Attente actif={cle === 'analyser'} texte={tr('جارٍ التحليل…')}><Sparkles size={16} aria-hidden />{resumeIA.length ? tr('تحديث القراءة') : tr('تحليل الملف')}</Attente>
              </button>
            </div>}
          </section>)}

          {onglet === 'apercu' && <DossiersLies key={dossier.id} resume dossierId={dossier.id} enAppel={!!dossier.estCourAppel} onVoir={() => setOnglet('lies')} />}

          <ClientDossier dossierId={dossier.id} client={dossier.client ?? null} honorairesConvenusCentimes={dossier.honorairesConvenusCentimes ?? null}
            partieAdverse={dossier.partieAdverse ?? null} nomSuggere={client} adversaireSuggere={adverse} onChange={refetch} />

          {parties.length > 0 && (
            <section style={{ ...CARD, padding: 20 }}>
              <h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={IcUsers} taille={36} />{tr('الأطراف')}</h2>
              {parties.slice(0, 4).map((p, i) => {
                const estClient = !!client && p.nom.includes(client.split(' ')[0] ?? '')
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ width: 40, height: 40, borderRadius: 12, background: estClient ? '#E3F0EC' : '#EEEAE1', color: estClient ? '#0B4A40' : '#3B4A47', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flex: 'none' }}>{p.nom.trim().replace(/^(شركة|مؤسسة|السيد|السيدة)\s+/, '').charAt(0) || tr('؟')}</span>
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}><strong style={{ fontSize: 15, fontWeight: 600 }}>{p.nom}</strong><span style={{ fontSize: 13, color: '#5E6B67' }}>{motMahakim(p.qualite ?? '')}{estClient ? tr(' · موكلكم') : client ? tr(' · الخصم') : ''}</span></div>
                  </div>
                )
              })}
            </section>
          )}

          <section style={{ ...CARD, padding: 20, gap: 12 }}>
            <h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={Share2} taille={36} />{tr('صفحة المتابعة للموكل')}</h2>
            <PartageClient dossierId={dossier.id} telephone={dossier.client?.telephone} />
          </section>

          <section style={{ ...CARD, padding: 20, gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={Files} taille={36} />{tr('الوثائق')}</h2><Link href={`/documents?dossier=${dossier.id}`} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 8px', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>{tr('+ وثيقة')}</Link></div>
            {dossier.documents.length === 0 ? <span style={{ fontSize: 14, color: '#5E6B67' }}>{tr('لا وثائق بعد.')}</span> : dossier.documents.slice(0, 4).map((d) => <DocLigne key={d.id} d={d} />)}
          </section>
        </div>
      </div>
    </div>
  )
}

function DocLigne({ d }: { d: { id: string; titre: string; statut: string; updatedAt: string } }) {
  return (
    <Link href={`/documents?id=${d.id}`} style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#15201E', padding: 10, borderRadius: 10, background: '#F5F3EE', minHeight: 44, boxSizing: 'border-box', textDecoration: 'none' }}>
      <FileText size={20} color="#0E5A4E" strokeWidth={1.8} aria-hidden />
      <span style={{ flex: 1, fontSize: 14 }}>{d.titre}</span>
      <span style={{ fontSize: 12, color: '#5E6B67' }}>{d.statut === 'FINALISE' ? tr('نهائية') : tr('مسودة')}</span>
    </Link>
  )
}

function Tableau({ titre, entetes, lignes }: { titre: string; entetes: string[]; lignes: string[][] }) {
  return (
    <section style={CARD}>
      <h2 style={H2}>{titre}</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', minWidth: 620, borderCollapse: 'collapse', fontSize: 14 }}>
          <thead><tr>{entetes.map((h) => <th key={h} style={{ fontSize: 13, fontWeight: 600, color: '#5E6B67', textAlign: 'start', padding: '10px 12px', borderBottom: '1px solid #E4E0D6', whiteSpace: 'nowrap' }}>{h}</th>)}</tr></thead>
          <tbody>{lignes.map((l, i) => <tr key={i}>{l.map((c, j) => <td key={j} style={{ padding: '10px 12px', borderBottom: '1px solid #EEEAE1', fontWeight: j === 1 ? 600 : 400 }}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </section>
  )
}
