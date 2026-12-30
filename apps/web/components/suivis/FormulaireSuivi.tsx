'use client'
// Nouveau suivi, ou modification : le strict nécessaire d'abord, le reste sous « تفاصيل أخرى ».
import { useEffect, useState } from 'react'
import { useApi } from '@/hooks/useApi'
import { useAuth, aDroit } from '@/hooks/useAuth'
import { apiFetch } from '@/lib/api'
import { useToast } from '@/components/Toast'
import { ChampDate } from '@/components/ui/ChampDate'
import { Attente, useEnvoi } from '@/components/ui/Chargement'
import { BTN } from '@/components/legal/DeadlineCard'
import { CARTE, H2, INPUT, LABEL, centimesVersSaisie, versCentimes } from '@/lib/facturation'
import { ChoixJuridiction } from '@/components/legal/ChoixJuridiction'
import { lireNumeroComplet } from '@/components/legal/AjoutDossier'
import { CHEMIN, NOM_ETAPE, TYPES_POLICE, aujourdhui, type StatutSuivi, type Suivi, type TypeSuivi } from '@/lib/suivis'
import { pluriel, t as tr } from '@/lib/langue'

export const motJours = (n: number) => pluriel(n, { un: 'يوم', deux: 'يومان', pl: 'أيام', acc: 'يوماً' }, { un: 'jour', pl: 'jours' })
const Facultatif = () => <span style={{ fontWeight: 400, color: '#5E6B67' }}> {tr('(اختياري)')}</span>

type Services = { statut: 'encours' | 'pret' | 'echec'; services?: { type: number; nom: string }[] }
/** Services proposés par mahakim ; la première demande pour un tribunal prend quelques dizaines de secondes. */
function useServicesPolice(courAppel: string, tribunal: string, type: number | null) {
  const [r, setR] = useState<Services>({ statut: 'encours' })
  const [essai, setEssai] = useState(0)
  useEffect(() => {
    if (!courAppel || type == null) return
    let fini = false, minuterie: ReturnType<typeof setTimeout>
    const debut = Date.now()
    setR({ statut: 'encours' })
    const demander = async () => {
      const v = await apiFetch<Services>(`/suivis/services?${new URLSearchParams({ courAppel, tribunal, type: String(type) })}`).catch((): Services => ({ statut: 'echec' }))
      if (fini) return
      if (v.statut === 'encours' && Date.now() - debut < 150_000) minuterie = setTimeout(demander, 3000)
      else setR(v.statut === 'encours' ? { statut: 'echec' } : v)
    }
    demander()
    return () => { fini = true; clearTimeout(minuterie) }
  }, [courAppel, tribunal, type, essai])
  return { statut: r.statut, liste: r.services ?? [], reessayer: () => setEssai((n) => n + 1) }
}

export function FormulaireSuivi({ type, suivi, dossierId, onFait, onAnnuler }: { type: TypeSuivi; suivi?: Suivi; dossierId?: string; onFait: (s: Suivi) => void; onAnnuler: () => void }) {
  const { toast } = useToast()
  const { user } = useAuth()
  const { cle, lancer } = useEnvoi()
  const pv = type === 'PV'
  const [f, setF] = useState({
    numero: suivi?.numero ?? '', service: suivi?.service ?? '', datePv: suivi?.datePv?.slice(0, 10) ?? '', compagnie: suivi?.compagnie ?? '', numeroInaba: suivi?.numeroInaba ?? '',
    montant: centimesVersSaisie(suivi?.montantCentimes), courAppel: suivi?.courAppel ?? '', tribunal: suivi?.tribunal ?? '', typePolice: suivi?.typePolice ?? null as number | null, objet: suivi?.objet ?? '', rappelJours: suivi?.rappelJours ?? 15,
    clientId: suivi?.client?.id ?? '', dossierId: suivi?.dossier?.id ?? dossierId ?? '', statut: CHEMIN[type][0] as StatutSuivi,
  })
  const { data: clients } = useApi<{ id: string; nom: string }[]>(!dossierId && aDroit(user, 'CRM') ? '/clients' : null)
  const { data: dossiers } = useApi<{ id: string; numeroDossier: string; titreAffaire: string | null }[]>(!pv && !dossierId ? '/dossiers' : null)
  const police = f.typePolice === 6 ? 1 : f.typePolice
  const services = useServicesPolice(pv ? f.courAppel : '', f.tribunal, police)
  const suiviAuto = pv ? /^\s*\d+\s*[/-]\s*\d{4}\s*$/.test(f.numero) && !!f.courAppel && !!f.service && f.typePolice != null : !!lireNumeroComplet(f.numero) && !!f.courAppel && !!f.tribunal
  const champ = (k: 'numero' | 'service' | 'compagnie' | 'numeroInaba' | 'montant' | 'objet', props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <input value={f[k]} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))} {...props} style={{ ...INPUT, ...props.style }} />

  const valider = (e: React.FormEvent) => {
    e.preventDefault()
    const montantCentimes = f.montant.trim() ? versCentimes(f.montant) : null
    if (f.montant.trim() && !montantCentimes) { toast(tr('أدخلوا مبلغاً صالحاً.'), 'error'); return }
    const commun = { numero: f.numero, courAppel: f.courAppel, tribunal: f.tribunal, objet: f.objet, rappelJours: f.rappelJours, clientId: f.clientId || null, ...(pv ? { service: f.service, typePolice: f.typePolice, datePv: f.datePv || null } : { compagnie: f.compagnie, numeroInaba: f.numeroInaba, montantCentimes, dossierId: f.dossierId || null }) }
    lancer('ok', async () => {
      try {
        const s = await apiFetch<Suivi>(suivi ? `/suivis/${suivi.id}` : '/suivis', { method: suivi ? 'PATCH' : 'POST', body: JSON.stringify(suivi ? commun : { type, statut: f.statut, ...commun }) })
        toast(suivi ? tr('حُفظت التعديلات.') : f.rappelJours ? tr('بدأت المتابعة. سنذكّركم بمراجعتها.') : tr('بدأت المتابعة.'), 'success')
        onFait(s)
      } catch { toast(tr('تعذّر الحفظ. راجعوا الخانات.'), 'error') }
    })
  }

  return (
    <form onSubmit={valider} style={{ ...CARTE, gap: 16 }}>
      <h2 style={H2}>{suivi ? tr('تعديل المعلومات') : pv ? tr('محضر جديد') : tr('تنفيذ جديد على شركة تأمين')}</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        {pv ? <>
          <label style={LABEL}>{tr('رقم المحضر')}{champ('numero', { required: true, maxLength: 60, className: 'num', dir: 'ltr', autoFocus: true, placeholder: '1234/2026' })}</label>
          <label style={LABEL}><span>{tr('تاريخ المحضر')}<Facultatif /></span><ChampDate value={f.datePv} max={aujourdhui()} onChange={(v) => setF((x) => ({ ...x, datePv: v }))} style={INPUT} /></label>
        </> : <>
          <label style={LABEL}>{tr('شركة التأمين')}{champ('compagnie', { required: true, maxLength: 160, autoFocus: true })}</label>
          <label style={LABEL}><span>{tr('المبلغ المستحق (درهم)')}<Facultatif /></span>{champ('montant', { inputMode: 'decimal', className: 'num', style: { textAlign: 'start' } })}</label>
          <label style={LABEL}><span>{tr('رقم ملف التنفيذ')}<Facultatif /></span>{champ('numero', { maxLength: 60, className: 'num', dir: 'ltr', placeholder: '2026/6209/845' })}</label>
          <label style={LABEL}><span>{tr('رقم الإنابة')}<Facultatif /></span>{champ('numeroInaba', { maxLength: 60, className: 'num', dir: 'ltr' })}</label>
        </>}
        {!pv && !dossierId && (
          <label style={LABEL}><span>{tr('الملف الذي صدر فيه الحكم')}<Facultatif /></span>
            <select value={f.dossierId} onChange={(e) => setF((x) => ({ ...x, dossierId: e.target.value }))} style={INPUT}>
              <option value="">{tr('— دون ملف —')}</option>
              {dossiers?.map((d) => <option key={d.id} value={d.id}>{d.numeroDossier}{d.titreAffaire ? ` · ${d.titreAffaire.slice(0, 50)}` : ''}</option>)}
            </select>
          </label>
        )}
        {!!clients?.length && (
          <label style={LABEL}><span>{tr('الموكل')}<Facultatif /></span>
            <select value={f.clientId} onChange={(e) => setF((x) => ({ ...x, clientId: e.target.value }))} style={INPUT}>
              <option value="">{tr('بدون ربط الآن')}</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </select>
          </label>
        )}
        <label style={LABEL}><span>{tr('الموضوع')}<Facultatif /></span>{champ('objet', { maxLength: 300, placeholder: pv ? tr('مثلاً: حادثة سير، شيك بدون رصيد') : tr('مثلاً: تعويض عن حادثة سير') })}</label>
      </div>
      <fieldset style={{ margin: 0, border: 0, minWidth: 0, background: '#F5F3EE', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <legend style={{ float: 'inline-start', padding: 0, fontSize: 15, fontWeight: 600 }}>{tr('المتابعة على محاكم')}</legend>
        <ChoixJuridiction facultatif code={pv ? '2101' : '6209'} valeur={{ courAppel: f.courAppel, tribunalPrimaire: f.tribunal }} onChange={(v) => setF((x) => ({ ...x, courAppel: v.courAppel, tribunal: v.tribunalPrimaire, ...(pv ? { service: '', typePolice: null } : {}) }))} />
        {pv && f.courAppel && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label style={LABEL}>{tr('الجهة التي حررته')}
              <select value={police ?? ''} onChange={(e) => setF((x) => ({ ...x, service: '', typePolice: e.target.value === '' ? null : Number(e.target.value) }))} style={INPUT}>
                <option value="">{tr('اختاروا الجهة')}</option>
                {TYPES_POLICE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            {police != null && (
              <label style={LABEL}>{tr('المصلحة')}
                {services.statut === 'echec' ? <button type="button" onClick={services.reessayer} style={{ ...BTN, minHeight: 46, justifyContent: 'center' }}>{tr('محاكم لا يجيب. إعادة المحاولة')}</button> : (
                  <select value={f.service} disabled={services.statut !== 'pret'} onChange={(e) => { const s = services.liste.find((x) => x.nom === e.target.value); setF((x) => ({ ...x, service: e.target.value, ...(s ? { typePolice: s.type } : {}) })) }} style={INPUT}>
                    <option value="">{services.statut === 'pret' ? (services.liste.length ? tr('اختاروا المصلحة') : tr('لا مصلحة لهذه الجهة على محاكم')) : tr('نجلب اللائحة من محاكم…')}</option>
                    {f.service && !services.liste.some((x) => x.nom === f.service) && <option value={f.service}>{f.service}</option>}
                    {services.liste.map((x) => <option key={x.nom} value={x.nom}>{x.nom}</option>)}
                  </select>
                )}
              </label>
            )}
          </div>
        )}
        <span role="status" style={{ fontSize: 14, lineHeight: 1.6, color: suiviAuto ? '#0B4A40' : '#5E6B67', fontWeight: suiviAuto ? 600 : 400 }}>{suiviAuto
          ? tr('سنبحث عنه على محاكم كل يوم ونبلغكم بكل جديد.')
          : pv ? tr('اكتبوا الرقم مع السنة (1234/2026) واختاروا المحكمة والمصلحة: نبحث عنه على محاكم كل يوم.') : tr('اكتبوا رقم ملف التنفيذ كاملاً واختاروا المحكمة: نبحث عنه على محاكم كل يوم.')}</span>
      </fieldset>
      {!suivi && (
        <div style={{ ...LABEL, gap: 8 }}><span id="sv-etape">{tr('أين وصلت الآن؟')}</span>
          <div role="radiogroup" aria-labelledby="sv-etape" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {CHEMIN[type].filter((s) => s !== 'PV_DOSSIER' && s !== 'EXE_PAYEE' && s !== 'EXE_REMISE').map((s) => <button key={s} type="button" role="radio" aria-checked={f.statut === s} className="mp-choix" onClick={() => setF((x) => ({ ...x, statut: s }))} style={BTN}><span aria-hidden className="mp-radio" />{NOM_ETAPE[s]}</button>)}
          </div>
        </div>
      )}
      <div style={{ ...LABEL, gap: 8 }}><span id="sv-rappel">{tr('ذكّروني بمراجعته كل')}</span>
        <div role="radiogroup" aria-labelledby="sv-rappel" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {[7, 15, 30, 0].map((n) => <button key={n} type="button" role="radio" aria-checked={f.rappelJours === n} className="mp-choix" onClick={() => setF((x) => ({ ...x, rappelJours: n }))} style={BTN}><span aria-hidden className="mp-radio" />{n ? <><span className="num">{n}</span> {motJours(n)}</> : tr('دون تذكير')}</button>)}
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button type="submit" className="mp-action" disabled={cle === 'ok'} aria-busy={cle === 'ok'} style={{ ...BTN, minHeight: 48, padding: '0 22px', background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><Attente actif={cle === 'ok'} texte={tr('جارٍ الحفظ…')}>{suivi ? tr('حفظ') : tr('بدء المتابعة')}</Attente></button>
        <button type="button" onClick={onAnnuler} style={{ ...BTN, minHeight: 48 }}>{tr('إلغاء')}</button>
      </div>
    </form>
  )
}
