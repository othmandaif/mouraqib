'use client'
// Bandeau « dossiers non vérifiés » : mahakim n'a pas pu être lu depuis deux jours. Se taire laisserait croire qu'il n'y a rien de neuf.
import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { useToast } from '@/components/Toast'
import { useEnvoi, Attente } from '@/components/ui/Chargement'
import { fmtDate } from '@/components/legal/DeadlineCard'
import { langueCourante, motDossiers, pluriel, t as tr, tx } from '@/lib/langue'

export interface EtatNonVerifies { total: number; delaisProches: number; panneDepuis: string | null }

const CSS = `
.nv{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;background:#FDF1DC;border:1px solid #F2A93B;border-radius:16px;padding:16px 18px;color:#15201E}
.nv svg{flex:none;color:#7A4E06;margin-top:2px}
.nv-c{flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:4px}
.nv-c strong{font-size:17px;font-weight:600;line-height:1.5}
.nv-c p{margin:0;font-size:15px;line-height:1.7;color:#3B4A47}
.nv-a{display:flex;flex-wrap:wrap;gap:8px;align-self:center}
.nv-a a,.nv-a button{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;box-sizing:border-box;font-family:inherit;font-size:15px;font-weight:600;cursor:pointer;text-decoration:none;background:#FFFFFF;border:1px solid #8C877C;color:#15201E}
.nv-a button[disabled]{cursor:default;opacity:.7}
@media (max-width:640px){.nv-a{width:100%}.nv-a>*{flex:1;justify-content:center}}
`

/** `liste` : bandeau affiché au-dessus de la liste filtrée elle-même (le lien vers cette liste n'a plus d'intérêt). */
export function NonVerifies({ etat, liste = false }: { etat: EtatNonVerifies | undefined; liste?: boolean }) {
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  if (!etat?.total) return null
  const n = etat.total, fr = langueCourante() === 'fr'
  const relancer = () => lancer('nv', async () => {
    try {
      await apiFetch('/dossiers/scraper-lot', { method: 'POST', body: JSON.stringify({ nonVerifies: true }) })
      toast(tr('أُعيدت المحاولة. تختفي هذه الرسالة بمجرد قراءة الملفات.'), 'success')
    } catch (e) { toast(e instanceof Error && e.message ? e.message : tr('تعذّرت إعادة المحاولة الآن.'), 'error') }
  })
  return (
    <section className="nv" role="status">
      <style>{CSS}</style>
      <AlertTriangle size={24} aria-hidden />
      <div className="nv-c">
        <strong>{!fr && n <= 2
          ? (n === 1 ? 'ملف واحد لم نتمكن من مراجعته على محاكم منذ أكثر من يومين' : 'ملفان لم نتمكن من مراجعتهما على محاكم منذ أكثر من يومين')
          : tx('{n} {m} لم نتمكن من مراجعتها على محاكم منذ أكثر من يومين', { n: <span className="num">{n}</span>, m: motDossiers(n) })}</strong>
        <p>
          {etat.panneDepuis ? <>{tx('موقع محاكم لا يستجيب منذ {d}، ونعيد المحاولة تلقائياً.', { d: <span className="num">{fmtDate(etat.panneDepuis)}</span> })}{' '}</> : null}
          {tr('قد يكون نُشر إجراء لا علم لنا به: راجعوا بأنفسكم على mahakim.ma إلى أن ننجح في القراءة.')}
          {etat.delaisProches > 0 && <>{' '}<b>{tx('{n} منها لها أجل قريب.', { n: <span className="num">{etat.delaisProches}</span> })}</b></>}
        </p>
      </div>
      <div className="nv-a">
        {!liste && <Link href="/dossiers?onglet=nonverifies">{pluriel(n, { un: 'عرض الملف', deux: 'عرض الملفين', pl: 'عرض الملفات', acc: 'عرض الملفات' }, { un: 'Voir le dossier', pl: 'Voir les dossiers' })}</Link>}
        <button type="button" onClick={relancer} disabled={occupe} aria-busy={cle === 'nv'}><Attente actif={cle === 'nv'} texte={tr('جارٍ الطلب…')} sombre>{tr('إعادة المحاولة الآن')}</Attente></button>
      </div>
    </section>
  )
}
