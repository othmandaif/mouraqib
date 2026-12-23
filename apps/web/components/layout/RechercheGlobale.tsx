'use client'

import { t, tx } from '@/lib/langue'
import { partiesLisibles } from '@/lib/mahakimFr'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search, FolderOpen, Clock, Plus, FileText, Sparkles, CornerDownLeft, History, CalendarDays, AlarmClock, UserRound, Receipt, FolderArchive } from 'lucide-react'
import { apiGet, lireCache } from '@/lib/api'
import { useTribunaux } from '@/hooks/useTribunaux'
import type { PieceTrouvee } from '@/components/legal/PiecesDossier'
import { joursRestants, titreDelai, unitJours, numeroCorrespond, type EcheanceItem } from '@/components/legal/DeadlineCard'

type PageListe = { items: DossierRech[] }
type DossierRech = { id: string; numeroDossier: string; tribunal: string; titreAffaire?: string | null }
type ClientRech = { id: string; nom: string; telephone?: string | null; ville?: string | null }
type FactureRech = { id: string; numero: string | null; statut: string; client: { nom: string } }
type Resultat = { groupe: string; cle: string; Icon: typeof Search; titre: React.ReactNode; sous?: React.ReactNode; aller: () => void; urgent?: boolean }

// Recherche tolérante à l'arabe : sans tachkil, أ/إ/آ → ا, ة → ه, ى → ي
const normaliser = (t: string) => t
  .toLowerCase()
  .replace(/[ً-ْـ]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/\s+/g, ' ').trim()
const correspond = (texte: string, mots: string[]) => { const t = normaliser(texte); return mots.every((m) => t.includes(m)) }

const CLE_RECENTS = 'malafipro:dossiers-recents'
/** Mémorise un dossier ouvert (appelé par la fiche dossier) : 5 derniers, propre à ce navigateur. */
export function noterDossierRecent(id: string) {
  try {
    const l = (JSON.parse(localStorage.getItem(CLE_RECENTS) ?? '[]') as string[]).filter((x) => x !== id)
    localStorage.setItem(CLE_RECENTS, JSON.stringify([id, ...l].slice(0, 5)))
  } catch { /* stockage indisponible : pas de récents */ }
}
const lireRecents = (): string[] => { try { return JSON.parse(localStorage.getItem(CLE_RECENTS) ?? '[]') } catch { return [] } }

/** Palette Ctrl/⌘ K : dossiers, délais et actions rapides depuis n'importe quelle page. */
export function RechercheGlobale({ ouvert, onFermer }: { ouvert: boolean; onFermer: () => void }) {
  const router = useRouter()
  const { tribunalAr } = useTribunaux()
  const [q, setQ] = useState('')
  const [actif, setActif] = useState(0)
  // Dossiers : demandés au serveur (page « liste ») au lieu de charger tout le portefeuille dans le navigateur
  const [dossiers, setDossiers] = useState<DossierRech[]>([])
  const [recentsD, setRecentsD] = useState<DossierRech[]>([])
  const [trouves, setTrouves] = useState<DossierRech[] | null>(null)
  const [clients, setClients] = useState<ClientRech[]>([])
  const [factures, setFactures] = useState<FactureRech[]>([])
  const [pieces, setPieces] = useState<PieceTrouvee[]>([])
  const [echeances, setEcheances] = useState<EcheanceItem[]>(() => lireCache<EcheanceItem[]>('/echeances') ?? [])
  const input = useRef<HTMLInputElement>(null)
  const avant = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!ouvert) return
    avant.current = document.activeElement as HTMLElement | null
    setQ(''); setActif(0)
    setTimeout(() => input.current?.focus(), 0)
    const recents = lireRecents()
    apiGet<PageListe>('/dossiers/liste?tri=recent&taille=4').then((p) => setDossiers(p.items)).catch(() => {})
    if (recents.length) {
      apiGet<PageListe>(`/dossiers/liste?ids=${recents.join(',')}&taille=5`)
        .then((p) => setRecentsD(recents.map((id) => p.items.find((x) => x.id === id)).filter((x): x is DossierRech => !!x))).catch(() => {})
    } else setRecentsD([])
    apiGet<EcheanceItem[]>('/echeances').then(setEcheances).catch(() => {})
    return () => { avant.current?.focus?.() } // rend le focus à l'élément d'origine
  }, [ouvert])

  const aller = (href: string) => { onFermer(); router.push(href) }

  // Recherche dans les dossiers : côté serveur (mêmes règles : chiffres = code ou numéro, arabe sans tachkil)
  useEffect(() => {
    const t = q.trim()
    if (!ouvert || !t) { setTrouves(null); setClients([]); setFactures([]); setPieces([]); return }
    const h = setTimeout(() => {
      apiGet<PageListe>(`/dossiers/liste?q=${encodeURIComponent(t)}&taille=6`).then((p) => setTrouves(p.items)).catch(() => {})
      // Clients et factures aussi (sans droit facturation, l'appel échoue en silence)
      apiGet<ClientRech[]>(`/clients?q=${encodeURIComponent(t)}`).then((l) => setClients(l.slice(0, 4))).catch(() => setClients([]))
      apiGet<FactureRech[]>(`/facturation/factures?q=${encodeURIComponent(t)}`).then((l) => setFactures(l.slice(0, 4))).catch(() => setFactures([]))
      if (t.length >= 3) apiGet<PieceTrouvee[]>(`/pieces?q=${encodeURIComponent(t)}`).then((l) => setPieces(l.slice(0, 4))).catch(() => setPieces([])) // mots lus dans les scans et PDF
      else setPieces([])
    }, 200)
    return () => clearTimeout(h)
  }, [q, ouvert])

  const resultats = useMemo<Resultat[]>(() => {
    const mots = normaliser(q).split(' ').filter(Boolean)
    const numerique = /^[\d/]+$/.test(q.trim())
    const aujourdhui = echeances.filter((x) => x.camp !== 'SURVEILLER' && joursRestants(x.dateLimite) <= 0).length
    const actions: Resultat[] = [
      { groupe: 'اختصارات', cle: 'a-jour', Icon: AlarmClock, urgent: aujourdhui > 0, titre: t('آجال عليكم اليوم'), sous: aujourdhui ? tx(aujourdhui === 1 ? '{n} أجل' : '{n} آجال', { n: <span className="num">{aujourdhui}</span> }) : t('لا أجل ينتهي اليوم'), aller: () => aller('/echeances') },
      { groupe: 'اختصارات', cle: 'a-demain', Icon: CalendarDays, titre: t('جلسات الغد'), sous: t('المفكرة'), aller: () => aller('/calendrier') },
      { groupe: 'إجراءات', cle: 'a-ajout', Icon: Plus, titre: t('إضافة ملف'), sous: t('برقم الملف على بوابة محاكم'), aller: () => aller('/dossiers?ajouter=1') },
      { groupe: 'إجراءات', cle: 'a-doc', Icon: FileText, titre: t('صياغة وثيقة'), sous: t('مقال، مذكرة، إنذار…'), aller: () => aller('/documents') },
      { groupe: 'إجراءات', cle: 'a-ia', Icon: Sparkles, titre: q ? tx('اسألوا المساعد: «{q}»', { q }) : t('سؤال للمساعد القانوني'), aller: () => aller(q ? `/assistant?q=${encodeURIComponent(q)}` : '/assistant') },
    ]
    // Sans saisie : les dossiers ouverts récemment d'abord (puis les derniers mouvements pour compléter).
    const estRecent = (x: DossierRech) => !mots.length && recentsD.some((r) => r.id === x.id)
    const d = (mots.length ? (trouves ?? []) : [...recentsD, ...dossiers.filter((x) => !recentsD.some((r) => r.id === x.id))])
      .slice(0, mots.length ? 6 : 4)
      .map<Resultat>((x) => ({ groupe: estRecent(x) ? 'فُتحت مؤخراً' : 'الملفات', cle: `d-${x.id}`, Icon: estRecent(x) ? History : FolderOpen, titre: <span className="num">{x.numeroDossier}</span>, sous: [x.titreAffaire && partiesLisibles(x.titreAffaire), tribunalAr(x.tribunal)].filter(Boolean).join(' · '), aller: () => aller(`/dossiers/${x.id}`) }))
    const e = echeances
      .filter((x) => x.camp !== 'SURVEILLER')
      .filter((x) => !mots.length || (numerique ? numeroCorrespond(x.dossier.numeroDossier, q) : correspond(`${titreDelai(x)} ${x.dossier.numeroDossier} ${x.dossier.titreAffaire ?? ''}`, mots)))
      .sort((a, b) => +new Date(a.dateLimite) - +new Date(b.dateLimite))
      .slice(0, mots.length ? 5 : 3)
      .map<Resultat>((x) => {
        const j = joursRestants(x.dateLimite)
        return { groupe: 'آجال عليكم', cle: `e-${x.id}`, Icon: Clock, urgent: j <= 2, titre: titreDelai(x), sous: <>{tx('ملف {n}', { n: <span className="num">{x.dossier.numeroDossier}</span> })} · {j <= 0 ? t('اليوم') : tx('بعد {n} {u}', { n: <span className="num">{j}</span>, u: unitJours(j) })}</>, aller: () => aller('/echeances') }
      })
    const c = mots.length ? clients.map<Resultat>((x) => ({ groupe: 'الموكلون', cle: `c-${x.id}`, Icon: UserRound, titre: x.nom, sous: [x.telephone, x.ville].filter(Boolean).join(' · ') || undefined, aller: () => aller(`/clients/${x.id}`) })) : []
    const f = mots.length ? factures.map<Resultat>((x) => ({ groupe: 'الفواتير', cle: `f-${x.id}`, Icon: Receipt, titre: x.numero ? <span className="num">{x.numero}</span> : t('مسودة فاتورة'), sous: x.client.nom, aller: () => aller(`/facturation/${x.id}`) })) : []
    const p = mots.length ? pieces.map<Resultat>((x) => ({ groupe: 'المستندات', cle: `p-${x.id}`, Icon: FolderArchive, titre: <bdi>{x.nom}</bdi>, sous: <><span className="num">{x.dossier.numeroDossier}</span>{x.extrait && <> · <bdi>{x.extrait}</bdi></>}</>, aller: () => aller(`/dossiers/${x.dossier.id}?onglet=pieces`) })) : []
    const filtreActions = mots.length ? actions.filter((a) => a.cle === 'a-ia' || correspond(String(a.titre), mots)) : actions
    const raccourcis = filtreActions.filter((a) => a.groupe === 'اختصارات')
    // Un numéro tapé cherche d'abord le dossier ; un mot cherche d'abord dans les délais
    const autres = filtreActions.filter((a) => a.groupe !== 'اختصارات')
    return numerique ? [...d, ...f, ...e, ...p, ...autres] : [...raccourcis, ...e, ...d, ...c, ...f, ...p, ...autres]
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, dossiers, trouves, clients, factures, pieces, echeances, recentsD, tribunalAr])

  useEffect(() => { setActif(0) }, [q])
  if (!ouvert) return null

  const touche = (ev: React.KeyboardEvent) => {
    if (ev.key === 'Escape') { ev.preventDefault(); onFermer() }
    else if (ev.key === 'ArrowDown') { ev.preventDefault(); setActif((i) => Math.min(i + 1, resultats.length - 1)) }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); setActif((i) => Math.max(i - 1, 0)) }
    else if (ev.key === 'Enter') { ev.preventDefault(); resultats[actif]?.aller() }
    else if (ev.key === 'Tab') ev.preventDefault() // le focus reste dans la palette
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={t('بحث سريع')} onKeyDown={touche}
      style={{ position: 'fixed', inset: 0, zIndex: 80, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '12vh 16px 16px' }}>
      <div onClick={onFermer} style={{ position: 'absolute', inset: 0, background: 'rgba(21,32,30,.45)' }} />
      <div style={{ position: 'relative', width: 'min(620px, 100%)', background: '#FFFFFF', borderRadius: 16, boxShadow: '0 30px 60px -20px rgba(8,59,52,.45)', overflow: 'hidden', display: 'flex', flexDirection: 'column', maxHeight: '72vh' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', borderBottom: '1px solid #EEEAE1' }}>
          <Search size={20} color="#5E6B67" aria-hidden />
          <span className="sr-only-ar">{t('ابحثوا عن ملف أو أجل أو إجراء')}</span>
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('رقم ملف، موكل، فاتورة، أجل…')} role="combobox" aria-expanded="true" aria-controls="rg-liste" aria-activedescendant={resultats[actif] ? `rg-${resultats[actif].cle}` : undefined}
            style={{ flex: 1, minWidth: 0, fontFamily: 'inherit', fontSize: 17, border: 0, outline: 'none', boxShadow: 'none', minHeight: 58, background: 'transparent', color: '#15201E' }} />
          <kbd className="num" style={{ fontSize: 12, border: '1px solid #E4E0D6', borderRadius: 6, padding: '2px 6px', color: '#5E6B67' }}>Esc</kbd>
        </label>
        <ul id="rg-liste" role="listbox" style={{ listStyle: 'none', margin: 0, padding: 8, overflowY: 'auto' }}>
          {resultats.length === 0 && <li style={{ padding: '18px 12px', color: '#5E6B67', fontSize: 15 }}>{t('لا نتيجة. جرّبوا رقم الملف أو جزءاً منه.')}</li>}
          {resultats.map((r, i) => (<React.Fragment key={r.cle}>
            {r.groupe !== resultats[i - 1]?.groupe && (
              <li role="presentation" style={{ padding: i ? '12px 12px 4px' : '4px 12px', fontSize: 12, fontWeight: 600, color: '#5E6B67' }}>{t(r.groupe)}</li>
            )}
            <li id={`rg-${r.cle}`} role="option" aria-selected={i === actif} onMouseEnter={() => setActif(i)} onClick={r.aller}
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', minHeight: 52, borderRadius: 12, cursor: 'pointer', background: i === actif ? '#E3F0EC' : 'transparent' }}>
              <span style={{ flex: 'none', width: 36, height: 36, borderRadius: 10, background: r.urgent ? '#FBE9E6' : '#F5F3EE', color: r.urgent ? '#9B2C20' : '#0E5A4E', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><r.Icon size={18} aria-hidden /></span>
              <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 600, color: '#15201E', overflowWrap: 'anywhere' }}>{r.titre}</span>
                {r.sous && <span style={{ fontSize: 13, color: '#5E6B67', overflowWrap: 'anywhere' }}>{r.sous}</span>}
              </span>
              {i === actif && <CornerDownLeft size={16} color="#5E6B67" aria-hidden />}
            </li>
          </React.Fragment>))}
        </ul>
        <div style={{ display: 'flex', gap: 16, padding: '8px 16px', borderTop: '1px solid #EEEAE1', fontSize: 12, color: '#5E6B67' }}>
          <span><span className="num">↑ ↓</span> {t('للتنقل')}</span><span><span className="num">Enter</span> {t('للفتح')}</span>
        </div>
      </div>
    </div>
  )
}
