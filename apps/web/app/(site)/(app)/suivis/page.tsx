'use client'
import { useEffect, useState } from 'react'
import { ClipboardCheck } from 'lucide-react'
import { TitrePage } from '@/components/ui/Visuels'
import { SuivisListe } from '@/components/suivis/SuivisListe'
import { BTN } from '@/components/legal/DeadlineCard'
import type { TypeSuivi } from '@/lib/suivis'
import { t as tr } from '@/lib/langue'

/** Ce que l'avocat suit en dehors des dossiers lus sur mahakim : procès-verbaux et exécutions contre les assurances. */
export default function SuivisPage() {
  const [type, setType] = useState<TypeSuivi>('PV')
  // Lien direct depuis une alerte (?type=ASSURANCE)
  useEffect(() => { if (new URLSearchParams(window.location.search).get('type') === 'ASSURANCE') setType('ASSURANCE') }, [])
  const choisir = (v: TypeSuivi) => { setType(v); window.history.replaceState(null, '', `/suivis?type=${v}`) }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 980 }}>
      <TitrePage Icon={ClipboardCheck} ton="bleu">{tr('المحاضر والتنفيذ')}</TitrePage>
      <p style={{ margin: 0, fontSize: 16, color: '#3B4A47', lineHeight: 1.7 }}>{tr('نبحث عنها على محاكم كل يوم ونبلغكم بالجديد. ما لا ينشره محاكم تسجّلونه أنتم، ونذكّركم بمراجعته.')}</p>
      <div role="tablist" aria-label={tr('نوع المتابعة')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {([['PV', tr('محاضر الضابطة القضائية')], ['ASSURANCE', tr('التنفيذ على شركات التأمين')]] as const).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={type === k} className="mp-choix" onClick={() => choisir(k)} style={{ ...BTN, fontSize: 15 }}>{l}</button>)}
      </div>
      <SuivisListe key={type} type={type} />
    </div>
  )
}
