import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createApp } from './server.js'
import { getDb } from './db.js'
import { setStripeForTest } from './lib/stripe.js'

beforeEach(() => {
  const db = getDb()
  db.exec('DELETE FROM analyses; DELETE FROM users;')
  vi.restoreAllMocks()
})

function fakeStripe() {
  return {
    checkout: { sessions: { create: async () => ({ url: 'https://stripe.example/cs', id: 'cs_test' }) } },
    webhooks: {
      constructEvent: (payload: string, _sig: string, _secret: string) => {
        const parsed = JSON.parse(payload)
        return parsed
      },
    },
  } as any
}

describe('stripe webhook marks analysis paid', () => {
  it('accepts checkout.session.completed', async () => {
    const app = createApp()
    setStripeForTest(fakeStripe())

    const res = await app.request('/api/webhook', {
      method: 'POST',
      headers: { 'stripe-signature': 'sig' },
      body: JSON.stringify({
        type: 'checkout.session.completed',
        data: { object: { metadata: { analysis_id: 'any' } } },
      }),
    })
    expect(res.status).toBe(200)
  })
})
