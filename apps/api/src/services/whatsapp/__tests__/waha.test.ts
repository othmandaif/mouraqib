import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import http from 'http'
import type { UserRole } from '@prisma/client'
import type { AddressInfo } from 'net'

vi.mock('../../../utils/logger', () => ({ logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn(), debug: vi.fn() } }))
// Redis en mémoire
const redis = vi.hoisted(() => new Map<string, string>())
vi.mock('../../../jobs/queues', () => ({ redisConnection: {
  exists: async (k: string) => (redis.has(k) ? 1 : 0),
  get: async (k: string) => redis.get(k) ?? null,
  set: async (k: string, v: string) => (redis.has(k) ? null : (redis.set(k, v), 'OK')),
  incr: async (k: string) => { redis.set(k, String(Number(redis.get(k) ?? 0) + 1)); return Number(redis.get(k)) },
  expire: async () => 1,
} }))
vi.mock('../../facturation/pdf', () => ({ htmlVersJpeg: vi.fn(async () => Buffer.from('img')) }))
import { htmlVersJpeg } from '../../facturation/pdf'
import { WhatsAppService } from '../whatsappService'
import { numeroAlertes } from '../numero'

const bulletin = { urgent: true, texte: 'complet', legende: 'court', html: '<p>', params: [] }

// Faux serveur WAHA : mêmes routes et mêmes réponses que l'image 2026.11.1
let statut = 'WORKING'
let existe = true
let recus: any[] = []
let imagesRefusees = false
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
  req.on('data', (c) => (corps += c)).on('end', () => { if (imagesRefusees && req.url === '/api/sendImage') return rep(500, {}); recus.push(JSON.parse(corps)); rep(201, { id: 'x' }) })
})

describe('envoi par WAHA', () => {
  beforeEach(async () => {
    statut = 'WORKING'; existe = true; imagesRefusees = false; recus = []; redis.clear(); delete process.env.WAHA_NOUVEAUX_PAR_JOUR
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

  it('nouveaux destinataires : plafond du jour, présentation une seule fois, délai à 48 h jamais retenu', async () => {
    process.env.WAHA_NOUVEAUX_PAR_JOUR = '1'
    const s = new WhatsAppService()
    expect(await s.envoyerTexte('0611111111', 'a')).toBe(true)
    expect(await s.envoyerTexte('0622222222', 'b')).toBe(false)
    expect(s.derniereErreur).toBe(-4)
    expect(await s.envoyerTexte('0611111111', 'c')).toBe(true) // déjà contacté
    expect(await s.envoyerBulletin('0633333333', bulletin)).toBe(true)
    expect(recus.map((r) => r.chatId.slice(0, 12))).toEqual(['212611111111', '212611111111', '212633333333'])
    expect(recus.map((r) => (r.text ?? r.caption).includes('الرسمي'))).toEqual([true, false, true])
  }, 20_000)

  it('carte : image et légende ; refusée par WAHA ou non dessinée, le texte complet part, une seule fois', async () => {
    const s = new WhatsAppService()
    expect(await s.envoyerBulletin('0611111111', bulletin)).toBe(true)
    expect(recus[0]).toMatchObject({ chatId: '212611111111@c.us', file: { mimetype: 'image/jpeg', data: Buffer.from('img').toString('base64') } })
    expect(recus[0].caption).toMatch(/^court[^]*الرسمي/)
    imagesRefusees = true
    expect(await s.envoyerBulletin('0611111111', bulletin)).toBe(true)
    vi.mocked(htmlVersJpeg).mockRejectedValueOnce(new Error('Chromium'))
    expect(await s.envoyerBulletin('0611111111', bulletin)).toBe(true)
    expect(recus.slice(1).map((r) => r.text)).toEqual(['complet', 'complet'])
  }, 20_000)

  it('sans WAHA_URL, rien ne part vers WAHA', async () => {
    delete process.env.WAHA_URL
    const s = new WhatsAppService()
    expect(await s.pret()).toBe(true)
    expect(await s.envoyerCodeVerification('0612345678', '123456')).toBe(false) // Meta non configuré ici
    expect(recus).toHaveLength(0)
  })
})

describe('numeroAlertes — notifications actives pour les clients', () => {
  const u = (telephone: string | null, whatsappNumero: string | null = null, whatsappVerifie = false, role: UserRole = 'AVOCAT') => numeroAlertes({ role, telephone, whatsappNumero, whatsappVerifie })
  it('numéro confirmé en priorité', () => expect(u('0611111111', '+212622222222', true)).toBe('+212622222222'))
  it("sinon téléphone de l'inscription", () => expect(u('06 11 11 11 11')).toBe('+212611111111'))
  it('étranger accepté avec indicatif', () => expect(u('+33 6 12 34 56 78')).toBe('+33612345678'))
  it('fixe, vide ou incomplet : rien', () => expect([u('0522123456'), u(null), u('0612')]).toEqual([null, null, null]))
  it('commerciaux et admins : jamais, même avec un numéro confirmé', () => {
    expect((['COMMERCIAL', 'ADMIN'] as const).map((r) => u('0611111111', '+212622222222', true, r))).toEqual([null, null])
    expect((['AVOCAT', 'SECRETAIRE', 'ASSOCIE_GERANT'] as const).map((r) => u('0611111111', null, false, r))).toEqual(Array(3).fill('+212611111111'))
  })
})
