'use client'
// Envoi d'une facture ou relance : un bouton, puis WhatsApp ou e-mail. Le message est prêt, l'avocat peut le modifier.
import { useEffect, useRef, useState } from 'react'
import { Mail, MessageCircle, Paperclip, X } from 'lucide-react'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { useToast } from '@/components/Toast'
import { Attente, ErreurChargement, SqueletteListe, useEnvoi } from '@/components/ui/Chargement'
import { BTN } from '@/components/legal/DeadlineCard'
import { lienWhatsApp } from '@/components/dashboard/Journee'
import { INPUT, LABEL, NIVEAU_MESSAGE, texteRefus, type Canal, type ResultatEnvoi } from '@/lib/facturation'
import { t as tr, type Langue } from '@/lib/langue'

interface Message {
  niveau: number; sujet: string; texte: string; langue: Langue; canalPropose: Canal; whatsappMode: 'PERSONNEL' | 'SERVICE'
  canaux: { email: boolean; service: boolean }; telephone: string | null; email: string | null
}
export interface FactureAEnvoyer { id: string; numero: string | null; client: { nom: string } }

const telValide = (v: string) => /^(\+|00)?\d{10,15}$/.test(v.replace(/[\s.()-]/g, ''))
const emailValide = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())

/** `relance` : rappel (niveau proposé par la procédure) ; sinon premier envoi de la facture. */
export function EnvoiFacture({ facture, relance, onFerme, onFait }: { facture: FactureAEnvoyer; relance: boolean; onFerme: () => void; onFait: () => void }) {
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  const [niveau, setNiveau] = useState<number | null>(relance ? null : 0)
  const { data: m, error, refetch } = useApi<Message>(`/facturation/factures/${facture.id}/message${niveau === null ? '' : `?niveau=${niveau}`}`)
  const [texte, setTexte] = useState('')
  const [saisie, setSaisie] = useState<{ canal: Canal; valeur: string } | null>(null) // contact manquant demandé ici même
  const boite = useRef<HTMLDivElement>(null)
  const propose = m?.texte
  useEffect(() => { if (propose) setTexte(propose) }, [propose])
  useEffect(() => {
    boite.current?.focus()
    const echap = (e: KeyboardEvent) => { if (e.key === 'Escape') onFerme() }
    window.addEventListener('keydown', echap)
    return () => window.removeEventListener('keydown', echap)
  }, [onFerme])

  const modifie = !!m && texte.trim() !== m.texte.trim()
  const poster = (canal: Canal, contact?: string) => apiFetch<ResultatEnvoi>(`/facturation/factures/${facture.id}/envoyer`, {
    method: 'POST', body: JSON.stringify({ niveau: m!.niveau, canal, ...(modifie ? { texte } : {}), ...(contact ? (canal === 'EMAIL' ? { email: contact } : { telephone: contact }) : {}) }),
  })
  const envoyer = (canal: Canal, contact?: string) => lancer(canal, async () => {
    try {
      const r = await poster(canal, contact)
      if (r.statut === 'ECHEC') { toast(texteRefus(r.erreur), 'error'); onFait(); return }
      toast(canal === 'EMAIL' ? tr('أُرسلت بالبريد إلى {nom}.', { nom: facture.client.nom }) : tr('أُرسلت عبر واتساب إلى {nom}.', { nom: facture.client.nom }), 'success')
      onFait()
    } catch (e) { toast(texteRefus((e as Error).message), 'error') }
  })
  // WhatsApp de l'avocat : un vrai lien (jamais bloqué par le navigateur), la trace est notée au même moment
  const noterOuverture = (contact?: string) => { poster('WHATSAPP', contact).then(() => { toast(tr('سُجّلت الرسالة في الفاتورة. أكملوا الإرسال في واتساب.'), 'success'); onFait() }).catch((e) => toast(texteRefus((e as Error).message), 'error')) }

  const personnel = m?.whatsappMode !== 'SERVICE' || !m?.canaux.service
  const prefere = (c: Canal) => m?.canalPropose === c
  const style = (c: Canal): React.CSSProperties => ({ ...BTN, flex: '1 1 200px', minHeight: 56, justifyContent: 'center', gap: 10, fontSize: 16, ...(prefere(c) ? { background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 } : {}) })
  const classe = (c: Canal) => (prefere(c) ? 'mp-action' : undefined)
  const contactOk = saisie ? (saisie.canal === 'EMAIL' ? emailValide(saisie.valeur) : telValide(saisie.valeur)) : false
  const titre = relance ? tr('تذكير الموكل بالأداء') : tr('إرسال الفاتورة إلى الموكل')

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="env-titre" onClick={onFerme} style={{ position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(21,32,30,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div ref={boite} tabIndex={-1} onClick={(e) => e.stopPropagation()} style={{ outline: 0, background: '#FFFFFF', borderRadius: 20, width: 'min(560px, 100%)', maxHeight: '92vh', overflowY: 'auto', padding: 22, display: 'flex', flexDirection: 'column', gap: 16, boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h2 id="env-titre" style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>{titre}</h2>
            <span style={{ fontSize: 14, color: '#5E6B67' }}><bdi>{facture.client.nom}</bdi>{facture.numero && <> · <span className="num">{facture.numero}</span></>}</span>
          </div>
          <button type="button" onClick={onFerme} aria-label={tr('إغلاق')} style={{ ...BTN, padding: 0, width: 44, flex: 'none', justifyContent: 'center', borderRadius: '50%' }}><X size={18} aria-hidden /></button>
        </div>

        {error && !m ? (error === 'FACTURE_SOLDEE' ? <p style={{ margin: 0 }}>{texteRefus(error)}</p> : <ErreurChargement quoi={tr('الرسالة')} onReessayer={refetch} />) : !m ? <SqueletteListe n={3} /> : (
          <>
            {relance && (
              <div role="group" aria-label={tr('نبرة الرسالة')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {[1, 2, 3].map((n) => <button key={n} type="button" className="mp-choix" aria-pressed={m.niveau === n} onClick={() => setNiveau(n)} style={BTN}>{NIVEAU_MESSAGE[n]}</button>)}
              </div>
            )}
            <label style={LABEL}>{tr('الرسالة (يمكنكم تعديلها)')}
              <textarea dir={m.langue === 'ar' ? 'rtl' : 'ltr'} lang={m.langue} rows={9} maxLength={1500} value={texte} onChange={(e) => setTexte(e.target.value)} style={{ ...INPUT, padding: 12, lineHeight: 1.7, fontWeight: 400, resize: 'vertical' }} />
            </label>

            {saisie ? (
              <form onSubmit={(e) => { e.preventDefault(); if (contactOk && !(saisie.canal === 'WHATSAPP' && personnel)) envoyer(saisie.canal, saisie.valeur.trim()) }} style={{ display: 'flex', flexDirection: 'column', gap: 10, background: '#F5F3EE', borderRadius: 14, padding: 14 }}>
                <label style={LABEL}>{saisie.canal === 'EMAIL' ? tr('بريد الموكل (يُحفظ في بطاقته)') : tr('هاتف الموكل (يُحفظ في بطاقته)')}
                  <input autoFocus dir="ltr" type={saisie.canal === 'EMAIL' ? 'email' : 'tel'} value={saisie.valeur} onChange={(e) => setSaisie({ ...saisie, valeur: e.target.value })} placeholder={saisie.canal === 'EMAIL' ? 'nom@exemple.com' : '06 12 34 56 78'} style={INPUT} />
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {saisie.canal === 'WHATSAPP' && personnel
                    ? <a className="mp-action" aria-disabled={!contactOk} href={contactOk ? lienWhatsApp(texte, saisie.valeur) : undefined} target="_blank" rel="noopener noreferrer" onClick={() => { if (contactOk) noterOuverture(saisie.valeur.trim()) }} style={{ ...BTN, gap: 8, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, opacity: contactOk ? 1 : .5 }}><MessageCircle size={17} aria-hidden />{tr('فتح واتساب')}</a>
                    : <button type="submit" className="mp-action" disabled={!contactOk || occupe} style={{ ...BTN, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}><Attente actif={!!cle} texte={tr('جارٍ الإرسال…')}>{tr('إرسال')}</Attente></button>}
                  <button type="button" onClick={() => setSaisie(null)} style={BTN}>{tr('رجوع')}</button>
                </div>
              </form>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {!m.telephone ? <button type="button" className={classe('WHATSAPP')} disabled={occupe} onClick={() => setSaisie({ canal: 'WHATSAPP', valeur: '' })} style={style('WHATSAPP')}><MessageCircle size={20} aria-hidden />{tr('واتساب')}</button>
                  : personnel ? <a className={classe('WHATSAPP')} href={lienWhatsApp(texte, m.telephone)} target="_blank" rel="noopener noreferrer" onClick={() => noterOuverture()} style={style('WHATSAPP')}><MessageCircle size={20} aria-hidden />{tr('واتساب')}</a>
                    : <button type="button" className={classe('WHATSAPP')} disabled={occupe} aria-busy={cle === 'WHATSAPP'} onClick={() => envoyer('WHATSAPP')} style={style('WHATSAPP')}><Attente actif={cle === 'WHATSAPP'} texte={tr('جارٍ الإرسال…')}><MessageCircle size={20} aria-hidden />{tr('واتساب')}</Attente></button>}
                <button type="button" className={classe('EMAIL')} disabled={occupe || !m.canaux.email} aria-busy={cle === 'EMAIL'} onClick={() => (m.email ? envoyer('EMAIL') : setSaisie({ canal: 'EMAIL', valeur: '' }))} style={{ ...style('EMAIL'), ...(m.canaux.email ? {} : { opacity: .55, cursor: 'not-allowed' }) }}><Attente actif={cle === 'EMAIL'} texte={tr('جارٍ الإرسال…')}><Mail size={20} aria-hidden />{tr('البريد')}</Attente></button>
              </div>
            )}
            <p style={{ margin: 0, fontSize: 13, color: '#5E6B67', lineHeight: 1.7, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <Paperclip size={15} style={{ flex: 'none', marginTop: 4 }} aria-hidden />
              <span>{personnel ? tr('واتساب: تُفتح المحادثة من رقمكم والرسالة جاهزة، مع رابط الفاتورة.') : tr('واتساب: تُرسل الرسالة مباشرة من رقم ملفاتي، مع رابط الفاتورة.')} {m.canaux.email ? tr('البريد: يصل مع الفاتورة PDF، والرد يصل إليكم.') : tr('إرسال البريد غير مفعّل بعد في ملفاتي. استعملوا واتساب أو تواصلوا معنا.')}</span>
            </p>
          </>
        )}
      </div>
    </div>
  )
}
