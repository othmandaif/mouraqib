import type { Commission } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../../utils/prisma'
import { htmlVersPdf } from '../facturation/pdf'
import { jourFacture, montant } from '../facturation/documentFacture'
import { montantEnLettresFr } from '../facturation/montantEnLettres'
import { OFFRES } from '../abonnements/offres'
import { TAUX_PREMIERE_ANNEE, TAUX_RENOUVELLEMENT, moisMaroc } from './commissions'

const texte = (max: number) => z.string().trim().max(max).default('')
/** Coordonnées imprimées sur les factures du commercial (toutes facultatives). */
export const CoordonneesSchema = z.object({ adresse: texte(200), ice: texte(20), identifiantFiscal: texte(20), rib: texte(34) })

export type FactureCommission = {
  ref: string; numero: string; mois: string; statut: 'PAYEE' | 'NON_PAYEE'; enCours: boolean; payeeAt: Date | null; total: number
  lignes: { id: string; client: string | null; plan: string; base: number; montant: number; date: Date }[]
}

/**
 * Une facture par mois : les commissions du mois. Payée = versée par l'administrateur ; elle ne change plus. Si un client paie encore
 * ce mois-là après le versement, ces commissions forment une deuxième facture du même mois.
 */
export function regrouper(commissions: Commission[], noms: Map<string, string>, suffixe: string, moisCourant: string): FactureCommission[] {
  const groupes = new Map<string, Commission[]>()
  for (const c of commissions) { const k = `${c.moisAnnee}|${c.verseeAt?.getTime() ?? Infinity}`; groupes.set(k, [...(groupes.get(k) ?? []), c]) }
  const rang = new Map<string, number>()
  return [...groupes.values()]
    .sort(([a], [b]) => a.moisAnnee.localeCompare(b.moisAnnee) || (a.verseeAt?.getTime() ?? Infinity) - (b.verseeAt?.getTime() ?? Infinity))
    .map((l) => {
      const { moisAnnee: mois, verseeAt } = l[0]
      const n = (rang.get(mois) ?? 0) + 1
      rang.set(mois, n)
      return {
        ref: `${mois}-${n}`, numero: `FC-${mois.replace('-', '')}-${suffixe}-${n}`, mois, statut: verseeAt ? 'PAYEE' as const : 'NON_PAYEE' as const, enCours: !verseeAt && mois === moisCourant,
        payeeAt: verseeAt, total: l.reduce((s, c) => s + c.montantCentimes, 0),
        lignes: [...l].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).map((c) => ({ id: c.id, client: noms.get(c.clientId) ?? null, plan: c.plan, base: c.baseCentimes, montant: c.montantCentimes, date: c.createdAt })),
      }
    })
    .reverse()
}

export async function facturesDe(commercialId: string): Promise<FactureCommission[]> {
  const l = await prisma.commission.findMany({ where: { commercialId } })
  const clients = await prisma.user.findMany({ where: { id: { in: [...new Set(l.map((c) => c.clientId))] } }, select: { id: true, prenom: true, nom: true } })
  return regrouper(l, new Map(clients.map((u) => [u.id, `${u.prenom} ${u.nom}`])), commercialId.slice(-5).toUpperCase(), moisMaroc(new Date()))
}

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const moisEnLettres = (m: string) => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-15T00:00:00Z`))

type Emetteur = { prenom: string; nom: string; email: string; telephone: string | null; coordonneesFacture: unknown }

export function htmlFacture(f: FactureCommission, u: Emetteur): string {
  const co = CoordonneesSchema.catch({ adresse: '', ice: '', identifiantFiscal: '', rib: '' }).parse(u.coordonneesFacture ?? {})
  const ed = (k: string) => process.env[`NEXT_PUBLIC_EDITEUR_${k}`] ?? '' // mêmes variables que les mentions légales du site
  const lignes = (l: [string, string | null][]) => l.filter(([, v]) => v).map(([t, v]) => `<div>${t ? `${t} : ` : ''}${esc(v)}</div>`).join('')
  const payee = f.statut === 'PAYEE'
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(f.numero)}</title><style>
@page{size:A4;margin:18mm 16mm}*{box-sizing:border-box}body{margin:0;font-family:'IBM Plex Sans','DejaVu Sans',Arial,sans-serif;font-size:12.5px;line-height:1.6;color:#15201E}
header{display:flex;justify-content:space-between;gap:20px;border-bottom:3px solid #0E5A4E;padding-bottom:14px}h1{margin:0;font-size:24px;color:#0E5A4E}
.s{display:inline-block;border-radius:99px;padding:4px 14px;font-weight:600;background:${payee ? '#E3F0EC;color:#0B4A40' : '#F1EFEA;color:#4D5B57'}}
.p{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:20px 0}.p>div{border:1px solid #E4E0D6;border-radius:10px;padding:12px 14px}.p b{display:block;color:#5E6B67;font-size:11px}.p strong{font-size:14px}
table{width:100%;border-collapse:collapse}th{text-align:left;font-size:11px;color:#5E6B67;border-bottom:1px solid #8C877C;padding:8px 6px}td{padding:8px 6px;border-bottom:1px solid #EEEAE1}.d{text-align:right;white-space:nowrap}tr{break-inside:avoid}
.t{display:flex;justify-content:flex-end;margin-top:14px}.t div{background:#083B34;color:#fff;border-radius:10px;padding:12px 20px;font-size:17px;font-weight:600}footer{margin-top:18px;color:#3B4A47}</style></head><body>
<header><div><h1>Facture de commission</h1><div>N° ${esc(f.numero)}</div><div>Mois : ${moisEnLettres(f.mois)}</div></div><div style="text-align:right"><span class="s">${payee ? 'Payée' : 'Non payée'}</span><div>${payee ? `Payée le ${jourFacture(f.payeeAt!)}` : `Établie le ${jourFacture(new Date())}`}</div></div></header>
<section class="p"><div><b>De</b><strong>${esc(u.prenom)} ${esc(u.nom)}</strong>${lignes([['', co.adresse], ['Tél.', u.telephone], ['E-mail', u.email], ['ICE', co.ice], ['IF', co.identifiantFiscal]])}</div>
<div><b>À</b><strong>${esc(ed('RAISON_SOCIALE') || 'MalafiPro')}</strong>${lignes([['', ed('SIEGE')], ['ICE', ed('ICE')], ['IF', ed('IF')], ['RC', ed('RC')]])}</div></section>
<table><thead><tr><th>Date</th><th>Client</th><th>Offre</th><th class="d">Payé par le client</th><th class="d">Taux</th><th class="d">Commission</th></tr></thead><tbody>${f.lignes.map((l) => `<tr><td>${jourFacture(l.date)}</td><td>${l.client ? `Me ${esc(l.client)}` : 'Compte supprimé'}</td><td>${esc(OFFRES[l.plan as keyof typeof OFFRES]?.nomFr ?? l.plan)}</td><td class="d">${montant(l.base)} DH</td><td class="d">${l.base ? Math.round((l.montant / l.base) * 100) : 0} %</td><td class="d"><strong>${montant(l.montant)} DH</strong></td></tr>`).join('')}</tbody></table>
<div class="t"><div>Total : ${montant(f.total)} DH</div></div>
<footer><p>Arrêtée la présente facture à la somme de ${esc(montantEnLettresFr(f.total))}.</p><p>Commission : ${TAUX_PREMIERE_ANNEE * 100} % des 12 premiers mois payés par le client, puis ${TAUX_RENOUVELLEMENT * 100} %.</p>${co.rib ? `<p>Règlement par virement, RIB : <strong>${esc(co.rib)}</strong></p>` : ''}</footer></body></html>`
}

/** PDF d'une facture ; null si elle n'existe pas (ou plus). */
export async function pdfFacture(commercialId: string, ref: string): Promise<{ nom: string; pdf: Buffer } | null> {
  const f = (await facturesDe(commercialId)).find((x) => x.ref === ref)
  const u = f && await prisma.user.findUnique({ where: { id: commercialId }, select: { prenom: true, nom: true, email: true, telephone: true, coordonneesFacture: true } })
  return f && u ? { nom: `${f.numero}.pdf`, pdf: await htmlVersPdf(htmlFacture(f, u)) } : null
}
