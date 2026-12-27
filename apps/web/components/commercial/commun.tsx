'use client'
// Éléments de l'espace commercial : états d'un avocat, titres, actions d'appel.
import { MessageCircle, Phone, type LucideIcon } from 'lucide-react'
import { CSS } from '@/components/admin/commun'
import { lienWhatsapp } from '@/lib/abonnement'
import { TitrePage } from '@/components/ui/Visuels'
import { langueCourante, t as tr } from '@/lib/langue'

export type Etat = 'A_APPELER' | 'CONTACTE' | 'SANS_REPONSE' | 'A_RAPPELER' | 'INTERESSE' | 'RENDEZ_VOUS' | 'CLIENT' | 'REFUSE' | 'NUMERO_FAUX'
export const ETATS: Record<Etat, { t: string; bg: string; fg: string }> = {
  A_APPELER: { t: 'للاتصال', bg: '#F1EFEA', fg: '#4D5B57' },
  CONTACTE: { t: 'تم الاتصال', bg: '#EAF0F5', fg: '#22476A' },
  SANS_REPONSE: { t: 'لم يجب', bg: '#F1EFEA', fg: '#4D5B57' },
  A_RAPPELER: { t: 'إعادة الاتصال', bg: '#FDF1DC', fg: '#7A4E06' },
  INTERESSE: { t: 'مهتم', bg: '#E3F0EC', fg: '#0B4A40' },
  RENDEZ_VOUS: { t: 'موعد محدد', bg: '#EAF0F5', fg: '#22476A' },
  CLIENT: { t: 'زبون', bg: '#0E5A4E', fg: '#FFFFFF' },
  REFUSE: { t: 'غير مهتم', bg: '#F1EFEA', fg: '#4D5B57' },
  NUMERO_FAUX: { t: 'رقم خاطئ', bg: '#FBEAE7', fg: '#9B2C20' },
}
export const CODES_ETAT = Object.keys(ETATS) as Etat[]

/** Centimes → « 1 047 » ou « 44,70 ». */
export function montant(centimes: number): string {
  const [e, d] = (Math.abs(centimes) / 100).toFixed(2).split('.')
  return `${centimes < 0 ? '-' : ''}${e.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F')}${d === '00' ? '' : `,${d}`}`
}
export const Dh = ({ c }: { c: number }) => <span className="nb"><span className="num">{montant(c)}</span> {tr('درهم')}</span>

export const libelleMois = (m: string) => new Intl.DateTimeFormat(langueCourante() === 'fr' ? 'fr-MA' : 'ar-MA-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-15T00:00:00Z`))

export function PageCommercial({ Icon, titre, sous, children }: { Icon: LucideIcon; titre: string; sous: string; children: React.ReactNode }) {
  return (
    <div className="ad-racine" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <TitrePage Icon={Icon}>{tr(titre)}</TitrePage>
        <p style={{ margin: 0, fontSize: 16, color: '#3B4A47', lineHeight: 1.7 }}>{tr(sous)}</p>
      </div>
      {children}
    </div>
  )
}

export const BadgeProspect = ({ etat }: { etat: Etat }) => (
  <span style={{ fontSize: 13, fontWeight: 600, borderRadius: 999, padding: '4px 12px', background: ETATS[etat].bg, color: ETATS[etat].fg, whiteSpace: 'nowrap' }}>{tr(ETATS[etat].t)}</span>
)

/** Appeler, et écrire sur WhatsApp si c'est un mobile. */
export function Joindre({ telephone, message, nom }: { telephone: string; message: string; nom: string }) {
  const carre = { minHeight: 44 }
  return <>
    <a className="ad-btn" style={carre} href={`tel:${telephone}`} aria-label={tr('اتصال بـ {nom}', { nom })}><Phone size={16} aria-hidden /><span className="num">0{telephone.replace(/^(\+212|0)/, '')}</span></a>
    {/^(\+212|0)[67]/.test(telephone) && <a className="ad-btn" style={carre} target="_blank" rel="noopener noreferrer" href={lienWhatsapp(telephone, message)} aria-label={tr('واتساب {nom}', { nom })}><MessageCircle size={16} aria-hidden />{tr('واتساب')}</a>}
  </>
}
