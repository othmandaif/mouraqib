import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import http from 'http'
import type { AddressInfo } from 'net'

vi.mock('../../../utils/logger', () => ({ logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn(), debug: vi.fn() } }))
import { WhatsAppService } from '../whatsappService'

// Faux serveur WAHA : mêmes routes et mêmes réponses que l'image 2026.11.1
let statut = 'WORKING'
let existe = true
let recus: any[] = []
const serveur = http.createServer((req, res) => {
  const rep = (code: number, corps: unknown) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(corps)) }
  if (req.headers['x-api-key'] !== 'cle') return rep(401, { message: 'Unauthorized' })
  if (req.url?.startsWith('/api/sessions/default')) return rep(200, { name: 'default', status: statut })
  if (statut !== 'WORKING') return rep(422, { status: statut, expected: ['WORKING'] })
  if (req.url?.startsWith('/api/contacts/check-exists')) {
    const n = new URL(req.url, 'http://x').searchParams.get('phone')
    return rep(200, existe ? { numberExists: true, chatId: `${n}@c.us` } : { numberExists: false })
  }
  let corps = ''
  req.on('data', (c) => (corps += c)).on('end', () => { recus.push(JSON.parse(corps)); rep(201, { id: 'x' }) })
})

describe('envoi par WAHA', () => {
  beforeEach(async () => {
    statut = 'WORKING'; existe = true; recus = []
    await new Promise<void>((r) => serveur.listen(0, '127.0.0.1', r))
    process.env.WAHA_URL = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}/`
    process.env.WAHA_API_KEY = 'cle'
  })
  afterEach(async () => {
    delete process.env.WAHA_URL; delete process.env.WAHA_API_KEY
    serveur.closeAllConnections()
    await new Promise((r) => serveur.close(r))
  })

  it('envoie le code au numéro marocain normalisé', async () => {
    const s = new WhatsAppService()
    expect(await s.envoyerCodeVerification('0612 34 56 78', '123456')).toBe(true)
    expect(recus).toHaveLength(1)
    expect(recus[0]).toMatchObject({ session: 'default', chatId: '212612345678@c.us' })
    expect(recus[0].text).toContain('123 456')
  })

  it('téléphone délié : échec signalé, service non prêt', async () => {
    statut = 'SCAN_QR_CODE'
    const s = new WhatsAppService()
    expect(await s.pret()).toBe(false)
    expect(await s.envoyerCodeVerification('0612345678', '123456')).toBe(false)
    expect(s.derniereErreur).toBe(-2)
  })

  it("n'écrit pas à un numéro sans WhatsApp", async () => {
    existe = false
    const s = new WhatsAppService()
    expect(await s.envoyerCodeVerification('0612345678', '123456')).toBe(false)
    expect(s.derniereErreur).toBe(-3)
    expect(recus).toHaveLength(0)
  })

  it('mauvaise clé : service non configuré', async () => {
    process.env.WAHA_API_KEY = 'fausse'
    const s = new WhatsAppService()
    expect(await s.envoyerCodeVerification('0612345678', '123456')).toBe(false)
    expect(s.derniereErreur).toBe(-1)
  })

  it('sans WAHA_URL, rien ne part vers WAHA', async () => {
    delete process.env.WAHA_URL
    const s = new WhatsAppService()
    expect(await s.pret()).toBe(true)
    expect(await s.envoyerCodeVerification('0612345678', '123456')).toBe(false) // Meta non configuré ici
    expect(recus).toHaveLength(0)
  })
})
