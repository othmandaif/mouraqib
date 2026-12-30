'use client'
import { useApi } from '@/hooks/useApi'
import { INPUT, LABEL } from '@/lib/facturation'
import { langueCourante, t as tr } from '@/lib/langue'
import { nomFrancais } from '@/lib/juridictions/noms'

export type Juridiction = { courAppel: string; tribunalPrimaire: string }

/** Cour d'appel et tribunal proposés par mahakim pour un code, quand le numéro seul ne suffit pas à trouver le tribunal. */
export function ChoixJuridiction({ code, valeur, onChange, facultatif }: { facultatif?: boolean; code: string; valeur: Juridiction; onChange: (v: Juridiction) => void }) {
  const { data } = useApi<{ cours: { nom: string; tribunaux: string[] | null }[] }>(/^\d{4}$/.test(code) ? `/tribunaux/juridictions?code=${code}` : null, [code])
  const nom = (x: string) => (langueCourante() === 'fr' && nomFrancais(x)) || x
  const tribunaux = data?.cours.find((c) => c.nom === valeur.courAppel)?.tribunaux
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
      <label style={LABEL}>{tr('محكمة الاستئناف')}
        <select required={!facultatif} value={valeur.courAppel} disabled={!data} onChange={(e) => onChange({ courAppel: e.target.value, tribunalPrimaire: '' })} style={INPUT}>
          <option value="">{data ? tr('اختاروا المحكمة') : tr('جارٍ التحميل…')}</option>
          {data?.cours.map((c) => <option key={c.nom} value={c.nom}>{nom(c.nom)}</option>)}
        </select>
      </label>
      {!!tribunaux?.length && (
        <label style={LABEL}>{tr('المحكمة')}
          <select value={valeur.tribunalPrimaire} onChange={(e) => onChange({ ...valeur, tribunalPrimaire: e.target.value })} style={INPUT}>
            <option value="">{tr('الملف بمحكمة الاستئناف')}</option>
            {tribunaux.map((t) => <option key={t} value={t}>{nom(t)}</option>)}
          </select>
        </label>
      )}
    </div>
  )
}
