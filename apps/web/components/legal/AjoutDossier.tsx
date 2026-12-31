'use client'
import { heure } from '@/components/legal/DeadlineCard'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Search } from 'lucide-react'
import Link from 'next/link'
import { useAuth, aDroit } from '@/hooks/useAuth'
import { labelProcedure, PROCEDURE_AR } from '@/lib/labels'
import { apiFetch, rechercherDossier, SearchResultPayload } from '@/lib/api'
import { useApi } from '@/hooks/useApi'
import { erreurAr } from '@/lib/erreurs'
import { InfoGrid } from '@/components/legal/InfoGrid'
import { EventsTimeline } from '@/components/legal/EventsTimeline'
import { PartiesTable } from '@/components/legal/PartiesTable'
import { AppealsTable } from '@/components/legal/AppealsTable'
import { RelatedFilesTable } from '@/components/legal/RelatedFilesTable'
import type { RoleClient } from '@/components/legal/DeadlineCard'
import { Attente, EtapesAttente } from '@/components/ui/Chargement'
import { feter } from '@/components/aide/confettis'
import { t as tr, langueCourante } from '@/lib/langue'
import { nomFrancais, villeFrancaise } from '@/lib/juridictions/noms'
import { acteLisible, motMahakim, valeurMahakim } from '@/lib/mahakimFr'

const CSS = `
.mp-add input,.mp-add select{font-family:inherit;font-size:16px;color:#15201E;background:#FFFFFF;border:1px solid #8C877C;border-radius:10px;min-height:48px;padding:0 14px;box-sizing:border-box;width:100%;outline:none}
.mp-add input:focus-visible,.mp-add select:focus-visible{border-color:#0E5A4E;outline:2px solid #0E5A4E;outline-offset:0}
.mp-add label{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600}
`
type Juridictions = { type: string; libelle: string; procedure?: string; cours: { nom: string; tribunaux: string[] | null }[] }

/** « 2026/1201/845 », « 2026-1201-845 », « ٢٠٢٦/١٢٠١/٨٤٥ » ou « 845/1201/2026 » → { annee, code, numero } */
export function lireNumeroComplet(v: string): { annee: string; code: string; numero: string } | null {
  const t = v.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06F0))
  const m = t.match(/\d+/g)
  if (!m || m.length !== 3) return null
  let [a, b, c] = m
  if (c.length === 4 && a.length !== 4) [a, c] = [c, a] // saisi à l'envers (numéro/code/année)
  if (!/^(19|20)\d{2}$/.test(a) || !/^\d{4}$/.test(b) || !/^\d{1,8}$/.test(c)) return null
  return { annee: a, code: b, numero: c }
}

const BTN_P: React.CSSProperties = { fontFamily: 'inherit', fontSize: 16, fontWeight: 600, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, borderRadius: 999, padding: '0 26px', minHeight: 50, cursor: 'pointer' }  // + className="mp-action" (survol, appui)
const BTN_S: React.CSSProperties = { fontFamily: 'inherit', fontSize: 15, fontWeight: 600, background: '#FFFFFF', color: '#15201E', border: '1px solid #8C877C', borderRadius: 999, padding: '0 20px', minHeight: 48, cursor: 'pointer' }

/** Une question du formulaire : numérotée, cochée une fois remplie, fermée tant que la précédente n'a pas de réponse. */
function Etape({ n, titre, fait, ouverte, children }: { n: number; titre: string; fait: boolean; ouverte: boolean; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`aj-${n}`} style={{ display: 'flex', flexDirection: 'column', gap: 12, opacity: ouverte ? 1 : 0.55 }}>
      <h2 id={`aj-${n}`} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 12, fontSize: 18, fontWeight: 600 }}>
        <span className="num" aria-hidden style={{ flex: 'none', width: 34, height: 34, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, transition: 'background .25s', ...(fait ? { background: '#0E5A4E', color: '#FFFFFF' } : { background: ouverte ? '#FEF0DC' : '#EEEAE1', color: '#15201E' }) }}>{fait ? <Check size={18} strokeWidth={2.8} /> : n}</span>
        {titre}
      </h2>
      {ouverte && <div className="mp-fade" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{children}</div>}
    </section>
  )
}

/** Les trois parties du numéro se remplissent pendant la saisie : on voit tout de suite ce qui manque. */
function Morceaux({ valeur }: { valeur: string }) {
  const lu = lireNumeroComplet(valeur)
  const brut = valeur.match(/[\d٠-٩]+/g) ?? []
  const parts = [[tr('السنة'), lu?.annee ?? brut[0]], [tr('الرمز'), lu?.code ?? brut[1]], [tr('الرقم'), lu?.numero ?? brut[2]]] as const
  const erreur = brut.length >= 3 && !lu
  return (
    <>
      <div dir="ltr" aria-hidden style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        {parts.map(([l, v], i) => (
          <span key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, padding: '8px 4px', borderRadius: 12, fontSize: 13, transition: 'background .2s', background: lu ? '#E3F0EC' : v ? '#FEF0DC' : '#F5F3EE', color: '#3B4A47' }}>
            <strong className="num" style={{ fontSize: 17, minHeight: 26, color: '#15201E' }}>{v ?? '···'}</strong>{l}
          </span>
        ))}
      </div>
      {erreur && <span role="alert" style={{ fontSize: 14, fontWeight: 600, color: '#9B2C20' }}>{tr('اكتبوا الرقم كاملاً بثلاثة أجزاء: السنة/الرمز/الرقم، مثلاً 2025/1201/1487.')}</span>}
    </>
  )
}

/**
 * Ajout d'un dossier (maquette « أضيفوا أول ملف ») : numéro en 3 champs, cour d'appel,
 * tribunal de première instance facultatif, rôle du client, puis recherche live sur mahakim.
 */
export function AjoutDossier({ titre = tr('أضيفوا ملفاً'), sousTitre = tr('اكتبوا الرقم كما يظهر على بوابة محاكم. سنجلب مسار الملف ونحسب آجاله خلال دقائق.'), onAjoute, onAnnuler }: {
  titre?: string; sousTitre?: string; onAjoute: (id: string) => void; onAnnuler?: () => void
}) {
  const [annee, setAnnee] = useState(String(new Date().getFullYear()))
  const [codeRole, setCodeRole] = useState('')
  const [numero, setNumero] = useState('')
  const [courAppel, setCourAppel] = useState('')
  const [tribunalPrimaire, setTribunalPrimaire] = useState('')
  const [role, setRole] = useState<RoleClient>('INCONNU')
  const [titreAffaire, setTitreAffaire] = useState('')
  // Numéro en un seul champ (M-01) : collé tel qu'il apparaît sur mahakim
  const [numeroComplet, setNumeroComplet] = useState('')
  const [typeProcedure, setTypeProcedure] = useState('')
  const [rechercheTribunal, setRechercheTribunal] = useState('')
  const [liste, setListe] = useState(false) // tribunal choisi dans les listes plutôt que par la recherche
  const [clientId, setClientId] = useState('')
  const [manuel, setManuel] = useState(false)
  const [parties, setParties] = useState({ demandeur: '', defendeur: '', objet: '' })
  const [existant, setExistant] = useState<string | null>(null)
  const { user } = useAuth()
  const { data: clients } = useApi<{ id: string; nom: string }[]>(aDroit(user, 'CRM') ? '/clients' : null, [])
  const [searching, setSearching] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [erreur, setErreur] = useState('')
  const [resultat, setResultat] = useState<SearchResultPayload | null>(null)
  const abort = useRef<AbortController | null>(null)

  useEffect(() => () => abort.current?.abort(), [])
  // Juridictions proposées par mahakim POUR CE CODE (8xxx → commerce, 7xxx → administratif, 2xxx → pénal…)
  useEffect(() => {
    const n = lireNumeroComplet(numeroComplet)
    if (n) { setAnnee(n.annee); setCodeRole(n.code); setNumero(n.numero) } else { setCodeRole(''); setNumero('') }
  }, [numeroComplet])
  const codeComplet = /^\d{4}$/.test(codeRole)
  const { data: jur, loading: chargeJur } = useApi<Juridictions>(codeComplet ? `/tribunaux/juridictions?code=${codeRole}` : null, [codeRole])
  const ca = useMemo(() => jur?.cours.find((c) => c.nom === courAppel), [jur, courAppel])
  // Nouveau type de code (ex. 1201 → 8210) : l'ancien choix n'existe plus dans la liste
  useEffect(() => {
    if (jur && courAppel && !jur.cours.some((c) => c.nom === courAppel)) { setCourAppel(''); setTribunalPrimaire('') }
  }, [jur, courAppel])
  // Type d'affaire proposé d'après le code, à confirmer (il fixe les délais : 15 j en commercial, 30 j en civil…)
  useEffect(() => { if (jur?.procedure) setTypeProcedure(jur.procedure) }, [jur?.procedure])
  // Recherche d'une juridiction dans TOUTES les cours (M-03) : on tape « سلا » et on trouve le tribunal et sa cour
  const fr = langueCourante() === 'fr'
  // Interface française : nom usuel (« Cour d’appel de Casablanca »), tri alphabétique ; recherche en arabe ou en français
  const nomJur = (x: string) => (fr && nomFrancais(x)) || x
  const coursTriees = useMemo(() => [...(jur?.cours ?? [])].sort((a, b) => fr
    ? (villeFrancaise(a.nom) ?? a.nom).localeCompare(villeFrancaise(b.nom) ?? b.nom, 'fr')
    : a.nom.localeCompare(b.nom, 'ar')), [jur, fr])
  const choixTribunaux = useMemo(() => (jur?.cours ?? []).flatMap((c) => [
    { cour: c.nom, tribunal: '', libelle: nomJur(c.nom), cle: `${c.nom} ${villeFrancaise(c.nom) ?? ''}` },
    ...(c.tribunaux ?? []).map((t) => ({ cour: c.nom, tribunal: t, libelle: fr ? `${nomJur(t)} — ${nomJur(c.nom)}` : `${t} — ${c.nom.replace(/^محكمة ال[اإ]ستئناف\s*/, 'استئنافية ')}`, cle: `${t} ${villeFrancaise(t) ?? ''}` })),
  ]), [jur, fr]) // eslint-disable-line react-hooks/exhaustive-deps
  const sansAccents = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  const trouves = useMemo(() => {
    const q = sansAccents(rechercheTribunal.trim())
    if (q.length < 2) return []
    return choixTribunaux.filter((x) => sansAccents(`${x.libelle} ${x.cle}`).includes(q)).slice(0, 8)
  }, [rechercheTribunal, choixTribunaux])
  const nomTribunaux = jur?.type === 'commerce' ? tr('المحكمة التجارية') : jur?.type === 'administratif' ? tr('المحكمة الإدارية') : tr('المحكمة الابتدائية')
  const peutChercher = /^\d{4}$/.test(annee) && !!codeRole && !!numero && !!courAppel

  const chercher = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!peutChercher) { setErreur(tr('أكملوا رقم الملف واختاروا محكمة الاستئناف.')); return }
    if (role === 'INCONNU') { setErreur(tr('اختاروا صفة موكلكم (مدعٍ أو مدعى عليه): هي التي تحدد آجالكم.')); return }
    setErreur(''); setExistant(null)
    setSearching(true)
    setResultat(null)
    abort.current?.abort()
    const c = new AbortController()
    abort.current = c
    try {
      const r = await rechercherDossier(
        { anneeDossier: annee, codeRole, numeroDossier: numero, courAppel, tribunalPrimaire: tribunalPrimaire || undefined },
        { intervalMs: 2000, timeoutMs: 120000, signal: c.signal },
      )
      if (c.signal.aborted) return
      setResultat(r)
      if (r.trouve && r.titreAffaire && !titreAffaire) setTitreAffaire(r.titreAffaire)
    } catch (err: any) {
      if (c.signal.aborted || err?.message === 'Recherche annulée') return
      if (err?.status === 409 && err?.data?.dossierId) { setExistant(err.data.dossierId); setErreur(tr('هذا الملف مضاف من قبل في حسابكم.')) }
      else setErreur(erreurAr(err?.message) || tr('حدث خطأ أثناء البحث في محاكم.'))
    } finally {
      if (abort.current === c) abort.current = null
      setSearching(false)
    }
  }

  const ajouter = async () => {
    if (!resultat?.trouve && !manuel) return
    if (role === 'INCONNU') { setErreur(tr('اختاروا صفة موكلكم (مدعٍ أو مدعى عليه): هي التي تحدد آجالكم.')); return }
    if (manuel && (!parties.demandeur.trim() || !parties.defendeur.trim())) { setErreur(tr('اكتبوا اسم المدعي واسم المدعى عليه.')); return }
    setErreur(''); setExistant(null)
    setSubmitting(true)
    try {
      const commun = {
        anneeDossier: annee, codeRole, numeroDossier: numero, courAppel,
        tribunalPrimaire: tribunalPrimaire || undefined,
        roleClient: role,
        typeProcedure: typeProcedure || undefined,
        clientId: clientId || undefined,
      }
      const d = await apiFetch<{ id: string }>('/dossiers', {
        method: 'POST',
        body: JSON.stringify(manuel
          ? { ...commun, saisieManuelle: true, demandeur: parties.demandeur.trim(), defendeur: parties.defendeur.trim(), objet: parties.objet.trim() || undefined, evenements: [] }
          : {
            ...commun,
            titreAffaire: titreAffaire || undefined,
            evenements: resultat!.evenements,
            rawData: { infosCarte: resultat!.infosCarte, parties: resultat!.parties, expertises: resultat!.expertises, recours: resultat!.recours, dossiersLies: resultat!.dossiersLies, lus: resultat!.lus },
          }),
      })
      feter()
      onAjoute(d.id)
    } catch (err: any) {
      // Dossier déjà suivi : lien direct plutôt qu'une impasse (le formulaire reste rempli)
      if (err?.status === 409 && err?.data?.dossierId) { setExistant(err.data.dossierId); setErreur(tr('هذا الملف مضاف من قبل في حسابكم.')) }
      else setErreur(erreurAr(err.message))
    } finally {
      setSubmitting(false)
    }
  }

  // Création rapide : le numéro, le tribunal et la qualité du client suffisent ; mahakim donne les parties et le parcours ensuite
  const ajouterVite = async () => {
    if (!peutChercher) { setErreur(tr('اكتبوا رقم الملف واختاروا المحكمة أولاً.')); return }
    if (role === 'INCONNU') { setErreur(tr('اختاروا صفة موكلكم (مدعٍ أو مدعى عليه): هي التي تحدد آجالكم.')); return }
    setErreur(''); setExistant(null); setSubmitting(true)
    try {
      const d = await apiFetch<{ id: string }>('/dossiers', { method: 'POST', body: JSON.stringify({ anneeDossier: annee, codeRole, numeroDossier: numero, courAppel, tribunalPrimaire: tribunalPrimaire || undefined, roleClient: role, typeProcedure: typeProcedure || undefined, saisieManuelle: true }) })
      feter(); onAjoute(d.id)
    } catch (err: any) {
      if (err?.status === 409 && err?.data?.dossierId) { setExistant(err.data.dossierId); setErreur(tr('هذا الملف مضاف من قبل في حسابكم.')) }
      else setErreur(erreurAr(err.message))
    } finally { setSubmitting(false) }
  }

  const recommencer = () => { abort.current?.abort(); setResultat(null); setSearching(false); setManuel(false); setExistant(null) }
  const chiffres = (v: string, max: number) => v.replace(/\D/g, '').slice(0, max)
  const num = `${annee}/${codeRole}/${numero}`

  return (
    <div className="mp-add" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <style>{CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h1 style={{ margin: 0, fontSize: 30, fontWeight: 600, lineHeight: 1.3 }}>{titre}</h1>
        <p style={{ margin: 0, fontSize: 16, color: '#3B4A47', lineHeight: 1.7 }}>{sousTitre}</p>
      </div>

      {erreur && <div role="alert" style={{ background: '#FBF1EF', border: '1px solid #F0C9C2', borderRadius: 12, padding: '12px 14px', fontSize: 14, color: '#6E1D14', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        {erreur}{existant && <Link href={`/dossiers/${existant}`} style={{ fontWeight: 700, color: '#6E1D14' }}>{tr('فتح الملف')}</Link>}
      </div>}

      {searching ? (
        <div role="status" style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
            <div style={{ alignSelf: 'flex-start', background: '#F5F3EE', border: '1px solid #E4E0D6', borderBottom: 0, borderRadius: '12px 12px 0 0', padding: '6px 14px 4px', marginInlineStart: 16 }}><span className="num" style={{ fontSize: 13, fontWeight: 600, color: '#5E6B67' }}>{num}</span></div>
            <div aria-hidden style={{ border: '1px solid #E4E0D6', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="mp-skeleton" style={{ height: 14, width: '70%', borderRadius: 7, background: '#EEEAE1' }} />
              <div className="mp-skeleton" style={{ height: 12, width: '45%', borderRadius: 6, background: '#EEEAE1' }} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><div className="mp-skeleton" style={{ width: 44, height: 44, borderRadius: 12, background: '#EEEAE1' }} /><div className="mp-skeleton" style={{ flex: 1, height: 12, borderRadius: 6, background: '#EEEAE1' }} /></div>
            </div>
          </div>
          <EtapesAttente
            etapes={[{ texte: tr('الاتصال ببوابة محاكم'), des: 0 }, { texte: tr('البحث عن الملف في سجلات المحكمة'), des: 4 }, { texte: tr('قراءة مسار الملف والأطراف'), des: 15 }]}
            lent={{ des: 45, texte: tr('بوابة محاكم بطيئة الآن، ما زلنا ننتظر ردّها (حتى دقيقتين).') }} />
          <button type="button" onClick={recommencer} style={BTN_S}>{tr('إلغاء البحث')}</button>
        </div>
      ) : resultat?.trouve ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#E3F0EC', borderRadius: 14, padding: '14px 16px' }}>
            <span style={{ width: 32, height: 32, borderRadius: '50%', background: '#0E5A4E', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Check size={16} aria-hidden /></span>
            <span style={{ fontSize: 16, fontWeight: 600, color: '#0B4A40' }}>{tr('تم العثور على الملف')}{' '}<span className="num">{num}</span></span>
          </div>
          <label>{tr('موضوع القضية')}<input value={titreAffaire} onChange={(e) => setTitreAffaire(e.target.value)} placeholder={tr('مثال: شركة س ضد شركة ص — أداء')} /></label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <label>{tr('نوع القضية (يحدد الآجال)')}
              <select value={typeProcedure} onChange={(e) => setTypeProcedure(e.target.value)}>
                {Object.keys(PROCEDURE_AR).map((k) => <option key={k} value={k}>{labelProcedure(k)}</option>)}
              </select>
              <span style={{ fontSize: 13, fontWeight: 400, color: '#5E6B67' }}>{jur?.procedure ? tr('اقترحناه حسب رمز الملف: تأكدوا منه.') : tr('تأكدوا منه: أجل الاستئناف يختلف حسب نوع القضية.')}</span>
            </label>
            {clients && clients.length > 0 && (
              <label><span>{tr('الموكل')} <span style={{ fontWeight: 400, color: '#5E6B67' }}>{tr('(اختياري)')}</span></span>
                <select value={clientId} onChange={(e) => setClientId(e.target.value)}>
                  <option value="">{tr('بدون ربط الآن')}</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </select>
              </label>
            )}
          </div>

          {resultat.infosCarte && Object.keys(resultat.infosCarte).length > 0 && (
            <InfoGrid title={tr('بطاقة الملف')} columns={3} items={Object.entries(resultat.infosCarte).map(([label, value]) => ({ label: motMahakim(label), value: value ? valeurMahakim(value) : '—', arabic: true }))} />
          )}
          <EventsTimeline events={(resultat.evenements ?? []).map((ev: any) => ({
            date: new Date(ev.datePublication).toLocaleDateString('fr-MA'),
            time: ev.dateAudience ? heure(ev.dateAudience) || undefined : undefined,
            titreAr: acteLisible(ev.texteArabe),
            titreFr: ev.dateAudience ? tr('الجلسة: {v0}', { v0: new Date(ev.dateAudience).toLocaleDateString('fr-MA') }) : undefined,
          }))} />
          <PartiesTable parties={(resultat.parties ?? []) as any} />
          <AppealsTable recours={(resultat.recours ?? []) as any} />
          <RelatedFilesTable dossiers={(resultat.dossiersLies ?? []).map((d: any) => ({ numero: d.numeroDossier, tribunal: d.tribunal, type: d.type, dateInscription: d.dateInscription }))} />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, borderTop: '1px solid #EEEAE1', paddingTop: 18 }}>
            <button className="mp-action" type="button" onClick={ajouter} disabled={submitting} aria-busy={submitting} style={BTN_P}><Attente actif={submitting} texte={tr('جارٍ الإضافة وحساب الآجال…')}>{tr('إضافة ومتابعة')}</Attente></button>
            <button type="button" onClick={recommencer} disabled={submitting} style={BTN_S}>{tr('بحث جديد')}</button>
          </div>
        </div>
      ) : manuel ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ background: '#F5F3EE', borderRadius: 14, padding: '14px 16px', fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>
            {tr('إضافة يدوية للملف')}{' '}<span className="num">{num}</span>{'. '}{tr('نبحث عنه على محاكم تلقائياً كل بضع ساعات، ونكمل مساره وآجاله فور نشره، ونبلغكم.')}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <label>{tr('المدعي')}<input value={parties.demandeur} maxLength={140} onChange={(e) => setParties((p) => ({ ...p, demandeur: e.target.value }))} required /></label>
            <label>{tr('المدعى عليه')}<input value={parties.defendeur} maxLength={140} onChange={(e) => setParties((p) => ({ ...p, defendeur: e.target.value }))} required /></label>
            <label><span>{tr('الموضوع')} <span style={{ fontWeight: 400, color: '#5E6B67' }}>{tr('(اختياري)')}</span></span><input value={parties.objet} maxLength={140} placeholder={tr('مثال: أداء')} onChange={(e) => setParties((p) => ({ ...p, objet: e.target.value }))} /></label>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <label>{tr('نوع القضية (يحدد الآجال)')}
              <select value={typeProcedure} onChange={(e) => setTypeProcedure(e.target.value)}>
                {Object.keys(PROCEDURE_AR).map((k) => <option key={k} value={k}>{labelProcedure(k)}</option>)}
              </select>
              <span style={{ fontSize: 13, fontWeight: 400, color: '#5E6B67' }}>{jur?.procedure ? tr('اقترحناه حسب رمز الملف: تأكدوا منه.') : tr('تأكدوا منه: أجل الاستئناف يختلف حسب نوع القضية.')}</span>
            </label>
            {clients && clients.length > 0 && (
              <label><span>{tr('الموكل')} <span style={{ fontWeight: 400, color: '#5E6B67' }}>{tr('(اختياري)')}</span></span>
                <select value={clientId} onChange={(e) => setClientId(e.target.value)}>
                  <option value="">{tr('بدون ربط الآن')}</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </select>
              </label>
            )}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, borderTop: '1px solid #EEEAE1', paddingTop: 18 }}>
            <button className="mp-action" type="button" onClick={ajouter} disabled={submitting} aria-busy={submitting} style={BTN_P}><Attente actif={submitting} texte={tr('جارٍ الإضافة…')}>{tr('إضافة الملف')}</Attente></button>
            <button type="button" onClick={() => setManuel(false)} disabled={submitting} style={BTN_S}>{tr('رجوع')}</button>
          </div>
        </div>
      ) : (
        <form onSubmit={chercher} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {resultat && !resultat.trouve && (
            <div role="alert" style={{ background: '#FBF1EF', border: '1px solid #F0C9C2', borderRadius: 12, padding: '12px 14px', fontSize: 14, color: '#6E1D14', lineHeight: 1.6 }}>
              {/* Panne du portail ≠ dossier introuvable : ne pas faire douter l'avocat de son numéro */}
              {resultat.cause === 'juridiction'
                ? tr('هذه المحكمة غير متوفرة حالياً على بوابة محاكم. تحققوا من الرمز والمحكمة، ثم أعيدوا المحاولة.')
                : resultat.erreur
                ? tr('بوابة محاكم لا تستجيب حالياً. أعيدوا المحاولة بعد دقائق، رقم الملف ليس هو المشكل.')
                : tr('لم نجد هذا الملف على محاكم. تحققوا من السنة والرمز والرقم والمحكمة، ثم أعيدوا المحاولة.')}
              {resultat.cause !== 'juridiction' && (
                <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                  <span>{tr('ملف جديد لم يُنشر بعد على البوابة؟')}</span>
                  <button type="button" onClick={() => { setErreur(''); setManuel(true) }} style={{ ...BTN_S, minHeight: 44 }}>{tr('أضيفوه يدوياً ونتابعه')}</button>
                </div>
              )}
            </div>
          )}
          {/* Trois questions, l'une après l'autre : la suivante s'ouvre quand la précédente est remplie */}
          <Etape n={1} titre={tr('ما رقم الملف؟')} fait={codeComplet && !!numero} ouverte>
            <input inputMode="text" className="num" dir="ltr" autoComplete="off" autoFocus aria-label={tr('رقم الملف: السنة/الرمز/الرقم')} value={numeroComplet}
              placeholder="2025/1201/1487" onChange={(e) => setNumeroComplet(e.target.value.slice(0, 24))} style={{ textAlign: 'center', fontSize: 22, fontWeight: 600, letterSpacing: '.06em', minHeight: 60 }}
              aria-invalid={!!numeroComplet && !codeRole} />
            <Morceaux valeur={numeroComplet} />
            {jur && <span className="mp-fade" style={{ fontSize: 14, color: '#3B4A47' }}>{tr('نوع الملف حسب الرمز:')}{' '}<strong style={{ color: '#15201E' }}>{motMahakim(jur.libelle)}</strong></span>}
            {!codeRole && <span style={{ fontSize: 14, color: '#5E6B67', lineHeight: 1.6 }}>{tr('تجدونه على الاستدعاء، أو على بوابة محاكم.')}</span>}
          </Etape>

          <Etape n={2} titre={tr('في أي محكمة؟')} fait={!!courAppel} ouverte={codeComplet}>
            {chargeJur && !jur ? <span role="status" style={{ fontSize: 14, color: '#5E6B67' }}>{tr('جارٍ التحميل…')}</span>
              : courAppel && !liste ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, background: '#F1F8F5', border: '1px solid #CDE5DD', borderRadius: 14, padding: '10px 16px' }}>
                  <strong style={{ flex: 1, minWidth: 180, fontSize: 16, fontWeight: 600, color: '#0B4A40' }}>{nomJur(tribunalPrimaire || courAppel)}</strong>
                  <button type="button" onClick={() => { setCourAppel(''); setTribunalPrimaire('') }} style={{ ...BTN_S, minHeight: 44 }}>{tr('تغيير')}</button>
                </div>
              ) : <>
              <div style={{ position: 'relative' }}>
                <label>{tr('ابحثوا عن المحكمة بالمدينة')}
                  <span style={{ position: 'relative', display: 'block' }}>
                    <Search size={18} aria-hidden style={{ position: 'absolute', insetInlineStart: 14, top: 15, color: '#5E6B67' }} />
                    <input type="search" value={rechercheTribunal} onChange={(e) => setRechercheTribunal(e.target.value)} placeholder={tr('مثلاً: سلا، أكادير، الدار البيضاء')}
                      aria-controls="mp-trib-res" aria-expanded={trouves.length > 0} style={{ paddingInlineStart: 42 }} />
                  </span>
                </label>
                {trouves.length > 0 && (
                  <ul id="mp-trib-res" role="listbox" aria-label={tr('المحاكم المطابقة')} style={{ listStyle: 'none', margin: '6px 0 0', padding: 6, background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 2, boxShadow: '0 14px 30px -18px rgba(8,59,52,.28)' }}>
                    {trouves.map((x) => (
                      <li key={x.libelle} role="option" aria-selected={courAppel === x.cour && tribunalPrimaire === x.tribunal}>
                        <button type="button" onClick={() => { setCourAppel(x.cour); setTribunalPrimaire(x.tribunal); setRechercheTribunal(''); setListe(false) }}
                          style={{ fontFamily: 'inherit', fontSize: 15, textAlign: 'start', width: '100%', minHeight: 44, padding: '8px 12px', border: 0, borderRadius: 8, background: 'transparent', color: '#15201E', cursor: 'pointer' }}>{x.libelle}</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
                {liste ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <label>{tr('محكمة الاستئناف')}
              <select value={courAppel} onChange={(e) => { setCourAppel(e.target.value); setTribunalPrimaire('') }} required disabled={!jur}>
                <option value="">{!codeComplet ? tr('اكتبوا الرمز أولاً') : chargeJur ? tr('جارٍ التحميل…') : tr('اختاروا المحكمة')}</option>
                {coursTriees.map((c) => <option key={c.nom} value={c.nom}>{fr ? (villeFrancaise(c.nom) ?? c.nom) : c.nom.replace(/^محكمة ال[اإ]ستئناف\s*(ب(?=\S))?/, '')}</option>)}
              </select>
            </label>
            <label><span>{nomTribunaux} <span style={{ fontWeight: 400, color: '#5E6B67' }}>{tr('(اختياري)')}</span></span>
              <select value={tribunalPrimaire} onChange={(e) => setTribunalPrimaire(e.target.value)} disabled={!ca?.tribunaux?.length}>
                <option value="">{tr('الملف بمحكمة الاستئناف')}</option>
                {ca?.tribunaux?.map((t) => <option key={t} value={t}>{nomJur(t)}</option>)}
              </select>
            </label>
          </div>
                ) : <button type="button" onClick={() => setListe(true)} style={{ alignSelf: 'flex-start', fontFamily: 'inherit', fontSize: 15, fontWeight: 600, color: '#0E5A4E', background: 'none', border: 0, padding: 0, minHeight: 44, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 4 }}>{tr('أو اختاروا من اللائحة')}</button>}
              </>}
          </Etape>

          <Etape n={3} titre={tr('من هو موكلكم؟')} fait={role !== 'INCONNU'} ouverte={!!courAppel}>
            <div role="radiogroup" aria-required="true" aria-label={tr('موكلكم في هذا الملف')} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {(['DEMANDEUR', 'DEFENDEUR'] as const).map((r) => (
                <button key={r} type="button" role="radio" className="mp-choix" aria-checked={role === r} onClick={() => setRole(r)}
                  style={{ display: 'inline-flex', alignItems: 'center', fontFamily: 'inherit', fontSize: 17, fontWeight: 600, borderRadius: 14, padding: '0 22px', minHeight: 60, flex: '1 1 160px', cursor: 'pointer', ...(role === r ? { background: '#E3F0EC', color: '#0B4A40', border: '1.5px solid #0E5A4E' } : { background: '#FFFFFF', color: '#15201E', border: '1px solid #8C877C' }) }}>
                  <span aria-hidden className="mp-radio" />{r === 'DEMANDEUR' ? tr('مدعٍ') : tr('مدعى عليه')}
                </button>
              ))}
            </div>
            <span style={{ fontSize: 13, color: '#5E6B67', lineHeight: 1.6 }}>{tr('بفضل هذا نفرّق بين الآجال التي عليكم والآجال التي نراقبها على الخصم.')}</span>
          </Etape>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', borderTop: '1px solid #EEEAE1', paddingTop: 22 }}>
            {/* Toujours cliquable : un champ manquant est expliqué au clic (un bouton grisé ne dit pas pourquoi) */}
            <button className="mp-action" type="submit" disabled={searching} style={BTN_P}>{tr('البحث في محاكم')}</button>
            {/* Création rapide, et dossier pas encore publié (M-04) : enregistré tout de suite, lu sur mahakim ensuite */}
            <button type="button" disabled={submitting} aria-busy={submitting} onClick={ajouterVite} style={BTN_S}><Attente actif={submitting} texte={tr('جارٍ الإضافة…')} sombre>{tr('إضافة سريعة دون انتظار')}</Attente></button>
            {onAnnuler && <button type="button" onClick={onAnnuler} style={BTN_S}>{tr('إلغاء')}</button>}
            <span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('نقرأ المعطيات العمومية للملف فقط، دون حسابكم على البوابة.')}</span>
          </div>
        </form>
      )}
    </div>
  )
}
