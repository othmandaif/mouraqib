'use client'

import { Bell as BellTitre } from 'lucide-react'
import { TitrePage } from '@/components/ui/Visuels'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Bell } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { useToast } from '@/components/Toast'
import type { Preferences } from '@/components/legal/preferences'
import { SqueletteListe, ErreurChargement, Attente } from '@/components/ui/Chargement'
import { EtatVide } from '@/components/ui/Visuels'
import { t as tr } from '@/lib/langue'
import { partiesLisibles } from '@/lib/mahakimFr'
import { type Alerte, ICONE, jourLabel, familleAlerte, useContenuAlerte, CSS_ALERTE } from '@/components/legal/contenuAlerte'

type Filtre = 'tous' | 'jugements' | 'delais' | 'audiences' | 'sync'
type Vue = 'a-traiter' | 'historique'
type Regroupement = 'jour' | 'dossier'
const TAILLE = 30 // taille d'une page côté API

const CSS = `
.al-chip{font-family:inherit;font-size:14px;font-weight:600;background:#FFFFFF;color:#3B4A47;border:1px solid #E4E0D6;border-radius:999px;padding:0 16px;min-height:44px;cursor:pointer}
.al-chip.on{background:var(--mp-choix-fond);color:var(--mp-choix-texte);border-color:var(--mp-choix-bord);box-shadow:inset 0 0 0 1px var(--mp-choix-bord)}
.al{position:relative;display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;padding:16px 18px}
.al.un{box-shadow:inset -4px 0 0 #0E5A4E}
html[dir=ltr] .al.un{box-shadow:inset 4px 0 0 #0E5A4E}
@media (max-width: 760px){.al-ac{align-self:flex-start !important}}
`
const masquer = (t?: string | null) => (t ? t.replace(/(\d{2})\s?(\d{2})\s?(\d{2})$/, '•• •• $3') : '')

export default function AlertesPage() {
  const { toast } = useToast()
  // « للمعالجة » = non lues : une alerte lue ou traitée en sort aussitôt. « السجل » = le reste, par pages.
  const [vue, setVue] = useState<Vue>('a-traiter')
  const { data: page1, loading, error, refetch } = useApi<Alerte[]>(`/alertes?vue=${vue}`, [vue])
  const { data: compte, refetch: recompter } = useApi<{ nonLues: number }>('/alertes/non-lues')
  const [suite, setSuite] = useState<{ items: Alerte[]; dernierLot: number }>({ items: [], dernierLot: 0 })
  const [masquees, setMasquees] = useState<Set<string>>(new Set()) // lues à l'instant : retirées sans attendre le serveur
  // Changement d'onglet : on repart de la première page. Une relecture (nouvelle alerte arrivée en direct) garde
  // les pages déjà chargées et les alertes lues à l'instant : rien ne saute ni ne réapparaît à l'écran.
  useEffect(() => { setSuite({ items: [], dernierLot: 0 }); setMasquees(new Set()) }, [vue])
  const alertes = page1 && [...page1, ...suite.items.filter((a) => !page1.some((b) => b.id === a.id))].filter((a) => !masquees.has(a.id))
  const peutPlus = (suite.items.length ? suite.dernierLot : page1?.length ?? 0) === TAILLE
  const [chargePlus, setChargePlus] = useState(false)
  const chargerPlus = async () => {
    const dernier = [...(page1 ?? []), ...suite.items].at(-1)
    if (!dernier) return
    setChargePlus(true)
    try {
      const lot = await apiFetch<Alerte[]>(`/alertes?vue=${vue}&avant=${encodeURIComponent(dernier.createdAt)}`)
      setSuite((s) => ({ items: [...s.items, ...lot], dernierLot: lot.length }))
    } catch { toast(tr('تعذّر تحميل المزيد.'), 'error') } finally { setChargePlus(false) }
  }
  const { data: prefs } = useApi<{ whatsappNumero: string | null; whatsappVerifie: boolean; whatsappActif: boolean; preferences: Preferences }>('/alertes/preferences')
  const [filtre, setFiltre] = useState<Filtre>('tous')

  const filtres: Record<Filtre, (a: Alerte) => boolean> = {
    tous: () => true, jugements: (a) => familleAlerte(a) === 'jugement',
    delais: (a) => familleAlerte(a) === 'delai' || familleAlerte(a) === 'adverse', audiences: (a) => familleAlerte(a) === 'audience', sync: (a) => familleAlerte(a) === 'sync',
  }
  const liste = (alertes ?? []).filter(filtres[filtre])
  const nonLues = compte?.nonLues ?? 0
  // Regroupement par jour (défaut) ou par dossier : trois alertes du même dossier se lisent ensemble
  const [regroupement, setRegroupement] = useState<Regroupement>(() => { try { return localStorage.getItem('mp:alertes-groupe') === 'dossier' ? 'dossier' : 'jour' } catch { return 'jour' } })
  const changerRegroupement = (r: Regroupement) => { setRegroupement(r); try { localStorage.setItem('mp:alertes-groupe', r) } catch {} }
  const groupes = useMemo(() => {
    const g = new Map<string, Alerte[]>()
    const cleDe = (a: Alerte) => regroupement === 'dossier'
      ? (a.dossier ? `${partiesLisibles(a.dossier.titreAffaire?.split(/\s+[—-]\s+/)[0] ?? '') || tr('ملف')} · ${a.dossier.numeroDossier}` : tr('عام'))
      : jourLabel(a.createdAt)
    for (const a of liste) g.set(cleDe(a), [...(g.get(cleDe(a)) ?? []), a])
    return Array.from(g.entries())
  }, [liste, regroupement])

  const marquerLu = (a: Alerte) => {
    if (a.luAt || a.canal !== 'IN_APP') return
    setMasquees((m) => new Set(m).add(a.id))
    apiFetch(`/alertes/${a.id}/lu`, { method: 'PATCH' })
      .then(() => { recompter(); window.dispatchEvent(new Event('mp:alertes-lues')) }) // pastille du menu
      .catch(() => setMasquees((m) => { const n = new Set(m); n.delete(a.id); return n }))
  }
  // Une action à la fois ; la clé « <alerte>:<action> » désigne le bouton qui attend
  const { contenu, cle, occupe, lancer } = useContenuAlerte(marquerLu)
  const toutLu = () => lancer('tout-lu', async () => {
    try { await apiFetch('/alertes/lu-tout', { method: 'POST' }); setSuite({ items: [], dernierLot: 0 }); await Promise.all([refetch(), recompter()]); window.dispatchEvent(new Event('mp:alertes-lues')) } catch { toast(tr('تعذّر تعليم التنبيهات كمقروءة.'), 'error') }
  })
  const p = prefs?.preferences
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{CSS_ALERTE + CSS}</style>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 14 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <TitrePage Icon={BellTitre} ton="menthe">{tr('التنبيهات')}</TitrePage>
          <p style={{ margin: 0, fontSize: 16, color: '#3B4A47' }}>{tr('كل ما رصده ملفاتي على محاكم، مع ما يجب فعله.')}</p>
        </div>
        <button type="button" onClick={toutLu} disabled={nonLues === 0 || occupe} aria-busy={cle === 'tout-lu'} style={{ fontFamily: 'inherit', fontSize: 14, fontWeight: 600, background: 'transparent', color: nonLues ? '#0E5A4E' : '#6B665C', border: '1px solid #8C877C', borderRadius: 999, padding: '0 16px', minHeight: 44, cursor: nonLues ? 'pointer' : 'default' }}><Attente actif={cle === 'tout-lu'} texte={tr('جارٍ التعليم…')} sombre>{tr('تعليم الكل كمقروء')}</Attente></button>
      </div>

      <div role="tablist" aria-label={tr('تصفية التنبيهات')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {([['a-traiter', tr('للمعالجة')], ['historique', tr('السجل')]] as [Vue, string][]).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={vue === k} onClick={() => setVue(k)} className={`al-chip${vue === k ? ' on' : ''}`}>{l}{k === 'a-traiter' && nonLues > 0 ? <> <span className="num">{nonLues}</span></> : null}</button>
        ))}
      </div>
      <div role="group" aria-label={tr('نوع التنبيه')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: -8, alignItems: 'center' }}>
        {([['tous', tr('الكل')], ['jugements', tr('أحكام')], ['delais', tr('الآجال')], ['audiences', tr('الجلسات')], ['sync', tr('المزامنة')]] as [Filtre, string][]).map(([k, l]) => (
          <button key={k} type="button" aria-pressed={filtre === k} onClick={() => setFiltre(k)} className={`al-chip${filtre === k ? ' on' : ''}`} style={{ minHeight: 44, fontSize: 13, padding: '0 12px' }}>{l}</button>
        ))}
        <span style={{ marginInlineStart: 'auto', display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 13, color: '#5E6B67' }} role="group" aria-label={tr('ترتيب العرض')}>
          {tr('ترتيب:')}
          {([['jour', tr('حسب اليوم')], ['dossier', tr('حسب الملف')]] as [Regroupement, string][]).map(([k, l]) => (
            <button key={k} type="button" aria-pressed={regroupement === k} onClick={() => changerRegroupement(k)} className={`al-chip${regroupement === k ? ' on' : ''}`} style={{ minHeight: 44, fontSize: 13, padding: '0 12px' }}>{l}</button>
          ))}
        </span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
        <div style={{ flex: '999 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {!alertes && error ? <ErreurChargement quoi={tr('التنبيهات')} onReessayer={refetch} /> : loading ? <SqueletteListe n={6} label={tr('جارٍ تحميل التنبيهات')} /> : liste.length === 0 ? (
            <div style={{ background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 16, padding: '10px 0' }}>{vue === 'a-traiter' && filtre === 'tous'
              ? <EtatVide Icon={Bell} texte={tr('لا شيء للمعالجة. التنبيهات المقروءة في السجل.')} />
              : (alertes ?? []).length === 0 && vue === 'historique'
              ? <EtatVide Icon={Bell} texte={tr('لا تنبيهات بعد. ستظهر هنا مستجدات ملفاتكم وآجالها.')} action={<Link href="/dossiers?ajouter=1" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 16px', borderRadius: 12, border: '1px solid #CDE5DD', background: '#E3F0EC', color: '#0E5A4E', fontWeight: 600, fontSize: 14, textDecoration: 'none' }}>{tr('إضافة ملف للمراقبة')}</Link>} />
              : <EtatVide Icon={Bell} texte={tr('لا تنبيهات في هذا القسم.')} />}</div>
          ) : groupes.map(([jour, l]) => (
            <div key={jour} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 style={{ margin: '10px 0 0', fontSize: 14, fontWeight: 600, color: '#3B4A47' }}>{jour}</h2>
              {l.map((a) => {
                const f = familleAlerte(a)
                const { I, bg, fg } = ICONE[f]
                const c = contenu(a)
                const nonLu = !a.luAt && a.canal === 'IN_APP'
                return (
                  <article key={a.id} className={`al${nonLu ? ' un' : ''}`} style={f === 'adverse' ? { borderStyle: 'dashed', borderColor: '#8C877C' } : undefined} onClick={() => marquerLu(a)}>
                    <span style={{ flex: 'none', width: 40, height: 40, borderRadius: 12, background: bg, color: fg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><I size={20} strokeWidth={1.8} aria-hidden /></span>
                    <div style={{ flex: '1 1 260px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <strong style={{ fontSize: 16, fontWeight: 600 }}>{c.titre}</strong>
                      <span style={{ fontSize: 14, color: '#3B4A47' }}>{c.sous}</span>
                      {c.hint && <span style={{ fontSize: 13, color: '#5E6B67' }}>{c.hint}</span>}
                    </div>
                    {c.action && <div className="al-ac" style={{ display: 'flex', gap: 8, alignSelf: 'center' }} onClick={(e) => { e.stopPropagation(); if ((e.target as HTMLElement).closest('a')) marquerLu(a) }}>{c.action}</div>}
                    {nonLu && <span role="img" aria-label={tr('غير مقروء')} style={{ position: 'absolute', top: 14, insetInlineEnd: 14, width: 10, height: 10, borderRadius: '50%', background: '#0E5A4E' }} />}
                  </article>
                )
              })}
            </div>
          ))}
          {peutPlus && !loading && (
            <button type="button" onClick={chargerPlus} disabled={chargePlus} aria-busy={chargePlus} className="al-chip" style={{ alignSelf: 'center', marginTop: 4 }}>
              <Attente actif={chargePlus} texte={tr('جارٍ التحميل…')} sombre>{tr('عرض المزيد')}</Attente>
            </button>
          )}
        </div>

        <aside style={{ flex: '1 1 300px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section style={{ background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 600 }}>{tr('قنوات التنبيه')}</h2>
            <Canal label={tr('واتساب')}>{prefs?.whatsappActif ? <span style={{ color: '#0B4A40', fontWeight: 600 }}><span className="num">{masquer(prefs.whatsappNumero)}</span>{' '}{tr('· مُفعّل')}</span> : <Link href="/parametres/whatsapp" style={{ fontWeight: 600 }}>{tr('غير مُفعّل · تفعيل')}</Link>}</Canal>
            <Canal label={tr('داخل التطبيق')}><span style={{ color: '#0B4A40', fontWeight: 600 }}>{tr('مُفعّل')}</span></Canal>
            <Canal label={tr('البريد الإلكتروني')}><span style={{ color: '#0B4A40', fontWeight: 600 }}>{tr('مُفعّل للآجال والأحكام')}</span></Canal>
            <Canal label={tr('مستجدات الليل')}>{p ? (p.digestActif ? <span className="num" style={{ fontWeight: 600 }}>{p.digestHeure}</span> : tr('فور انتهاء ساعات الهدوء')) : '—'}</Canal>
            <Canal label={tr('ساعات الهدوء')} last>{p ? <span className="num">{p.calmeDebut} – {p.calmeFin}</span> : '—'}</Canal>
            <Link href="/parametres#notif" style={{ fontSize: 14, fontWeight: 600, display: 'inline-flex', alignItems: 'center', minHeight: 44, textDecoration: 'none' }}>{tr('تعديل الإعدادات')}</Link>
          </section>
          <section style={{ background: '#E3F0EC', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, lineHeight: 1.7, color: '#23443C' }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#0B4A40' }}>{tr('الأجل القريب لا ينتظر ساعات الهدوء')}</h2>
            <span>{tr('التنبيهات الخاصة بأجل عليكم ينتهي خلال')}{' '}<span className="num">48</span>{' '}{tr('ساعة تُرسل دائماً، ولو في ساعات الهدوء.')}</span>
          </section>
        </aside>
      </div>
    </div>
  )
}

function Canal({ label, children, last }: { label: string; children: React.ReactNode; last?: boolean }) {
  return <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 14, padding: '10px 0', borderBottom: last ? 0 : '1px solid #EEEAE1' }}><span>{label}</span><span>{children}</span></div>
}
