'use client'
// Fiche du jugement (T-02, M-11) : les trois réponses qui pilotent les délais, au même endroit.
// 1. Nature (حضوري / غيابي) : l'opposition n'existe que contre un jugement par défaut.
// 2. Sens pour le client (لصالح / ضد / جزئي) : celui qui perd fait appel ; gagnant → recours de l'adversaire, à surveiller.
// 3. Date de notification : AUCUN délai de recours n'est compté sans elle (jamais depuis la date du jugement).
import { ChampDate } from '@/components/ui/ChampDate'
import { useState } from 'react'
import { Gavel, Info } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { useToast } from '@/components/Toast'
import { Attente } from '@/components/ui/Chargement'
import { t as tr } from '@/lib/langue'
import { fmtDate, BTN } from '@/components/legal/DeadlineCard'
import { ApercuDelais, LectureActe } from '@/components/legal/LectureActe'
import { TexteMahakim } from '@/components/legal/TexteMahakim'

export interface JugementInfo {
  id: string
  typeEvenement?: string | null
  texteArabe: string
  datePublicationGreffe: string
  natureJugement?: 'CONTRADICTOIRE' | 'DEFAUT' | null
  resultat?: 'FAVORABLE' | 'DEFAVORABLE' | 'PARTIEL' | null
  dateNotification?: string | null
}

const jourIso = (d: string | Date) => {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

/** Groupe de choix exclusifs : la valeur retenue est marquée (aria-pressed + .mp-choix), les autres restent neutres. */
function ChoixExclusif<V extends string>({ label, valeur, options, onPick, attente }: { label: string; valeur: V | null | undefined; options: [V, string][]; onPick: (v: V) => void; attente: string | null }) {
  return (
    <div role="group" aria-label={label} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {options.map(([v, l]) => {
        const choisi = valeur === v
        return (
          <button key={v} type="button" aria-pressed={choisi} className={choisi ? 'mp-choix' : undefined} disabled={attente != null} aria-busy={attente === v}
            onClick={() => { if (!choisi) onPick(v) }} style={{ ...BTN, minHeight: 44, fontSize: 14, ...(choisi ? { fontWeight: 700 } : {}) }}>
            <Attente actif={attente === v} texte={tr('جارٍ الحفظ…')} sombre>{l}</Attente>
          </button>
        )
      })}
    </div>
  )
}

export function JugementCarte({ dossierId, jugement, suggestion, roleConnu, onChange }: {
  dossierId: string
  jugement: JugementInfo
  /** Date d'un acte « تبليغ » publié sur mahakim après le jugement (proposée, jamais appliquée d'office) */
  suggestion?: string | null
  roleConnu: boolean
  onChange: () => Promise<unknown> | void
}) {
  const { toast } = useToast()
  const [attente, setAttente] = useState<string | null>(null)
  const [date, setDate] = useState(jugement.dateNotification ? jourIso(jugement.dateNotification) : '')
  const [editDate, setEditDate] = useState(!jugement.dateNotification)
  const ordonnance = jugement.typeEvenement === 'ORDONNANCE_RENDUE'
  const notifie = !!jugement.dateNotification

  const envoyer = async (cle: string, chemin: string, corps: object, ok: string) => {
    setAttente(cle)
    try {
      await apiFetch(`/dossiers/${dossierId}/evenements/${jugement.id}/${chemin}`, { method: 'PATCH', body: JSON.stringify(corps) })
      toast(ok, 'success')
      await onChange()
    } catch (e: any) {
      toast(/Date invalide/.test(e?.message ?? '') ? tr('تاريخ غير صالح: لا يمكن أن يكون في المستقبل.') : tr('تعذّر تنفيذ العملية.'), 'error')
    } finally { setAttente(null) }
  }

  const enregistrerDate = (valeur: string | null) => envoyer('date', 'notification', { date: valeur }, valeur
    ? tr('سُجّل تاريخ التبليغ. حُسبت آجال الطعن منه.')
    : tr('حُذف تاريخ التبليغ. لن تُحسب الآجال قبل تسجيله.')).then(() => setEditDate(!valeur))

  const fond = notifie ? '#FFFFFF' : '#FDF1DC'
  const bord = notifie ? '1px solid #E4E0D6' : '1px solid #F2A93B'

  return (
    <section aria-labelledby={`jug-${jugement.id}`} style={{ background: fond, border: bord, borderRadius: 16, padding: 22, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <span aria-hidden style={{ flex: 'none', width: 40, height: 40, borderRadius: 12, background: notifie ? '#E3F0EC' : '#F2A93B', color: notifie ? '#0E5A4E' : '#15201E', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Gavel size={20} /></span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
          <h2 id={`jug-${jugement.id}`} style={{ margin: 0, fontSize: 18, fontWeight: 600, color: notifie ? '#15201E' : '#5C3A04' }}>
            {ordonnance ? tr('صدر أمر في الملف') : tr('صدر حكم في الملف')} · <span className="num">{fmtDate(jugement.datePublicationGreffe)}</span>
          </h2>
          <span style={{ fontSize: 14, color: '#3B4A47', lineHeight: 1.7, overflowWrap: 'anywhere' }}><TexteMahakim texte={jugement.texteArabe} type={jugement.typeEvenement} /></span>
        </div>
      </div>

      {/* 1. Date de notification : point de départ des recours */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <strong style={{ fontSize: 15 }}>{tr('تاريخ التبليغ')}</strong>
        {notifie && !editDate ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}><span className="num">{fmtDate(jugement.dateNotification!)}</span></span>
            <span style={{ fontSize: 14, color: '#3B4A47' }}>{tr('آجال الطعن محسوبة من هذا التاريخ.')}</span>
            <button type="button" onClick={() => setEditDate(true)} style={{ ...BTN, minHeight: 44, fontSize: 14 }}>{tr('تعديل')}</button>
          </div>
        ) : (
          <>
            <span style={{ fontSize: 14, color: '#3B4A47', lineHeight: 1.7, display: 'flex', gap: 6 }}>
              <Info size={16} aria-hidden style={{ flex: 'none', marginTop: 4 }} />
              {tr('آجال الطعن تبدأ من تاريخ التبليغ، لا من تاريخ الحكم. سجّلوه عند توصّلكم به ونحسب الآجال فوراً.')}
            </span>
            {suggestion && !date && (
              <button type="button" onClick={() => setDate(jourIso(suggestion))} style={{ ...BTN, alignSelf: 'flex-start', minHeight: 44, fontSize: 14 }}>
                {tr('استعمال تاريخ التبليغ المنشور على محاكم:')}{' '}<span className="num">{fmtDate(suggestion)}</span>
              </button>
            )}
            <LectureActe dossierId={dossierId} evenementId={jugement.id} date={date} onDate={setDate} />
            <form onSubmit={(e) => { e.preventDefault(); if (date) enregistrerDate(date) }} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
              <label className="mp-field" style={{ flex: '0 1 220px' }}>{tr('تاريخ التوصل بالتبليغ (ي/ش/س)')}
                <ChampDate className="mp-input num" required value={date} max={jourIso(new Date())} min={jourIso(jugement.datePublicationGreffe)} onChange={setDate} />
              </label>
              <button type="submit" className="mp-action" disabled={!date || attente != null} aria-busy={attente === 'date'} style={{ ...BTN, minHeight: 48, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, padding: '0 20px' }}>
                <Attente actif={attente === 'date'} texte={tr('جارٍ الحفظ…')}>{tr('حساب الآجال')}</Attente>
              </button>
              {notifie && <button type="button" onClick={() => enregistrerDate(null)} disabled={attente != null} style={{ ...BTN, minHeight: 48, fontSize: 14 }}>{tr('لم يُبلَّغ بعد')}</button>}
              {notifie && <button type="button" onClick={() => { setDate(jourIso(jugement.dateNotification!)); setEditDate(false) }} style={{ ...BTN, minHeight: 48, fontSize: 14, background: 'transparent', border: 0 }}>{tr('إلغاء')}</button>}
            </form>
            <ApercuDelais dossierId={dossierId} evenementId={jugement.id} date={date} />
          </>
        )}
      </div>

      {/* 2. Nature : l'opposition n'existe que contre un jugement par défaut */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid #EEEAE1', paddingTop: 16 }}>
        <strong style={{ fontSize: 15 }}>{tr('طبيعة الحكم')}</strong>
        <ChoixExclusif label={tr('طبيعة الحكم')} valeur={jugement.natureJugement} attente={attente?.startsWith('nature:') ? attente.slice(7) : attente ? '' : null}
          options={[['CONTRADICTOIRE', tr('حضوري')], ['DEFAUT', tr('غيابي')]]}
          onPick={(nature) => envoyer(`nature:${nature}`, 'nature', { nature }, nature === 'DEFAUT' ? tr('سُجّل: حكم غيابي. تم ضبط الآجال.') : tr('سُجّل: حكم حضوري. تم ضبط الآجال.'))} />
        {!jugement.natureJugement && <span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('أجل التعرّض لا يُفتح إلا ضد الحكم الغيابي.')}</span>}
      </div>

      {/* 3. Sens pour le client : décide qui fait appel */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid #EEEAE1', paddingTop: 16 }}>
        <strong style={{ fontSize: 15 }}>{tr('الحكم بالنسبة لموكلكم')}</strong>
        <ChoixExclusif label={tr('الحكم بالنسبة لموكلكم')} valeur={jugement.resultat} attente={attente?.startsWith('res:') ? attente.slice(4) : attente ? '' : null}
          options={[['FAVORABLE', tr('لصالحه')], ['DEFAVORABLE', tr('ضده')], ['PARTIEL', tr('جزئياً')]]}
          onPick={(resultat) => envoyer(`res:${resultat}`, 'resultat', { resultat }, resultat === 'FAVORABLE'
            ? tr('سُجّل: حكم لصالح موكلكم. أجل الاستئناف عند الخصم، تحت المراقبة.')
            : tr('سُجّل. أجل الطعن عليكم.'))} />
        <span style={{ fontSize: 13, color: '#5E6B67', lineHeight: 1.6 }}>
          {!roleConnu ? tr('حدّدوا أولاً صفة موكلكم (مدعٍ أو مدعى عليه) أعلى الصفحة.')
            : jugement.resultat ? tr('اقترحه ملفاتي من منطوق الحكم إن وُجد، ويمكنكم تغييره.')
            : tr('غير محدد: نعتبر الطعن عليكم احتياطاً.')}
        </span>
      </div>
    </section>
  )
}
