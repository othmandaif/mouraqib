'use client'
// Import de tous les dossiers depuis un tableau Excel ou CSV : lecture dans le navigateur, fautes d'écriture corrigées par l'IA
// (cellules douteuses seulement, jamais les noms ni les téléphones), contrôle à l'écran, puis envoi par lots de 50.
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, Download, FileSpreadsheet, Sparkles } from 'lucide-react'
import { apiFetch, apiGet } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { Attente } from '@/components/ui/Chargement'
import { SelectFrequence, aideFrequence } from '@/components/legal/Frequence'
import { BTN } from '@/components/legal/DeadlineCard'
import { nomFrancais } from '@/lib/juridictions/noms'
import { choixPossibles, detecterColonnes, devinerColonnes, lireFichier, lireLignes, numeroComplet, numeroPourIA, numeroReecrit, numeroValide, sansTitres, SANS_CORRECTION, trouverEntete, trouverTribunal, type Champ, type Choix, type Colonnes, type Corrections, type Cour, type Ligne } from '@/lib/importDossiers'
import { langueCourante, motDossiers, t as tr } from '@/lib/langue'

const CHAMPS: [Champ, () => string][] = [
  ['numero', () => tr('رقم الملف')], ['annee', () => tr('السنة (إن كانت منفصلة)')], ['code', () => tr('الرمز (إن كان منفصلاً)')], ['tribunal', () => tr('المحكمة')],
  ['parties', () => tr('الأطراف في عمود واحد')], ['demandeur', () => tr('المدعي')], ['defendeur', () => tr('المدعى عليه')], ['client', () => tr('الموكل')], ['telephone', () => tr('هاتف الموكل')],
  ['role', () => tr('صفة الموكل')], ['objet', () => tr('الموضوع')],
]
const MAX = 2000
const FINI = ['AJOUTE', 'RESTAURE', 'EXISTE']
const CREES = ['AJOUTE', 'RESTAURE']
type Resultat = { statut: 'AJOUTE' | 'RESTAURE' | 'EXISTE' | 'LIMITE' | 'ERREUR'; dossierId?: string; complete?: boolean; erreur?: string }
type Demande = { colonnes?: string[]; tribunaux?: string[]; numeros?: string[]; roles?: string[] }
type Reponse = { colonnes: (Champ | null)[]; tribunaux: (string | null)[]; numeros: (string | null)[]; roles: ('DEMANDEUR' | 'DEFENDEUR' | null)[] }
const corriger = (d: Demande) => apiFetch<Reponse>('/dossiers/import/corriger', { method: 'POST', body: JSON.stringify(d) })
const uniques = (l: string[]) => [...new Set(l)].slice(0, 50)
const PASTILLE_IA: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 5, borderRadius: 999, padding: '2px 9px', fontSize: 12.5, fontWeight: 600, background: '#EFEAF6', color: '#5B3F8C' }
const nomChoix = (c: Choix) => { const n = c.tribunal ?? c.cour; return (langueCourante() === 'fr' && nomFrancais(n)) || n }
const val = (c: Choix) => JSON.stringify([c.cour, c.tribunal ?? null])

/** Ce qui était écrit dans le tableau, sous la valeur retenue. */
function Origine({ texte, corrige }: { texte: string; corrige?: boolean }) {
  return (
    <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 4, fontSize: 12.5, color: '#5E6B67' }}>
      {corrige && <span style={PASTILLE_IA}><Sparkles size={13} aria-hidden />{tr('صُحّح')}</span>}
      <span>{tr('في الجدول:')} <bdi>{texte}</bdi></span>
    </span>
  )
}

export function ImportDossiers({ onFermer }: { onFermer: () => void }) {
  const { toast } = useToast()
  const entree = useRef<HTMLInputElement>(null)
  const [lecture, setLecture] = useState(false)
  const [table, setTable] = useState<string[][] | null>(null)
  const [entete, setEntete] = useState(0)
  const [cols, setCols] = useState<Colonnes>({})
  const [cours, setCours] = useState<Record<string, Cour[]>>({}) // par code
  const [manuel, setManuel] = useState<Record<number, Choix>>({}) // tribunal choisi à la main, par ligne
  const [exclues, setExclues] = useState<Set<number>>(new Set())
  const [envoi, setEnvoi] = useState<{ fait: number; total: number } | null>(null)
  const [resultats, setResultats] = useState<Record<number, Resultat> | null>(null)
  const [frequence, setFrequence] = useState<number | null>(null)
  // Ce que mahakim a répondu pour chaque dossier ajouté (par identifiant), demandé tant qu'il en reste à lire
  const [mahakim, setMahakim] = useState<Record<string, 'lu' | 'introuvable'>>({})

  // Corrections de l'IA, par texte lu (null = demandé, sans réponse sûre) ; gardées d'un fichier à l'autre
  const [ia, setIa] = useState<Corrections>(SANS_CORRECTION)
  const [iaEtat, setIaEtat] = useState<'pret' | 'actif' | 'offre' | 'absente'>('pret')
  const [filtre, setFiltre] = useState<'tous' | 'corriger' | 'corriges' | 'introuvables' | 'erreurs'>('tous')
  const echecIA = (e: unknown) => setIaEtat((e as { status?: number }).status === 403 ? 'offre' : 'absente')

  const ouvrir = async (f: File | undefined) => {
    if (!f) return
    if (/\.xls$/i.test(f.name)) { toast(tr('صيغة xls القديمة غير مدعومة. افتحوا الملف في Excel واحفظوه بصيغة xlsx.'), 'error'); return }
    if (f.size > 5 * 1024 * 1024) { toast(tr('الملف كبير جداً (الحد الأقصى 5 ميغابايت).'), 'error'); return }
    setLecture(true)
    try {
      const t = (await lireFichier(f)).slice(0, MAX + 20)
      if (t.length < 2) { toast(tr('لا ملفات في هذا الجدول. املؤوا سطراً لكل ملف ثم أعيدوا اختياره.'), 'error'); return }
      const e = trouverEntete(t)
      let c = detecterColonnes(t[e])
      const titres = !sansTitres(t[e], c)
      if (!titres) { t.unshift(t[0].map(() => '')); c = {} } // pas de ligne de titres : la première ligne est déjà un dossier
      c = devinerColonnes(t.slice(e + 1), c)
      // Titres mal écrits ou inhabituels : l'IA dit ce que c'est (les titres seulement, jamais une ligne de données)
      const inconnus = titres && !t[e].some((v) => /\d{3}/.test(v)) ? t[e].map((v, i) => ({ v: v.trim(), i })).filter(({ v, i }) => v && v.length <= 60 && !Object.values(c).includes(i)).slice(0, 50) : []
      setIaEtat('pret')
      if (inconnus.length) {
        try { (await corriger({ colonnes: inconnus.map((x) => x.v) })).colonnes.forEach((k, j) => { if (k && c[k] === undefined) c[k] = inconnus[j].i }) } catch (err) { echecIA(err) }
      }
      setTable(t); setEntete(e); setCols(c); setFiltre('tous'); setManuel({}); setExclues(new Set()); setResultats(null); setMahakim({})
    } catch { toast(tr('تعذّرت قراءة الجدول. استعملوا ملف xlsx أو csv فيه سطر للعناوين.'), 'error') } finally { setLecture(false) }
  }

  const lignes = useMemo(() => (table && cols.numero !== undefined ? lireLignes(table, entete, cols, ia).slice(0, MAX) : []), [table, entete, cols, ia])
  // Tribunaux proposés par mahakim : une demande par code présent dans le fichier
  const codes = useMemo(() => [...new Set(lignes.filter(numeroValide).map((l) => l.code))].join(','), [lignes])
  useEffect(() => {
    let actif = true
    void (async () => {
      for (const c of codes.split(',').filter(Boolean)) {
        if (!actif) return
        try { const r = await apiGet<{ cours: Cour[] }>(`/tribunaux/juridictions?code=${c}`); if (actif) setCours((x) => (x[c] ? x : { ...x, [c]: r.cours })) } catch { if (actif) setCours((x) => (x[c] ? x : { ...x, [c]: [] })) }
      }
    })()
    return () => { actif = false }
  }, [codes])

  const trouves = useMemo(() => {
    const memo = new Map<string, Choix | null>()
    return new Map(lignes.map((l) => {
      const c = cours[l.code]
      if (!c) return [l.n, undefined] as const
      const k = `${l.code}|${l.tribunalLu}`
      if (!memo.has(k)) memo.set(k, trouverTribunal(l.tribunalLu, c) ?? (ia.tribunaux[l.tribunalLu] ? trouverTribunal(ia.tribunaux[l.tribunalLu]!, c) : null))
      return [l.n, memo.get(k)] as const
    }))
  }, [lignes, cours, ia])

  // Ce qui reste incompris part à l'IA, chaque texte une seule fois. Un numéro corrigé donne un code, donc une liste de tribunaux : d'où les passages successifs.
  const douteux = useMemo(() => ({
    numeros: uniques(lignes.filter((l) => !numeroValide(l)).map((l) => numeroPourIA(l.numeroLu)).filter((x) => /\d+\D+\d+\D+\d+/.test(x) && !(x in ia.numeros))),
    tribunaux: uniques(lignes.filter((l) => l.tribunalLu && trouves.get(l.n) === null && !(l.tribunalLu in ia.tribunaux)).map((l) => l.tribunalLu)),
    roles: uniques(lignes.filter((l) => l.roleLu && !l.role && !(l.roleLu in ia.roles)).map((l) => l.roleLu)),
  }), [lignes, trouves, ia])
  const resteDouteux = douteux.numeros.length + douteux.tribunaux.length + douteux.roles.length > 0
  useEffect(() => {
    if (iaEtat !== 'pret' || !resteDouteux) return
    setIaEtat('actif')
    const d = douteux
    corriger(d).then((r) => {
      const joindre = <T,>(cles: string[], vals: T[]) => Object.fromEntries(cles.map((k, i) => [k, vals[i] ?? null]))
      setIa((x) => ({ numeros: { ...x.numeros, ...joindre(d.numeros, r.numeros) }, tribunaux: { ...x.tribunaux, ...joindre(d.tribunaux, r.tribunaux) }, roles: { ...x.roles, ...joindre(d.roles, r.roles) } }))
      setIaEtat('pret')
    }).catch(echecIA)
  }, [iaEtat, resteDouteux, douteux])
  const etats = useMemo(() => {
    const vus = new Set<string>()
    return lignes.map((l) => {
      const choix = manuel[l.n] ?? trouves.get(l.n)
      const k = choix ? `${numeroComplet(l).replace(/\/0+(?=\d+$)/, '/')}|${val(choix)}` : ''
      const double = !!k && vus.has(k)
      if (k) vus.add(k)
      const etat = !numeroValide(l) ? 'numero' as const : double ? 'double' as const : choix === undefined ? 'attente' as const : !choix ? 'tribunal' as const : 'pret' as const
      // Corrigé : numéro réécrit, ou tribunal retrouvé grâce à l'IA
      const numCorrige = cols.annee === undefined && numeroValide(l) && numeroReecrit(l)
      const tribCorrige = !!choix && !manuel[l.n] && !!ia.tribunaux[l.tribunalLu]
      return { l, choix, etat, numCorrige, tribCorrige }
    })
  }, [lignes, manuel, trouves, ia, cols.annee])
  const prets = etats.filter((x) => x.etat === 'pret' && !exclues.has(x.l.n) && !FINI.includes(resultats?.[x.l.n]?.statut ?? ''))
  const estACorriger = (x: (typeof etats)[number]) => x.etat === 'numero' || x.etat === 'tribunal'
  const estCorrige = (x: (typeof etats)[number]) => x.numCorrige || x.tribCorrige
  const aCorriger = etats.filter(estACorriger).length
  const corriges = etats.filter(estCorrige).length
  const etatMahakim = (n: number) => { const r = resultats?.[n]; return r?.dossierId && CREES.includes(r.statut) ? mahakim[r.dossierId] ?? 'attente' : undefined }
  const introuvables = etats.filter((x) => etatMahakim(x.l.n) === 'introuvable')
  const enErreur = etats.filter((x) => ['ERREUR', 'LIMITE'].includes(resultats?.[x.l.n]?.statut ?? ''))
  const lus = etats.filter((x) => etatMahakim(x.l.n) === 'lu').length
  const aLire = Object.values(resultats ?? {}).flatMap((r) => (CREES.includes(r.statut) && r.dossierId && !mahakim[r.dossierId] ? [r.dossierId] : []))
  const cleLecture = aLire.join(',')
  useEffect(() => {
    if (!cleLecture || envoi) return
    const demander = () => apiFetch<{ lus: string[]; introuvables: string[] }>('/dossiers/import/etat', { method: 'POST', body: JSON.stringify({ ids: cleLecture.split(',') }) })
      .then((r) => { if (r.lus.length + r.introuvables.length) setMahakim((m) => ({ ...m, ...Object.fromEntries([...r.lus.map((i) => [i, 'lu']), ...r.introuvables.map((i) => [i, 'introuvable'])]) })) }).catch(() => {})
    const t = setInterval(demander, 15_000)
    return () => clearInterval(t)
  }, [cleLecture, envoi])
  const visibles = filtre === 'introuvables' ? introuvables : filtre === 'erreurs' ? enErreur : filtre === 'corriger' ? etats.filter(estACorriger) : filtre === 'corriges' ? etats.filter(estCorrige) : etats

  const choisir = (l: Ligne, v: string) => {
    const [cour, tribunal] = JSON.parse(v) as [string, string | null]
    const c: Choix = { cour, ...(tribunal ? { tribunal } : {}) }
    // Même tribunal écrit de la même façon ailleurs : corrigé partout d'un coup
    setManuel((m) => ({ ...m, ...Object.fromEntries(etats.filter((x) => x.l.n === l.n || (l.tribunalLu && x.l.code === l.code && x.l.tribunalLu === l.tribunalLu && !x.choix)).map((x) => [x.l.n, c])) }))
  }

  const importer = async () => {
    const liste = [...prets]
    const res: Record<number, Resultat> = { ...(resultats ?? {}) }
    setEnvoi({ fait: 0, total: liste.length }); setFiltre('tous')
    try {
      for (let i = 0; i < liste.length; i += 50) {
        const lot = liste.slice(i, i + 50)
        const r = await apiFetch<{ resultats: Resultat[] }>('/dossiers/import', { method: 'POST', body: JSON.stringify({ frequenceVerif: frequence, lignes: lot.map(({ l, choix }) => ({
          anneeDossier: l.annee, codeRole: l.code, numeroDossier: l.numero, courAppel: choix!.cour, tribunalPrimaire: choix!.tribunal,
          demandeur: l.demandeur || undefined, defendeur: l.defendeur || undefined, objet: l.objet || undefined, roleClient: l.role, client: l.client || undefined, telephoneClient: l.telephone || undefined,
        })) }) })
        r.resultats.forEach((x, j) => { res[lot[j].l.n] = x })
        setEnvoi({ fait: Math.min(i + 50, liste.length), total: liste.length })
        setResultats({ ...res })
      }
    } catch (e) { toast(erreurAr((e as Error).message), 'error') } finally { setEnvoi(null) }
  }

  const compte = (s: Resultat['statut']) => Object.values(resultats ?? {}).filter((r) => r.statut === s).length
  const modele = `/modeles/malafipro-dossiers-${langueCourante()}.xlsx`
  const etatLigne = (n: number, etat: (typeof etats)[number]['etat']) => {
    const r = resultats?.[n]
    const m = etatMahakim(n)
    if (r) return m === 'introuvable' ? [tr('أُضيف، لكنه غير موجود على محاكم'), '#9B2C20'] : m === 'lu' ? [tr('أُضيف وقُرئ على محاكم'), '#0B4A40']
      : r.statut === 'AJOUTE' ? [tr('أُضيف'), '#0B4A40'] : r.statut === 'RESTAURE' ? [tr('استُرجع من الأرشيف'), '#0B4A40'] : r.statut === 'EXISTE' ? [r.complete ? tr('موجود من قبل، أُكملت معطياته') : tr('موجود من قبل'), '#4D5B57'] : r.statut === 'LIMITE' ? [tr('تجاوز حد العرض'), '#7A4E06'] : [erreurAr(r.erreur ?? ''), '#9B2C20']
    return etat === 'pret' ? [tr('جاهز'), '#0B4A40'] : etat === 'attente' ? [tr('جارٍ التحقق…'), '#5E6B67'] : etat === 'double' ? [tr('مكرر في الجدول'), '#4D5B57'] : etat === 'numero' ? [tr('الرقم ناقص: السنة/الرمز/الرقم'), '#9B2C20'] : [tr('اختاروا المحكمة'), '#7A4E06']
  }

  return (
    <div style={{ background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 20, padding: 'clamp(16px, 3vw, 32px)', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
        <div style={{ flex: '1 1 320px' }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 600, color: '#0B4A40' }}>{tr('استيراد الملفات من Excel')}</h1>
          <p style={{ margin: '6px 0 0', fontSize: 15, color: '#3B4A47', lineHeight: 1.7 }}>{tr('أضيفوا كل ملفاتكم دفعة واحدة. يصحح الذكاء الاصطناعي أخطاء الكتابة، ثم تراجعون النتيجة قبل الإضافة.')}</p>
        </div>
        <button type="button" onClick={onFermer} disabled={!!envoi} style={{ ...BTN, gap: 6 }}><ArrowRight size={16} aria-hidden className="mp-fleche-retour" />{tr('رجوع إلى الملفات')}</button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <button type="button" className={table ? undefined : 'mp-action'} disabled={lecture || !!envoi} aria-busy={lecture} onClick={() => entree.current?.click()} style={table ? { ...BTN, gap: 8 } : { ...BTN, gap: 8, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}>
          <Attente actif={lecture} texte={tr('جارٍ القراءة…')}><FileSpreadsheet size={17} aria-hidden />{table ? tr('جدول آخر') : tr('اختيار الجدول')}</Attente>
        </button>
        <a href={modele} download style={{ ...BTN, gap: 8 }}><Download size={16} aria-hidden />{tr('تحميل نموذج جاهز')}</a>
        <input ref={entree} type="file" hidden accept=".xlsx,.csv,.txt,.xls" onChange={(e) => { void ouvrir(e.target.files?.[0]); e.target.value = '' }} />
      </div>
      {!table && <p style={{ margin: 0, fontSize: 14, color: '#5E6B67', lineHeight: 1.8 }}>{tr('يكفي عمودان: رقم الملف (مثلاً 2024/1201/345) والمحكمة. الأعمدة الأخرى اختيارية، ونتعرف على العناوين بالعربية والفرنسية.')}</p>}
      {!table && <p style={{ margin: 0, fontSize: 14, color: '#5E6B67', lineHeight: 1.8 }}>{tr('يُقرأ الجدول على جهازكم. لا يُرسل إلى الذكاء الاصطناعي إلا ما لم يُفهم من العناوين وأرقام الملفات والمحاكم وصفة الموكل، ولا تُرسل أبداً خانات الأسماء والهواتف.')}</p>}

      {table && (
        <>
          <details open={cols.numero === undefined || cols.tribunal === undefined} style={{ background: '#F5F3EE', borderRadius: 14, padding: '12px 16px' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 15, minHeight: 32 }}>{tr('مطابقة الأعمدة')}</summary>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12, marginTop: 10 }}>
              {CHAMPS.map(([k, l]) => (
                <label key={k} className="mp-field">{l()}
                  <select className="mp-input" disabled={!!envoi} value={cols[k] ?? ''} onChange={(e) => { setCols((c) => ({ ...c, [k]: e.target.value === '' ? undefined : Number(e.target.value) })); setManuel({}) }}>
                    <option value="">{tr('لا يوجد')}</option>
                    {table[entete].map((h, i) => <option key={i} value={i}>{h || tr('عمود {n}', { n: i + 1 })}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </details>

          {cols.numero === undefined ? <span role="alert" style={{ fontSize: 14, fontWeight: 600, color: '#9B2C20' }}>{tr('حددوا عمود رقم الملف للمتابعة.')}</span> : (
            <>
              {!lignes.length && <span role="alert" style={{ fontSize: 14, fontWeight: 600, color: '#9B2C20' }}>{tr('لا ملفات في هذا الجدول. املؤوا سطراً لكل ملف ثم أعيدوا اختياره.')}</span>}
              <p role="status" style={{ margin: 0, fontSize: 15, color: '#15201E' }}>
                {resultats
                  ? tr('أُضيف: {a} · موجود من قبل: {b} · خطأ: {c}', { a: compte('AJOUTE') + compte('RESTAURE'), b: compte('EXISTE'), c: compte('ERREUR') })
                  : tr('في الجدول: {n} · جاهز للإضافة: {p} · يحتاج تصحيحاً: {c}', { n: etats.length, p: prets.length, c: aCorriger })}
              </p>
              {resultats && lus + introuvables.length > 0 && <p role="status" style={{ margin: 0, fontSize: 15, color: '#15201E' }}>{tr('على محاكم: قُرئ {a} · غير موجود {b} · قيد القراءة {c}', { a: lus, b: introuvables.length, c: aLire.length })}</p>}
              {introuvables.length > 0 && <p style={{ margin: 0, fontSize: 14, color: '#6E1D14', background: '#FBF1EF', border: '1px solid #F0C9C2', borderRadius: 12, padding: '10px 14px', lineHeight: 1.7 }}>{tr('بعض الملفات غير موجودة على محاكم. تحققوا من رقمها ومحكمتها. لم يتوقف استيراد الباقي، ونعيد البحث عنها تلقائياً.')}</p>}
              {resultats && introuvables.length + enErreur.length > 0 && (
                <div role="group" aria-label={tr('تصفية الأسطر')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {([['tous', tr('كل الأسطر'), etats.length], ['introuvables', tr('غير موجود على محاكم'), introuvables.length], ['erreurs', tr('لم تُضف'), enErreur.length]] as const).filter(([k, , n]) => k === 'tous' || n > 0).map(([k, l, n]) => (
                    <button key={k} type="button" className="mp-choix" aria-pressed={filtre === k} onClick={() => setFiltre(k)} style={{ ...BTN, gap: 6, ...(filtre === k ? { background: '#15201E', color: '#FFFFFF', borderColor: '#15201E' } : {}) }}>{l} <span className="num">{n}</span></button>
                  ))}
                </div>
              )}
              {iaEtat === 'actif' && <span role="status" style={{ ...PASTILLE_IA, alignSelf: 'flex-start', fontSize: 14, padding: '6px 14px' }}><Attente actif texte={tr('الذكاء الاصطناعي يصحح أخطاء الكتابة…')}>{null}</Attente></span>}
              {resteDouteux && iaEtat === 'offre' && <p style={{ margin: 0, fontSize: 14, color: '#3B4A47' }}>{tr('التصحيح التلقائي بالذكاء الاصطناعي متاح في العروض المدفوعة. يمكنكم التصحيح يدوياً في الجدول.')} <Link href="/abonnement" style={{ color: '#0B4A40' }}>{tr('اشتراكي')}</Link></p>}
              {resteDouteux && iaEtat === 'absente' && <p role="alert" style={{ margin: 0, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', fontSize: 14, color: '#3B4A47' }}>{tr('التصحيح التلقائي غير متاح الآن. صححوا الأسطر يدوياً أو أعيدوا المحاولة.')}<button type="button" onClick={() => setIaEtat('pret')} style={BTN}>{tr('إعادة المحاولة')}</button></p>}
              {!resultats && (aCorriger > 0 || corriges > 0) && (
                <div role="group" aria-label={tr('تصفية الأسطر')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {([['tous', tr('كل الأسطر'), etats.length], ['corriger', tr('يحتاج تصحيحكم'), aCorriger], ['corriges', tr('صُحّح تلقائياً'), corriges]] as const).map(([k, l, n]) => (
                    <button key={k} type="button" className="mp-choix" aria-pressed={filtre === k} onClick={() => setFiltre(k)} style={{ ...BTN, gap: 6, ...(filtre === k ? { background: '#15201E', color: '#FFFFFF', borderColor: '#15201E' } : {}) }}>{l} <span className="num">{n}</span></button>
                  ))}
                </div>
              )}
              {compte('LIMITE') > 0 && <p role="alert" style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#5C3A04', background: '#FDF1DC', border: '1px solid #F2A93B', borderRadius: 12, padding: '10px 14px' }}>{tr('بلغتم الحد الأقصى لملفات عرضكم. الملفات الباقية لم تُضف.')} <Link href="/abonnement" style={{ color: '#5C3A04' }}>{tr('اشتراكي')}</Link></p>}

              <div style={{ overflowX: 'auto', border: '1px solid #E4E0D6', borderRadius: 14, maxHeight: 520, overflowY: 'auto' }}>
                <style>{`.im-t{width:100%;border-collapse:collapse;font-size:14px}.im-t th{position:sticky;top:0;background:#FBFAF7;z-index:1;text-align:start;font-size:13px;color:#5E6B67;padding:10px 12px;white-space:nowrap;border-bottom:1px solid #E4E0D6}.im-t td{padding:8px 12px;border-bottom:1px solid #EEEAE1;vertical-align:middle}html[dir=ltr] .mp-fleche-retour{transform:scaleX(-1)}`}</style>
                <table className="im-t">
                  <thead><tr><th><span className="sr-only-ar">{tr('إضافة')}</span></th><th>{tr('رقم الملف')}</th><th>{tr('المحكمة')}</th><th>{tr('الأطراف')}</th><th>{tr('الموكل')}</th><th>{tr('الحالة')}</th></tr></thead>
                  <tbody>
                    {visibles.slice(0, 300).map(({ l, choix, etat, numCorrige, tribCorrige }) => {
                      const [texte, couleur] = etatLigne(l.n, etat)
                      const fini = FINI.includes(resultats?.[l.n]?.statut ?? '')
                      return (
                        <tr key={l.n}>
                          <td><input type="checkbox" aria-label={tr('إضافة السطر {n}', { n: l.n })} disabled={etat !== 'pret' || fini || !!envoi} checked={etat === 'pret' && !exclues.has(l.n)} onChange={() => setExclues((s) => { const x = new Set(s); if (x.has(l.n)) x.delete(l.n); else x.add(l.n); return x })} style={{ width: 20, height: 20, accentColor: '#0E5A4E' }} /></td>
                          <td><bdi className="num" style={{ whiteSpace: 'nowrap' }}>{numeroValide(l) ? numeroComplet(l) : [l.annee, l.code, l.numero].filter(Boolean).join('/') || '؟'}</bdi>{(numCorrige || etat === 'numero') && <Origine texte={l.numeroLu} corrige={numCorrige} />}</td>
                          <td style={{ minWidth: 330 }}>
                            {numeroValide(l) && cours[l.code] && !fini ? (
                              <select className="mp-input" aria-label={tr('المحكمة')} disabled={!!envoi} value={choix ? val(choix) : ''} onChange={(e) => choisir(l, e.target.value)} style={{ minHeight: 44, fontSize: 14, ...(choix ? {} : { borderColor: '#F2A93B', background: '#FEF9EF' }) }}>
                                {!choix && <option value="" disabled>{l.tribunalLu || tr('اختاروا المحكمة')}</option>}
                                {choixPossibles(cours[l.code]).map((c) => <option key={val(c)} value={val(c)}>{nomChoix(c)}</option>)}
                              </select>
                            ) : <bdi>{choix ? nomChoix(choix) : l.tribunalLu}</bdi>}
                            {tribCorrige && <Origine texte={l.tribunalLu} corrige />}
                          </td>
                          <td><bdi>{[l.demandeur, l.defendeur].filter(Boolean).join(' / ')}</bdi></td>
                          <td><bdi>{l.client}</bdi>{l.role && <span style={{ display: 'block', fontSize: 12.5, color: '#5E6B67' }}>{l.role === 'DEMANDEUR' ? tr('مدعٍ') : tr('مدعى عليه')}</span>}</td>
                          <td style={{ color: couleur, fontWeight: 600, whiteSpace: 'nowrap' }}>{resultats?.[l.n]?.dossierId ? <Link href={`/dossiers/${resultats[l.n].dossierId}`} style={{ color: couleur }}>{texte}</Link> : texte}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {visibles.length > 300 && <span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('تظهر أول 300 سطر، ويشمل الاستيراد كل الأسطر الجاهزة.')}</span>}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                {prets.length > 0 && !resultats && (
                  <label className="mp-field" title={aideFrequence()} style={{ flexBasis: '100%', maxWidth: 420 }}>{tr('وتيرة مراجعة هذه الملفات على محاكم')}
                    <SelectFrequence className="mp-input" valeur={frequence} disabled={!!envoi} onChange={setFrequence} />
                    <span style={{ fontSize: 13, fontWeight: 400, color: '#5E6B67', lineHeight: 1.6 }}>{tr('يمكنكم تغييرها لاحقاً لكل ملف.')} {aideFrequence()}</span>
                  </label>
                )}
                {prets.length > 0 && (
                  <button type="button" className="mp-action" disabled={!!envoi || iaEtat === 'actif' || etats.some((x) => x.etat === 'attente')} aria-busy={!!envoi} onClick={importer} style={{ ...BTN, gap: 8, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, padding: '0 20px' }}>
                    <Attente actif={!!envoi} texte={tr('جارٍ الإضافة {n}/{total}…', { n: envoi?.fait ?? 0, total: envoi?.total ?? 0 })}>{resultats ? tr('إعادة المحاولة للباقي') : tr('إضافة {n}', { n: `${prets.length} ${motDossiers(prets.length)}` })}</Attente>
                  </button>
                )}
                {resultats && !envoi && aLire.length > 0 && <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center', fontSize: 14, color: '#0B4A40' }}><CheckCircle2 size={18} aria-hidden />{tr('تبدأ قراءة الملفات على محاكم تدريجياً، وقد تستغرق بضع ساعات إذا كانت كثيرة.')}</span>}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
