'use client'
// Acte de notification (photo ou PDF) : le serveur y lit la date de remise et la propose ; l'avocat la confirme avec « حساب الآجال ».
// L'aperçu des délais est montré avant l'enregistrement, que la date ait été lue ou tapée.
import { useEffect, useRef, useState } from 'react'
import { ScanText } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { alleger, type Piece } from '@/components/legal/PiecesDossier'
import { BTN, fmtDate, jourSemaine, titreDelai } from '@/components/legal/DeadlineCard'
import { Attente } from '@/components/ui/Chargement'
import { t as tr, tx } from '@/lib/langue'

interface Lecture { statutTexte: Piece['statutTexte']; dates: { date: string; extrait: string; sure: boolean }[]; refus: boolean }
const JOUR = 86_400_000
/** Un scan se lit en quelques secondes ; au-delà de deux minutes, l'avocat tape la date sans attendre. */
const ESSAIS = 60, PAUSE_MS = 2000
const NOTE: React.CSSProperties = { margin: 0, fontSize: 14, lineHeight: 1.7, color: '#3B4A47' }

export function LectureActe({ dossierId, evenementId, date, onDate }: { dossierId: string; evenementId: string; date: string; onDate: (d: string) => void }) {
  const champ = useRef<HTMLInputElement>(null)
  const vivant = useRef(true)
  const [etape, setEtape] = useState<'envoi' | 'lecture' | null>(null)
  const [lu, setLu] = useState<Lecture | null>(null)
  const [erreur, setErreur] = useState('')
  useEffect(() => { vivant.current = true; return () => { vivant.current = false } }, [])

  const lire = async (f: File) => {
    setLu(null); setErreur(''); setEtape('envoi')
    try {
      const contenu = await alleger(f)
      if (contenu.size > 20 * 1024 * 1024) throw new Error('Fichier trop lourd')
      const corps = new FormData()
      corps.append('dossierId', dossierId)
      corps.append('nom', tr('وثيقة التبليغ {date}', { date: fmtDate(new Date()) }))
      corps.append('fichier', contenu, f.name)
      const p = await apiFetch<Piece>('/pieces', { method: 'POST', body: corps })
      setEtape('lecture')
      let r: Lecture | null = null
      for (let i = 0; i < ESSAIS && vivant.current; i++) {
        r = await apiFetch<Lecture>(`/pieces/${p.id}/notification?evenement=${evenementId}`)
        if (r.statutTexte !== 'EN_ATTENTE') break
        await new Promise((ok) => setTimeout(ok, PAUSE_MS))
      }
      if (!vivant.current) return
      setLu(r)
      if (r?.dates[0]) onDate(r.dates[0].date)
    } catch (e) { if (vivant.current) setErreur(erreurAr((e as Error).message)) } finally { if (vivant.current) setEtape(null) }
  }

  // Refus de recevoir : la notification vaut au 10e jour (art. 85). La date du refus reste proposée : elle donne le délai le plus court.
  const base = lu?.dates[0]?.date
  const apresRefus = lu?.refus && base ? new Date(new Date(base).getTime() + 10 * JOUR).toISOString().slice(0, 10) : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-live="polite">
      <input ref={champ} type="file" hidden accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void lire(f) }} />
      <button type="button" onClick={() => champ.current?.click()} disabled={!!etape} aria-busy={!!etape} style={{ ...BTN, alignSelf: 'flex-start', minHeight: 44, fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <Attente actif={!!etape} sombre texte={etape === 'envoi' ? tr('جارٍ الإرسال…') : tr('جارٍ قراءة الوثيقة…')}><ScanText size={18} aria-hidden />{tr('قراءة التاريخ من وثيقة التبليغ')}</Attente>
      </button>
      {erreur && <p role="alert" style={{ ...NOTE, color: '#9B2C20', fontWeight: 600 }}>{erreur}</p>}
      {lu && (lu.dates.length === 0
        ? <p style={NOTE}>{lu.statutTexte === 'EN_ATTENTE' ? tr('القراءة تأخذ وقتاً أطول من المعتاد. حُفظت الوثيقة في الملف: اكتبوا التاريخ بأنفسكم.') : tr('لم نجد تاريخ تسليم واضحاً في هذه الوثيقة. حُفظت في الملف: اكتبوا التاريخ بأنفسكم.')}</p>
        : <div style={{ background: '#FFFFFF', border: '1px solid #E4E0D6', borderRadius: 12, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ ...NOTE, color: '#15201E' }}>{lu.dates[0].sure ? tr('هذا ما قرأناه في الوثيقة. قارنوه بالأصل ثم أكّدوا.') : tr('تأكدوا من تاريخ التسليم: في الوثيقة أكثر من تاريخ محتمل، أو نصها غير واضح. قارنوه بالأصل.')}</p>
            <div role="group" aria-label={tr('تواريخ مقروءة في الوثيقة')} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {lu.dates.map((d) => (
                <button key={d.date} type="button" aria-pressed={date === d.date} className={date === d.date ? 'mp-choix' : undefined} onClick={() => onDate(d.date)}
                  style={{ ...BTN, minHeight: 44, height: 'auto', borderRadius: 12, padding: '8px 14px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, textAlign: 'start', whiteSpace: 'normal' }}>
                  <span className="num" style={{ fontSize: 16, fontWeight: 700 }}>{fmtDate(d.date)}</span>
                  <span dir="auto" style={{ fontSize: 13, fontWeight: 400, color: '#3B4A47', lineHeight: 1.6, overflowWrap: 'anywhere' }}>« {d.extrait} »</span>
                </button>
              ))}
            </div>
            {apresRefus && <p style={NOTE}>{tx('تذكر الوثيقة رفض التسلّم: يُعتبر التبليغ صحيحاً في اليوم العاشر الموالي للرفض ({d}، المادة 85 من القانون 58.25). احتياطاً، نقترح تاريخ الرفض نفسه.', { d: <span className="num">{fmtDate(apresRefus)}</span> })}</p>}
          </div>)}
    </div>
  )
}

interface Delai { typeDelai: string; description: string; descriptionAr: string; dateLimite: string; depot: string; camp: 'AGIR' | 'SURVEILLER' }

/** « Si vous confirmez cette date, voici ce que vous aurez à faire et quand. » */
export function ApercuDelais({ dossierId, evenementId, date }: { dossierId: string; evenementId: string; date: string }) {
  const [res, setRes] = useState<{ date: string; delais: Delai[] } | null>(null)
  useEffect(() => {
    if (!date) return
    let actif = true
    apiFetch<Delai[]>(`/dossiers/${dossierId}/evenements/${evenementId}/apercu-delais?date=${date}`).then((delais) => { if (actif) setRes({ date, delais }) }).catch(() => { if (actif) setRes(null) })
    return () => { actif = false }
  }, [date, dossierId, evenementId])
  if (!date || res?.date !== date || !res.delais.length) return null
  return (
    <ul aria-label={tr('الآجال التي ستُحسب')} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
      {res.delais.map((d) => (
        <li key={d.typeDelai} style={{ fontSize: 15, lineHeight: 1.7 }}>
          {d.camp === 'SURVEILLER' ? tr('على الخصم') : tr('عليكم')} · {titreDelai(d as Parameters<typeof titreDelai>[0])}{' '}
          <strong>{tx('قبل {j} {d}', { j: jourSemaine(d.depot).toLowerCase(), d: <span className="num">{fmtDate(d.depot)}</span> })}</strong>
        </li>
      ))}
    </ul>
  )
}
