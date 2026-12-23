'use client'
// Assistant de recherche gratuit (page « محاكم تتبع الملفات ») : à partir du numéro année/code/numéro et de la ville,
// il indique le type de dossier, la liste que mahakim affichera et les libellés EXACTS à choisir. Tout se calcule dans le
// navigateur à partir des listes du portail (aucune requête vers mahakim, aucune donnée envoyée).
import { useMemo, useState } from 'react'
import { ExternalLink, Search } from 'lucide-react'
import type { Liste } from '@/lib/juridictions'

export type VillesAssistant = { ar: string; fr: string; listes: Partial<Record<Liste, { cour: string; libelle?: string }[]>> }[]

const LIBELLE: Record<Liste, { ar: string; fr: string }> = {
  ordinaire: { ar: 'مدني', fr: 'civil' }, famille: { ar: 'أسرة', fr: 'famille' }, penal: { ar: 'زجري', fr: 'pénal' },
  commerce: { ar: 'تجاري', fr: 'commercial' }, administratif: { ar: 'إداري', fr: 'administratif' },
}

/** Même règle que le portail (et que l'API : services/juridictions/referentiel.ts) : le code décide de la liste. */
function listeDuCode(code: string): Liste {
  if (code.startsWith('8')) return 'commerce'
  if (code.startsWith('7')) return 'administratif'
  if (code.startsWith('2') || code.startsWith('3')) return 'penal'
  if (code.startsWith('16')) return 'famille'
  return 'ordinaire'
}

const chiffres = (s: string, n: number) => s.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/\D/g, '').slice(0, n)

export function AssistantMahakim({ lang, villes, lienSuivi }: { lang: 'ar' | 'fr'; villes: VillesAssistant; lienSuivi: string }) {
  const ar = lang === 'ar'
  const [annee, setAnnee] = useState('')
  const [code, setCode] = useState('')
  const [numero, setNumero] = useState('')
  const [ville, setVille] = useState('')

  // Collage d'un numéro complet (« 2026/1201/15 ») dans n'importe quel champ : réparti dans les trois cases
  const coller = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const m = e.clipboardData.getData('text').replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).match(/(\d{4})\D+(\d{3,4})\D+(\d+)/)
    if (m) { e.preventDefault(); setAnnee(m[1]); setCode(m[2]); setNumero(m[3]) }
  }

  const complet = annee.length === 4 && code.length === 4
  const liste = complet ? listeDuCode(code) : null
  const v = villes.find((x) => x.fr === ville)
  const choix = useMemo(() => {
    if (!liste || !v) return []
    const l = v.listes[liste] ?? []
    // Tribunaux d'abord (libellé de la juridiction), puis les cours d'appel seules (dossier en appel)
    return [...l.filter((x) => x.libelle), ...l.filter((x) => !x.libelle)]
  }, [liste, v])

  const champ = { inputMode: 'numeric' as const, dir: 'ltr' as const, className: 'am-champ num', onPaste: coller }
  return (
    <div className="am">
      <div className="am-grille">
        <label>{ar ? 'السنة' : 'Année'}<input {...champ} placeholder="2026" value={annee} onChange={(e) => setAnnee(chiffres(e.target.value, 4))} aria-describedby="am-aide" /></label>
        <label>{ar ? 'الرمز' : 'Code'}<input {...champ} placeholder="1201" value={code} onChange={(e) => setCode(chiffres(e.target.value, 4))} /></label>
        <label>{ar ? 'الرقم' : 'Numéro'}<input {...champ} placeholder="15" value={numero} onChange={(e) => setNumero(chiffres(e.target.value, 8))} /></label>
        <label className="am-ville">{ar ? 'مدينة المحكمة' : 'Ville du tribunal'}
          <select value={ville} onChange={(e) => setVille(e.target.value)} className="am-champ">
            <option value="">{ar ? 'اختاروا المدينة' : 'Choisissez la ville'}</option>
            {villes.map((x) => <option key={x.fr} value={x.fr}>{ar ? x.ar : x.fr}</option>)}
          </select>
        </label>
      </div>
      <p id="am-aide" className="am-aide">{ar
        ? 'انقلوا الرقم من الاستدعاء أو وصل الإيداع، مثال: 2026/1201/15. يمكنكم لصق الرقم كاملاً في أي خانة.'
        : 'Recopiez le numéro de la convocation ou du récépissé, par exemple 2026/1201/15. Vous pouvez coller le numéro complet dans n’importe quelle case.'}</p>

      <div className="am-resultat" aria-live="polite">
        {!complet && <p className="am-vide"><Search size={18} aria-hidden />{ar ? 'أدخلوا السنة والرمز لمعرفة نوع الملف.' : 'Saisissez l’année et le code pour connaître le type de dossier.'}</p>}
        {liste && (
          <p className="am-type">{ar ? 'نوع الملف حسب الرمز' : 'Type de dossier d’après le code'} <span className="num" dir="ltr">{code}</span> : <strong>{LIBELLE[liste][lang]}</strong>
            {liste === 'commerce' && (ar ? ' (المحاكم التجارية)' : ' (tribunaux de commerce)')}{liste === 'administratif' && (ar ? ' (المحاكم الإدارية)' : ' (tribunaux administratifs)')}</p>
        )}
        {liste && v && choix.length === 0 && (
          <p className="am-vide">{ar
            ? `لا توجد في ${v.ar} محكمة ضمن لائحة الملفات من نوع «${LIBELLE[liste].ar}». يُعرض هذا النوع في محاكم مدن أخرى: اختاروا مدينة المحكمة المختصة.`
            : `Aucune juridiction de ${v.fr} ne figure dans la liste « ${LIBELLE[liste].fr} ». Ce type de dossier relève de juridictions d’autres villes : choisissez la ville de la juridiction compétente.`}</p>
        )}
        {choix.length > 0 && (
          <>
            <p style={{ margin: 0 }}>{ar ? 'في بوابة محاكم، اختاروا بالتسمية الدقيقة:' : 'Sur le portail mahakim, choisissez avec le libellé exact :'}</p>
            <ol className="am-choix">
              {choix.map((x) => (
                <li key={`${x.cour}-${x.libelle ?? ''}`}>
                  <span>{ar ? 'محكمة الاستئناف' : 'Cour d’appel'} : <strong lang="ar" dir="rtl">{x.cour}</strong></span>
                  {x.libelle
                    ? <span>{ar ? 'ثم المحكمة' : 'puis la juridiction'} : <strong lang="ar" dir="rtl">{x.libelle}</strong></span>
                    : <span className="am-petit">{ar ? '(إذا كان الملف في مرحلة الاستئناف، بالرقم الاستئنافي)' : '(si le dossier est en appel, avec le numéro d’appel)'}</span>}
                </li>
              ))}
            </ol>
          </>
        )}
        <div className="am-actions">
          <a href="https://www.mahakim.ma/" target="_blank" rel="noopener noreferrer" className="lp-btn action mp-action">
            {ar ? 'فتح بوابة محاكم الرسمية' : 'Ouvrir le portail officiel mahakim'}<ExternalLink size={17} aria-hidden />
          </a>
          <a href={lienSuivi} className="lp-lien">{ar ? 'محامٍ؟ تتبعوا ملفاتكم تلقائياً مع تنبيه واتساب' : 'Avocat ? Suivez vos dossiers automatiquement, avec alerte WhatsApp'}</a>
        </div>
      </div>
    </div>
  )
}

export const CSS_ASSISTANT = `
.am{background:#FFFFFF;border:1px solid #E4E0D6;border-radius:18px;padding:22px;display:flex;flex-direction:column;gap:14px;max-width:880px;box-shadow:0 20px 50px -36px rgba(8,59,52,.45)}
.am-grille{display:grid;grid-template-columns:repeat(3,minmax(0,110px)) minmax(0,1fr);gap:12px;align-items:end}
.am-grille label{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600;color:#083B34}
.am-champ{min-height:48px;border:1px solid #CFCAC0;border-radius:10px;padding:0 12px;font-size:17px;background:#FBFAF7;color:#15201E;font-family:inherit;width:100%}
.am-champ:focus{outline:3px solid #F69320;outline-offset:1px;border-color:#C2620C}
input.am-champ{text-align:center}
.am-aide{margin:0;font-size:14px;color:#5E6B67;line-height:1.7}
.am-resultat{display:flex;flex-direction:column;gap:10px;border-top:1px solid #EEEAE1;padding-top:14px;font-size:16px;line-height:1.8;color:#15201E}
.am-vide{margin:0;display:flex;gap:8px;align-items:flex-start;color:#5E6B67}
.am-type{margin:0}
.am-type strong{color:#0E5A4E}
.am-choix{margin:0;padding-inline-start:22px;display:flex;flex-direction:column;gap:10px}
.am-choix li{display:flex;flex-direction:column;gap:2px;background:#E3F0EC;border-radius:10px;padding:10px 14px}
.am-petit{font-size:14px;color:#5E6B67}
.am-actions{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-top:6px}
@media (max-width:760px){.am{padding:16px}.am-grille{grid-template-columns:repeat(3,minmax(0,1fr))}.am-ville{grid-column:1/-1}}
`
