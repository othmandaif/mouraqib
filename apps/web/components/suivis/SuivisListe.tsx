'use client'
// Liste des suivis d'un type, avec création : page /suivis et fiche d'un dossier (exécution du jugement contre l'assurance).
import { useState } from 'react'
import { Plus, ShieldCheck, Siren } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { ErreurChargement, SqueletteListe } from '@/components/ui/Chargement'
import { EtatVide } from '@/components/ui/Visuels'
import { BTN } from '@/components/legal/DeadlineCard'
import type { Suivi, TypeSuivi } from '@/lib/suivis'
import { t as tr } from '@/lib/langue'
import { CarteSuivi } from './CarteSuivi'
import { FormulaireSuivi } from './FormulaireSuivi'

export function SuivisListe({ type, dossierId }: { type: TypeSuivi; dossierId?: string }) {
  const { data, loading, error, refetch } = useApi<Suivi[]>(`/suivis?type=${type}${dossierId ? `&dossier=${dossierId}` : ''}`)
  const [nouveau, setNouveau] = useState(false)
  const pv = type === 'PV'
  const ajouter = <button type="button" className="mp-action" onClick={() => setNouveau(true)} style={{ ...BTN, alignSelf: data?.length ? 'flex-start' : 'center', minHeight: 48, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><Plus size={18} aria-hidden />{pv ? tr('إضافة محضر') : tr('إضافة تنفيذ')}</button>
  if (loading && !data) return <SqueletteListe />
  if (error && !data) return <ErreurChargement quoi={tr('المتابعات')} onReessayer={refetch} />
  const ouverts = data?.filter((s) => !s.fini) ?? [], finis = data?.filter((s) => s.fini) ?? []
  const carte = (s: Suivi) => <CarteSuivi key={s.id} s={s} onMaj={refetch} onSupprime={refetch} sansDossier={!!dossierId} />
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {nouveau ? <FormulaireSuivi type={type} dossierId={dossierId} onFait={() => { setNouveau(false); refetch() }} onAnnuler={() => setNouveau(false)} /> : !!data?.length && ajouter}
      {!data?.length && !nouveau && (
        <EtatVide Icon={pv ? Siren : ShieldCheck} action={ajouter}
          texte={pv ? tr('سجّلوا رقم المحضر: نبحث عنه على محاكم كل يوم إلى أن يُفتح الملف، ثم نتابع الملف نفسه.') : tr('تابعوا تنفيذ الحكم على شركة التأمين مرحلة بمرحلة، إلى أن يتوصل موكلكم بالمبلغ.')} />
      )}
      {ouverts.map(carte)}
      {finis.length > 0 && <><h2 style={{ margin: '6px 0 0', fontSize: 16, fontWeight: 600, color: '#5E6B67' }}>{tr('منتهية')}{' '}<span className="num">{finis.length}</span></h2>{finis.map(carte)}</>}
    </div>
  )
}
