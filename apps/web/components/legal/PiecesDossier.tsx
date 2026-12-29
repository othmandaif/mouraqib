'use client'
// Pièces du dossier : scans, PDF, photos prises au téléphone. Le texte est lu sur le serveur, puis cherchable.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Camera, Eye, EyeOff, FileText, Image as ImageIcon, Search, Trash2, Upload } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { useAuth, aDroit } from '@/hooks/useAuth'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { confirmer } from '@/components/ui/confirmer'
import { Attente, ErreurChargement, SqueletteListe, useEnvoi } from '@/components/ui/Chargement'
import { EtatVide } from '@/components/ui/Visuels'
import { LienVerrou } from '@/components/ui/Verrou'
import { useOffre } from '@/hooks/useOffre'
import { BTN, fmtDate } from '@/components/legal/DeadlineCard'
import { partiesLisibles } from '@/lib/mahakimFr'
import { t as tr } from '@/lib/langue'

export interface Piece {
  id: string; dossierId: string; nom: string; mime: string; taille: number; partageClient: boolean; createdAt: string
  statutTexte: 'EN_ATTENTE' | 'PRET' | 'VIDE' | 'INDISPONIBLE' | 'ECHEC'
}
export interface PieceTrouvee extends Piece { extrait: string | null; dossier: { id: string; numeroDossier: string; titreAffaire: string | null } }

const ACCEPTE = 'application/pdf,image/jpeg,image/png,image/webp,.docx'
const taille = (o: number) => (o < 1024 * 1024 ? tr('{n} كيلوبايت', { n: Math.max(1, Math.round(o / 1024)) }) : tr('{n} ميغابايت', { n: (o / 1024 / 1024).toFixed(1) }))
export const lienPiece = (id: string) => `/api/pieces/${id}/fichier`

/** Photo de téléphone : redressée et réduite à 2 200 px, texte encore lisible, dix fois moins lourde sur le réseau mobile. */
export async function alleger(f: File): Promise<Blob> {
  if (!f.type.startsWith('image/') || f.size < 1_200_000) return f
  try {
    const img = await createImageBitmap(f)
    const k = Math.min(1, 2200 / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.82))
    return b && b.size < f.size ? b : f
  } catch { return f } // format que le navigateur ne sait pas ouvrir : le serveur décidera
}

const ETAT: Record<Piece['statutTexte'], () => string> = {
  EN_ATTENTE: () => tr('جارٍ قراءة النص…'), PRET: () => tr('النص قابل للبحث'), VIDE: () => tr('لا نص في هذا المستند'),
  INDISPONIBLE: () => tr('قراءة النص غير متاحة حالياً'), ECHEC: () => tr('تعذّرت قراءة النص'),
}

export function PiecesDossier({ dossierId }: { dossierId: string }) {
  const offre = useOffre()
  const { data, error, refetch } = useApi<Piece[]>(`/pieces?dossier=${dossierId}`)
  const { user } = useAuth()
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  const fichier = useRef<HTMLInputElement>(null), photo = useRef<HTMLInputElement>(null)
  const [envoi, setEnvoi] = useState<{ fait: number; total: number } | null>(null)

  // Tant qu'une pièce est en lecture : la liste se rafraîchit seule
  const enLecture = !!data?.some((p) => p.statutTexte === 'EN_ATTENTE')
  useEffect(() => { if (!enLecture) return; const h = setInterval(refetch, 4000); return () => clearInterval(h) }, [enLecture, refetch])

  const envoyer = (liste: FileList | null) => {
    const fichiers = [...(liste ?? [])]
    if (!fichiers.length) return
    void lancer('envoi', async () => {
      let ok = 0
      for (const [i, f] of fichiers.entries()) {
        setEnvoi({ fait: i, total: fichiers.length })
        try {
          const corps = new FormData()
          corps.append('dossierId', dossierId)
          // Les photos du téléphone s'appellent toutes « image.jpg » : un nom daté est plus utile
          const nom = /^(image|img[_-]?\d*|\d+)\.(jpe?g|png|webp)$/i.test(f.name) ? tr('صورة {date}', { date: fmtDate(new Date()) }) : f.name
          corps.append('nom', nom)
          const contenu = await alleger(f)
          if (contenu.size > 20 * 1024 * 1024) throw new Error('Fichier trop lourd')
          corps.append('fichier', contenu, f.name)
          await apiFetch('/pieces', { method: 'POST', body: corps })
          ok++
        } catch (e) { toast(`${f.name} : ${erreurAr((e as Error).message)}`, 'error') }
      }
      setEnvoi(null)
      if (ok) { toast(tr('أُضيفت المستندات إلى الملف: {n}.', { n: ok }), 'success'); await refetch() }
    })
  }
  const action = (k: string, fn: () => Promise<unknown>, ok: string) => lancer(k, async () => {
    try { await fn(); toast(ok, 'success'); await refetch() } catch (e) { toast(erreurAr((e as Error).message), 'error') }
  })
  const partager = async (p: Piece) => {
    if (!p.partageClient && !(await confirmer({ message: tr('سيتمكن موكلكم من فتح «{nom}» عبر رابط المتابعة. هل تؤكدون؟', { nom: p.nom }), action: tr('إظهار للموكل') }))) return
    await action(`p-${p.id}`, () => apiFetch(`/pieces/${p.id}`, { method: 'PATCH', body: JSON.stringify({ partageClient: !p.partageClient }) }), p.partageClient ? tr('لم يعد المستند ظاهراً للموكل.') : tr('المستند ظاهر الآن في صفحة الموكل.'))
  }
  const supprimer = async (p: Piece) => {
    if (!(await confirmer({ message: tr('حذف «{nom}» نهائياً؟', { nom: p.nom }), action: tr('حذف'), danger: true }))) return
    await action(`s-${p.id}`, () => apiFetch(`/pieces/${p.id}`, { method: 'DELETE' }), tr('حُذف المستند.'))
  }

  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button type="button" className="mp-action" disabled={occupe} aria-busy={cle === 'envoi'} onClick={() => fichier.current?.click()} style={{ ...BTN, gap: 8, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}>
          <Attente actif={cle === 'envoi'} texte={envoi && envoi.total > 1 ? tr('جارٍ الإرسال {n}/{total}…', { n: envoi.fait + 1, total: envoi.total }) : tr('جارٍ الإرسال…')}><Upload size={17} aria-hidden />{tr('إضافة مستندات')}</Attente>
        </button>
        <button type="button" disabled={occupe} onClick={() => photo.current?.click()} style={{ ...BTN, gap: 8 }}><Camera size={17} aria-hidden />{tr('التقاط صورة')}</button>
        <input ref={fichier} type="file" multiple hidden accept={ACCEPTE} onChange={(e) => { envoyer(e.target.files); e.target.value = '' }} />
        <input ref={photo} type="file" hidden accept="image/*" capture="environment" onChange={(e) => { envoyer(e.target.files); e.target.value = '' }} />
      </div>
      <p style={{ margin: 0, fontSize: 13, color: '#5E6B67' }}>{tr('PDF أو صور أو Word، حتى 20 ميغابايت لكل مستند. يُقرأ النص تلقائياً بالعربية والفرنسية.')}</p>
      {!offre.ocrAvance && <LienVerrou style={{ alignSelf: 'flex-start' }}>{tr('قراءة متقدمة للوثائق الممسوحة ضوئياً')}</LienVerrou>}

      {error && !data ? <ErreurChargement quoi={tr('المستندات')} onReessayer={refetch} /> : !data ? <SqueletteListe n={3} />
        : data.length === 0 ? <EtatVide Icon={FileText} texte={tr('لا مستندات في هذا الملف بعد.')} /> : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.map((p) => (
              <li key={p.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, background: '#F5F3EE', borderRadius: 12, padding: '8px 12px' }}>
                <a href={lienPiece(p.id)} target="_blank" rel="noopener noreferrer" style={{ flex: '1 1 220px', minWidth: 0, display: 'flex', alignItems: 'center', gap: 12, minHeight: 44, color: '#15201E', textDecoration: 'none' }}>
                  {p.mime.startsWith('image/') ? <ImageIcon size={20} color="#22476A" aria-hidden style={{ flex: 'none' }} /> : <FileText size={20} color="#0E5A4E" aria-hidden style={{ flex: 'none' }} />}
                  <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                    <bdi style={{ fontSize: 15, fontWeight: 600, overflowWrap: 'anywhere' }}>{p.nom}</bdi>
                    <span style={{ fontSize: 13, color: '#5E6B67' }}><span className="num">{fmtDate(p.createdAt)}</span> · {taille(p.taille)} · {ETAT[p.statutTexte]()}</span>
                  </span>
                </a>
                <button type="button" className="mp-choix" aria-pressed={p.partageClient} disabled={occupe} aria-busy={cle === `p-${p.id}`} onClick={() => partager(p)} style={{ ...BTN, gap: 6, fontSize: 13 }}>
                  <Attente actif={cle === `p-${p.id}`} texte={tr('جارٍ الحفظ…')} sombre>{p.partageClient ? <Eye size={15} aria-hidden /> : <EyeOff size={15} aria-hidden />}{p.partageClient ? tr('ظاهر للموكل') : tr('خاص بالمكتب')}</Attente>
                </button>
                {aDroit(user, 'SUPPRESSION_DOSSIERS') && (
                  <button type="button" disabled={occupe} aria-label={tr('حذف «{nom}»', { nom: p.nom })} onClick={() => supprimer(p)} style={{ ...BTN, padding: 0, width: 44, justifyContent: 'center', color: '#9B2C20' }}><Trash2 size={16} aria-hidden /></button>
                )}
              </li>
            ))}
          </ul>
        )}
      <RecherchePieces />
    </>
  )
}

/** Recherche dans le texte de toutes les pièces du cabinet (arabe sans voyelles, français sans accents). */
function RecherchePieces() {
  const [q, setQ] = useState('')
  const [cherche, setCherche] = useState('')
  useEffect(() => { const h = setTimeout(() => setCherche(q.trim().length >= 2 ? q.trim() : ''), 350); return () => clearTimeout(h) }, [q])
  const { data } = useApi<PieceTrouvee[]>(cherche ? `/pieces?q=${encodeURIComponent(cherche)}` : null)
  return (
    <div style={{ borderTop: '1px solid #EEEAE1', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <label className="mp-field">{tr('البحث في نص كل مستنداتكم')}
        <span style={{ position: 'relative', display: 'block' }}>
          <Search size={18} color="#5E6B67" aria-hidden style={{ position: 'absolute', insetInlineStart: 12, top: 15 }} />
          <input className="mp-input" type="search" maxLength={100} value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('كلمة أو اسم أو مبلغ ورد في مستند…')} style={{ paddingInlineStart: 40 }} />
        </span>
      </label>
      <div aria-live="polite">
        {cherche && data && (data.length === 0 ? <span style={{ fontSize: 14, color: '#5E6B67' }}>{tr('لا نتيجة. جرّبوا كلمة واحدة.')}</span> : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.map((p) => (
              <li key={p.id} style={{ border: '1px solid #EEEAE1', borderRadius: 12, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <a href={lienPiece(p.id)} target="_blank" rel="noopener noreferrer" style={{ fontSize: 15, fontWeight: 600, color: '#0E5A4E' }}><bdi>{p.nom}</bdi></a>
                {p.extrait && <bdi dir="auto" style={{ fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>{p.extrait}</bdi>}
                <Link href={`/dossiers/${p.dossier.id}`} style={{ fontSize: 13, color: '#5E6B67' }}><span className="num">{p.dossier.numeroDossier}</span>{p.dossier.titreAffaire && <> · <bdi>{partiesLisibles(p.dossier.titreAffaire)}</bdi></>}</Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}
