'use client'
// « Ma fiche » : ce que l'annuaire public montre de l'avocat. Rien n'est public avant « حفظ ونشر » et la déclaration
// d'autorisation du bâtonnier ; un compte ouvert sans appel attend en plus la vérification de l'équipe (services/annuaire/fiches.ts).
import { useEffect, useState } from 'react'
import { Check, ExternalLink, EyeOff, BookUser, Trash2 } from 'lucide-react'
import { TitrePage } from '@/components/ui/Visuels'
import { Attente, ErreurChargement, useEnvoi } from '@/components/ui/Chargement'
import { confirmer } from '@/components/ui/confirmer'
import { useToast } from '@/components/Toast'
import { useApi } from '@/hooks/useApi'
import { useAuth } from '@/hooks/useAuth'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { t as tr, langueCourante } from '@/lib/langue'
import { SPECIALITES } from '@/lib/inscription'
import { BARREAUX } from '@/lib/barreaux'
import { DOMAINES, LANGUES, VILLES_ANNUAIRE, cheminFiche, type FichePublique } from '@/lib/annuaire'

type Fiche = Omit<FichePublique, 'slug' | 'updatedAt'> & { slug: string | null; existe: boolean; publiee: boolean; accordOrdreAt: string | null; verifieeAt: string | null; masqueeAt: string | null }

const CSS = `
.mf-grille{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px}
.mf-puces{display:flex;flex-wrap:wrap;gap:8px}
.mf-puce{font-family:inherit;font-size:14px;font-weight:500;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid #CFCAC0;background:#FFFFFF;color:#15201E;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.mf-groupe{border:0;margin:0;padding:0;min-width:0}.mf-groupe legend{font-size:14px;font-weight:600;padding:0;margin-bottom:8px}
.mf-aide{font-size:13px;font-weight:400;color:#5E6B67;line-height:1.6}
.mf-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-family:inherit;font-size:15px;font-weight:600;min-height:48px;padding:0 20px;border-radius:999px;border:1px solid #8C877C;background:#FFFFFF;color:#15201E;cursor:pointer;text-decoration:none}
.mf-btn.mp-action{background:var(--mp-action);color:var(--mp-action-texte);border:0}
.mf-btn:disabled{opacity:.6;cursor:default}
.mf-case{display:flex;align-items:flex-start;gap:10px;font-size:15px;line-height:1.7;color:#15201E}
.mf-case input{flex:none;width:22px;height:22px;margin-top:2px;accent-color:#0E5A4E}
`
const CARTE: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 16, padding: 'clamp(16px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: 18 }
const bascule = (l: string[], x: string) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x])

export default function MaFichePage() {
  const { data, error, refetch } = useApi<Fiche>('/annuaire/ma-fiche')
  const { user } = useAuth()
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  const fr = langueCourante() === 'fr'
  const [f, setF] = useState<Fiche | null>(null)
  const [accord, setAccord] = useState(false)
  const [erreur, setErreur] = useState('')
  useEffect(() => { if (data) { setF(data); setAccord(!!data.accordOrdreAt) } }, [data])

  if (error && !data) return <ErreurChargement quoi={tr('بطاقتكم')} onReessayer={refetch} />
  if (!f) return <div className="mp-skeleton" style={{ minHeight: 320 }} />
  const maj = (d: Partial<Fiche>) => setF({ ...f, ...d })
  const texte = (k: 'nomAr' | 'nomFr' | 'adresse' | 'telephone' | 'email' | 'presentation') => ({ value: f[k] ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => maj({ [k]: e.target.value }) })

  const enregistrer = (publiee: boolean, ok: string) => {
    const probleme = !f.nomAr?.trim() && !f.nomFr?.trim() ? tr('اكتبوا الاسم بالعربية أو بالفرنسية.')
      : !f.ville ? tr('اختاروا المدينة.')
      : publiee && !accord ? tr('أكّدوا ترخيص النقيب قبل نشر البطاقة.') : ''
    setErreur(probleme)
    if (probleme) return
    void lancer(publiee ? 'publier' : 'retirer', async () => {
      const { nomAr, nomFr, barreau, ville, specialites, langues, anneeSerment, adresse, telephone, email, presentation, photo } = f
      try {
        await apiFetch('/annuaire/ma-fiche', { method: 'PUT', body: JSON.stringify({ nomAr, nomFr, barreau, ville, specialites, langues, anneeSerment, adresse, telephone, email, presentation, photo, publiee, accordOrdre: accord }) })
        await refetch(); toast(ok, 'success')
      } catch (e) { setErreur(erreurAr((e as Error).message)) }
    })
  }
  const supprimer = async () => {
    if (!(await confirmer({ message: tr('حذف بطاقتكم من الدليل؟ تختفي صفحتكم من الموقع خلال دقائق، وقد يتأخر حذفها من نتائج Google بضعة أيام.'), action: tr('حذف البطاقة') }))) return
    await lancer('suppr', async () => { try { await apiFetch('/annuaire/ma-fiche', { method: 'DELETE' }); await refetch(); toast(tr('حُذفت بطاقتكم من الدليل.'), 'success') } catch (e) { toast(erreurAr((e as Error).message), 'error') } })
  }

  const etat = data?.masqueeAt ? { t: tr('محجوبة من طرف فريقنا. تواصلوا معنا لمعرفة السبب.'), bg: '#FBF1EF', fg: '#6E1D14' }
    : !data?.publiee ? { t: tr('غير منشورة: لا يراها أحد غيركم.'), bg: '#F1EFEA', fg: '#3B4A47' }
    : !data.verifieeAt ? { t: tr('في انتظار التحقق من صفتكم كمحامٍ. تظهر البطاقة بعد ذلك تلقائياً.'), bg: '#FDF1DC', fg: '#5C3B05' }
    : { t: tr('منشورة: يراها كل من يزور الدليل، ويمكن أن تظهر في Google.'), bg: '#F1F8F5', fg: '#0B4A40' }

  return (
    <form onSubmit={(e) => { e.preventDefault(); enregistrer(true, tr(data?.publiee ? 'حُفظت البطاقة.' : 'نُشرت بطاقتكم في الدليل.')) }} style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 860 }}>
      <style>{CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <TitrePage Icon={BookUser}>{tr('بطاقتي في الدليل')}</TitrePage>
        <p style={{ margin: 0, fontSize: 16, color: '#3B4A47', lineHeight: 1.7 }}>{tr('صفحة مجانية باسمكم في دليل المحامين، بالعربية والفرنسية. تختارون ما يظهر فيها.')}</p>
      </div>

      <div role="status" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, background: etat.bg, color: etat.fg, borderRadius: 14, padding: '12px 16px', fontSize: 15, lineHeight: 1.7 }}>
        <span style={{ flex: '1 1 260px' }}>{etat.t}</span>
        {data?.publiee && data.verifieeAt && !data.masqueeAt && data.slug && <a className="mf-btn" href={cheminFiche(fr ? 'fr' : 'ar', data.slug)} target="_blank" rel="noopener"><ExternalLink size={16} aria-hidden />{tr('عرض صفحتي')}</a>}
      </div>

      <section style={CARTE}>
        <div className="mf-grille">
          <label className="mp-field">{tr('الاسم بالعربية')}<input className="mp-input" dir="rtl" maxLength={120} {...texte('nomAr')} /></label>
          <label className="mp-field">{tr('الاسم بالفرنسية')}<input className="mp-input" dir="ltr" maxLength={120} {...texte('nomFr')} /></label>
          <label className="mp-field">{tr('الهيئة')}<select className="mp-input" value={f.barreau ?? ''} onChange={(e) => maj({ barreau: e.target.value || null })}><option value="">{tr('اختاروا الهيئة')}</option>{[...BARREAUX, ...(f.barreau && !BARREAUX.includes(f.barreau) ? [f.barreau] : [])].map((b) => <option key={b} value={b}>{tr(b)}</option>)}</select></label>
          <label className="mp-field">{tr('المدينة')}<select className="mp-input" value={f.ville} onChange={(e) => maj({ ville: e.target.value })}><option value="">{tr('اختاروا المدينة')}</option>{[...VILLES_ANNUAIRE].sort((a, b) => (fr ? a.fr.localeCompare(b.fr, 'fr') : a.ar.localeCompare(b.ar, 'ar'))).map((v) => <option key={v.code} value={v.code}>{fr ? v.fr : v.ar}</option>)}</select></label>
          <label className="mp-field">{tr('سنة أداء اليمين')}<input className="mp-input num" type="number" inputMode="numeric" min={1950} max={new Date().getFullYear()} value={f.anneeSerment ?? ''} onChange={(e) => maj({ anneeSerment: e.target.value ? Number(e.target.value) : null })} /></label>
        </div>
        <fieldset className="mf-groupe"><legend>{tr('مجالات الممارسة')}</legend><div className="mf-puces">{SPECIALITES.map(([c]) => { const on = f.specialites.includes(c); return <button key={c} type="button" className="mf-puce mp-choix" aria-pressed={on} onClick={() => maj({ specialites: bascule(f.specialites, c) })}>{on && <Check size={15} strokeWidth={3} aria-hidden />}{fr ? DOMAINES[c].fr : DOMAINES[c].ar}</button> })}</div></fieldset>
        <fieldset className="mf-groupe"><legend>{tr('لغات العمل')}</legend><div className="mf-puces">{LANGUES.map(([c, ar, nomFr]) => { const on = f.langues.includes(c); return <button key={c} type="button" className="mf-puce mp-choix" aria-pressed={on} onClick={() => maj({ langues: bascule(f.langues, c) })}>{on && <Check size={15} strokeWidth={3} aria-hidden />}{fr ? nomFr : ar}</button> })}</div></fieldset>
      </section>

      <section style={CARTE}>
        <p className="mf-aide" style={{ margin: 0 }}>{tr('كل ما تكتبونه هنا يصبح عاماً. اتركوا فارغاً ما لا تريدون نشره.')}</p>
        <div className="mf-grille">
          <label className="mp-field">{tr('الهاتف المهني')}<input className="mp-input num" type="tel" dir="ltr" maxLength={20} placeholder="05 22 00 00 00" {...texte('telephone')} /></label>
          <label className="mp-field">{tr('البريد المهني')}<input className="mp-input" type="email" dir="ltr" maxLength={160} {...texte('email')} /></label>
        </div>
        <label className="mp-field">{tr('عنوان المكتب')}<input className="mp-input" dir="auto" maxLength={200} {...texte('adresse')} /></label>
        <label className="mp-field">{tr('تقديم مختصر')}
          <textarea className="mp-input" dir="auto" rows={4} maxLength={600} style={{ padding: '10px 12px', lineHeight: 1.8, minHeight: 110, resize: 'vertical' }} {...texte('presentation')} />
          <span className="mf-aide">{tr('معلومات فقط: التكوين، الخبرة، مجالات العمل. تمنع قواعد المهنة الإشهار والمقارنة والوعد بالنتيجة.')} <span className="num">{(f.presentation ?? '').length} / 600</span></span>
        </label>
        <label className="mf-case"><input type="checkbox" checked={f.photo} disabled={!user?.avatar} onChange={(e) => maj({ photo: e.target.checked })} /><span>{tr('إظهار صورة حسابي')}{!user?.avatar && <span className="mf-aide"> · {tr('أضيفوا صورة من الإعدادات أولاً')}</span>}</span></label>
      </section>

      <section style={CARTE}>
        <label className="mf-case"><input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} /><span>{tr('أصرّح أنني محامٍ مسجّل في جدول الهيئة، وأنني حاصل على ترخيص النقيب لهذا الحضور على الإنترنت، وأن هذه المعلومات صحيحة.')}</span></label>
        {erreur && <p role="alert" style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#9B2C20' }}>{erreur}</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <button type="submit" className="mf-btn mp-action" disabled={occupe} aria-busy={cle === 'publier'}><Attente actif={cle === 'publier'} texte={tr('جارٍ الحفظ…')}>{data?.publiee ? tr('حفظ التعديلات') : tr('حفظ ونشر')}</Attente></button>
          <button type="button" className="mf-btn" disabled={occupe} aria-busy={cle === 'retirer'} onClick={() => enregistrer(false, tr(data?.publiee ? 'أُخفيت بطاقتكم عن الدليل.' : 'حُفظت البطاقة دون نشر.'))}><Attente actif={cle === 'retirer'} texte={tr('جارٍ الحفظ…')} sombre>{data?.publiee ? <><EyeOff size={16} aria-hidden />{tr('إخفاء عن الدليل')}</> : tr('حفظ دون نشر')}</Attente></button>
          {data?.existe && <button type="button" className="mf-btn" style={{ color: '#9B2C20', marginInlineStart: 'auto' }} disabled={occupe} aria-busy={cle === 'suppr'} onClick={supprimer}><Trash2 size={16} aria-hidden />{tr('حذف البطاقة')}</button>}
        </div>
      </section>
    </form>
  )
}
