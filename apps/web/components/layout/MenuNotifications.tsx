'use client'
// Notifications dans la page, comme un réseau social : la cloche ouvre un panneau déroulant (non lues / toutes),
// chaque alerte garde son action (saisir la notification, ouvrir le dossier…), sans quitter l'écran en cours.
// La page /alertes reste la vue complète (filtres, regroupement, réglages des canaux).
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, CheckCheck, X } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { useLangue } from '@/lib/langue'
import { Attente } from '@/components/ui/Chargement'
import { type Alerte, ICONE, familleAlerte, useContenuAlerte, CSS_ALERTE } from '@/components/legal/contenuAlerte'

const CSS = `
.nf{position:relative}
.nf-cloche{position:relative}
.nf-cloche[aria-expanded="true"]{background:#E3F0EC;border-color:#0E5A4E;color:#0B4A40}
.nf-pastille{position:absolute;top:-3px;inset-inline-end:-3px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:#C0392B;color:#FFFFFF;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;border:2px solid #FFFFFF}
.nf-panneau{position:absolute;top:calc(100% + 10px);inset-inline-end:0;z-index:60;width:420px;max-width:calc(100vw - 24px);max-height:min(640px,calc(100vh - 90px));display:flex;flex-direction:column;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;box-shadow:0 24px 60px -24px rgba(8,59,52,.45);overflow:hidden;animation:nf-ouvre .16s ease-out}
@keyframes nf-ouvre{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.nf-tete{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 16px 8px}
.nf-tete h2{margin:0;font-size:18px;font-weight:700}
.nf-onglets{display:flex;gap:6px;padding:0 16px 10px;border-bottom:1px solid #EEEAE1}
.nf-onglet{font-family:inherit;font-size:13.5px;font-weight:600;min-height:34px;padding:0 14px;border-radius:999px;border:1px solid transparent;background:transparent;color:#3B4A47;cursor:pointer}
.nf-onglet[aria-selected="true"]{background:#E3F0EC;color:#0B4A40}
.nf-liste{overflow-y:auto;overscroll-behavior:contain;flex:1;padding:6px}
.nf-item{position:relative;display:flex;gap:12px;align-items:flex-start;padding:10px;border-radius:12px;cursor:pointer;text-align:start}
.nf-item:hover{background:#F7F5F0}
.nf-item.un{background:#F1F8F5}
.nf-item.un:hover{background:#E8F3EF}
.nf-ic{flex:none;width:40px;height:40px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center}
.nf-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.nf-txt strong{font-size:14.5px;font-weight:600;line-height:1.4}
.nf-txt .sous{font-size:13px;color:#3B4A47}
.nf-txt .hint{font-size:12.5px;color:#5E6B67;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.nf-txt .quand{font-size:12px;font-weight:600;color:#0E5A4E}
.nf-item:not(.un) .quand{color:#5E6B67;font-weight:400}
.nf-ac{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.nf-ac .al-btn{min-height:36px;font-size:13px;padding:0 12px}
.nf-point{flex:none;align-self:center;width:10px;height:10px;border-radius:50%;background:#0E5A4E}
.nf-pied{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-top:1px solid #EEEAE1;background:#FBFAF7}
.nf-lien{font-family:inherit;font-size:13.5px;font-weight:600;color:#0E5A4E;background:transparent;border:0;min-height:40px;padding:0 8px;border-radius:8px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px}
.nf-lien:hover{background:#EEF5F2}
.nf-lien:disabled{color:#8C877C;cursor:default;background:transparent}
.nf-vide{display:flex;flex-direction:column;align-items:center;gap:8px;padding:36px 20px;text-align:center;color:#5E6B67;font-size:14px}
.nf-squelette{height:58px;border-radius:12px;background:#F1EFEA;margin:6px}
@media (max-width: 900px){
  .nf-panneau{position:fixed;top:0;bottom:0;inset-inline:0;width:auto;max-width:none;max-height:none;border-radius:0;border:0;animation:nf-mobile .2s ease-out}
  @keyframes nf-mobile{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}
  .nf-liste{padding-bottom:calc(12px + env(safe-area-inset-bottom))}
  .mp-top:has(.nf-panneau){z-index:70;transform:none}
}
@media (prefers-reduced-motion: reduce){.nf-panneau{animation:none}}
`

/** « il y a 5 min », « hier »… relatif et court, comme dans une liste de notifications. */
function ilYa(d: string, t: (s: string, v?: Record<string, string | number>) => string, locale: string) {
  const min = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 60000))
  if (min < 1) return t('الآن')
  if (min < 60) return t('منذ {n} د', { n: min })
  const h = Math.round(min / 60)
  if (h < 24) return t('منذ {n} س', { n: h })
  const j = Math.round(h / 24)
  if (j === 1) return t('أمس')
  if (j < 7) return t('منذ {n} ي', { n: j })
  return new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
}

/** Cloche + panneau. `id` distingue les deux instances (bandeau mobile et barre du haut sur ordinateur). */
export function MenuNotifications({ nonLues, onLu, id }: { nonLues: number; onLu: () => void; id: string }) {
  const { t, locale } = useLangue()
  const pathname = usePathname()
  const [ouvert, setOuvert] = useState(false)
  const [vue, setVue] = useState<'a-traiter' | 'historique'>('a-traiter')
  const racine = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  // Chargées à l'ouverture seulement ; « mp:maj » (nouvelle alerte détectée) les relit sur place (useApi)
  const { data, loading, refetch } = useApi<Alerte[]>(ouvert ? `/alertes?vue=${vue}` : null, [vue, ouvert])
  const [lues, setLues] = useState<Set<string>>(new Set())
  const [toutLuEnCours, setToutLuEnCours] = useState(false)

  const marquerLu = useCallback((a: Alerte) => {
    if (a.luAt || a.canal !== 'IN_APP' || lues.has(a.id)) return
    setLues((s) => new Set(s).add(a.id))
    apiFetch(`/alertes/${a.id}/lu`, { method: 'PATCH' })
      .then(() => { onLu(); window.dispatchEvent(new Event('mp:alertes-lues')) })
      .catch(() => setLues((s) => { const n = new Set(s); n.delete(a.id); return n }))
  }, [lues, onLu])
  const { contenu } = useContenuAlerte(marquerLu)

  const fermer = useCallback((rendreFocus = false) => { setOuvert(false); if (rendreFocus) bouton.current?.focus() }, [])
  // Ouverture depuis ailleurs (bandeau « nouvelle alerte », barre du bas mobile)
  useEffect(() => {
    const ouvrir = () => { if (window.matchMedia(id === 'mobile' ? '(max-width: 900px)' : '(min-width: 901px)').matches) setOuvert(true) }
    window.addEventListener('mp:notifications', ouvrir)
    return () => window.removeEventListener('mp:notifications', ouvrir)
  }, [id])
  useEffect(() => { setOuvert(false) }, [pathname])
  useEffect(() => { if (ouvert) setLues(new Set()) }, [ouvert])
  useEffect(() => {
    if (!ouvert) return
    const clic = (e: MouseEvent) => { if (!racine.current?.contains(e.target as Node)) fermer() }
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape') fermer(true) }
    document.addEventListener('mousedown', clic)
    document.addEventListener('keydown', touche)
    return () => { document.removeEventListener('mousedown', clic); document.removeEventListener('keydown', touche) }
  }, [ouvert, fermer])

  const toutLu = async () => {
    setToutLuEnCours(true)
    try { await apiFetch('/alertes/lu-tout', { method: 'POST' }); await refetch(); onLu(); window.dispatchEvent(new Event('mp:alertes-lues')) }
    catch { /* le bouton reste disponible */ } finally { setToutLuEnCours(false) }
  }

  // Non lues : une alerte lue reste affichée (grisée) jusqu'à la fermeture, pour ne pas faire sauter la liste sous le doigt
  const alertes = (data ?? []).slice(0, 30)
  const estNonLue = (a: Alerte) => !a.luAt && a.canal === 'IN_APP' && !lues.has(a.id)
  const libelle = nonLues ? t('التنبيهات، {n} غير مقروءة', { n: nonLues }) : t('التنبيهات')

  return (
    <div className="nf" ref={racine}>
      <style>{CSS_ALERTE + CSS}</style>
      <button ref={bouton} type="button" className="mp-icon-btn nf-cloche" aria-label={libelle} title={libelle} aria-haspopup="dialog" aria-expanded={ouvert} aria-controls={`nf-${id}`} onClick={() => setOuvert((o) => !o)}>
        <Bell size={20} strokeWidth={1.8} aria-hidden />
        {nonLues > 0 && <span className="num nf-pastille" aria-hidden>{nonLues > 99 ? '99+' : nonLues}</span>}
      </button>
      {ouvert && (
        <div id={`nf-${id}`} className="nf-panneau" role="dialog" aria-label={t('التنبيهات')}>
          <div className="nf-tete">
            <h2>{t('التنبيهات')}</h2>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button type="button" className="nf-lien" onClick={toutLu} disabled={nonLues === 0 || toutLuEnCours} aria-busy={toutLuEnCours}>
                <Attente actif={toutLuEnCours} texte={t('جارٍ الحفظ…')} sombre><CheckCheck size={16} aria-hidden />{t('تعليم الكل كمقروء')}</Attente>
              </button>
              <button type="button" className="mp-icon-btn" style={{ width: 36, height: 36 }} onClick={() => fermer(true)} aria-label={t('إغلاق')}><X size={16} aria-hidden /></button>
            </span>
          </div>
          <div className="nf-onglets" role="tablist" aria-label={t('تصفية التنبيهات')}>
            <button type="button" role="tab" className="nf-onglet" aria-selected={vue === 'a-traiter'} onClick={() => setVue('a-traiter')}>{t('غير المقروءة')}{nonLues > 0 && <> <span className="num">{nonLues}</span></>}</button>
            <button type="button" role="tab" className="nf-onglet" aria-selected={vue === 'historique'} onClick={() => setVue('historique')}>{t('الكل')}</button>
          </div>
          <div className="nf-liste" aria-busy={loading}>
            {loading && !data ? [0, 1, 2, 3].map((i) => <div key={i} className="nf-squelette mp-skeleton" aria-hidden />)
              : alertes.length === 0 ? (
                <div className="nf-vide">
                  <span className="nf-ic" style={{ background: '#E3F0EC', color: '#0B4A40' }}><Bell size={20} aria-hidden /></span>
                  <strong style={{ color: '#15201E' }}>{vue === 'a-traiter' ? t('لا شيء جديد') : t('لا تنبيهات بعد')}</strong>
                  <span>{vue === 'a-traiter' ? t('ستظهر هنا الأحكام والآجال والجلسات فور رصدها على محاكم.') : t('ستظهر هنا مستجدات ملفاتكم وآجالها.')}</span>
                </div>
              ) : alertes.map((a) => {
                const { I, bg, fg } = ICONE[familleAlerte(a)]
                const c = contenu(a)
                const un = estNonLue(a)
                return (
                  <div key={a.id} className={`nf-item${un ? ' un' : ''}`} onClick={() => marquerLu(a)}>
                    <span className="nf-ic" style={{ background: bg, color: fg }}><I size={19} strokeWidth={1.8} aria-hidden /></span>
                    <div className="nf-txt">
                      <strong>{c.titre}</strong>
                      <span className="sous">{c.sous}</span>
                      {c.hint && <span className="hint">{c.hint}</span>}
                      <span className="quand">{ilYa(a.createdAt, t, locale)}</span>
                      {c.action && <div className="nf-ac" onClick={(e) => { e.stopPropagation(); marquerLu(a); if ((e.target as HTMLElement).closest('a')) fermer() }}>{c.action}</div>}
                    </div>
                    {un && <span className="nf-point" role="img" aria-label={t('غير مقروء')} />}
                  </div>
                )
              })}
          </div>
          <div className="nf-pied">
            <Link href="/alertes" className="nf-lien" onClick={() => fermer()}>{t('عرض كل التنبيهات')}</Link>
            <Link href="/parametres#notif" className="nf-lien" onClick={() => fermer()}>{t('الإعدادات')}</Link>
          </div>
        </div>
      )}
    </div>
  )
}
