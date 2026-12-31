'use client'
// Fréquence de lecture sur mahakim, au choix de l'avocat (mêmes valeurs que FREQUENCES, apps/api/src/services/scraper/frequence.ts)
import { t as tr } from '@/lib/langue'

const CHOIX: [number, () => string][] = [
  [2, () => tr('كل ساعتين')], [6, () => tr('كل 6 ساعات')], [12, () => tr('كل 12 ساعة')],
  [24, () => tr('مرة في اليوم')], [72, () => tr('كل 3 أيام')], [168, () => tr('مرة في الأسبوع')],
]

/** `null` = automatique. `invite` : première ligne sans valeur, pour une action groupée. */
export function SelectFrequence({ valeur, onChange, invite, ...reste }: { valeur?: number | null; onChange: (v: number | null) => void; invite?: string } & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'>) {
  return (
    <select {...reste} value={invite ? 'invite' : valeur ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
      {invite && <option value="invite" disabled>{invite}</option>}
      <option value="">{tr('تلقائي (حسب الاستعجال)')}</option>
      {CHOIX.map(([h, l]) => <option key={h} value={h}>{l()}</option>)}
    </select>
  )
}

export const aideFrequence = () => tr('إذا اقترب أجل أو جلسة، نراجع الملف مرة في اليوم على الأقل مهما كان اختياركم.')
