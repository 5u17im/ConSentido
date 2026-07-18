import { describe, it, expect } from 'vitest'
import { Hono } from 'hono'
import { securityHeaders } from './middleware/securityHeaders.js'
import { rateLimit } from './middleware/rateLimit.js'
import { validateAnalyzeBody, analyzeInputSchema } from './middleware/validate.js'

describe('security headers', () => {
  it('sets CSP, HSTS and anti-clickjacking headers', async () => {
    const app = new Hono()
    app.use('*', securityHeaders)
    app.get('/', (c) => c.text('ok'))
    const res = await app.request('/')
    const csp = res.headers.get('Content-Security-Policy') ?? ''
    expect(csp.includes("default-src 'self'")).toBe(true)
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(res.headers.get('X-Frame-Options')).toBe('DENY')
    expect((res.headers.get('Strict-Transport-Security') ?? '').includes('max-age=')).toBe(true)
  })
})

describe('rate limit', () => {
  it('blocks after the per-IP limit', async () => {
    const app = new Hono()
    app.use('*', rateLimit())
    app.get('/', (c) => c.text('ok'))
    const statusCodes: number[] = []
    for (let i = 0; i < 35; i++) {
      const res = await app.request('/', { headers: { 'x-forwarded-for': '1.2.3.4' } })
      statusCodes.push(res.status)
    }
    expect(statusCodes.filter((s) => s === 429).length).toBeGreaterThan(0)
  })
})

describe('validate analyze input', () => {
  it('accepts a valid payload', () => {
    const r = validateAnalyzeBody({ docType: 'medical_bill', content: 'x'.repeat(30) })
    expect(r.ok).toBe(true)
  })

  it('rejects an unknown doc type', () => {
    const r = validateAnalyzeBody({ docType: 'passport', content: 'x'.repeat(30) })
    expect(r.ok).toBe(false)
  })

  it('rejects content shorter than 20 chars', () => {
    const r = validateAnalyzeBody({ docType: 'job_offer', content: 'short' })
    expect(r.ok).toBe(false)
  })

  it('schema rejects oversized content', () => {
    const r = analyzeInputSchema.safeParse({ docType: 'job_offer', content: 'x'.repeat(21000) })
    expect(r.success).toBe(false)
  })
})
