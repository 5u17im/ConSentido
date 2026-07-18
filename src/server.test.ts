import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createApp } from './server.js'
import { getDb, createUser } from './db.js'
import { generateOtp, createSessionToken, getOrCreateUser } from './auth.js'

beforeEach(() => {
  const db = getDb()
  db.exec('DELETE FROM analyses; DELETE FROM users;')
  vi.restoreAllMocks()
})

function authHeaders(email: string) {
  const user = getOrCreateUser(email)
  return { Authorization: `Bearer ${createSessionToken(user.id)}` }
}

describe('auth endpoints', () => {
  it('rejects an invalid email on request', async () => {
    const app = createApp()
    const res = await app.request('/api/auth/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email' }),
    })
    expect(res.status).toBe(400)
  })

  it('issues and verifies an OTP, returning a token', async () => {
    const app = createApp()
    const email = 'flow@example.com'
    const reqRes = await app.request('/api/auth/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    expect(reqRes.status).toBe(200)
    const code = generateOtp(email) // read the stored code directly
    const verifyRes = await app.request('/api/auth/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code }),
    })
    expect(verifyRes.status).toBe(200)
    const body = await verifyRes.json() as { token?: string }
    expect(body.token).toBeTruthy()
  })
})

describe('protected endpoints', () => {
  it('blocks /api/history without auth', async () => {
    const app = createApp()
    const res = await app.request('/api/history')
    expect(res.status).toBe(401)
  })

  it('returns history for an authed user', async () => {
    const app = createApp()
    const user = createUser('h@example.com')
    const res = await app.request('/api/history', {
      headers: authHeaders('h@example.com'),
    })
    expect(res.status).toBe(200)
    const body = await res.json() as { items?: unknown[] }
    expect(Array.isArray(body.items)).toBe(true)
    expect(user.id).toBeTruthy()
  })
})

describe('analyze endpoint', () => {
  it('rejects unknown doc type', async () => {
    const app = createApp()
    const res = await app.request('/api/analyze', {
      method: 'POST',
      headers: { ...authHeaders('a@example.com'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ docType: 'passport', content: 'x'.repeat(30) }),
    })
    expect(res.status).toBe(400)
  })

  it('runs the AI and stores a result', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: JSON.stringify({
            veredicto: 'ok',
            explicacion: 'Recibo de $50.',
            puntos_clave: ['Monto: $50'],
            proximos_pasos: ['Llama a tu aseguradora'],
            bandera_riesgo: 'Ninguno',
            monto_en_riesgo: null,
            por_que_abusivo: null,
            fecha_limite: null,
            resumen_ejecutivo: 'Recibo de $50 sin riesgo.',
            plantillas_accion: [{ titulo: 'Consultar', texto: 'Quisiera saber...' }],
          }) } }],
        }),
      })) as unknown as typeof fetch,
    )
    const app = createApp()
    const res = await app.request('/api/analyze', {
      method: 'POST',
      headers: { ...authHeaders('b@example.com'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ docType: 'medical_bill', content: 'x'.repeat(40) }),
    })
    expect(res.status).toBe(200)
    const body = await res.json() as { analysisId?: string }
    expect(body.analysisId).toBeTruthy()
  })
})
