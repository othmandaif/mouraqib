'use client'
// Facture : création (/facturation/nouvelle?client=&dossier=), édition du brouillon, émission, impression, encaissement, annulation par avoir.
import { ChampDate } from '@/components/ui/ChampDate'
import { confirmer } from '@/components/ui/confirmer'
import { Suspense, use, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Ban, BellRing, Download, FileDown, Languages, Mail, MessageCircle, MessagesSquare, Pause, Play, Plus, Printer, Send, Trash2, Wallet, Receipt, FileText, UserRound, ListChecks, CalendarClock, CheckCircle2, Hourglass, Calculator } from 'lucide-react'
import { TitrePage, TitreCarte, IconeRonde } from '@/components/ui/Visuels'
import { useApi } from '@/hooks/useApi'
import { apiFetch } from '@/lib/api'
import { erreurAr } from '@/lib/erreurs'
import { useToast } from '@/components/Toast'
import { Attente, ErreurChargement, SqueletteFiche, useEnvoi } from '@/components/ui/Chargement'
import { BTN, fmtDate } from '@/components/legal/DeadlineCard'
import { FormulaireReglement } from '@/components/legal/FormulaireReglement'
import { EnvoiFacture } from '@/components/facturation/EnvoiFacture'
import { CANAL, CARTE, INPUT, LABEL, MODE, NIVEAU_MESSAGE, TAUX_TVA, TYPE_FACTURE, autreLangue, champsATraduire, texteRefus, centimesVersSaisie, dh, etatFacture, totaux, versCentimes, type Client, type Facture, type Profil, type ResultatEnvoi, type TypeFacture } from '@/lib/facturation'
import { docxDepuisHtml, nomDocx } from '@/lib/docxDepuisHtml'
import { telecharger } from '@/lib/zip'
import { t as tr, langueCourante, type Langue } from '@/lib/langue'
import { montantEnLettresAr, montantEnLettresFr } from '@/lib/montantEnLettres'

interface LigneSaisie { designation: string; quantite: string; prix: string }
const CSS_LIGNE = `
.fa-ligne{display:grid;grid-template-columns:minmax(0,3fr) minmax(70px,.7fr) minmax(110px,1.2fr) auto;gap:8px;align-items:end}
@media (max-width:640px){.fa-ligne{grid-template-columns:minmax(0,1fr) minmax(0,1.6fr) auto}.fa-ligne>label:first-child{grid-column:1/-1}.fa-ligne+.fa-ligne{border-top:1px solid #EEEAE1;padding-top:12px}}
`

/** Valeurs proposées dans la langue de la FACTURE, pas celle de l'interface. */
const PROPOSE = {
  ar: { honoraires: 'أتعاب', exemple: 'أتعاب المرحلة الابتدائية…', paiement: 'تحويل بنكي / شيك' },
  fr: { honoraires: 'Honoraires', exemple: 'Honoraires de première instance…', paiement: 'Virement / chèque' },
} as const
const CHAMPS_CABINET = ['nom', 'barreau', 'adresse', 'ville', 'banque', 'piedPage'], CHAMPS_CLIENT = ['nom', 'adresse', 'ville', 'representant']
const aujourdHui = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

export default function FacturePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return <Suspense fallback={<SqueletteFiche />}>{id === 'nouvelle' ? <Editeur /> : <Fiche id={id} />}</Suspense>
}

function Fiche({ id }: { id: string }) {
  const { data: f, loading, error, refetch } = useApi<Facture>(`/facturation/factures/${id}`)
  if (loading && !f) return <SqueletteFiche />
  if (!f) return error ? <ErreurChargement quoi={tr('الفاتورة')} onReessayer={refetch} /> : null
  return f.statut === 'BROUILLON' ? <Editeur key={f.updatedAt} facture={f} /> : <Emise f={f} onChange={refetch} />
}

/** Création ou modification d'un brouillon. */
function Editeur({ facture }: { facture?: Facture }) {
  const router = useRouter()
  const params = useSearchParams()
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  const [clientId, setClientId] = useState(facture?.clientId ?? params.get('client') ?? '')
  const [dossierId, setDossierId] = useState(facture?.dossierId ?? params.get('dossier') ?? '')
  const [type, setType] = useState<TypeFacture>(facture?.type ?? 'NOTE_HONORAIRES')
  const [taux, setTaux] = useState<string>(facture ? String(facture.tauxTva) : '')
  const [lignes, setLignes] = useState<LigneSaisie[]>(facture?.lignes.map((l) => ({ designation: l.designation, quantite: String(l.quantite).replace('.', ','), prix: centimesVersSaisie(l.prixUnitaireCentimes) })) ?? [{ designation: PROPOSE[langueCourante()].honoraires, quantite: '1', prix: '' }])
  const [echeance, setEcheance] = useState(facture?.dateEcheance?.slice(0, 10) ?? '')
  const [modePaiement, setModePaiement] = useState(facture?.modePaiement ?? '')
  // Langue du document : choix de l'avocat, sinon celle du client, sinon celle du compte
  const [langueChoisie, setLangueChoisie] = useState<Langue | null>(facture?.langue ?? null)
  const brouillon = useRef(facture?.id ?? null) // déjà enregistrée : un nouvel essai d'émission ne crée pas un second brouillon
  const [notes, setNotes] = useState(facture?.notes ?? '')
  const [dateEmission, setDateEmission] = useState(aujourdHui())
  const [remise, setRemise] = useState(facture?.remiseCentimes ? centimesVersSaisie(facture.remiseCentimes) : '')
  const [provision, setProvision] = useState(facture?.provisionCentimes ? centimesVersSaisie(facture.provisionCentimes) : '')
  // Numéro que prendra la facture à l'émission (aperçu, réservé seulement à l'émission)
  const { data: prochain } = useApi<{ numero: string }>('/facturation/prochain-numero')
  const { data: clients } = useApi<{ id: string; nom: string; type: string }[]>('/clients')
  // ICE et IF du cabinet manquants : prévenu avant d'émettre, avec le lien vers « معلومات المكتب »
  const { data: profilCabinet, refetch: relireProfil } = useApi<Profil>('/facturation/profil')
  const profilIncomplet = !!profilCabinet && (!profilCabinet.ice || !profilCabinet.identifiantFiscal)
  const { data: fiche, refetch: relireFiche } = useApi<Client & { dossiers: { id: string; numeroDossier: string; honorairesConvenusCentimes: number | null }[] }>(clientId ? `/clients/${clientId}` : null)

  const langue: Langue = langueChoisie ?? fiche?.langue ?? langueCourante()
  // « أتعاب » ⇄ « Honoraires » : le libellé proposé suit la langue tant qu'il n'a pas été modifié
  useEffect(() => { setLignes((ls) => ls.map((l) => (l.designation === PROPOSE[langue === 'fr' ? 'ar' : 'fr'].honoraires ? { ...l, designation: PROPOSE[langue].honoraires } : l))) }, [langue])
  const textes = [...lignes.map((l) => l.designation), modePaiement, notes]
  const restes = [...textes.filter((x) => autreLangue(x, langue)), ...champsATraduire(fiche, CHAMPS_CLIENT, langue), ...champsATraduire(profilCabinet, CHAMPS_CABINET, langue)].length
  const traduire = () => lancer('traduire', async () => {
    try {
      const r = await apiFetch<{ textes: string[]; restants: number }>('/facturation/traduire', { method: 'POST', body: JSON.stringify({ langue, textes, clientId: clientId || null }) })
      setLignes((ls) => ls.map((l, i) => ({ ...l, designation: r.textes[i] })))
      setModePaiement(r.textes[lignes.length]); setNotes(r.textes[lignes.length + 1])
      await Promise.all([relireFiche(), relireProfil()])
      toast(r.restants ? tr('بقيت نصوص للترجمة: اكتبوها يدوياً.') : tr('الفاتورة كلها بلغة واحدة. راجعوا الأسماء قبل الإصدار.'), r.restants ? 'info' : 'success')
    } catch (e) { toast(erreurAr((e as Error).message), 'error') }
  })

  // Un dossier choisi sans client (lien depuis la fiche dossier) : pas de pré-remplissage ici, le client est demandé
  useEffect(() => { if (fiche && dossierId && !fiche.dossiers.some((d) => d.id === dossierId)) setDossierId('') }, [fiche, dossierId])
  useEffect(() => { if (!facture && fiche?.type === 'SOCIETE') setType('FACTURE') }, [fiche, facture])
  // Taux réglé une fois dans « معلومات المكتب » : pré-rempli sur toute nouvelle facture (M-21)
  useEffect(() => { if (!facture && taux === '' && profilCabinet?.tauxTvaDefaut != null) setTaux(String(profilCabinet.tauxTvaDefaut)) }, [profilCabinet, facture, taux])
  // Provision déjà reçue sur ce dossier : proposée (non imposée)
  const { data: provisionsDossier } = useApi<{ montantCentimes: number }[]>(dossierId && !facture ? `/facturation/reglements?dossierId=${dossierId}&provisions=1` : null, [dossierId])
  const provisionProposee = (provisionsDossier ?? []).reduce((s, r) => s + r.montantCentimes, 0)

  const lues = lignes.map((l) => ({ designation: l.designation.trim(), quantite: Number(l.quantite.replace(',', '.')), prixUnitaireCentimes: versCentimes(l.prix) ?? NaN }))
  const valides = lues.every((l) => l.designation && l.quantite > 0 && Number.isFinite(l.prixUnitaireCentimes))
  const remiseC = versCentimes(remise) ?? 0
  const provisionC = versCentimes(provision) ?? 0
  const t = totaux(valides ? lues : [], Number(taux) || 0, remiseC)
  const pret = !!clientId && taux !== '' && valides && remiseC >= 0 && provisionC >= 0
  // Société sans ICE (15 chiffres) : l'émission est bloquée d'avance, avec le lien pour le compléter
  const iceManquant = fiche?.type === 'SOCIETE' && !/^\d{15}$/.test(fiche.ice ?? '')

  const corps = () => ({ type, langue, clientId, dossierId: dossierId || null, lignes: lues, tauxTva: Number(taux), remiseCentimes: remiseC, provisionCentimes: provisionC, dateEcheance: echeance ? new Date(`${echeance}T12:00:00`).toISOString() : null, modePaiement: modePaiement || null, notes: notes || null })
  const sauver = async (): Promise<string> => {
    if (brouillon.current) { await apiFetch(`/facturation/factures/${brouillon.current}`, { method: 'PATCH', body: JSON.stringify(corps()) }); return brouillon.current }
    const r = await apiFetch<{ id: string }>('/facturation/factures', { method: 'POST', body: JSON.stringify(corps()) })
    return (brouillon.current = r.id)
  }
  const enregistrer = () => lancer('sauver', async () => {
    try { const fid = await sauver(); toast(tr('حُفظت المسودة.'), 'success', { label: tr('فتح'), onClick: () => router.push(`/facturation/${fid}`) }); router.push(`/facturation?nouvelle=${fid}`) } catch { toast(tr('تعذّر الحفظ. تحقّقوا من الحقول.'), 'error') }
  })
  // Enregistrée ou émise : retour à la liste, la facture y est mise en évidence
  const emettre = async (envoyer: boolean) => {
    if (!(await confirmer({ message: (restes > 0 ? `${langue === 'fr' ? tr('ما زالت نصوص بالعربية في هذه الفاتورة الفرنسية.') : tr('ما زالت نصوص بالفرنسية في هذه الفاتورة العربية.')} ` : '') + tr('بعد الإصدار يُعطى للفاتورة رقم نهائي ولا يمكن تعديلها أو حذفها (الإلغاء يتم بفاتورة مضادة). متابعة؟'), action: tr('إصدار الفاتورة') }))) return
    lancer(envoyer ? 'envoyer' : 'emettre', async () => {
      try {
        const fid = await sauver()
        const r = await apiFetch<Facture & { envoi: ResultatEnvoi | null }>(`/facturation/factures/${fid}/emettre`, { method: 'POST', body: JSON.stringify({ dateEmission: new Date(`${dateEmission}T12:00:00`).toISOString() }) })
        const partie = r.envoi?.statut === 'ENVOYEE'
        if (partie) toast(r.envoi!.canal === 'EMAIL' ? tr('صدرت الفاتورة {n} وأُرسلت بالبريد إلى الموكل.', { n: r.numero ?? '' }) : tr('صدرت الفاتورة {n} وأُرسلت عبر واتساب إلى الموكل.', { n: r.numero ?? '' }), 'success')
        else {
          toast(tr('صدرت الفاتورة {n}.', { n: r.numero ?? '' }), 'success')
          if (r.envoi && !envoyer) toast(texteRefus(r.envoi.erreur), 'info')
        }
        router.push(`/facturation?nouvelle=${fid}${envoyer && !partie ? '&envoyer=1' : ''}`)
      } catch (e: any) {
        // L'erreur mène directement à l'endroit où compléter l'ICE
        const code = e?.message as string
        toast(texteRefus(code, tr('تعذّر الإصدار.')), 'error',
          code === 'PROFIL_INCOMPLET' ? { label: tr('فتح معلومات المكتب'), onClick: () => router.push('/facturation?onglet=profil') }
            : code === 'ICE_CLIENT' && clientId ? { label: tr('فتح بطاقة الموكل'), onClick: () => router.push(`/clients/${clientId}?modifier=1`) } : undefined)
      }
    })
  }
  const supprimer = async () => facture && (await confirmer({ message: tr('حذف مسودة الفاتورة؟'), action: tr('حذف'), danger: true })) && lancer('suppr', async () => {
    try { await apiFetch(`/facturation/factures/${facture.id}`, { method: 'DELETE' }); router.push('/facturation') } catch { toast(tr('تعذّر الحذف.'), 'error') }
  })
  const bloque = !pret || iceManquant || profilIncomplet || occupe
  const majLigne = (i: number, k: keyof LigneSaisie, v: string) => setLignes((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: v } : l)))
  const dossierChoisi = fiche?.dossiers.find((d) => d.id === dossierId)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <nav aria-label={tr('مسار التنقل')} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, color: '#5E6B67' }}>
        <Link href="/facturation" style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>{tr('الفواتير')}</Link><span aria-hidden>{langueCourante() === 'fr' ? '›' : '‹'}</span><span style={{ color: '#15201E' }}>{facture ? tr('مسودة') : tr('فاتورة جديدة')}</span>
      </nav>
      <TitrePage Icon={Receipt}>{facture ? tr('مسودة {v0}', { v0: TYPE_FACTURE[type] }) : tr('فاتورة جديدة')}</TitrePage>

      <section style={CARTE}>
        <TitreCarte Icon={UserRound} ton="bleu">{tr('الموكل والملف')}</TitreCarte>
        <div role="radiogroup" aria-label={tr('نوع الوثيقة')} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(['NOTE_HONORAIRES', 'FACTURE'] as const).map((v) => <button key={v} type="button" role="radio" aria-checked={type === v} className={type === v ? 'mp-choix' : ''} onClick={() => setType(v)} style={{ ...BTN, flex: '1 1 160px', justifyContent: 'center', gap: 8 }}>{v === 'FACTURE' ? <Receipt size={17} color="#0E5A4E" aria-hidden /> : <FileText size={17} color="#22476A" aria-hidden />}{TYPE_FACTURE[v]}</button>)}
        </div>
        <div role="group" aria-label={tr('لغة الفاتورة')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: '#3B4A47', display: 'inline-flex', alignItems: 'center', gap: 8, marginInlineEnd: 4 }}><Languages size={17} color="#0E5A4E" aria-hidden />{tr('لغة الفاتورة')}</span>
          {(['ar', 'fr'] as const).map((l) => <button key={l} type="button" lang={l} className="mp-choix" aria-pressed={langue === l} onClick={() => setLangueChoisie(l)} style={BTN}><span aria-hidden className="mp-radio" />{l === 'ar' ? 'العربية' : 'Français'}</button>)}
          <span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('الوثيقة والرسائل إلى الموكل كلها بهذه اللغة.')}</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <label style={LABEL}>{tr('الموكل *')}
            <select value={clientId} onChange={(e) => { setClientId(e.target.value); setDossierId('') }} style={INPUT}>
              <option value="">{tr('— اختاروا —')}</option>
              {(clients ?? []).map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </select>
            {!clients?.length && <Link href="/clients" style={{ fontWeight: 400 }}>{tr('أضيفوا موكلاً أولاً')}</Link>}
          </label>
          <label style={LABEL}>{tr('الملف')}
            <select value={dossierId} onChange={(e) => setDossierId(e.target.value)} disabled={!fiche} style={INPUT}>
              <option value="">{tr('— دون ملف —')}</option>
              {(fiche?.dossiers ?? []).map((d) => <option key={d.id} value={d.id}>{d.numeroDossier}</option>)}
            </select>
            {dossierChoisi?.honorairesConvenusCentimes != null && <span style={{ fontWeight: 600, color: '#0B4A40', background: '#E3F0EC', borderRadius: 8, padding: '4px 10px', alignSelf: 'flex-start' }}>{tr('المتفق عليه:')}{' '}<span className="nb">{dh(dossierChoisi.honorairesConvenusCentimes)}</span></span>}
          </label>
          <label style={LABEL}>{tr('الرسم على القيمة المضافة *')}
            <select value={taux} onChange={(e) => setTaux(e.target.value)} style={INPUT} required>
              <option value="">{tr('— اختاروا السعر —')}</option>
              {TAUX_TVA.map((x) => <option key={x} value={x}>{x} %</option>)}
            </select>
          </label>
        </div>
        {profilIncomplet && <span role="note" style={{ fontSize: 13, color: '#7A4E06', background: '#FDF1DC', borderRadius: 10, padding: '8px 12px' }}>{tr('لإصدار فاتورة: أدخلوا ICE والتعريف الضريبي (IF) لمكتبكم مرة واحدة في')}{' '}<Link href="/facturation?onglet=profil" style={{ fontWeight: 600 }}>{tr('الفوترة › معلومات المكتب')}</Link>.</span>}
        {fiche?.type === 'SOCIETE' && !fiche.ice && <span style={{ fontSize: 13, color: '#7A4E06' }}>{tr('الموكل شركة دون ICE: أضيفوه في')}{' '}<Link href={`/clients/${fiche.id}`}>{tr('بطاقته')}</Link>{' '}{tr('قبل الإصدار.')}</span>}
      </section>

      <section style={CARTE}>
        <TitreCarte Icon={ListChecks}>{tr('البيانات')}</TitreCarte>
        <style>{CSS_LIGNE}</style>
        {lignes.map((l, i) => (
          <div key={i} className="fa-ligne">
            <label style={LABEL}>{i === 0 ? tr('البيان') : <span className="sr-only-ar">{tr('البيان')}</span>}<input value={l.designation} onChange={(e) => majLigne(i, 'designation', e.target.value)} style={INPUT} placeholder={PROPOSE[langue].exemple} dir="auto" /></label>
            <label style={LABEL}>{i === 0 ? tr('الكمية') : <span className="sr-only-ar">{tr('الكمية')}</span>}<input value={l.quantite} onChange={(e) => majLigne(i, 'quantite', e.target.value)} inputMode="decimal" className="num" style={{ ...INPUT, textAlign: 'start' }} /></label>
            <label style={LABEL}>{i === 0 ? tr('الثمن دون رسوم') : <span className="sr-only-ar">{tr('الثمن')}</span>}<input value={l.prix} onChange={(e) => majLigne(i, 'prix', e.target.value)} inputMode="decimal" className="num" style={{ ...INPUT, textAlign: 'start' }} /></label>
            <button type="button" aria-label={tr('حذف السطر')} disabled={lignes.length === 1} onClick={() => setLignes((ls) => ls.filter((_, j) => j !== i))} style={{ ...BTN, padding: 0, width: 44, justifyContent: 'center', borderRadius: '50%', color: '#9B2C20', borderColor: '#F0C9C2' }}><Trash2 size={16} aria-hidden /></button>
          </div>
        ))}
        <button type="button" onClick={() => setLignes((ls) => [...ls, { designation: '', quantite: '1', prix: '' }])} style={{ ...BTN, alignSelf: 'flex-start', gap: 4, color: '#0E5A4E', borderColor: '#9FC9BE', background: '#F3F9F7' }}><Plus size={16} aria-hidden />{tr('سطر')}</button>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <label style={LABEL}>{tr('خصم على المجموع (درهم)')}<input value={remise} onChange={(e) => setRemise(e.target.value)} inputMode="decimal" className="num" placeholder="0" style={{ ...INPUT, textAlign: 'start' }} /></label>
          <label style={LABEL}>{tr('تسبيق سبق أداؤه (درهم)')}<input value={provision} onChange={(e) => setProvision(e.target.value)} inputMode="decimal" className="num" placeholder="0" style={{ ...INPUT, textAlign: 'start' }} />
            {provisionProposee > 0 && !provision && <button type="button" onClick={() => setProvision(centimesVersSaisie(provisionProposee))} style={{ ...BTN, minHeight: 36, fontSize: 13, alignSelf: 'flex-start' }}>{tr('خصم التسبيقات المسجّلة:')}{' '}<span className="nb">{dh(provisionProposee)}</span></button>}
          </label>
        </div>
        <dl style={{ margin: 0, alignSelf: 'flex-end', minWidth: 280, display: 'grid', gridTemplateColumns: '1fr auto', gap: '6px 18px', fontSize: 15, background: '#F3F9F7', border: '1px solid #CDE5DD', borderRadius: 14, padding: '14px 18px' }}>
          <dt style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: '#0B4A40', marginBottom: 4 }}><Calculator size={17} aria-hidden />{tr('المجموع')}</dt>
          {remiseC > 0 && <><dt>{tr('المجموع قبل الخصم')}</dt><dd className="nb" style={{ margin: 0 }}>{dh(t.brut)}</dd><dt>{tr('الخصم على المجموع')}</dt><dd className="nb" style={{ margin: 0 }}>− {dh(t.brut - t.ht)}</dd></>}
          <dt>{tr('المجموع دون رسوم')}</dt><dd className="nb" style={{ margin: 0 }}>{dh(t.ht)}</dd>
          <dt>{tr('الرسم (')}{taux || '—'} %)</dt><dd className="nb" style={{ margin: 0 }}>{dh(t.tva)}</dd>
          <dt style={{ fontWeight: 700, color: '#0B4A40', borderTop: '1px solid #CDE5DD', paddingTop: 6 }}>{tr('المجموع مع الرسوم')}</dt><dd className="nb" style={{ margin: 0, fontWeight: 700, fontSize: 18, color: '#0B4A40', borderTop: '1px solid #CDE5DD', paddingTop: 6 }}>{dh(t.ttc)}</dd>
          {provisionC > 0 && <><dt>{tr('تسبيق مؤدى')}</dt><dd className="nb" style={{ margin: 0 }}>− {dh(provisionC)}</dd><dt style={{ fontWeight: 700, color: '#7A4E06' }}>{tr('الباقي للأداء')}</dt><dd className="nb" style={{ margin: 0, fontWeight: 700, color: '#7A4E06' }}>{dh(Math.max(0, t.ttc - provisionC))}</dd></>}
        </dl>
        {t.ttc > 0 && <p style={{ margin: 0, fontSize: 14, color: '#3B4A47', lineHeight: 1.7 }}>{tr('بالحروف:')}{' '}<strong lang={langue} dir={langue === 'fr' ? 'ltr' : 'rtl'} style={{ fontWeight: 600, unicodeBidi: 'isolate' }}>{langue === 'fr' ? montantEnLettresFr(t.ttc) : montantEnLettresAr(t.ttc)}</strong></p>}
      </section>

      <section style={CARTE}>
        <TitreCarte Icon={CalendarClock} ton="ambre">{tr('الأداء والإصدار')}</TitreCarte>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <label style={LABEL}>{tr('أجل الأداء')}<ChampDate value={echeance} onChange={setEcheance} style={INPUT} /></label>
          <label style={LABEL}>{tr('طريقة الأداء المذكورة')}<input value={modePaiement} onChange={(e) => setModePaiement(e.target.value)} placeholder={PROPOSE[langue].paiement} dir="auto" style={INPUT} /></label>
          <label style={LABEL}>{tr('تاريخ الإصدار')}<ChampDate value={dateEmission} max={aujourdHui()} onChange={setDateEmission} style={INPUT} /></label>
        </div>
        <label style={LABEL}>{tr('ملاحظة على الفاتورة')}<textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} style={{ ...INPUT, padding: 10, minHeight: 60 }} /></label>
      </section>

      {restes > 0 && !!clientId && (
        <div role="status" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, background: '#EFEAF6', border: '1px solid #C9BBE3', borderRadius: 14, padding: '12px 16px' }}>
          <Languages size={20} color="#5B3F8C" aria-hidden />
          <span style={{ flex: '1 1 260px', fontSize: 14, lineHeight: 1.7, color: '#3B2A5C' }}><strong>{langue === 'fr' ? tr('ما زالت نصوص بالعربية في هذه الفاتورة الفرنسية.') : tr('ما زالت نصوص بالفرنسية في هذه الفاتورة العربية.')}</strong> {tr('البيانات أو اسم الموكل أو معلومات المكتب.')}</span>
          <button type="button" onClick={traduire} disabled={occupe} aria-busy={cle === 'traduire'} style={{ ...BTN, background: '#5B3F8C', color: '#FFFFFF', border: 0 }}><Attente actif={cle === 'traduire'} texte={tr('جارٍ الترجمة…')}>{tr('ترجمة الكل')}</Attente></button>
        </div>
      )}
      {profilIncomplet && (
        <Link href="/facturation?onglet=profil" role="alert" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, background: '#FDF1DC', border: '1px solid #E8C27A', borderRadius: 12, padding: '12px 14px', fontSize: 14, color: '#5C3A04', textDecoration: 'none' }}>
          <strong>{tr('أكملوا معلوماتكم الضريبية قبل الإصدار')}</strong><span style={{ flex: 1 }}>{tr('ICE والتعريف الضريبي (IF) للمكتب إلزاميان على كل فاتورة. يمكنكم الحفظ كمسودة الآن.')}</span><span style={{ fontWeight: 700 }}>{tr('إكمالها')}</span>
        </Link>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button type="button" className="mp-action" onClick={() => emettre(true)} disabled={bloque} aria-busy={cle === 'envoyer'} style={{ ...BTN, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0, gap: 8, minHeight: 48, padding: '0 22px' }}><Attente actif={cle === 'envoyer'} texte={tr('جارٍ الإصدار…')}><Send size={18} aria-hidden />{tr('إصدار وإرسال')}</Attente></button>
        <button type="button" onClick={() => emettre(false)} disabled={bloque} aria-busy={cle === 'emettre'} style={{ ...BTN, minHeight: 48 }}><Attente actif={cle === 'emettre'} texte={tr('جارٍ الإصدار…')} sombre>{tr('إصدار دون إرسال')}</Attente></button>
        <button type="button" onClick={enregistrer} disabled={!pret || occupe} style={{ ...BTN, minHeight: 48 }}><Attente actif={cle === 'sauver'} texte={tr('جارٍ الحفظ…')} sombre>{tr('حفظ كمسودة')}</Attente></button>
        {facture && <button type="button" onClick={supprimer} disabled={occupe} style={{ ...BTN, minHeight: 48, color: '#9B2C20', borderColor: '#F0C9C2', gap: 6 }}><Trash2 size={16} aria-hidden />{tr('حذف')}</button>}
      </div>
      {!pret && <span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('للحفظ: اختاروا الموكل وسعر الرسم، واملؤوا كل سطر.')}</span>}
      {pret && prochain?.numero && <span style={{ fontSize: 13, color: '#5E6B67' }}>{tr('عند الإصدار تأخذ الرقم')}{' '}<span className="num">{prochain.numero}</span>{' '}{tr('(إن لم تُصدر فاتورة أخرى قبلها). المسودة تبقى بلا رقم.')}</span>}
    </div>
  )
}

/** Facture émise ou annulée : aperçu imprimable, Word, encaissements, annulation. */
function Emise({ f, onChange }: { f: Facture; onChange: () => void }) {
  const router = useRouter()
  const { toast } = useToast()
  const { cle, occupe, lancer } = useEnvoi()
  const [reglement, setReglement] = useState(false)
  const cadre = useRef<HTMLIFrameElement>(null)
  const titre = `${TYPE_FACTURE[f.type]} ${f.numero}`
  const { data: doc, error: erreurDoc, refetch: relireDoc } = useApi<{ html: string; simple: string; langue: Langue }>(`/facturation/factures/${f.id}/document`)
  const [envoi, setEnvoi] = useState(false)
  const [annulation, setAnnulation] = useState<string | null>(null) // motif en cours de saisie
  const due = f.statut === 'EMISE' && f.type !== 'AVOIR' && f.resteDuCentimes > 0
  const rappel = f.enRetard || f.relances.some((r) => r.statut === 'ENVOYEE')
  const pause = () => lancer('pause', async () => {
    try { await apiFetch(`/facturation/factures/${f.id}/relances`, { method: 'PATCH', body: JSON.stringify({ pause: !f.relancesPausees }) }); onChange() } catch (e) { toast(erreurAr((e as Error).message), 'error') }
  })
  const etat = etatFacture(f)
  const annuler = (e: React.FormEvent) => {
    e.preventDefault()
    const motif = annulation ?? ''
    lancer('annuler', async () => {
      try { const a = await apiFetch<{ id: string }>(`/facturation/factures/${f.id}/annuler`, { method: 'POST', body: JSON.stringify({ motif }) }); toast(tr('أُلغيت الفاتورة بفاتورة مضادة.'), 'success'); router.push(`/facturation/${a.id}`) }
      catch { toast(tr('تعذّر الإلغاء.'), 'error') }
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <nav aria-label={tr('مسار التنقل')} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, color: '#5E6B67' }}>
        <Link href="/facturation" style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>{tr('الفواتير')}</Link><span aria-hidden>{langueCourante() === 'fr' ? '›' : '‹'}</span><span className="num" style={{ color: '#15201E' }}>{f.numero}</span>
      </nav>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 14, alignItems: 'flex-start' }}>
        <div>
          <TitrePage Icon={f.type === 'NOTE_HONORAIRES' ? FileText : Receipt} ton={f.type === 'AVOIR' ? 'rouge' : f.type === 'NOTE_HONORAIRES' ? 'bleu' : 'menthe'}><span>{TYPE_FACTURE[f.type]} <span className="num" style={{ whiteSpace: 'nowrap' }}>{f.numero}</span></span></TitrePage>
          <p style={{ margin: '6px 0 0', fontSize: 15, color: '#3B4A47', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <Link href={`/clients/${f.client.id}`} style={{ fontWeight: 600 }}>{f.client.nom}</Link> · <span className="num">{fmtDate(f.dateEmission!)}</span>
            <span style={{ fontSize: 12, fontWeight: 600, borderRadius: 999, padding: '2px 10px', background: etat.bg, color: etat.fg }}>{etat.label}</span>
          </p>
          {f.avoir && <p style={{ margin: '6px 0 0', fontSize: 14 }}>{tr('أُلغيت بالفاتورة المضادة')}{' '}<Link href={`/facturation/${f.avoir.id}`} className="num">{f.avoir.numero}</Link></p>}
          {f.factureOrigine && <p style={{ margin: '6px 0 0', fontSize: 14 }}>{tr('تلغي الفاتورة')}{' '}<Link href={`/facturation/${f.factureOrigine.id}`} className="num">{f.factureOrigine.numero}</Link></p>}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {due && <button type="button" className="mp-action" onClick={() => setEnvoi(true)} style={{ ...BTN, gap: 8, background: 'var(--mp-action)', color: 'var(--mp-action-texte)', border: 0 }}>{rappel ? <BellRing size={16} aria-hidden /> : <Send size={16} aria-hidden />}{rappel ? tr('تذكير الموكل') : tr('إرسال إلى الموكل')}</button>}
          {due && <button type="button" onClick={() => setReglement(true)} style={{ ...BTN, gap: 6 }}><Wallet size={16} aria-hidden />{tr('تسجيل أداء')}</button>}
          <a href={`/api/facturation/factures/${f.id}/pdf`} download style={{ ...BTN, gap: 6 }}><FileDown size={16} aria-hidden />PDF</a>
          <button type="button" disabled={!doc} onClick={async () => telecharger(await docxDepuisHtml(titre, doc!.simple, doc!.langue === 'ar'), nomDocx(titre))} style={{ ...BTN, gap: 6 }}><Download size={16} aria-hidden />Word</button>
          <button type="button" disabled={!doc} onClick={() => cadre.current?.contentWindow?.print()} style={{ ...BTN, gap: 6 }}><Printer size={16} aria-hidden />{tr('طباعة')}</button>
          {f.statut === 'EMISE' && f.type !== 'AVOIR' && annulation === null && <>
            <button type="button" onClick={() => setAnnulation('')} disabled={occupe} style={{ ...BTN, gap: 6, color: '#9B2C20', borderColor: '#F0C9C2' }}><Ban size={16} aria-hidden />{tr('إلغاء بفاتورة مضادة')}</button>
          </>}
        </div>
      </div>

      {annulation !== null && (
        <form onSubmit={annuler} style={{ ...CARTE, borderColor: '#F0C9C2', background: '#FBF1EF' }}>
          <label style={LABEL}>{tr('سبب الإلغاء (يظهر على الفاتورة المضادة):')}<input autoFocus dir="auto" maxLength={500} value={annulation} onChange={(e) => setAnnulation(e.target.value)} style={INPUT} /></label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="submit" disabled={occupe} style={{ ...BTN, background: '#C0392B', color: '#FFFFFF', border: 0 }}><Attente actif={cle === 'annuler'}>{tr('إلغاء الفاتورة نهائياً')}</Attente></button>
            <button type="button" onClick={() => setAnnulation(null)} style={BTN}>{tr('رجوع')}</button>
          </div>
        </form>
      )}

      {f.type !== 'AVOIR' && (
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
          {([[tr('المبلغ'), f.totalTtcCentimes, Receipt, 'menthe', '#15201E'], [tr('مؤدى'), f.regleCentimes, CheckCircle2, 'menthe', '#0B4A40'], [tr('الباقي'), f.resteDuCentimes, Hourglass, f.resteDuCentimes > 0 ? 'ambre' : 'menthe', f.resteDuCentimes > 0 ? '#7A4E06' : '#0B4A40']] as const).map(([l, v, Icon, ton, c]) => (
            <div key={l} style={{ ...CARTE, padding: 16, gap: 8 }}><span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#3B4A47' }}><IconeRonde Icon={Icon} ton={ton} taille={34} />{l}</span><strong className="nb" style={{ fontSize: 21, alignSelf: 'flex-start', color: c }}>{dh(v)}</strong></div>
          ))}
        </section>
      )}

      {f.reglements.length > 0 && (
        <section style={CARTE}>
          <TitreCarte Icon={Wallet}>{tr('الأداءات')}</TitreCarte>
          {f.reglements.map((r) => <div key={r.id} style={{ display: 'flex', gap: 10, fontSize: 14 }}><span className="nb" style={{ flex: 1 }}>{fmtDate(r.date)}</span><span>{MODE[r.mode]}{r.reference ? <> · <span className="nb">{r.reference}</span></> : ''}</span><strong className="nb" style={{ color: '#0B4A40' }}>+ {dh(r.montantCentimes)}</strong></div>)}
        </section>
      )}

      {f.type !== 'AVOIR' && f.statut === 'EMISE' && (f.relances.length > 0 || due) && (
        <section style={CARTE}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
            <TitreCarte Icon={MessagesSquare} ton="bleu">{tr('الرسائل إلى الموكل')}</TitreCarte>
            {due && <button type="button" onClick={pause} disabled={occupe} style={{ ...BTN, gap: 6 }}>{f.relancesPausees ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}{f.relancesPausees ? tr('استئناف التذكيرات') : tr('إيقاف التذكيرات')}</button>}
          </div>
          {!f.relances.length ? <span style={{ fontSize: 14, color: '#5E6B67' }}>{tr('لم تُرسل هذه الفاتورة بعد.')}</span> : f.relances.map((r) => (
            <div key={r.id} style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', fontSize: 14, alignItems: 'center' }}>
              {r.canal === 'EMAIL' ? <Mail size={16} color="#22476A" aria-hidden /> : <MessageCircle size={16} color="#0E5A4E" aria-hidden />}
              <span className="num">{fmtDate(r.createdAt)}</span><strong style={{ fontWeight: 600 }}>{NIVEAU_MESSAGE[r.niveau]}</strong><span style={{ color: '#5E6B67' }}>{CANAL[r.canal]}{r.automatique && ` · ${tr('تلقائي')}`}</span>
              {r.statut === 'ECHEC' && <span style={{ color: '#9B2C20', fontWeight: 600 }}>{texteRefus(r.erreur)}</span>}
            </div>
          ))}
        </section>
      )}

      <section style={{ ...CARTE, padding: 0, overflow: 'hidden' }}>
        {doc ? <iframe ref={cadre} title={titre} srcDoc={doc.html} onLoad={(e) => { const c = e.currentTarget, h = c.contentDocument?.documentElement.scrollHeight; if (h) c.style.height = `${h}px` }} style={{ border: 0, width: '100%', height: '80vh', background: '#FFFFFF' }} /> : erreurDoc ? <ErreurChargement quoi={tr('الفاتورة')} onReessayer={relireDoc} /> : <div className="mp-skeleton" style={{ minHeight: 480 }} />}
      </section>

      {envoi && <EnvoiFacture facture={f} relance={rappel} onFerme={() => setEnvoi(false)} onFait={() => { setEnvoi(false); onChange() }} />}
      {reglement && <FormulaireReglement clientId={f.clientId} factureId={f.id} montantPropose={f.resteDuCentimes} factures={[{ id: f.id, numero: f.numero, resteCentimes: f.resteDuCentimes }]} onFerme={() => setReglement(false)} onFait={() => { setReglement(false); onChange() }} />}
    </div>
  )
}

