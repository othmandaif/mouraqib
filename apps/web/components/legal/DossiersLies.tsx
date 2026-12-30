'use client'
// Fiche dossier › الملفات المرتبطة : première instance, appel, notification, exécution. Ceux que mahakim cite (ajoutés d'un clic)
// et ceux que l'avocat relie ou crée lui-même avec le seul numéro.
import { useState } from 'react'
import Link from 'next/link'
import { CalendarDays, Link2, Plus, Unlink } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useTribunaux } from '@/hooks/useTribunaux'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { Attente, useEnvoi } from '@/components/ui/Chargement'
import { IconeRonde } from '@/components/ui/Visuels'
import { confirmer } from '@/components/ui/confirmer'
import { BTN, fmtDate, heure, joursRestants } from '@/components/legal/DeadlineCard'
import { ChoixJuridiction, type Juridiction } from '@/components/legal/ChoixJuridiction'
import { lireNumeroComplet } from '@/components/legal/AjoutDossier'
import { CARTE, H2, INPUT, LABEL } from '@/lib/facturation'
import { t as tr, tx } from '@/lib/langue'
import { motMahakim } from '@/lib/mahakimFr'

type Nature = 'APPEL' | 'CASSATION' | 'NOTIFICATION' | 'EXECUTION' | 'CONNEXE' | 'PREMIERE_INSTANCE'
interface Lie { id: string; nature: Exclude<Nature, 'PREMIERE_INSTANCE'>; estOrigine: boolean; cite: boolean; dossier: { id: string; numeroDossier: string; tribunal: string; estActif: boolean; derniereVerif: string | null; audience: { dateAudience: string; premiereAudience: boolean } | null } }
interface Detecte { type: string; numero: string; numeroDossier: string; dateInscription: string; tribunal: string; nature: Nature; suivable: boolean }

const NOM: Record<Nature, string> = { PREMIERE_INSTANCE: tr('الملف الابتدائي'), APPEL: tr('ملف الاستئناف'), CASSATION: tr('ملف النقض'), NOTIFICATION: tr('ملف التبليغ'), EXECUTION: tr('ملف التنفيذ'), CONNEXE: tr('ملف مرتبط') }
const LIGNE: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, borderRadius: 14, padding: '12px 14px', background: '#F5F3EE' }
const VIDE: Juridiction = { courAppel: '', tribunalPrimaire: '' }

/** `resume` : version de l'aperçu, affichée seulement s'il y a quelque chose à montrer. */
export function DossiersLies({ dossierId, enAppel, resume, onVoir }: { dossierId: string; enAppel: boolean; resume?: boolean; onVoir?: () => void }) {
  const { toast } = useToast()
  const { tribunalAr } = useTribunaux()
  const { cle, occupe, lancer } = useEnvoi()
  const { data, error, refetch } = useApi<{ lies: Lie[]; detectes: Detecte[] }>(`/dossiers/${dossierId}/lies`)
  const [mode, setMode] = useState<'creer' | 'relier' | null>(null)
  const [nature, setNature] = useState<Nature>(enAppel ? 'PREMIERE_INSTANCE' : 'APPEL')
  const [numero, setNumero] = useState('')
  const [juridiction, setJuridiction] = useState<Juridiction | null>(null)
  const [autre, setAutre] = useState('')
  const { data: dossiers } = useApi<{ id: string; numeroDossier: string; titreAffaire: string | null }[]>(mode === 'relier' ? '/dossiers' : null)
  const lu = lireNumeroComplet(numero)
  const lies = data?.lies ?? [], detectes = data?.detectes ?? []

  const choisirNature = (n: Nature) => { setNature(n); setJuridiction(null) }
  const fermer = () => { setMode(null); setNumero(''); setJuridiction(null); setAutre('') }
  /** Renvoie faux quand le tribunal reste à choisir (numéro seul insuffisant). */
  const creer = (k: string, corps: { numero: string; nature: Nature; tribunalTexte?: string; courAppel?: string; tribunalPrimaire?: string }) => lancer(k, async () => {
    try {
      await apiFetch(`/dossiers/${dossierId}/lies/creer`, { method: 'POST', body: JSON.stringify(corps) })
      toast(tr('أُضيف الملف ورُبط. نجلب مساره من محاكم.'), 'success'); fermer(); await refetch()
    } catch (e: any) {
      if (e?.data?.code === 'JURIDICTION') { setMode('creer'); setNature(corps.nature); setNumero(corps.numero); setJuridiction(VIDE); return }
      toast(erreurAr(e?.message), 'error')
    }
  })
  const valider = (e: React.FormEvent) => {
    e.preventDefault()
    if (mode === 'relier') {
      if (!autre) return
      lancer('relier', async () => {
        try { await apiFetch(`/dossiers/${dossierId}/lies`, { method: 'POST', body: JSON.stringify({ dossierId: autre, nature }) }); toast(tr('رُبط الملفان.'), 'success'); fermer(); await refetch() }
        catch { toast(tr('تعذّر الربط. أعيدوا المحاولة.'), 'error') }
      })
      return
    }
    if (!lu) { toast(tr('اكتبوا الرقم كاملاً بثلاثة أجزاء: السنة/الرمز/الرقم، مثلاً 2025/1201/1487.'), 'error'); return }
    creer('creer', { numero, nature, ...(juridiction?.courAppel ? { courAppel: juridiction.courAppel, tribunalPrimaire: juridiction.tribunalPrimaire || undefined } : {}) })
  }
  const delier = async (l: Lie) => {
    if (!(await confirmer({ message: tr('فصل الملف {n} عن هذا الملف؟ يبقى الملفان في حسابكم.', { n: l.dossier.numeroDossier }), action: tr('فصل') }))) return
    lancer(`x:${l.id}`, async () => {
      try { await apiFetch(`/dossiers/${dossierId}/lies/${l.id}`, { method: 'DELETE' }); await refetch() } catch { toast(tr('تعذّر تنفيذ العملية.'), 'error') }
    })
  }

  if (resume && !lies.length && !detectes.length) return null
  // L'appel se crée depuis la première instance ; la cassation n'est pas publiée sur mahakim : on peut seulement relier
  const natures = (enAppel ? ['PREMIERE_INSTANCE', 'CASSATION', 'NOTIFICATION', 'EXECUTION', 'CONNEXE'] : ['APPEL', 'NOTIFICATION', 'EXECUTION', 'CONNEXE']).filter((n) => mode === 'relier' || n !== 'CASSATION') as Nature[]

  return (
    <section style={{ ...CARTE, ...(resume ? { padding: 20, gap: 12 } : {}) }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <h2 style={{ ...H2, display: 'flex', alignItems: 'center', gap: 10 }}><IconeRonde Icon={Link2} taille={36} />{tr('الملفات المرتبطة')}</h2>
        {resume ? <button type="button" onClick={onVoir} style={{ ...BTN, fontSize: 14 }}>{tr('عرض')}</button> : !mode && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="mp-action" onClick={() => { setMode('creer'); choisirNature(natures[0]) }} style={{ ...BTN, gap: 6, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><Plus size={17} aria-hidden />{tr('ملف مرتبط جديد')}</button>
            <button type="button" onClick={() => { setMode('relier'); choisirNature(natures[0]) }} style={{ ...BTN, gap: 6 }}><Link2 size={16} aria-hidden />{tr('ربط ملف موجود')}</button>
          </div>
        )}
      </div>

      {mode && !resume && (
        <form onSubmit={valider} style={{ display: 'flex', flexDirection: 'column', gap: 14, background: '#F5F3EE', borderRadius: 14, padding: 16 }}>
          <div role="radiogroup" aria-label={tr('علاقته بهذا الملف')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {natures.map((n) => <button key={n} type="button" role="radio" aria-checked={nature === n} className="mp-choix" onClick={() => choisirNature(n)} style={{ ...BTN, minHeight: 44, fontSize: 14 }}><span aria-hidden className="mp-radio" />{NOM[n]}</button>)}
          </div>
          {mode === 'creer' ? <>
            <label style={LABEL}>{tr('رقم الملف: السنة/الرمز/الرقم')}
              <input autoFocus required className="num" dir="ltr" autoComplete="off" value={numero} placeholder="2026/1201/845" onChange={(e) => { setNumero(e.target.value.slice(0, 24)); setJuridiction(null) }} style={{ ...INPUT, fontSize: 18, fontWeight: 600, maxWidth: 320 }} />
            </label>
            {juridiction && lu ? <>
              <span role="status" style={{ fontSize: 14, fontWeight: 600, color: '#7A4E06' }}>{tr('في أي محكمة هذا الملف؟')}</span>
              <ChoixJuridiction code={lu.code} valeur={juridiction} onChange={setJuridiction} />
            </> : <span style={{ fontSize: 13, color: '#5E6B67', lineHeight: 1.6 }}>{tr('يكفي الرقم: نأخذ المحكمة والموكل من هذا الملف، ونجلب الباقي من محاكم.')}</span>}
          </> : (
            <label style={LABEL}>{tr('الملف')}
              <select required value={autre} onChange={(e) => setAutre(e.target.value)} style={INPUT}>
                <option value="">{dossiers ? tr('اختاروا الملف') : tr('جارٍ التحميل…')}</option>
                {dossiers?.filter((d) => d.id !== dossierId && !lies.some((l) => l.dossier.id === d.id)).map((d) => <option key={d.id} value={d.id}>{d.numeroDossier}{d.titreAffaire ? ` · ${d.titreAffaire.slice(0, 60)}` : ''}</option>)}
              </select>
            </label>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="submit" className="mp-action" disabled={occupe} aria-busy={cle === mode} style={{ ...BTN, minHeight: 48, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}>
              <Attente actif={cle === mode} texte={tr('جارٍ الحفظ…')}>{mode === 'creer' ? tr('إضافة وربط') : tr('ربط')}</Attente>
            </button>
            <button type="button" onClick={fermer} style={{ ...BTN, minHeight: 48 }}>{tr('إلغاء')}</button>
          </div>
        </form>
      )}

      {error && !data && <button type="button" onClick={refetch} style={{ ...BTN, alignSelf: 'flex-start' }}>{tr('إعادة المحاولة')}</button>}

      {lies.map((l) => {
        const a = l.dossier.audience, aVenir = !!a && joursRestants(a.dateAudience) >= 0
        return (
          <div key={l.id} style={LIGNE}>
            <Link href={`/dossiers/${l.dossier.id}`} style={{ flex: '1 1 220px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3, color: '#15201E', textDecoration: 'none' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#0E5A4E' }}>{l.estOrigine ? (l.nature === 'APPEL' ? NOM.PREMIERE_INSTANCE : l.nature === 'CONNEXE' ? NOM.CONNEXE : tr('الملف الأصلي')) : NOM[l.nature]}</span>
              <span><strong className="num" style={{ fontSize: 16 }}>{l.dossier.numeroDossier}</strong><span style={{ fontSize: 14, color: '#3B4A47' }}> · {tribunalAr(l.dossier.tribunal)}</span></span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, color: aVenir ? '#22476A' : '#5E6B67', fontWeight: aVenir ? 600 : 400 }}>
                {a ? <><CalendarDays size={15} aria-hidden />{!aVenir ? tr('آخر جلسة') : a.premiereAudience ? tr('أول جلسة استئنافية') : tr('الجلسة المقبلة')}{' '}<span className="num">{fmtDate(a.dateAudience)}{heure(a.dateAudience) ? ` · ${heure(a.dateAudience)}` : ''}</span></>
                  : !l.dossier.derniereVerif ? tr('نجلب مساره من محاكم…') : tr('لا جلسة منشورة بعد')}
              </span>
            </Link>
            {!l.dossier.estActif && <span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('مؤرشف')}</span>}
            {!l.cite && !resume && <button type="button" onClick={() => delier(l)} disabled={occupe} aria-label={tr('فصل الملف {n}', { n: l.dossier.numeroDossier })} title={tr('فصل')} style={{ ...BTN, padding: 0, width: 44, justifyContent: 'center', borderRadius: '50%' }}><Unlink size={16} aria-hidden /></button>}
          </div>
        )
      })}

      {detectes.map((x) => (
        <div key={`${x.numero}-${x.tribunal}`} style={{ ...LIGNE, background: '#FFFFFF', border: '1.5px dashed #8C877C' }}>
          <div style={{ flex: '1 1 220px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#5E6B67' }}>{NOM[x.nature]}{' '}{tr('· وجدناه على محاكم')}</span>
            <span><strong className="num" style={{ fontSize: 16 }}>{x.numero}</strong>{x.tribunal && <span style={{ fontSize: 14, color: '#3B4A47' }}> · {motMahakim(x.tribunal)}</span>}</span>
            {x.dateInscription && <span style={{ fontSize: 14, color: '#5E6B67' }}>{tx('سُجّل يوم {d}', { d: <span className="num">{x.dateInscription}</span> })}</span>}
          </div>
          {!resume && x.nature !== 'CASSATION' && lireNumeroComplet(x.numero) && (
            <button type="button" className="mp-action" disabled={occupe} aria-busy={cle === `d:${x.numero}`} onClick={() => creer(`d:${x.numero}`, { numero: x.numero, nature: x.nature, ...(x.suivable ? { tribunalTexte: x.tribunal } : {}) })} style={{ ...BTN, gap: 6, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}>
              <Attente actif={cle === `d:${x.numero}`} texte={tr('جارٍ الإضافة…')}><Plus size={17} aria-hidden />{tr('تتبّع هذا الملف')}</Attente>
            </button>
          )}
        </div>
      ))}

      {data && !resume && !mode && !lies.length && !detectes.length && (
        <span style={{ fontSize: 15, color: '#3B4A47', lineHeight: 1.7 }}>{tr('لا ملف مرتبط بعد. إذا فُتح ملف استئناف وظهر على محاكم، نضيفه وحدنا ونبلغكم بأول جلسة.')}</span>
      )}
    </section>
  )
}
