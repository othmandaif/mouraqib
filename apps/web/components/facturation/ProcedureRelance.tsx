'use client'
// Procédure de relance : l'avocat décide quand, par quel canal et avec quels mots. Rien ne part seul tant qu'il ne l'active pas.
import { useEffect, useState } from 'react'
import { BellRing, ListOrdered, Mail, MessageCircle, Plus, RotateCcw, Send, Trash2 } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { useToast } from '@/components/Toast'
import { Attente, ErreurChargement, SqueletteListe, useEnvoi } from '@/components/ui/Chargement'
import { TitreCarte } from '@/components/ui/Visuels'
import { BTN } from '@/components/legal/DeadlineCard'
import { CARTE, INPUT, LABEL, NIVEAU_MESSAGE, type Canal } from '@/lib/facturation'
import { langueCourante, t as tr, type Langue } from '@/lib/langue'

interface Etape { jours: number; canal: Canal; ton: 1 | 2 | 3; message?: { ar?: string; fr?: string } }
interface Procedure { envoiAuto: boolean; canalEnvoi: Canal; relanceAuto: boolean; whatsappMode: 'PERSONNEL' | 'SERVICE'; etapes: Etape[]; reglee: boolean; canaux: { email: boolean; service: boolean }; modeles: Record<Langue, string[]> }

const MODELES: [string, Etape[]][] = [
  [tr('مرنة'), [{ jours: 7, canal: 'WHATSAPP', ton: 1 }, { jours: 30, canal: 'WHATSAPP', ton: 2 }]],
  [tr('عادية'), [{ jours: 3, canal: 'WHATSAPP', ton: 1 }, { jours: 15, canal: 'WHATSAPP', ton: 2 }, { jours: 30, canal: 'EMAIL', ton: 3 }]],
  [tr('صارمة'), [{ jours: -3, canal: 'WHATSAPP', ton: 1 }, { jours: 3, canal: 'WHATSAPP', ton: 1 }, { jours: 10, canal: 'EMAIL', ton: 2 }, { jours: 20, canal: 'EMAIL', ton: 3 }]],
]
const sansTexte = (l: Etape[]) => l.map((e) => `${e.jours}${e.canal}${e.ton}`).join()
const REPERES: [string, string][] = [['{client}', tr('اسم الموكل')], ['{facture}', tr('الفاتورة ورقمها')], ['{reste}', tr('الباقي للأداء')], ['{echeance}', tr('الأجل')], ['{lien}', tr('رابط الفاتورة')]]

const CSS = `
.pr-f{position:relative;list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
.pr-e{position:relative;padding-inline-start:44px}
.pr-e::before{content:'';position:absolute;inset-inline-start:15px;top:34px;bottom:-14px;width:2px;background:#CDE5DD}
.pr-e:last-child::before{display:none}
.pr-n{position:absolute;inset-inline-start:0;top:12px;width:32px;height:32px;border-radius:50%;background:#0E5A4E;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:15px}
.pr-b{border:1px solid #E4E0D6;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:12px}
.pr-r{display:flex;flex-wrap:wrap;gap:12px;align-items:end}
.pr-sw{flex:none;width:46px;height:28px;border-radius:999px;border:0;padding:3px;cursor:pointer;display:inline-flex;transition:background .15s}
.pr-sw i{width:22px;height:22px;border-radius:50%;background:#FFFFFF;transition:margin .15s;display:block}
`

function Interrupteur({ actif, onChange, titre, aide }: { actif: boolean; onChange: (v: boolean) => void; titre: string; aide: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, minHeight: 44 }}>
      <span style={{ flex: 1, minWidth: 0 }}><strong style={{ fontWeight: 600, fontSize: 15, display: 'block' }}>{titre}</strong><span style={{ fontSize: 13.5, color: '#5E6B67', lineHeight: 1.6 }}>{aide}</span></span>
      <button type="button" role="switch" aria-checked={actif} aria-label={titre} className="pr-sw" onClick={() => onChange(!actif)} style={{ background: actif ? '#0E5A4E' : '#8C877C' }}><i style={{ marginInlineStart: actif ? 18 : 0 }} /></button>
    </div>
  )
}
function ChoixCanal({ v, onChange, nom }: { v: Canal; onChange: (c: Canal) => void; nom: string }) {
  return (
    <div role="group" aria-label={nom} style={{ display: 'flex', gap: 6 }}>
      {([['WHATSAPP', tr('واتساب'), MessageCircle], ['EMAIL', tr('البريد'), Mail]] as const).map(([c, l, Icon]) => <button key={c} type="button" className="mp-choix" aria-pressed={v === c} onClick={() => onChange(c)} style={{ ...BTN, gap: 6 }}><Icon size={16} aria-hidden />{l}</button>)}
    </div>
  )
}

export function ProcedureRelance() {
  const { data, error, refetch } = useApi<Procedure>('/facturation/procedure')
  const { toast } = useToast()
  const { cle, lancer } = useEnvoi()
  const [p, setP] = useState<Procedure | null>(null)
  const [ouvert, setOuvert] = useState<number | null>(null) // étape dont le message est affiché
  const [langue, setLangue] = useState<Langue>(langueCourante())
  useEffect(() => { if (data) setP((x) => x ?? data) }, [data])
  if (error && !data) return <ErreurChargement quoi={tr('مسطرة التذكير')} onReessayer={refetch} />
  if (!p) return <section style={CARTE}><SqueletteListe n={4} /></section>
  const maj = (x: Partial<Procedure>) => setP({ ...p, ...x })
  const etape = (i: number, x: Partial<Etape>) => maj({ etapes: p.etapes.map((e, j) => (j === i ? { ...e, ...x } : e)) })
  const triees = [...p.etapes].sort((a, b) => a.jours - b.jours)
  const tropProches = triees.some((e, i) => i > 0 && e.jours - triees[i - 1].jours < 2)
  const enregistrer = () => lancer('ok', async () => {
    try {
      const { envoiAuto, canalEnvoi, relanceAuto, whatsappMode } = p
      await apiFetch('/facturation/procedure', { method: 'PUT', body: JSON.stringify({ envoiAuto, canalEnvoi, relanceAuto, whatsappMode, etapes: triees }) })
      maj({ etapes: triees, reglee: true }); setOuvert(null)
      toast(tr('حُفظت مسطرة التذكير.'), 'success'); void refetch()
    } catch { toast(tr('تعذّر الحفظ. تحقّقوا من الحقول.'), 'error') }
  })
  const auto = p.envoiAuto || p.relanceAuto
  const wtspManuel = p.whatsappMode === 'PERSONNEL' && ((p.relanceAuto && p.etapes.some((e) => e.canal === 'WHATSAPP')) || (p.envoiAuto && p.canalEnvoi === 'WHATSAPP'))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{CSS}</style>
      <section style={CARTE}>
        <TitreCarte Icon={ListOrdered}>{tr('متى وكيف نذكّر الموكل؟')}</TitreCarte>
        <div role="group" aria-label={tr('مساطر جاهزة')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {MODELES.map(([l, e]) => <button key={l} type="button" className="mp-choix" aria-pressed={sansTexte(triees) === sansTexte(e)} onClick={() => { maj({ etapes: e }); setOuvert(null) }} style={BTN}><span aria-hidden className="mp-radio" />{l}</button>)}
        </div>
        <ol className="pr-f">
          {p.etapes.map((e, i) => {
            const perso = e.message?.[langue]
            return (
              <li key={i} className="pr-e">
                <span className="pr-n" aria-hidden><span className="num">{i + 1}</span></span>
                <div className="pr-b">
                  <div className="pr-r">
                    <label style={LABEL}>{tr('عدد الأيام')}
                      <span style={{ display: 'flex', gap: 6 }}>
                        <input type="number" min={0} max={180} className="num" value={Math.abs(e.jours)} onChange={(x) => { const n = Math.max(0, Math.min(180, Number(x.target.value) || 0)); etape(i, { jours: e.jours < 0 ? -Math.min(30, n) : n }) }} style={{ ...INPUT, width: 64, padding: '0 6px', flex: 'none', textAlign: 'center' }} />
                        <select aria-label={tr('قبل الأجل أو بعده')} value={e.jours < 0 ? 'avant' : 'apres'} onChange={(x) => etape(i, { jours: x.target.value === 'avant' ? -Math.min(30, Math.abs(e.jours) || 3) : Math.abs(e.jours) })} style={{ ...INPUT, width: 'auto', padding: '0 10px' }}>
                          <option value="apres">{tr('بعد الأجل')}</option><option value="avant">{tr('قبل الأجل')}</option>
                        </select>
                      </span>
                    </label>
                    <label style={LABEL}>{tr('نبرة الرسالة')}
                      <select value={e.ton} onChange={(x) => etape(i, { ton: Number(x.target.value) as 1 | 2 | 3 })} style={{ ...INPUT, width: 'auto' }}>{[1, 2, 3].map((n) => <option key={n} value={n}>{NIVEAU_MESSAGE[n]}</option>)}</select>
                    </label>
                    <ChoixCanal nom={tr('القناة')} v={e.canal} onChange={(canal) => etape(i, { canal })} />
                    <span style={{ flex: 1 }} />
                    <button type="button" aria-expanded={ouvert === i} onClick={() => setOuvert(ouvert === i ? null : i)} style={{ ...BTN, color: '#0E5A4E' }}>{tr('نص الرسالة')}</button>
                    <button type="button" aria-label={tr('حذف المرحلة')} disabled={p.etapes.length === 1} onClick={() => { maj({ etapes: p.etapes.filter((_, j) => j !== i) }); setOuvert(null) }} style={{ ...BTN, width: 44, padding: 0, justifyContent: 'center', color: '#9B2C20' }}><Trash2 size={16} aria-hidden /></button>
                  </div>
                  {ouvert === i && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, background: '#F5F3EE', borderRadius: 12, padding: 12 }}>
                      <div role="group" aria-label={tr('لغة الرسالة')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                        {(['ar', 'fr'] as const).map((l) => <button key={l} type="button" className="mp-choix" aria-pressed={langue === l} onClick={() => setLangue(l)} style={BTN}>{l === 'ar' ? 'العربية' : 'Français'}</button>)}
                        <span style={{ flex: 1, fontSize: 13, color: '#5E6B67' }}>{tr('تُستعمل لغة الفاتورة تلقائياً.')}</span>
                        {perso && <button type="button" onClick={() => etape(i, { message: { ...e.message, [langue]: undefined } })} style={{ ...BTN, gap: 6 }}><RotateCcw size={15} aria-hidden />{tr('النص الأصلي')}</button>}
                      </div>
                      <textarea aria-label={tr('نص الرسالة')} dir={langue === 'ar' ? 'rtl' : 'ltr'} rows={7} maxLength={1500} value={perso ?? p.modeles[langue][e.ton - 1]} onChange={(x) => etape(i, { message: { ...e.message, [langue]: x.target.value } })} style={{ ...INPUT, padding: 12, lineHeight: 1.7 }} />
                      <span style={{ fontSize: 13, color: '#5E6B67', lineHeight: 2 }}>{tr('كلمات تُملأ تلقائياً:')} {REPERES.map(([k, l]) => <span key={k} style={{ marginInlineEnd: 10, whiteSpace: 'nowrap' }}><code dir="ltr" style={{ background: '#E3F0EC', color: '#0B4A40', borderRadius: 6, padding: '2px 6px' }}>{k}</code> {l}</span>)}</span>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
        {p.etapes.length < 6 && <button type="button" onClick={() => maj({ etapes: [...p.etapes, { jours: Math.min(180, Math.max(0, ...p.etapes.map((e) => e.jours)) + 15), canal: 'EMAIL', ton: 3 }] })} style={{ ...BTN, alignSelf: 'flex-start', gap: 6, color: '#0E5A4E', borderColor: '#9FC9BE', background: '#F3F9F7' }}><Plus size={16} aria-hidden />{tr('إضافة مرحلة')}</button>}
        {tropProches && <span role="alert" style={{ fontSize: 13.5, color: '#9B2C20', fontWeight: 600 }}>{tr('اتركوا يومين على الأقل بين تذكيرين.')}</span>}
      </section>

      <section style={CARTE}>
        <TitreCarte Icon={Send} ton="bleu">{tr('ما يتم تلقائياً')}</TitreCarte>
        <Interrupteur actif={p.envoiAuto} onChange={(envoiAuto) => maj({ envoiAuto })} titre={tr('إرسال الفاتورة إلى الموكل عند إصدارها')} aide={tr('تصله الفاتورة PDF أو رابطها دون أي خطوة منكم.')} />
        {p.envoiAuto && <ChoixCanal nom={tr('قناة إرسال الفاتورة')} v={p.canalEnvoi} onChange={(canalEnvoi) => maj({ canalEnvoi })} />}
        <div style={{ height: 1, background: '#EEEAE1' }} />
        <Interrupteur actif={p.relanceAuto} onChange={(relanceAuto) => maj({ relanceAuto })} titre={tr('إرسال التذكيرات وفق المراحل أعلاه')} aide={tr('أيام العمل بين 9 صباحاً و6 مساءً. يتوقف التذكير بمجرد تسجيل الأداء، ويمكن إيقافه لكل فاتورة.')} />
        <div style={{ height: 1, background: '#EEEAE1' }} />
        <div role="group" aria-label={tr('رقم واتساب المستعمل')} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong style={{ fontSize: 15, fontWeight: 600 }}>{tr('رقم واتساب المستعمل')}</strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="mp-choix" aria-pressed={p.whatsappMode === 'PERSONNEL'} onClick={() => maj({ whatsappMode: 'PERSONNEL' })} style={BTN}><span aria-hidden className="mp-radio" />{tr('رقمي (نقرة واحدة)')}</button>
            <button type="button" className="mp-choix" aria-pressed={p.whatsappMode === 'SERVICE'} disabled={!p.canaux.service && p.whatsappMode !== 'SERVICE'} onClick={() => maj({ whatsappMode: 'SERVICE' })} style={{ ...BTN, ...(p.canaux.service ? {} : { opacity: .55 }) }}><span aria-hidden className="mp-radio" />{tr('رقم ملفاتي (تلقائي)')}</button>
          </div>
          <span style={{ fontSize: 13.5, color: '#5E6B67', lineHeight: 1.7 }}>{p.whatsappMode === 'PERSONNEL' ? tr('يُفتح واتساب الخاص بكم والرسالة جاهزة: تضغطون «إرسال» فقط.') : tr('يرى الموكل رقم ملفاتي مع اسم مكتبكم في الرسالة.')}</span>
        </div>
        {wtspManuel && <p role="note" style={{ margin: 0, fontSize: 14, color: '#5C3A04', background: '#FDF1DC', borderRadius: 12, padding: '10px 14px', lineHeight: 1.7 }}>{tr('واتساب برقمكم يحتاج نقرة منكم. ما هو تلقائي يُرسل بالبريد إن وُجد بريد الموكل، وإلا تجدونه في «التذكير بالأداء».')}</p>}
        {auto && !p.canaux.email && <p role="note" style={{ margin: 0, fontSize: 14, color: '#5C3A04', background: '#FDF1DC', borderRadius: 12, padding: '10px 14px', lineHeight: 1.7 }}>{tr('إرسال البريد غير مفعّل بعد في ملفاتي. استعملوا واتساب أو تواصلوا معنا.')}</p>}
      </section>
      <button type="button" className="mp-action" disabled={cle === 'ok' || tropProches} onClick={enregistrer} style={{ ...BTN, alignSelf: 'flex-start', gap: 8, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, minHeight: 48, padding: '0 22px' }}><Attente actif={cle === 'ok'} texte={tr('جارٍ الحفظ…')}><BellRing size={17} aria-hidden />{tr('حفظ المسطرة')}</Attente></button>
    </div>
  )
}
