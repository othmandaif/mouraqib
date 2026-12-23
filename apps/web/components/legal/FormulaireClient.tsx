'use client'
// Création / modification d'un client (modale), partagée par la liste et la fiche client.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, X } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { useToast } from '@/components/Toast'
import { Attente, useEnvoi } from '@/components/ui/Chargement'
import { BTN } from '@/components/legal/DeadlineCard'
import { INPUT, LABEL, autreLangue, type Client } from '@/lib/facturation'
import { langueCourante, t as tr } from '@/lib/langue'

interface Conflits { commeClient: { id: string; nom: string }[]; commeAdversaire: { dossierId: string; numeroDossier: string; adversaire: string }[] }

/** Création / modification d'un client (modale). Avertit si le nom figure comme adversaire dans un dossier. */
export function FormulaireClient({ initial, onFerme, onCree }: { initial?: Client; onFerme: () => void; onCree: (id: string) => void }) {
  const { toast } = useToast()
  const { cle, lancer } = useEnvoi()
  const [f, setF] = useState<Partial<Client>>(initial ?? { type: 'PERSONNE', nom: '' })
  const [nomDebounce, setNomDebounce] = useState(f.nom ?? '')
  const [erreurs, setErreurs] = useState<Record<string, string>>({})
  useEffect(() => { const t = setTimeout(() => setNomDebounce(f.nom ?? ''), 400); return () => clearTimeout(t) }, [f.nom])
  const { data: conflits } = useApi<Conflits>(nomDebounce.trim().length >= 3 ? `/clients/conflits?nom=${encodeURIComponent(nomDebounce.trim())}${initial ? `&sauf=${initial.id}` : ''}` : null)
  const champ = (k: keyof Client) => ({ value: (f[k] as string) ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value })) })
  const langueClient = f.langue ?? langueCourante()
  const traduit = (k: string) => ({ value: f.traductions?.[langueClient]?.[k] ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, traductions: { ...x.traductions, [langueClient]: { ...x.traductions?.[langueClient], [k]: e.target.value } } })) })
  const societe = f.type === 'SOCIETE'

  const enregistrer = (e: React.FormEvent) => {
    e.preventDefault()
    lancer('ok', async () => {
      setErreurs({})
      const { id: _id, estArchive: _a, ...corps } = f as Client
      try {
        const r = await apiFetch<{ id: string }>(initial ? `/clients/${initial.id}` : '/clients', { method: initial ? 'PATCH' : 'POST', body: JSON.stringify(corps) })
        toast(initial ? tr('حُفظت بطاقة الموكل.') : tr('أُضيف الموكل.'), 'success')
        onCree(r.id)
      } catch (err: any) {
        let champs: Record<string, string[]> | undefined
        try { champs = JSON.parse(err?.message ?? '')?.fieldErrors } catch { /* message simple */ }
        if (champs) setErreurs(Object.fromEntries(Object.entries(champs).map(([k, v]) => [k, v[0]])))
        toast(tr('تحقّقوا من الحقول.'), 'error')
      }
    })
  }

  const adv = conflits?.commeAdversaire ?? []
  const doublons = conflits?.commeClient ?? []
  return (
    <div role="dialog" aria-modal="true" aria-label={initial ? tr('تعديل بطاقة الموكل') : tr('موكل جديد')} onClick={onFerme} style={{ position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(21,32,30,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={enregistrer} style={{ background: '#FFFFFF', borderRadius: 20, width: 'min(640px, 100%)', maxHeight: '92vh', overflowY: 'auto', padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>{initial ? tr('تعديل بطاقة الموكل') : tr('موكل جديد')}</h2>
          <button type="button" onClick={onFerme} aria-label={tr('إغلاق')} style={{ ...BTN, padding: 0, width: 44, justifyContent: 'center', borderRadius: '50%' }}><X size={18} aria-hidden /></button>
        </div>
        <div role="radiogroup" aria-label={tr('نوع الموكل')} style={{ display: 'flex', gap: 8 }}>
          {([['PERSONNE', tr('شخص ذاتي')], ['SOCIETE', tr('شركة')]] as const).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={f.type === v} onClick={() => setF((x) => ({ ...x, type: v }))} className={f.type === v ? 'mp-choix' : ''} style={{ ...BTN, flex: 1, justifyContent: 'center' }}>{l}</button>
          ))}
        </div>
        <label style={LABEL}>{societe ? tr('اسم الشركة') : tr('الاسم الكامل')} *<input required {...champ('nom')} style={INPUT} autoFocus />{erreurs.nom && <span style={{ color: '#9B2C20' }}>{erreurs.nom}</span>}</label>
        {adv.length > 0 && (
          <div role="alert" style={{ display: 'flex', gap: 10, background: '#FBEAE7', border: '1px solid #F0C9C2', borderRadius: 12, padding: 12, fontSize: 14, color: '#6E1D14', lineHeight: 1.7 }}>
            <AlertTriangle size={18} style={{ flex: 'none', marginTop: 3 }} aria-hidden />
            <span><strong>{tr('تعارض مصالح محتمل:')}</strong>{' '}{tr('هذا الاسم خصم في')}{' '}{adv.map((d, i) => <span key={d.dossierId}>{i > 0 && tr('، ')}<Link href={`/dossiers/${d.dossierId}`} style={{ color: '#6E1D14', fontWeight: 700 }}>{tr('الملف')}{' '}<span className="num">{d.numeroDossier}</span></Link></span>)}.</span>
          </div>
        )}
        {!initial && doublons.length > 0 && <span style={{ fontSize: 13, color: '#7A4E06' }}>{tr('موكل باسم قريب موجود:')}{' '}{doublons.map((c) => c.nom).join(tr('، '))}</span>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          {societe ? <>
            <label style={LABEL}>{tr('ICE (15 رقماً)')}<input {...champ('ice')} inputMode="numeric" className="num" style={INPUT} />{erreurs.ice && <span style={{ color: '#9B2C20' }}>{erreurs.ice}</span>}</label>
            <label style={LABEL}>{tr('السجل التجاري')}<input {...champ('rc')} style={INPUT} /></label>
            <label style={LABEL}>{tr('التعريف الضريبي (IF)')}<input {...champ('identifiantFiscal')} style={INPUT} /></label>
            <label style={LABEL}>{tr('الممثل القانوني')}<input {...champ('representant')} style={INPUT} /></label>
          </> : <label style={LABEL}>{tr('رقم البطاقة الوطنية')}<input {...champ('cin')} style={INPUT} /></label>}
          <label style={LABEL}>{tr('الهاتف')}<input {...champ('telephone')} inputMode="tel" className="num" style={INPUT} /></label>
          <label style={LABEL}>{tr('البريد الإلكتروني')}<input {...champ('email')} type="email" dir="ltr" style={INPUT} />{erreurs.email && <span style={{ color: '#9B2C20' }}>{erreurs.email}</span>}</label>
          <label style={LABEL}>{tr('المدينة')}<input {...champ('ville')} style={INPUT} /></label>
        </div>
        <label style={LABEL}>{tr('العنوان')}<input {...champ('adresse')} style={INPUT} /></label>
        <div role="group" aria-label={tr('لغة فواتيره ورسائله')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#3B4A47' }}>{tr('لغة فواتيره ورسائله')}</span>
          {(['ar', 'fr'] as const).map((l) => <button key={l} type="button" lang={l} className="mp-choix" aria-pressed={(f.langue ?? langueCourante()) === l} onClick={() => setF((x) => ({ ...x, langue: l }))} style={BTN}>{l === 'ar' ? 'العربية' : 'Français'}</button>)}
        </div>
        {!!f.nom?.trim() && autreLangue(f.nom, langueClient) && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label style={LABEL}>{langueClient === 'fr' ? tr('اسمه بالفرنسية على الفاتورة') : tr('اسمه بالعربية على الفاتورة')}<input lang={langueClient} dir={langueClient === 'ar' ? 'rtl' : 'ltr'} {...traduit('nom')} style={INPUT} /></label>
            {!!f.adresse && autreLangue(f.adresse, langueClient) && <label style={LABEL}>{langueClient === 'fr' ? tr('عنوانه بالفرنسية') : tr('عنوانه بالعربية')}<input lang={langueClient} dir={langueClient === 'ar' ? 'rtl' : 'ltr'} {...traduit('adresse')} style={INPUT} /></label>}
          </div>
        )}
        <label style={LABEL}>{tr('ملاحظات')}<textarea {...champ('notes')} rows={3} style={{ ...INPUT, padding: 12, minHeight: 80, resize: 'vertical' }} /></label>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-start' }}>
          <button type="submit" className="mp-action" disabled={cle === 'ok'} style={{ ...BTN, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, minHeight: 48, padding: '0 22px' }}><Attente actif={cle === 'ok'} texte={tr('جارٍ الحفظ…')}>{tr('حفظ')}</Attente></button>
          <button type="button" onClick={onFerme} style={{ ...BTN, minHeight: 48 }}>{tr('إلغاء')}</button>
        </div>
      </form>
    </div>
  )
}
