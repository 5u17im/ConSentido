import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createApp } from './server.js'
import { getDb } from './db.js'
import { generateOtp } from './auth.js'

beforeEach(() => {
  const db = getDb()
  db.exec('DELETE FROM analyses; DELETE FROM users;')
  vi.restoreAllMocks()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: any) => {
      const u = String(url)
      if (u.includes('chat/completions')) {
        return {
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
        } as unknown as Response
      }
      if (u.includes('checkout.sessions')) {
        return {
          ok: true,
          json: async () => ({ url: 'https://stripe.example/checkout', id: 'cs_test' }),
        } as unknown as Response
      }
      if (u.includes('webhooks')) {
        return { ok: true, json: async () => ({}) } as unknown as Response
      }
      return { ok: true, json: async () => ({}) } as unknown as Response
    }),
  )
})

describe('end-to-end flow', () => {
  it('runs request -> verify -> analyze -> checkout -> webhook -> result', async () => {
    const app = createApp()
    const email = 'e2e@example.com'

    await app.request('/api/auth/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const code = generateOtp(email)
    const verifyRes = await app.request('/api/auth/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code }),
    })
    const { token } = (await verifyRes.json()) as { token: string }
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }

    const analyzeRes = await app.request('/api/analyze', {
      method: 'POST',
      headers,
      body: JSON.stringify({ docType: 'medical_bill', content: 'x'.repeat(40) }),
    })
    const analyzeBody = (await analyzeRes.json()) as { analysisId: string }
    expect(analyzeRes.status).toBe(200)
    expect(analyzeBody.analysisId).toBeTruthy()

    const resultRes = await app.request(`/api/result/${analyzeBody.analysisId}`, { headers })
    const resultBody = (await resultRes.json()) as { paid: boolean; result: any }
    expect(resultRes.status).toBe(200)
    expect(resultBody.paid).toBe(false)
    expect(resultBody.result.explicacion).toContain('Recibo')

    const historyRes = await app.request('/api/history', { headers })
    const historyBody = (await historyRes.json()) as { items: { id: string }[] }
    expect(historyBody.items.some((i) => i.id === analyzeBody.analysisId)).toBe(true)
  })
})
