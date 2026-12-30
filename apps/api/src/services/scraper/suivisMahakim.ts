import * as cheerio from 'cheerio'
import type { Page } from 'playwright'
import { JuridictionIntrouvable } from '../juridictions/referentiel'
import { cocherCaseTribunauxPrimaires, EchecTechniqueMahakim, lignesTableau, lireOnglet, openDropdownPanel, selectPrimeDropdown } from './mahakimScraper'

/**
 * Deux autres recherches publiques de mahakim : « محضر الضابطة القضائية » et « ملف التنفيذ على شركات التأمين ».
 * Même méthode que pour un dossier : remplir la page, attendre la réponse, lire l'écran.
 * `null` = mahakim a répondu qu'il n'y a rien. Toute autre situation lève une erreur : jamais « introuvable » par défaut.
 */

/** Types de service dans l'ordre du menu de mahakim. « الدرك الملكي » y figure deux fois : on choisit par position. */
export const TYPES_POLICE = ['الأمن الوطني', 'الدرك الملكي', 'الموظفون المكلفون بمهمة', 'باقي محرري المحاضر', 'الضباط السامون', 'السلطة المحلية', 'الدرك الملكي', 'هيئة المحامين', 'المستشفيات'] as const

export interface ServicePolice { courAppel: string; tribunal?: string | null; typePolice: number }
export interface DossierDuPv { numero: string; date: string; type: string }
export interface PvLu { numeroTribunal: string; acte: string; dateActe: string; dossiers: DossierDuPv[] }

const propre = (s: string) => (s ?? '').replace(/\s+/g, ' ').trim()
const VIDE = 'text=لا توجد أية نتيجة للبحث'

async function remplir(page: Page, champ: string, valeur: string): Promise<void> {
  const f = page.locator(`input[formcontrolname="${champ}"]:visible`).first()
  await f.click(); await f.fill(valeur)
  await f.dispatchEvent('input'); await f.dispatchEvent('change')
}

async function choisirTribunal(page: Page, courAppel: string, tribunal: string | null | undefined, caseACocher: boolean): Promise<void> {
  await page.locator('p-dropdown[formcontrolname="tribunal"]').first().waitFor({ state: 'visible', timeout: 15000 })
  const tribunaux = page.waitForResponse((r) => /Juridictions1Instance/i.test(r.url()), { timeout: 8000 }).catch(() => null)
  if (!(await selectPrimeDropdown(page, courAppel, 'ca'))) throw new JuridictionIntrouvable(courAppel)
  if (!tribunal) return
  if (caseACocher) await cocherCaseTribunauxPrimaires(page)
  await page.locator('p-dropdown[formcontrolname="tribunaux_primaires"]').first().waitFor({ state: 'visible', timeout: 6000 }).catch(() => {})
  await tribunaux
  if (!(await selectPrimeDropdown(page, tribunal, 'tp'))) throw new JuridictionIntrouvable(tribunal)
}

/** Lance la recherche et attend la réponse. Vrai = un résultat est affiché ; faux = « rien » confirmé par mahakim. */
async function rechercher(page: Page, appel: RegExp, resultat: string): Promise<boolean> {
  const reponse = page.waitForResponse((r) => appel.test(r.url()), { timeout: 30000 }).then((r) => r.finished().then(() => r.ok()), () => false)
  await page.locator('button[type="submit"]:visible').first().click({ timeout: 8000 })
  if (!(await reponse)) throw new EchecTechniqueMahakim('mahakim n’a pas répondu à la recherche')
  const issue = await Promise.race([
    page.waitForSelector(resultat, { timeout: 12000 }).then(() => true, () => null),
    page.waitForSelector(VIDE, { timeout: 12000 }).then(() => false, () => null),
  ])
  if (issue === null) throw new EchecTechniqueMahakim('Ni résultat ni absence affichés par mahakim')
  // « Rien » affiché pendant le chargement : on laisse une chance au résultat
  return issue || page.waitForSelector(resultat, { timeout: 1500 }).then(() => true, () => false)
}

async function choisirTypePolice(page: Page, position: number): Promise<void> {
  const services = page.waitForResponse((r) => /\/ServiceEnquete\?/i.test(r.url()), { timeout: 12000 }).then((r) => r.finished(), () => null)
  const liste = page.locator('p-dropdown[formcontrolname="type_police_judiciaires"]')
  if (!(await openDropdownPanel(page, liste, '---'))) throw new EchecTechniqueMahakim('Liste des types de service fermée')
  const option = page.locator('.p-dropdown-panel li[role="option"]').nth(position)
  await option.waitFor({ state: 'visible', timeout: 8000 })
  // Menu réordonné par mahakim : mieux vaut s'arrêter que lire le procès-verbal d'un autre service
  if (propre(await option.innerText()) !== TYPES_POLICE[position]) throw new EchecTechniqueMahakim('La liste des types de service a changé sur mahakim')
  await option.click()
  await services
}

/** Services proposés par mahakim pour un tribunal et un type (jusqu'à plusieurs centaines). */
export async function listerServices(page: Page, s: ServicePolice): Promise<string[]> {
  await choisirTribunal(page, s.courAppel, s.tribunal, true)
  await choisirTypePolice(page, s.typePolice)
  await page.locator('.p-dropdown-panel').first().waitFor({ state: 'detached', timeout: 1500 }).catch(() => {})
  if (!(await openDropdownPanel(page, page.locator('p-dropdown[formcontrolname="police_judiciaires"]'), '---'))) throw new EchecTechniqueMahakim('Liste des services fermée')
  await page.waitForSelector('.p-dropdown-panel li[role="option"]', { timeout: 6000 }).catch(() => {})
  const noms = new Set<string>()
  // Liste longue, dessinée au fur et à mesure du défilement
  for (let i = 0, stable = 0; i < 150 && stable < 3; i++) {
    const avant = noms.size
    for (const t of await page.locator('.p-dropdown-panel li[role="option"]').allInnerTexts()) if (propre(t)) noms.add(propre(t))
    stable = noms.size === avant ? stable + 1 : 0
    await page.locator('.p-dropdown-items-wrapper, .p-dropdown-panel .p-scroller').last().evaluate((e: any) => { e.scrollTop += 180 }).catch(() => {})
    await page.waitForTimeout(40)
  }
  return [...noms]
}

const numeros = (t: string) => t.match(/\d+\s*\/\s*\d+\s*\/\s*\d+/g)?.map((n) => n.replace(/\s/g, '')) ?? []

/** Lignes du tableau des résultats : n° au tribunal, dernier acte (مآل), nature, objet, dossier(s) pénal(aux), bouton. */
export function lireLignesPv(html: string): PvLu | null {
  const lignes = lignesTableau(html).filter((c) => c.length >= 5)
  if (!lignes.length) return null
  const dossiers = [...new Set(lignes.flatMap((c) => numeros(c[4])))].map((numero) => ({ numero, date: '', type: '' }))
  return { numeroTribunal: lignes[0][0], acte: lignes[0][1], dateActe: '', dossiers }
}

/** Fiche du procès-verbal : complète le tableau avec les dates. Les dossiers des deux écrans sont réunis. */
export function completerPv(pv: PvLu, actes: string | null, dossiers: string | null): PvLu {
  const lignes = dossiers ? lignesTableau(dossiers).filter((c) => numeros(c[0] ?? '').length) : []
  const vus = lignes.map(([numero, date = '', type = '']) => ({ numero: numeros(numero)[0], date, type }))
  const derniere = (actes ? lignesTableau(actes) : []).find((c) => c[1] && c[1] === pv.acte)
  return { ...pv, dateActe: derniere?.[0] ?? '', dossiers: [...vus, ...pv.dossiers.filter((d) => !vus.some((v) => v.numero === d.numero))] }
}

export async function lirePv(page: Page, s: ServicePolice & { service: string; numero: string; annee: string }): Promise<PvLu | null> {
  await choisirTribunal(page, s.courAppel, s.tribunal, true)
  await choisirTypePolice(page, s.typePolice)
  if (!(await selectPrimeDropdown(page, s.service, { champ: 'police_judiciaires' }))) throw new JuridictionIntrouvable(s.service)
  await remplir(page, 'numero', s.numero)
  await remplir(page, 'annee', s.annee)
  if (!(await rechercher(page, /ListePVsServiceEnquete/i, '#costum-table tbody tr td:nth-child(5)'))) return null
  const pv = lireLignesPv(await page.locator('#costum-table').first().evaluate((e: any) => e.outerHTML))
  if (!pv) return null
  // La fiche donne les dates et le type du dossier ouvert ; si elle ne s'ouvre pas, le tableau suffit
  const bouton = page.locator('#costum-table tbody tr button, #costum-table tbody tr a').first()
  if (!(await bouton.count())) return pv
  await bouton.click({ timeout: 4000 }).catch(() => {})
  if (!(await page.waitForSelector('a[role="tab"]', { timeout: 8000 }).then(() => true, () => false))) return pv
  const actes = await lireOnglet(page, 'لائحة الإجراءات', /ListeDicisions/i)
  return completerPv(pv, actes, await lireOnglet(page, 'الملفات الزجرية', /ListeDossiers/i))
}

export type ExecutionLue = Record<string, string>

/** « بطاقة ملف التنفيذ » : libellé → valeur, valeurs vides écartées. */
export function lireCarte(html: string): ExecutionLue | null {
  const $ = cheerio.load(html), carte: ExecutionLue = {}
  $('.cm-child-dossier').each((_, el) => {
    const nom = propre($(el).find('.cm-div-label label').text()), p = $(el).find('.cm-div-value p')
    const valeur = p.hasClass('data-null') ? '' : propre(p.text())
    if (nom && valeur && /[^\s\-–—:]/.test(valeur) && valeur !== 'درهم') carte[nom] = valeur
  })
  return Object.keys(carte).length ? carte : null
}

export async function lireExecution(page: Page, s: { courAppel: string; tribunal: string; numero: string; code: string; annee: string }): Promise<ExecutionLue | null> {
  await choisirTribunal(page, s.courAppel, s.tribunal, false)
  await remplir(page, 'numero', s.numero)
  await remplir(page, 'mark', s.code)
  await remplir(page, 'annee', s.annee)
  if (!(await rechercher(page, /CarteDossierExecutionAssurance/i, '.cm-child-dossier .cm-div-label label'))) return null
  const carte = lireCarte(await page.content())
  if (!carte) throw new EchecTechniqueMahakim('Fiche d’exécution vide')
  return carte
}
