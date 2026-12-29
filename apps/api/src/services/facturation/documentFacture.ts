// Document de la facture (aperçu, PDF, page du client, Word), entièrement dans la langue de la facture.
import { readFileSync } from 'fs'
import path from 'path'
import { totalLigne, type LigneFacture } from './calculs'
import { montantEnLettresAr, montantEnLettresFr } from './montantEnLettres'
import { enLangue, type Langue } from './langue'
import { jourMaroc } from '../../utils/dateMaroc'

export interface FactureDocument {
  type: string; statut: string; numero: string | null; langue: string
  dateEmission: Date | null; dateEcheance: Date | null; lignes: unknown; tauxTva: number
  remiseCentimes: number; provisionCentimes: number; totalHtCentimes: number; tvaCentimes: number; totalTtcCentimes: number
  modePaiement: string | null; notes: string | null
  dossier?: { numeroDossier: string } | null; factureOrigine?: { numero: string | null } | null
}
type Fiche = Record<string, unknown>

const TXT = {
  ar: {
    type: { FACTURE: 'فاتورة', NOTE_HONORAIRES: 'مذكرة أتعاب', AVOIR: 'فاتورة مضادة' }, numero: 'رقم', brouillon: 'مسودة غير مرقّمة', annulee: 'ملغاة', annule: 'تلغي الفاتورة رقم',
    date: 'تاريخ الإصدار', echeance: 'أجل الأداء', dossier: 'مرجع الملف', client: 'الموكل', designation: 'البيان', quantite: 'الكمية', prix: 'الثمن دون رسوم', total: 'المجموع دون رسوم',
    remise: 'الخصم على المجموع', ht: 'المجموع دون احتساب الرسوم', tva: 'الرسم على القيمة المضافة', ttc: 'المجموع مع احتساب الرسوم', provision: 'تسبيق سبق أداؤه', reste: 'الباقي للأداء',
    arrete: { FACTURE: 'حُصرت هذه الفاتورة في مبلغ', NOTE_HONORAIRES: 'حُصرت هذه المذكرة في مبلغ', AVOIR: 'حُصرت هذه الفاتورة المضادة في مبلغ' },
    paiement: 'الأداء', mode: 'طريقة الأداء', rib: 'الحساب البنكي (RIB)', notes: 'ملاحظة', signature: 'التوقيع والطابع', represente: 'يمثلها', tel: 'الهاتف', cin: 'ب.و.ت', ville: '، ',
    ice: 'ICE', if: 'التعريف الضريبي', tp: 'الضريبة المهنية', rc: 'السجل التجاري', deviseTitre: 'المبالغ بالدرهم',
  },
  fr: {
    type: { FACTURE: 'Facture', NOTE_HONORAIRES: "Note d'honoraires", AVOIR: 'Avoir' }, numero: 'n°', brouillon: 'Brouillon non numéroté', annulee: 'Annulée', annule: 'Annule la facture n°',
    date: "Date d'émission", echeance: 'Échéance', dossier: 'Réf. dossier', client: 'Client', designation: 'Désignation', quantite: 'Qté', prix: 'Prix unitaire HT', total: 'Total HT',
    remise: 'Remise', ht: 'Total hors taxes', tva: 'TVA', ttc: 'Total TTC', provision: 'Provision déjà versée', reste: 'Reste à payer',
    arrete: { FACTURE: 'Arrêtée la présente facture à la somme de', NOTE_HONORAIRES: 'Arrêtée la présente note à la somme de', AVOIR: 'Arrêté le présent avoir à la somme de' },
    paiement: 'Paiement', mode: 'Mode de paiement', rib: 'Compte bancaire (RIB)', notes: 'Note', signature: 'Signature et cachet', represente: 'Représentée par', tel: 'Tél.', cin: 'CIN', ville: ', ',
    ice: 'ICE', if: 'IF', tp: 'TP', rc: 'RC', deviseTitre: 'Montants en dirhams (DH)',
  },
} as const

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const ltr = (v: unknown) => `<bdi dir="ltr">${esc(v)}</bdi>`
export const jourFacture = (d: Date) => jourMaroc(d).split('-').reverse().join('/')
/** « 12 500,00 » (mêmes chiffres dans les deux langues), avec la devise dans la langue du document. */
export function montant(centimes: number, langue?: Langue): string {
  const [e, c] = (Math.abs(centimes) / 100).toFixed(2).split('.')
  const n = `${centimes < 0 ? '−' : ''}${e.replace(/\B(?=(\d{3})+$)/g, '\u00a0')},${c}`
  return langue ? `${n} ${langue === 'fr' ? 'DH' : 'درهم'}` : n
}
const montantHtml = (c: number, langue?: Langue) => (langue ? `${ltr(montant(c))} ${langue === 'fr' ? 'DH' : 'درهم'}` : ltr(montant(c)))

export const nomType = (type: string, langue: Langue) => TXT[langue].type[type as 'FACTURE'] ?? TXT[langue].type.FACTURE
export const titreFacture = (f: Pick<FactureDocument, 'type' | 'numero'>, langue: Langue) => `${nomType(f.type, langue)}${f.numero ? ` ${TXT[langue].numero} ${f.numero}` : ''}`

const ligneFiche = (t: (typeof TXT)[Langue], f: Fiche, cles: ('ice' | 'identifiantFiscal' | 'taxeProfessionnelle' | 'rc' | 'cin')[]) => {
  const L = { ice: t.ice, identifiantFiscal: t.if, taxeProfessionnelle: t.tp, rc: t.rc, cin: t.cin }
  return cles.filter((k) => f[k]).map((k) => `${L[k]} : ${ltr(f[k])}`).join(' &nbsp;·&nbsp; ')
}
const adresse = (t: (typeof TXT)[Langue], f: Fiche) => [f.adresse, f.ville].filter(Boolean).map(esc).join(t.ville)

/** Corps du document. `simple` : seulement titres, paragraphes et tableaux (conversion Word). */
export function corpsFacture(f: FactureDocument, emetteur: Fiche, client: Fiche, simple = false): string {
  const langue = enLangue(f.langue), t = TXT[langue]
  const arrete = t.arrete[f.type as keyof typeof t.arrete]
  const lignes = f.lignes as LigneFacture[]
  const brouillon = f.statut === 'BROUILLON' || !f.numero
  const reste = Math.max(0, f.totalTtcCentimes - Math.max(0, f.provisionCentimes))
  const totaux: [string, string, string?][] = [
    ...(f.remiseCentimes ? [[t.remise, `− ${montantHtml(Math.abs(f.remiseCentimes))}`] as [string, string]] : []),
    [t.ht, montantHtml(f.totalHtCentimes)], [`${t.tva} (${ltr(`${String(f.tauxTva).replace('.', ',')}\u00a0%`)})`, montantHtml(f.tvaCentimes)], [t.ttc, montantHtml(f.totalTtcCentimes, langue), 'fort'],
    ...(f.provisionCentimes ? [[t.provision, `− ${montantHtml(f.provisionCentimes)}`], [t.reste, montantHtml(reste, langue), 'fort']] as [string, string, string?][] : []),
  ]
  const lettres = langue === 'fr' ? montantEnLettresFr(f.totalTtcCentimes) : montantEnLettresAr(f.totalTtcCentimes)
  const tableau = `<table class="lignes"><thead><tr><th>${t.designation}</th><th class="c">${t.quantite}</th><th class="n">${t.prix}</th><th class="n">${t.total}</th></tr></thead><tbody>${lignes.map((l) =>
    `<tr><td>${esc(l.designation)}</td><td class="c">${ltr(String(l.quantite).replace('.', ','))}</td><td class="n">${montantHtml(l.prixUnitaireCentimes)}</td><td class="n">${montantHtml(totalLigne(l))}</td></tr>`).join('')}</tbody></table>`
  const paiement = [f.modePaiement ? `${t.mode} : ${esc(f.modePaiement)}` : '', emetteur.rib ? `${t.rib} : ${ltr(emetteur.rib)}${emetteur.banque ? ` — ${esc(emetteur.banque)}` : ''}` : ''].filter(Boolean)
  const fiscEmetteur = ligneFiche(t, emetteur, ['ice', 'identifiantFiscal', 'taxeProfessionnelle'])
  const fiscClient = client.type === 'SOCIETE' || client.ice ? ligneFiche(t, client, ['ice', 'identifiantFiscal', 'rc']) : ligneFiche(t, client, ['cin'])
  const contact = [emetteur.telephone ? `${t.tel} : ${ltr(emetteur.telephone)}` : '', emetteur.email ? ltr(emetteur.email) : ''].filter(Boolean).join(' &nbsp;·&nbsp; ')
  const infos: [string, string][] = [
    [t.date, f.dateEmission ? ltr(jourFacture(f.dateEmission)) : '—'], ...(f.dateEcheance ? [[t.echeance, ltr(jourFacture(f.dateEcheance))] as [string, string]] : []),
    ...(f.dossier ? [[t.dossier, ltr(f.dossier.numeroDossier)] as [string, string]] : []),
  ]
  const titre = `${esc(nomType(f.type, langue))} ${brouillon ? '' : `${t.numero} ${ltr(f.numero)}`}`.trim()

  if (simple) {
    const p = (x: string) => (x ? `<p>${x}</p>` : '')
    return `<p><b>${esc(emetteur.nom)}</b></p>${p(esc(emetteur.barreau))}${p(adresse(t, emetteur))}${p(contact)}${p(fiscEmetteur)}
<h1>${titre}${brouillon ? ` (${t.brouillon})` : ''}</h1>${f.factureOrigine?.numero ? p(`${t.annule} ${ltr(f.factureOrigine.numero)}`) : ''}
<table>${infos.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}<tr><th>${t.client}</th><td><p><b>${esc(client.nom)}</b></p>${p(adresse(t, client))}${p(fiscClient)}</td></tr></table>
${tableau}<table>${totaux.map(([a, b, c]) => `<tr><td>${c ? `<b>${a}</b>` : a}</td><td>${c ? `<b>${b}</b>` : b}</td></tr>`).join('')}</table>
<p>${arrete} : <b>${lettres}</b>.</p>${paiement.map(p).join('')}${f.notes ? p(esc(f.notes)) : ''}<p>${t.signature}</p><p>&nbsp;</p>${p(esc(emetteur.piedPage))}`
  }
  const etiquette = brouillon ? t.brouillon : f.statut === 'ANNULEE' ? t.annulee : ''
  return `<main class="page">
<header><div><p class="cab">${esc(emetteur.nom)}</p>${emetteur.barreau ? `<p class="sous">${esc(emetteur.barreau)}</p>` : ''}</div>
<div class="coord">${[adresse(t, emetteur), contact].filter(Boolean).map((x) => `<p>${x}</p>`).join('')}</div></header>
<section class="titre"><div><h1>${esc(nomType(f.type, langue))}</h1>${brouillon ? '' : `<p class="numero">${t.numero} ${ltr(f.numero)}</p>`}${f.factureOrigine?.numero ? `<p class="sous">${t.annule} ${ltr(f.factureOrigine.numero)}</p>` : ''}${etiquette ? `<span class="etiq">${etiquette}</span>` : ''}</div>
<dl>${infos.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
<section class="client"><p class="lib">${t.client}</p><p class="nom">${esc(client.nom)}</p>${client.representant && client.type === 'SOCIETE' ? `<p>${t.represente} ${esc(client.representant)}</p>` : ''}${adresse(t, client) ? `<p>${adresse(t, client)}</p>` : ''}${fiscClient ? `<p>${fiscClient}</p>` : ''}</section>
${tableau}
<section class="bas"><div class="gauche"><p class="lettres">${arrete} : <b>${lettres}</b>.</p>${paiement.length ? `<div class="paie"><p class="lib">${t.paiement}</p>${paiement.map((x) => `<p>${x}</p>`).join('')}</div>` : ''}${f.notes ? `<p class="note">${esc(f.notes).replace(/\n/g, '<br>')}</p>` : ''}</div>
<table class="totaux"><tbody>${totaux.map(([a, b, c]) => `<tr class="${c ?? ''}"><td>${a}</td><td class="n">${b}</td></tr>`).join('')}</tbody></table></section>
<section class="signature"><p>${t.signature}</p></section>
<footer>${emetteur.piedPage ? `<p>${esc(emetteur.piedPage).replace(/\n/g, '<br>')}</p>` : ''}${fiscEmetteur ? `<p>${fiscEmetteur}</p>` : ''}</footer></main>`
}

const CSS = `
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;background:#fff;color:#15201E;font:400 13.5px/1.6 'Plex Latin','Plex Arabe','IBM Plex Sans','IBM Plex Sans Arabic',Tahoma,Arial,sans-serif;font-variant-numeric:tabular-nums}
p{margin:0}bdi{white-space:nowrap}.page{max-width:794px;min-height:1080px;margin:0 auto;padding:44px 48px 28px;display:flex;flex-direction:column}
header{display:flex;justify-content:space-between;gap:24px;padding-bottom:18px;border-bottom:3px solid #0E5A4E}
.cab{font-size:19px;font-weight:600;color:#083B34;line-height:1.35}.sous{color:#4D5B57}.coord{text-align:end;color:#3B4A47;font-size:12.5px;max-width:320px}
.titre{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;margin:26px 0 22px}
h1{margin:0;font-size:28px;font-weight:600;line-height:1.25;color:#15201E}.numero{font-size:17px;font-weight:600;color:#0E5A4E}
.etiq{display:inline-block;margin-top:8px;border:1px solid #CFCAC0;border-radius:999px;padding:2px 12px;font-size:12px;font-weight:600;color:#4D5B57}
dl{margin:0;display:grid;gap:4px;min-width:230px}dl div{display:flex;justify-content:space-between;gap:20px}dt{color:#5E6B67}dd{margin:0;font-weight:600}
.client{background:#F3F9F7;border-radius:12px;padding:14px 18px;margin-bottom:22px}.lib{font-size:12px;font-weight:600;color:#0E5A4E}.nom{font-size:16px;font-weight:600}
table{border-collapse:collapse;width:100%}.lignes th{background:#083B34;color:#fff;font-weight:600;font-size:12.5px;padding:9px 12px;text-align:start}.lignes td{padding:11px 12px;border-bottom:1px solid #E4E0D6;vertical-align:top}
.lignes tr{break-inside:avoid}.lignes th:first-child{border-start-start-radius:8px}.lignes th:last-child{border-start-end-radius:8px}
.n,.lignes .n{text-align:end;white-space:nowrap}.c,.lignes .c{text-align:center;white-space:nowrap}
.bas{display:flex;gap:28px;margin-top:18px;align-items:flex-start;break-inside:avoid}.gauche{flex:1;min-width:0;display:grid;gap:14px}.totaux{width:320px;flex:none}
.totaux td{padding:6px 12px}.totaux .fort td{font-weight:600;font-size:15px;color:#083B34;background:#E3F0EC}.totaux .fort td:first-child{border-start-start-radius:8px;border-end-start-radius:8px}.totaux .fort td:last-child{border-start-end-radius:8px;border-end-end-radius:8px}
.lettres{color:#3B4A47}.paie{border-inline-start:3px solid #CDE5DD;padding-inline-start:12px}.note{color:#4D5B57;font-size:12.5px}
.signature{margin-top:30px;align-self:flex-end;width:260px;min-height:110px;text-align:center;color:#4D5B57;break-inside:avoid}
footer{margin-top:auto;padding-top:14px;border-top:1px solid #E4E0D6;text-align:center;font-size:11.5px;color:#5E6B67}
@media (max-width:640px){.page{padding:22px 18px;min-height:0}header,.titre,.bas{flex-direction:column;gap:12px}.coord{text-align:start;max-width:none}.totaux{width:100%}dl{min-width:0;width:100%}.lignes th,.lignes td{padding:8px 6px;font-size:12px}h1{font-size:24px}}
@page{size:A4;margin:12mm 0}@media print{.page{padding:6mm 15mm 0;max-width:none;min-height:266mm}}`

let polices: string | null = null
/** Polices incorporées : même rendu en aperçu, en PDF et chez le client, sans police arabe sur le serveur. */
export function cssPolices(): string {
  if (polices !== null) return polices
  try {
    const b64 = (n: string) => `url(data:font/woff2;base64,${readFileSync(path.join(__dirname, '../../../assets/polices', n)).toString('base64')}) format('woff2')`
    polices = `@font-face{font-family:'Plex Latin';font-weight:400 600;src:${b64('plex-sans-latin-400-600.woff2')};unicode-range:U+0000-05FF,U+2000-200B,U+2010-2065,U+20AC,U+2116,U+2212}
@font-face{font-family:'Plex Arabe';font-weight:400;src:${b64('plex-arabic-400.woff2')}}@font-face{font-family:'Plex Arabe';font-weight:600;src:${b64('plex-arabic-600.woff2')}}`
  } catch { polices = '' }
  return polices
}

export function htmlFacture(f: FactureDocument, emetteur: Fiche, client: Fiche): string {
  const langue = enLangue(f.langue)
  return `<!doctype html><html lang="${langue}" dir="${langue === 'fr' ? 'ltr' : 'rtl'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titreFacture(f, langue))}</title><style>${cssPolices()}${CSS}</style></head><body>${corpsFacture(f, emetteur, client)}</body></html>`
}
