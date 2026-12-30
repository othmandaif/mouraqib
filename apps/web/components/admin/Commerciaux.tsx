'use client'
// Administration › المندوبون التجاريون : comptes des commerciaux, récompenses à verser, liste à contacter, vidéos de formation.
import { useRef, useState } from 'react'
import { FileUp, GraduationCap, Handshake, KeyRound, ListPlus, Plus, Power, Receipt, Trash2, Upload, UserRound } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { confirmer } from '@/components/ui/confirmer'
import { EtatVide, IconeRonde, TitreCarte } from '@/components/ui/Visuels'
import { fmtDate } from '@/components/legal/DeadlineCard'
import { langueCourante, t as tr, tx } from '@/lib/langue'
import { FORMATION, srcVideo, videoDuFichier, type EtatFormation } from '@/components/commercial/programme'
import { CODES_ETAT, CarteFacture, Dh, ETATS, montant, type Etat, type Facture } from '@/components/commercial/commun'
import { Panneau, PanneauAcces, useEnvoi, type Acces } from './commun'

type Commercial = {
  id: string; prenom: string; nom: string; email: string; telephone: string | null; statut: string; derniereConnexion: string | null; formationFaite: string[]
  prospects: number; clients: number; payants: number; recompenseMois: number; aVerser: number
}

/** Commercial à qui revient la commission de ce client. Rien à l'écran tant qu'aucun commercial n'existe. */
export function ChoixCommercial({ valeur, onChange }: { valeur: string; onChange: (id: string) => void }) {
  const { data } = useApi<Commercial[]>('/admin/commerciaux')
  if (!data?.length) return null
  return (
    <label className="ad-l">{tr('المندوب التجاري (المكافأة)')}
      <select className="ad-in" value={valeur} onChange={(e) => onChange(e.target.value)}>
        <option value="">{tr('بلا مندوب')}</option>
        {data.filter((c) => c.statut === 'ACTIF' || c.id === valeur).map((c) => <option key={c.id} value={c.id}>{c.prenom} {c.nom}</option>)}
      </select>
    </label>
  )
}

export function OngletCommerciaux() {
  const { toast } = useToast()
  const { data, refetch } = useApi<Commercial[]>('/admin/commerciaux')
  const { enCours, envoyer } = useEnvoi()
  const [ajout, setAjout] = useState(false)
  const [detail, setDetail] = useState<Commercial | null>(null)
  const [acces, setAcces] = useState<Acces | null>(null)
  const reinitialiser = async (c: Commercial) => {
    if (!(await confirmer({ message: tr('إعادة تعيين كلمة مرور {prenom} {nom}؟', { prenom: c.prenom, nom: c.nom }), action: tr('إعادة التعيين') }))) return
    try { const r = await apiFetch<{ motDePasseProvisoire: string }>(`/admin/comptes/${c.id}/reinitialiser-mdp`, { method: 'POST' }); setAcces({ titre: tr('كلمة مرور مؤقتة'), prenom: c.prenom, telephone: c.telephone, email: c.email, mdp: r.motDePasseProvisoire }) }
    catch (e: any) { toast(erreurAr(e?.message), 'error') }
  }
  const basculer = async (c: Commercial) => {
    const actif = c.statut === 'ACTIF'
    if (actif && !(await confirmer({ message: tr('تعطيل حساب {prenom} {nom}؟ يُغلق دخوله فوراً، ويعود المحامون الذين يتابعهم إلى لائحة الاتصال. تبقى مكافآته محفوظة.', { prenom: c.prenom, nom: c.nom }), action: tr('تعطيل'), danger: true }))) return
    envoyer(async () => { await apiFetch(`/admin/comptes/${c.id}/${actif ? 'desactiver' : 'reactiver'}`, { method: 'POST', body: '{}' }); await refetch() }, actif ? tr('عُطّل الحساب.') : tr('أُعيد تفعيل الحساب.'))
  }
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }} aria-label={tr('المندوبون التجاريون')}>
      <button type="button" className="ad-btn p mp-action" style={{ minHeight: 44, alignSelf: 'flex-start' }} onClick={() => setAjout(true)}><Plus size={16} aria-hidden />{tr('مندوب جديد')}</button>
      {!data ? <div className="ad-card mp-skeleton" style={{ minHeight: 120 }} /> : data.length === 0 ? <div className="ad-card"><EtatVide Icon={Handshake} texte={tr('لا مندوبين بعد. أنشئوا حساباً وأرسلوا إليه معلومات الدخول.')} /></div>
        : <div className="ad-demandes">{data.map((c) => (
          <article key={c.id} className="ad-card" style={c.statut === 'ACTIF' ? undefined : { background: '#FAF8F4' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <IconeRonde Icon={UserRound} taille={44} />
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}><strong style={{ fontSize: 17, fontWeight: 600 }}>{c.prenom} {c.nom}</strong><span dir="ltr" style={{ fontSize: 13, color: '#5E6B67', textAlign: 'start' }}>{c.email}</span></div>
              {c.statut !== 'ACTIF' && <span style={{ fontSize: 12, fontWeight: 600, borderRadius: 999, padding: '3px 10px', background: '#F1EFEA', color: '#4D5B57' }}>{tr('معطّل')}</span>}
            </div>
            <dl className="ad-dl">
              <dt>{tr('محامون يتابعهم')}</dt><dd><span className="num">{c.prospects}</span></dd>
              <dt>{tr('الزبناء')}</dt><dd>{tx('{n}، منهم {p} يؤدون', { n: <span className="num">{c.clients}</span>, p: <span className="num">{c.payants}</span> })}</dd>
              <dt>{tr('مكافأة هذا الشهر')}</dt><dd><Dh c={c.recompenseMois} /></dd>
              <dt>{tr('للأداء')}</dt><dd><Dh c={c.aVerser} /></dd>
              <dt>{tr('التكوين')}</dt><dd><span className="num">{FORMATION.filter((m) => c.formationFaite.includes(m.code)).length} / {FORMATION.length}</span></dd>
              <dt>{tr('آخر دخول')}</dt><dd>{c.derniereConnexion ? <span className="num">{fmtDate(c.derniereConnexion)}</span> : tr('لم يدخل')}</dd>
            </dl>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 'auto' }}>
              <button type="button" className="ad-btn" onClick={() => setDetail(c)}><Receipt size={15} aria-hidden />{tr('الفواتير')}</button>
              {c.statut === 'ACTIF' && <button type="button" className="ad-btn" onClick={() => reinitialiser(c)}><KeyRound size={15} aria-hidden />{tr('كلمة مرور مؤقتة')}</button>}
              <button type="button" className="ad-btn" disabled={enCours} style={c.statut === 'ACTIF' ? { color: '#9B2C20' } : undefined} onClick={() => basculer(c)}><Power size={15} aria-hidden />{c.statut === 'ACTIF' ? tr('تعطيل') : tr('إعادة التفعيل')}</button>
            </div>
          </article>
        ))}</div>}
      <ListeAContacter />
      <VideosFormation />
      {ajout && <FormCommercial onFermer={() => setAjout(false)} onCree={(a) => { setAjout(false); setAcces(a); refetch() }} />}
      {detail && <Factures c={detail} onFermer={() => setDetail(null)} onVerse={refetch} />}
      {acces && <PanneauAcces acces={acces} onFermer={() => setAcces(null)} admin />}
    </section>
  )
}

function FormCommercial({ onFermer, onCree }: { onFermer: () => void; onCree: (a: Acces) => void }) {
  const [f, setF] = useState({ prenom: '', nom: '', email: '', telephone: '' })
  const { enCours, envoyer } = useEnvoi()
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const soumettre = (e: React.FormEvent) => {
    e.preventDefault()
    envoyer(async () => {
      const r = await apiFetch<{ motDePasseProvisoire: string }>('/admin/commerciaux', { method: 'POST', body: JSON.stringify(f) })
      onCree({ titre: tr('حساب المندوب جاهز'), prenom: f.prenom, telephone: f.telephone, email: f.email.trim().toLowerCase(), mdp: r.motDePasseProvisoire })
    }, tr('أُنشئ الحساب.'))
  }
  return (
    <Panneau titre={tr('مندوب جديد')} onFermer={onFermer}>
      <form onSubmit={soumettre} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="ad-g">
          <label className="ad-l">{tr('الاسم الشخصي')}<input className="ad-in" required minLength={2} value={f.prenom} onChange={set('prenom')} /></label>
          <label className="ad-l">{tr('الاسم العائلي')}<input className="ad-in" required minLength={2} value={f.nom} onChange={set('nom')} /></label>
          <label className="ad-l">{tr('البريد الإلكتروني')}<input className="ad-in" type="email" required dir="ltr" value={f.email} onChange={set('email')} /></label>
          <label className="ad-l">{tr('الهاتف')}<input className="ad-in num" type="tel" required dir="ltr" placeholder="06…" value={f.telephone} onChange={set('telephone')} /></label>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: '#5E6B67', lineHeight: 1.7 }}>{tr('يرى المندوب لائحة المحامين المشتركة وزبناءه وفواتيره والتكوين فقط. لا يرى ملفات المحامين ولا موكليهم ولا هذه الإدارة.')}</p>
        <button type="submit" className="ad-btn p mp-action" style={{ minHeight: 48, justifyContent: 'center' }} disabled={enCours} aria-busy={enCours}>{tr('إنشاء الحساب')}</button>
      </form>
    </Panneau>
  )
}

function Factures({ c, onFermer, onVerse }: { c: Commercial; onFermer: () => void; onVerse: () => void }) {
  const { data, refetch } = useApi<{ factures: Facture[]; coordonnees: { rib?: string } | null }>(`/admin/commerciaux/${c.id}/factures`)
  const { enCours, envoyer } = useEnvoi()
  const payer = async (f: Facture) => {
    if (!(await confirmer({ message: tr('هل أديتم {m} درهم إلى {prenom} {nom}؟ ستظهر الفاتورة مدفوعة في فضائه.', { m: montant(f.total), prenom: c.prenom, nom: c.nom }), action: tr('نعم، أديتها') }))) return
    envoyer(async () => { try { await apiFetch(`/admin/commerciaux/${c.id}/verser`, { method: 'POST', body: JSON.stringify({ mois: f.mois, total: f.total }) }) } finally { await refetch(); onVerse() } }, tr('سُجّل الأداء.'))
  }
  return (
    <Panneau titre={tr('فواتير {prenom} {nom}', { prenom: c.prenom, nom: c.nom })} onFermer={onFermer}>
      {!data ? <span style={{ color: '#5E6B67' }}>{tr('جارٍ التحميل…')}</span> : <>
        {data.coordonnees?.rib && <span style={{ fontSize: 14 }}>RIB : <strong className="num">{data.coordonnees.rib}</strong></span>}
        {data.factures.length === 0 ? <EtatVide Icon={Receipt} texte={tr('لا فواتير بعد.')} />
          : data.factures.map((f, i) => <CarteFacture key={f.ref} f={f} ouvert={i === 0} pdf={`/api/admin/commerciaux/${c.id}/factures/${f.ref}/pdf`}
            action={f.statut === 'NON_PAYEE' && <button type="button" className="ad-btn p mp-action" disabled={enCours} onClick={() => payer(f)}>{tr('تسجيل الأداء')}</button>} />)}
      </>}
    </Panneau>
  )
}

/** Fichier CSV (séparateur « , » ou « ; », guillemets acceptés) → lignes. */
function lireCsv(texte: string): string[][] {
  const t = texte.replace(/^\uFEFF/, '')
  const sep = (t.split('\n')[0].match(/;/g)?.length ?? 0) > (t.split('\n')[0].match(/,/g)?.length ?? 0) ? ';' : ','
  const lignes: string[][] = [['']]
  let cite = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i], ligne = lignes[lignes.length - 1]
    if (c === '"') { if (cite && t[i + 1] === '"') { ligne[ligne.length - 1] += '"'; i++ } else cite = !cite }
    else if (c === sep && !cite) ligne.push('')
    else if (c === '\n' && !cite) lignes.push([''])
    else if (c !== '\r' || cite) ligne[ligne.length - 1] += c
  }
  return lignes.filter((l) => l.some((c) => c.trim()))
}

function ListeAContacter() {
  const { data, refetch } = useApi<{ total: number; parEtat: Partial<Record<Etat, number>> }>('/admin/prospects/stats')
  const { toast } = useToast()
  const champ = useRef<HTMLInputElement>(null)
  const [enCours, setEnCours] = useState<string | null>(null)
  const importer = async (fichiers: File[]) => {
    const bilan = { ajoutes: 0, dejaPresents: 0, invalides: 0 }
    setEnCours('0%')
    try {
      const prospects = (await Promise.all(fichiers.map(async (f) => {
        const [entete, ...lignes] = lireCsv(await f.text())
        const col = (nom: string) => entete.findIndex((e) => e.trim().toLowerCase() === nom)
        const [nom, tel, tel2, ville, priorite, source] = ['nom', 'téléphone', 'téléphone 2', 'ville', 'priorité', 'source'].map(col)
        if (nom < 0 || tel < 0 || ville < 0) throw new Error('Fichier illisible : colonnes Nom, Téléphone et Ville attendues')
        return lignes.map((l) => ({ nom: l[nom], telephone: l[tel] ?? '', telephone2: l[tel2] || undefined, ville: l[ville], priorite: l[priorite] || 'B', source: l[source] || undefined }))
      }))).flat()
      for (let i = 0; i < prospects.length; i += 500) {
        const r = await apiFetch<typeof bilan>('/admin/prospects/import', { method: 'POST', body: JSON.stringify({ prospects: prospects.slice(i, i + 500) }) })
        for (const k of Object.keys(bilan) as (keyof typeof bilan)[]) bilan[k] += r[k]
        setEnCours(`${Math.round((Math.min(i + 500, prospects.length) / prospects.length) * 100)}%`)
      }
      toast(tr('أُضيف: {a} · موجود من قبل: {d} · رقم غير صالح: {i}', { a: bilan.ajoutes, d: bilan.dejaPresents, i: bilan.invalides }), 'success')
    } catch (e: any) { toast(erreurAr(e?.message), 'error') } finally { setEnCours(null); refetch() }
  }
  return (
    <section className="ad-card">
      <TitreCarte Icon={ListPlus}>{tr('لائحة المحامين للاتصال')}</TitreCarte>
      <p style={{ margin: 0, fontSize: 15, color: '#3B4A47', lineHeight: 1.8 }}>{tr('اختاروا ملفات CSV (الأعمدة: Nom، Téléphone، Ville). رقم موجود من قبل يحتفظ بمتابعته.')}</p>
      {data && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 14 }}><strong>{tx('المجموع: {n}', { n: <span className="num">{data.total}</span> })}</strong>{CODES_ETAT.filter((e) => data.parEtat[e]).map((e) => <span key={e}>{tr(ETATS[e].t)}: <span className="num">{data.parEtat[e]}</span></span>)}</div>}
      <input ref={champ} type="file" accept=".csv,text/csv" multiple hidden onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; if (l.length) importer(l) }} />
      <button type="button" className="ad-btn" style={{ minHeight: 44, alignSelf: 'flex-start' }} disabled={!!enCours} aria-busy={!!enCours} onClick={() => champ.current?.click()}><FileUp size={16} aria-hidden />{enCours ? tx('جارٍ الاستيراد… {p}', { p: <span className="num">{enCours}</span> }) : tr('استيراد لائحة')}</button>
    </section>
  )
}

const PARTIE = 6 * 1024 * 1024 // sous la limite de l'API (PARTIE_MAX) et du relais web

/** Deux vidéos par module : « <code>-ar » et « <code>-fr ». */
const VIDEOS = FORMATION.flatMap((m, i) => (['ar', 'fr'] as const).map((langue) => ({ nom: `${m.code}-${langue}`, langue, numero: i + 1, titre: { ar: m.ar.titre, fr: m.fr.titre } })))

type Refus = { fichier: string; raison: string }

function VideosFormation() {
  const l = langueCourante()
  const { toast } = useToast()
  const { data, refetch } = useApi<EtatFormation>('/commercial/formation')
  const champ = useRef<HTMLInputElement>(null)
  const [cible, setCible] = useState('')
  const [enCours, setEnCours] = useState<{ code: string; p: number } | null>(null)
  const [refuses, setRefuses] = useState<Refus[]>([])
  const envoyer = async (code: string, f: File) => {
    const envoi = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('')
    for (let debut = 0; debut < f.size; debut += PARTIE) {
      const fin = debut + PARTIE >= f.size
      await apiFetch(`/admin/formation/${code}/video?envoi=${envoi}&debut=${debut}&fin=${fin ? 1 : 0}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: f.slice(debut, debut + PARTIE) })
      setEnCours({ code, p: Math.round((Math.min(debut + PARTIE, f.size) / f.size) * 100) })
    }
  }
  /** Un fichier pour la leçon choisie, ou plusieurs d'un coup (leçon et langue lues dans le nom). Un fichier non ajouté est toujours signalé, et n'arrête pas les autres. */
  const recevoir = async (fichiers: File[]) => {
    const lots = new Map<string, File>(), refus: Refus[] = []
    for (const f of cible ? fichiers.slice(0, 1) : fichiers) {
      const code = cible || videoDuFichier(f.name)
      if (!code) refus.push({ fichier: f.name, raison: tr('لم نتعرف على الدرس. استعملوا زر «إضافة الفيديو» أمام الدرس.') })
      else if (lots.has(code)) refus.push({ fichier: f.name, raison: tr('ملف آخر لنفس الدرس ونفس اللغة') })
      else lots.set(code, f)
    }
    setRefuses(refus)
    let ajoutees = 0
    for (const [code, f] of lots) {
      setEnCours({ code, p: 0 })
      try { await envoyer(code, f); ajoutees++ } catch (e: any) { refus.push({ fichier: f.name, raison: erreurAr(e?.message) }); setRefuses([...refus]) }
    }
    setEnCours(null); refetch()
    if (ajoutees) toast(tr('أصبحت الفيديوهات متاحة: {n}', { n: ajoutees }), 'success')
    if (refus.length) toast(tr('فيديوهات لم تُضف: {n}', { n: refus.length }), 'error')
  }
  const choisir = (code: string) => { setCible(code); if (champ.current) { champ.current.multiple = !code; champ.current.click() } }
  const supprimer = async (code: string, titre: string) => {
    if (!(await confirmer({ message: tr('حذف فيديو «{titre}»؟', { titre }), action: tr('حذف'), danger: true }))) return
    try { await apiFetch(`/admin/formation/${code}/video`, { method: 'DELETE' }); await refetch() } catch (e: any) { toast(erreurAr(e?.message), 'error') }
  }
  return (
    <section className="ad-card">
      <TitreCarte Icon={GraduationCap}>{tr('فيديوهات التكوين')}</TitreCarte>
      <p style={{ margin: 0, fontSize: 15, color: '#3B4A47', lineHeight: 1.8 }}>{tr('فيديو MP4 بالعربية وآخر بالفرنسية لكل موضوع (200 ميغابايت على الأكثر). لا يراها إلا المندوبون.')}</p>
      <input ref={champ} type="file" accept="video/mp4,.mp4" hidden onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) recevoir(f) }} />
      <button type="button" className="ad-btn" style={{ minHeight: 44, alignSelf: 'flex-start' }} disabled={!!enCours} onClick={() => choisir('')}><Upload size={16} aria-hidden />{tr('إضافة عدة فيديوهات دفعة واحدة')}</button>
      {refuses.length > 0 && <div role="alert" style={{ background: '#FBF1EF', border: '1px solid #C0392B', borderRadius: 12, padding: '12px 14px', fontSize: 14, lineHeight: 1.7 }}>
        <strong style={{ fontWeight: 600, color: '#9B2C20' }}>{tr('فيديوهات لم تُضف: {n}', { n: refuses.length })}</strong>
        <ul style={{ margin: '6px 0 0', paddingInlineStart: 20 }}>{refuses.map((r, i) => <li key={i}><bdi>{r.fichier}</bdi> : {r.raison}</li>)}</ul>
      </div>}
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {VIDEOS.map(({ nom, titre, numero, langue }) => { const enLigne = !!data?.videos[nom]; return (
          <li key={nom} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', padding: '10px 0', borderTop: '1px solid #EEEAE1' }}>
            <span style={{ flex: '1 1 240px' }}><span className="num">{numero}</span>. {titre[l]} · {langue === 'ar' ? 'العربية' : 'Français'}</span>
            {enCours?.code === nom ? <span role="status" style={{ fontSize: 14 }}>{tx('جارٍ الإرسال… {p}', { p: <span className="num">{enCours.p}%</span> })}</span> : <>
              {enLigne && <a className="ad-btn" href={srcVideo(data!, nom)} target="_blank" rel="noopener">{tr('مشاهدة')}</a>}
              <button type="button" className="ad-btn" disabled={!!enCours} onClick={() => choisir(nom)}><Upload size={15} aria-hidden />{enLigne ? tr('استبدال') : tr('إضافة الفيديو')}</button>
              {enLigne && <button type="button" className="ad-btn" style={{ color: '#9B2C20' }} disabled={!!enCours} aria-label={tr('حذف فيديو «{titre}»', { titre: `${titre[l]} (${langue})` })} onClick={() => supprimer(nom, `${titre[l]} (${langue})`)}><Trash2 size={15} aria-hidden /></button>}
            </>}
          </li>) })}
      </ul>
    </section>
  )
}
