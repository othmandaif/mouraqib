'use client'
// Notes et tâches, écrites ou dictées (arabe, darija, français). La dictée remplit le formulaire : l'avocat relit avant d'enregistrer.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CalendarClock, Check, Mic, NotebookPen, Square, Trash2 } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { confirmer } from '@/components/ui/confirmer'
import { ChampDate } from '@/components/ui/ChampDate'
import { Attente, ErreurChargement, SqueletteListe, useEnvoi } from '@/components/ui/Chargement'
import { BTN, fmtDate, joursRestants } from '@/components/legal/DeadlineCard'
import { partiesLisibles } from '@/lib/mahakimFr'
import { t as tr } from '@/lib/langue'

interface Note {
  id: string; texte: string; estTache: boolean; echeance: string | null; faiteAt: string | null; dictee: boolean; createdAt: string
  user: { prenom: string; nom: string }; dossier: { id: string; numeroDossier: string; titreAffaire: string | null } | null
}
interface Proposition { texte: string; estTache: boolean; echeance: string | null }

const DUREE_MAX = 180 // secondes
const VIDE = { texte: '', estTache: false, echeance: '', dictee: false }

/** Bouton micro : enregistre, envoie le son, rend le texte proposé. */
function Dictee({ onTexte, occupe }: { onTexte: (p: Proposition) => void; occupe: boolean }) {
  const { toast } = useToast()
  const [etat, setEtat] = useState<'repos' | 'enregistre' | 'transcrit'>('repos')
  const [sec, setSec] = useState(0)
  const enreg = useRef<MediaRecorder | null>(null)
  const annule = useRef(false)

  useEffect(() => {
    if (etat !== 'enregistre') return
    const h = setInterval(() => setSec((s) => s + 1), 1000)
    return () => clearInterval(h)
  }, [etat])
  useEffect(() => { if (sec >= DUREE_MAX) enreg.current?.stop() }, [sec])
  useEffect(() => () => { annule.current = true; if (enreg.current?.state === 'recording') enreg.current.stop() }, []) // page quittée : micro coupé

  const demarrer = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { toast(tr('هذا المتصفح لا يدعم التسجيل الصوتي.'), 'error'); return }
    let flux: MediaStream
    try { flux = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { toast(tr('اسمحوا باستعمال الميكروفون في إعدادات المتصفح ثم أعيدوا المحاولة.'), 'error'); return }
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find((m) => MediaRecorder.isTypeSupported(m))
    const r = new MediaRecorder(flux, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32_000 })
    const morceaux: Blob[] = []
    r.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data) }
    r.onstop = async () => {
      flux.getTracks().forEach((p) => p.stop())
      if (annule.current) return
      setEtat('transcrit')
      try {
        const son = new Blob(morceaux, { type: r.mimeType })
        const corps = new FormData()
        corps.append('son', son, 'note')
        onTexte(await apiFetch<Proposition>('/notes/dictee', { method: 'POST', body: corps }))
      } catch (e) { toast(erreurAr((e as Error).message), 'error') }
      if (!annule.current) setEtat('repos')
    }
    enreg.current = r
    setSec(0); r.start(); setEtat('enregistre')
  }

  if (etat === 'enregistre') {
    return (
      <button type="button" onClick={() => enreg.current?.stop()} style={{ ...BTN, gap: 8, background: '#C0392B', color: '#FFFFFF', border: 0 }}>
        <Square size={14} fill="#FFFFFF" aria-hidden />{tr('إنهاء التسجيل')} <span className="num" aria-live="off">{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}</span>
      </button>
    )
  }
  return (
    <button type="button" onClick={demarrer} disabled={occupe || etat === 'transcrit'} aria-busy={etat === 'transcrit'} style={{ ...BTN, gap: 8 }}>
      <Attente actif={etat === 'transcrit'} texte={tr('جارٍ تحويل الصوت إلى نص…')} sombre><Mic size={17} aria-hidden />{tr('إملاء صوتي')}</Attente>
    </button>
  )
}

/** `dossierId` : notes du dossier. Sans dossier : tâches ouvertes de tout le cabinet (tableau de bord). */
export function NotesDossier({ dossierId }: { dossierId?: string }) {
  const { data, error, refetch } = useApi<{ dictee: boolean; notes: Note[] }>(dossierId ? `/notes?dossier=${dossierId}` : '/notes?taches=1')
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  const [form, setForm] = useState({ ...VIDE, estTache: !dossierId })
  const zone = useRef<HTMLTextAreaElement>(null)

  const action = (k: string, fn: () => Promise<unknown>, ok: string) => lancer(k, async () => {
    try { await fn(); if (ok) toast(ok, 'success'); await refetch(); return true } catch (e) { toast(erreurAr((e as Error).message), 'error'); return false }
  })
  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.texte.trim()) return
    const ok = await action('ajout', () => apiFetch('/notes', { method: 'POST', body: JSON.stringify({ texte: form.texte.trim(), estTache: form.estTache, echeance: form.estTache && form.echeance ? form.echeance : null, dossierId: dossierId ?? null, dictee: form.dictee }) }), form.estTache ? tr('أُضيفت المهمة.') : tr('حُفظت الملاحظة.'))
    if (ok) setForm({ ...VIDE, estTache: !dossierId })
  }
  const proposer = (p: Proposition) => {
    setForm((f) => ({ texte: f.texte.trim() ? `${f.texte.trim()}\n${p.texte}` : p.texte, estTache: p.estTache || !dossierId, echeance: p.echeance ?? f.echeance, dictee: true }))
    setTimeout(() => zone.current?.focus(), 0)
  }
  const supprimer = async (n: Note) => {
    if (await confirmer({ message: n.estTache ? tr('حذف هذه المهمة؟') : tr('حذف هذه الملاحظة؟'), action: tr('حذف'), danger: true })) await action(`s-${n.id}`, () => apiFetch(`/notes/${n.id}`, { method: 'DELETE' }), '')
  }

  return (
    <>
      <form onSubmit={enregistrer} style={{ display: 'flex', flexDirection: 'column', gap: 10, background: '#F5F3EE', borderRadius: 14, padding: 14 }}>
        <label className="mp-field">{dossierId ? tr('ملاحظة أو مهمة') : tr('مهمة جديدة')}
          <textarea ref={zone} className="mp-input" dir="auto" rows={form.texte.length > 120 ? 5 : 2} maxLength={4000} value={form.texte} onChange={(e) => setForm((f) => ({ ...f, texte: e.target.value }))} placeholder={tr('مثلاً: الاتصال بالموكل لإحضار عقد الكراء')} />
        </label>
        {form.dictee && <span role="status" style={{ fontSize: 13, fontWeight: 600, color: '#7A4E06' }}>{tr('نص مُملى: راجعوا الأسماء والتواريخ والمبالغ قبل الحفظ.')}</span>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          {dossierId && ([[false, tr('ملاحظة')], [true, tr('مهمة')]] as const).map(([v, l]) => (
            <button key={String(v)} type="button" className="mp-choix" aria-pressed={form.estTache === v} onClick={() => setForm((f) => ({ ...f, estTache: v }))} style={BTN}><span aria-hidden className="mp-radio" />{l}</button>
          ))}
          {form.estTache && <span style={{ width: 170 }}><ChampDate aria-label={tr('تاريخ المهمة (اختياري)')} className="mp-input num" value={form.echeance} onChange={(v) => setForm((f) => ({ ...f, echeance: v }))} /></span>}
          <span style={{ flex: 1 }} />
          {data?.dictee && <Dictee onTexte={proposer} occupe={occupe} />}
          <button type="submit" className="mp-action" disabled={occupe || !form.texte.trim()} aria-busy={cle === 'ajout'} style={{ ...BTN, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><Attente actif={cle === 'ajout'} texte={tr('جارٍ الحفظ…')}>{tr('حفظ')}</Attente></button>
        </div>
      </form>

      {error && !data ? <ErreurChargement quoi={tr('الملاحظات')} onReessayer={refetch} /> : !data ? <SqueletteListe n={2} />
        : data.notes.length === 0 ? <span style={{ fontSize: 14, color: '#5E6B67' }}>{dossierId ? tr('لا ملاحظات ولا مهام في هذا الملف.') : tr('لا مهام مفتوحة.')}</span> : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' }}>
            {data.notes.map((n) => {
              const j = n.echeance && !n.faiteAt ? joursRestants(n.echeance) : null
              return (
                <li key={n.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 0', borderBottom: '1px solid #EEEAE1' }}>
                  {n.estTache ? (
                    <button type="button" role="checkbox" aria-checked={!!n.faiteAt} aria-label={tr('أُنجزت')} disabled={occupe} onClick={() => action(`f-${n.id}`, () => apiFetch(`/notes/${n.id}`, { method: 'PATCH', body: JSON.stringify({ faite: !n.faiteAt }) }), n.faiteAt ? '' : tr('أُنجزت المهمة.'))}
                      style={{ flex: 'none', width: 44, height: 44, margin: -8, padding: 0, background: 'transparent', border: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ width: 24, height: 24, borderRadius: 7, border: `1.5px solid ${n.faiteAt ? '#0E5A4E' : '#8C877C'}`, background: n.faiteAt ? '#0E5A4E' : '#FFFFFF', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{n.faiteAt && <Check size={16} aria-hidden />}</span>
                    </button>
                  ) : <NotebookPen size={20} color="#22476A" aria-hidden style={{ flex: 'none', marginTop: 3, width: 28 }} />}
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3, marginInlineStart: 4 }}>
                    <p dir="auto" style={{ margin: 0, fontSize: 15, lineHeight: 1.7, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', textAlign: 'start', ...(n.faiteAt ? { color: '#5E6B67', textDecoration: 'line-through' } : {}) }}>{n.texte}</p>
                    <span style={{ fontSize: 13, color: '#5E6B67', display: 'flex', flexWrap: 'wrap', gap: '2px 8px' }}>
                      {n.echeance && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, ...(j !== null && j <= 1 ? { color: j < 0 ? '#9B2C20' : '#7A4E06', fontWeight: 600 } : {}) }}><CalendarClock size={13} aria-hidden /> {j !== null && j < 0 ? tr('متأخرة:') : tr('الموعد:')} <span className="num">{fmtDate(n.echeance)}</span></span>}
                      <span>{n.user.prenom} {n.user.nom} · <span className="num">{fmtDate(n.createdAt)}</span></span>
                      {!dossierId && n.dossier && <Link href={`/dossiers/${n.dossier.id}`} style={{ color: '#0E5A4E' }}><span className="num">{n.dossier.numeroDossier}</span>{n.dossier.titreAffaire && <> · <bdi>{partiesLisibles(n.dossier.titreAffaire)}</bdi></>}</Link>}
                    </span>
                  </div>
                  <button type="button" disabled={occupe} aria-label={tr('حذف')} onClick={() => supprimer(n)} style={{ ...BTN, border: 0, background: 'transparent', padding: 0, width: 44, justifyContent: 'center', color: '#5E6B67' }}><Trash2 size={16} aria-hidden /></button>
                </li>
              )
            })}
          </ul>
        )}
    </>
  )
}
