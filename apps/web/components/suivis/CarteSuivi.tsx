'use client'
// Un procès-verbal ou une exécution : où il en est, le prochain rappel, et l'action suivante (étape, paiement, dossier ouvert).
import { useState } from 'react'
import Link from 'next/link'
import { BellRing, Check, RefreshCw, ChevronDown, FolderPlus, Pencil, Trash2, Wallet } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { ChampDate } from '@/components/ui/ChampDate'
import { Attente, useEnvoi } from '@/components/ui/Chargement'
import { confirmer } from '@/components/ui/confirmer'
import { BTN, fmtDate, heure, joursRestants } from '@/components/legal/DeadlineCard'
import { ChoixJuridiction, type Juridiction } from '@/components/legal/ChoixJuridiction'
import { lireNumeroComplet } from '@/components/legal/AjoutDossier'
import { feter } from '@/components/aide/confettis'
import { CARTE, INPUT, LABEL, centimesVersSaisie, dh, versCentimes } from '@/lib/facturation'
import { CHEMIN, ETAPES, NOM_ETAPE, aujourdhui, type StatutSuivi, type Suivi } from '@/lib/suivis'
import { t as tr, tx } from '@/lib/langue'
import { FormulaireSuivi } from './FormulaireSuivi'

const PRIMAIRE: React.CSSProperties = { ...BTN, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }
const ZONE: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 14, background: '#F5F3EE', borderRadius: 14, padding: 16 }

function Avancement({ s }: { s: Suivi }) {
  const chemin = CHEMIN[s.type]
  // « Difficulté » ou « classé » : hors du chemin, la barre garde la dernière étape normale atteinte
  const atteinte = Math.max(chemin.indexOf(s.statut), ...(chemin.includes(s.statut) ? [] : s.etapes.map((e) => chemin.indexOf(e.statut))), 0)
  return (
    <div role="img" aria-label={tr('المرحلة {n} من {m}: {nom}', { n: atteinte + 1, m: chemin.length, nom: NOM_ETAPE[s.statut] })} style={{ display: 'flex', gap: 5 }}>
      {chemin.map((e, i) => <span key={e} title={NOM_ETAPE[e]} style={{ flex: 1, height: 7, borderRadius: 4, background: i <= atteinte ? '#0E5A4E' : '#E4E0D6' }} />)}
    </div>
  )
}

export function CarteSuivi({ s, onMaj, onSupprime, sansDossier }: { s: Suivi; onMaj: (s: Suivi) => void; onSupprime: () => void; sansDossier?: boolean }) {
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  const [zone, setZone] = useState<'etape' | 'paiement' | 'dossier' | 'edition' | null>(null)
  const [historique, setHistorique] = useState(false)
  const reste = s.montantCentimes == null ? null : Math.max(0, s.montantCentimes - s.recuCentimes)
  const suivante = CHEMIN[s.type][CHEMIN[s.type].indexOf(s.statut) + 1]
  const [f, setF] = useState({ statut: s.statut as StatutSuivi, date: aujourdhui(), note: '', montant: '', reference: '', numero: '' })
  const [juridiction, setJuridiction] = useState<Juridiction | null>(null)
  const pv = s.type === 'PV'
  const enRetard = !!s.rappelAt && joursRestants(s.rappelAt) <= 0
  const lu = lireNumeroComplet(f.numero)

  const ouvrir = (z: typeof zone) => {
    setZone(zone === z ? null : z); setJuridiction(null)
    setF({ statut: suivante && suivante !== 'PV_DOSSIER' ? suivante : s.statut, date: aujourdhui(), note: '', montant: centimesVersSaisie(reste), reference: '', numero: '' })
  }
  const envoyer = (k: string, chemin: string, corps: object | null, ok: string, fete?: boolean) => lancer(k, async () => {
    try {
      const r = await apiFetch<Suivi>(`/suivis/${s.id}${chemin}`, corps ? { method: 'POST', body: JSON.stringify(corps) } : { method: 'DELETE' })
      toast(ok, 'success'); if (fete && r.recuCentimes >= (r.montantCentimes ?? Infinity)) feter()
      setZone(null); setJuridiction(null); onMaj(r)
    } catch (e: any) {
      if (e?.data?.code === 'JURIDICTION') { setJuridiction({ courAppel: '', tribunalPrimaire: '' }); return }
      toast(erreurAr(e?.message) || tr('تعذّر الحفظ. أعيدوا المحاولة.'), 'error')
    }
  })
  const valider = (e: React.FormEvent) => {
    e.preventDefault()
    if (zone === 'etape') return envoyer('ok', '/etapes', { statut: f.statut, date: f.date, note: f.note }, tr('سُجّلت المرحلة.'))
    if (zone === 'paiement') {
      const montantCentimes = versCentimes(f.montant)
      if (!montantCentimes) { toast(tr('أدخلوا مبلغاً صالحاً.'), 'error'); return }
      return envoyer('ok', '/paiements', { montantCentimes, date: f.date, reference: f.reference, note: f.note }, tr('سُجّل الأداء.'), true)
    }
    if (!lu) { toast(tr('اكتبوا الرقم كاملاً بثلاثة أجزاء: السنة/الرمز/الرقم، مثلاً 2025/1201/1487.'), 'error'); return }
    envoyer('ok', '/dossier', { numero: f.numero, ...(juridiction?.courAppel ? { courAppel: juridiction.courAppel, tribunalPrimaire: juridiction.tribunalPrimaire || undefined } : {}) }, tr('أُضيف الملف إلى حسابكم وبدأت متابعته على محاكم.'))
  }
  const nonLu = s.auto && !s.fini && Date.now() - new Date(s.luAt ?? s.createdAt).getTime() > 48 * 3_600_000
  const verifier = () => lancer('verif', async () => {
    try { await apiFetch(`/suivis/${s.id}/verifier`, { method: 'POST' }); toast(tr('بدأ البحث على محاكم. تظهر النتيجة هنا بعد دقائق.'), 'success') }
    catch (e: any) { toast(erreurAr(e?.message) || tr('تعذّر تنفيذ العملية.'), 'error') }
  })
  const supprimer = async () => {
    if (!(await confirmer({ message: tr('حذف هذه المتابعة ومراحلها نهائياً؟'), action: tr('حذف'), danger: true }))) return
    lancer('suppr', async () => { try { await apiFetch(`/suivis/${s.id}`, { method: 'DELETE' }); toast(tr('حُذفت المتابعة.'), 'success'); onSupprime() } catch { toast(tr('تعذّر الحذف.'), 'error') } })
  }

  if (zone === 'edition') return <FormulaireSuivi type={s.type} suivi={s} onFait={(x) => { setZone(null); onMaj(x) }} onAnnuler={() => setZone(null)} />
  return (
    <article style={{ ...CARTE, gap: 14, minWidth: 0, ...(enRetard ? { borderColor: '#F2A93B' } : {}) }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: '1 1 240px' }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, overflowWrap: 'anywhere' }}>{pv ? <>{tr('محضر')}{' '}<bdi className="num">{s.numero}</bdi></> : <bdi>{s.compagnie}</bdi>}</h2>
          <span style={{ fontSize: 14, color: '#5E6B67', overflowWrap: 'anywhere' }}>
            {[pv ? s.service : s.numero && `${tr('ملف التنفيذ')} \u2066${s.numero}\u2069`, !pv && s.numeroInaba && `${tr('الإنابة')} \u2066${s.numeroInaba}\u2069`, s.tribunal, s.objet, s.client?.nom, s.datePv && `\u2066${fmtDate(s.datePv)}\u2069`].filter(Boolean).join(' · ')}
          </span>
        </div>
        <span style={{ fontSize: 14, fontWeight: 600, borderRadius: 999, padding: '5px 14px', ...(s.statut === 'EXE_DIFFICULTE' ? { background: '#FBE3DF', color: '#9B2C20' } : s.statut === 'PV_CLASSE' ? { background: '#F1EFEA', color: '#3B4A47' } : { background: '#E3F0EC', color: '#0B4A40' }) }}>{NOM_ETAPE[s.statut]}</span>
      </div>
      <Avancement s={s} />

      {!pv && (s.montantCentimes != null || s.recuCentimes > 0) && (
        <dl style={{ margin: 0, display: 'flex', flexWrap: 'wrap', gap: '8px 28px' }}>
          {([[tr('المستحق'), s.montantCentimes], [tr('توصلنا به'), s.recuCentimes], [tr('الباقي'), reste]] as const).filter(([, v]) => v != null).map(([l, v]) => <div key={l}><dt style={{ fontSize: 13, color: '#5E6B67' }}>{l}</dt><dd className="num" style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>{dh(v!)}</dd></div>)}
        </dl>
      )}
      {s.dossier && !sansDossier && <Link href={`/dossiers/${s.dossier.id}`} style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, fontSize: 15, fontWeight: 600 }}>{tr('الملف')}<span className="num">{s.dossier.numeroDossier}</span></Link>}
      {s.auto && !s.fini && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 12px', fontSize: 14, color: nonLu ? '#7A4E06' : '#3B4A47', background: nonLu ? '#FDF1DC' : '#F5F3EE', borderRadius: 12, padding: '4px 14px' }}>
          <span style={{ flex: '1 1 220px', lineHeight: 1.6 }}>{nonLu ? tr('لم نتمكن من مراجعته على محاكم منذ أكثر من يومين. راجعوه بأنفسكم.')
            : !s.luAt ? tr('نبحث عنه على محاكم…')
            : tx(s.trouve ? 'راجعناه على محاكم يوم {d}' : 'لم يُنشر بعد على محاكم · آخر بحث {d}', { d: <span className="num">{fmtDate(s.luAt)} {heure(s.luAt)}</span> })}</span>
          <button type="button" disabled={occupe} aria-busy={cle === 'verif'} onClick={verifier} style={{ ...BTN, border: 0, background: 'transparent', color: '#0E5A4E', padding: 0 }}><Attente actif={cle === 'verif'} texte={tr('جارٍ الطلب…')} sombre><RefreshCw size={15} aria-hidden />{tr('مراجعة الآن')}</Attente></button>
        </div>
      )}
      {s.rappelAt && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, alignSelf: 'flex-start', fontSize: 14, ...(enRetard ? { fontWeight: 600, background: '#FDF1DC', color: '#7A4E06', borderRadius: 999, padding: '5px 14px' } : { color: '#5E6B67' }) }}><BellRing size={15} aria-hidden />{enRetard ? tr('حان وقت المراجعة') : tx('التذكير المقبل: {d}', { d: <span className="num">{fmtDate(s.rappelAt)}</span> })}</span>}

      {zone && (
        <form onSubmit={valider} style={ZONE}>
          {zone === 'etape' && <>
            <div role="radiogroup" aria-label={tr('المرحلة')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {ETAPES[s.type].filter((x) => x !== 'PV_DOSSIER' || s.dossier).map((x) => <button key={x} type="button" role="radio" aria-checked={f.statut === x} className="mp-choix" onClick={() => setF((v) => ({ ...v, statut: x }))} style={BTN}><span aria-hidden className="mp-radio" />{NOM_ETAPE[x]}{x === s.statut ? ` ${tr('(لا جديد)')}` : ''}</button>)}
            </div>
          </>}
          {zone === 'dossier' && <>
            <label style={LABEL}>{tr('رقم الملف الذي فُتح: السنة/الرمز/الرقم')}<input autoFocus required className="num" dir="ltr" autoComplete="off" value={f.numero} placeholder="2026/2101/845" onChange={(e) => { setF((v) => ({ ...v, numero: e.target.value.slice(0, 24) })); setJuridiction(null) }} style={{ ...INPUT, fontSize: 18, fontWeight: 600, maxWidth: 320 }} /></label>
            {juridiction && lu && <><span role="status" style={{ fontSize: 14, fontWeight: 600, color: '#7A4E06' }}>{tr('في أي محكمة هذا الملف؟')}</span><ChoixJuridiction code={lu.code} valeur={juridiction} onChange={setJuridiction} /></>}
          </>}
          {zone !== 'dossier' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              {zone === 'paiement' && <label style={LABEL}>{tr('المبلغ (درهم)')}<input autoFocus required inputMode="decimal" className="num" value={f.montant} onChange={(e) => setF((v) => ({ ...v, montant: e.target.value }))} style={{ ...INPUT, textAlign: 'start' }} /></label>}
              <label style={LABEL}>{tr('التاريخ')}<ChampDate required value={f.date} max={aujourdhui()} onChange={(v) => setF((x) => ({ ...x, date: v }))} style={INPUT} /></label>
              {zone === 'paiement' && <label style={LABEL}>{tr('المرجع (رقم الشيك أو التحويل)')}<input className="num" maxLength={80} value={f.reference} onChange={(e) => setF((v) => ({ ...v, reference: e.target.value }))} style={INPUT} /></label>}
              <label style={LABEL}>{tr('ملاحظة')}<input maxLength={500} value={f.note} onChange={(e) => setF((v) => ({ ...v, note: e.target.value }))} style={INPUT} /></label>
            </div>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="submit" className="mp-action" disabled={occupe} aria-busy={cle === 'ok'} style={{ ...PRIMAIRE, minHeight: 48 }}><Attente actif={cle === 'ok'} texte={tr('جارٍ الحفظ…')}>{zone === 'dossier' ? tr('إضافة الملف ومتابعته') : tr('تسجيل')}</Attente></button>
            <button type="button" onClick={() => setZone(null)} style={{ ...BTN, minHeight: 48 }}>{tr('إلغاء')}</button>
          </div>
        </form>
      )}

      {!zone && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {pv && !s.dossier && <button type="button" className="mp-action" onClick={() => ouvrir('dossier')} style={PRIMAIRE}><FolderPlus size={17} aria-hidden />{tr('فُتح ملف؟ أضيفوه')}</button>}
          {!pv && s.statut !== 'EXE_REMISE' && (reste === null || reste > 0) && <button type="button" onClick={() => ouvrir('paiement')} style={BTN}><Wallet size={16} aria-hidden />{tr('تسجيل أداء')}</button>}
          <button type="button" className={pv || s.fini ? undefined : 'mp-action'} onClick={() => ouvrir('etape')} style={pv || s.fini ? BTN : PRIMAIRE}><Check size={16} aria-hidden />{tr('تحديث المرحلة')}</button>
          <span style={{ marginInlineStart: 'auto', display: 'inline-flex', gap: 6 }}>
            <button type="button" aria-label={tr('تعديل')} title={tr('تعديل')} onClick={() => setZone('edition')} style={{ ...BTN, padding: 0, width: 44, justifyContent: 'center' }}><Pencil size={16} aria-hidden /></button>
            <button type="button" aria-label={tr('حذف')} title={tr('حذف')} disabled={occupe} onClick={supprimer} style={{ ...BTN, padding: 0, width: 44, justifyContent: 'center', color: '#9B2C20' }}><Trash2 size={16} aria-hidden /></button>
          </span>
        </div>
      )}

      <div style={{ borderTop: '1px solid #EEEAE1', paddingTop: 6 }}>
        <button type="button" aria-expanded={historique} onClick={() => setHistorique((v) => !v)} style={{ ...BTN, border: 0, padding: 0, background: 'transparent', color: '#0E5A4E' }}><ChevronDown size={16} aria-hidden style={{ transform: historique ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />{tr('كل المراحل')}{' '}<span className="num">{s.etapes.length}</span></button>
        {historique && (
          <ol style={{ listStyle: 'none', margin: '6px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {s.etapes.map((e) => (
              <li key={e.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span aria-hidden style={{ flex: 'none', width: 12, height: 12, borderRadius: '50%', marginTop: 6, background: e.montantCentimes ? '#22476A' : '#0E5A4E' }} />
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 13, color: '#5E6B67' }}><span className="num">{fmtDate(e.date)}</span>{e.auto ? ` ${tr('· من محاكم')}` : ''}</span>
                  <span style={{ fontSize: 15, overflowWrap: 'anywhere' }}>{e.montantCentimes ? <>{tr('أداء')}{' '}<strong className="num">{dh(e.montantCentimes)}</strong>{e.reference ? <> · <bdi className="num">{e.reference}</bdi></> : null}</> : NOM_ETAPE[e.statut]}{e.note ? <span style={{ color: '#3B4A47' }}> · <bdi>{e.note}</bdi></span> : null}</span>
                </div>
                {s.etapes.length > 1 && <button type="button" disabled={occupe} aria-label={tr('حذف هذه المرحلة')} title={tr('حذف هذه المرحلة')} onClick={async () => { if (await confirmer({ message: tr('حذف هذه المرحلة؟'), action: tr('حذف'), danger: true })) envoyer(`e:${e.id}`, `/etapes/${e.id}`, null, tr('حُذفت المرحلة.')) }} style={{ ...BTN, border: 0, padding: 0, width: 44, justifyContent: 'center', color: '#5E6B67' }}><Trash2 size={15} aria-hidden /></button>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </article>
  )
}
