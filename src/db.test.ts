import { describe, it, expect, beforeEach } from 'vitest'
import { getDb, createUser, getUserByEmail, createAnalysis, getAnalysisById, setAnalysisResult, markAnalysisPaid, listAnalysesForUser, setStripeCustomer } from './db.js'

beforeEach(() => {
  const db = getDb()
  db.exec('DELETE FROM analyses; DELETE FROM users;')
})

describe('db data layer', () => {
  it('creates and finds a user by email', () => {
    const user = createUser('test@example.com')
    expect(user.email).toBe('test@example.com')
    expect(getUserByEmail('test@example.com')?.id).toBe(user.id)
  })

  it('creates an analysis linked to a user', () => {
    const user = createUser('a@b.com')
    const analysis = createAnalysis(user.id, 'medical_bill')
    expect(analysis.user_id).toBe(user.id)
    expect(analysis.doc_type).toBe('medical_bill')
    expect(analysis.paid).toBe(0)
  })

  it('stores result and marks paid', () => {
    const user = createUser('c@d.com')
    const analysis = createAnalysis(user.id, 'job_offer')
    setAnalysisResult(analysis.id, '{"explicacion":"x"}')
    markAnalysisPaid(analysis.id)
    const updated = getAnalysisById(analysis.id)!
    expect(updated.result_json).toBe('{"explicacion":"x"}')
    expect(updated.paid).toBe(1)
  })

  it('lists analyses for a user', () => {
    const user = createUser('e@f.com')
    createAnalysis(user.id, 'job_offer')
    createAnalysis(user.id, 'medical_bill')
    const list = listAnalysesForUser(user.id)
    expect(list.length).toBe(2)
    const types = list.map((a) => a.doc_type)
    expect(types).toContain('job_offer')
    expect(types).toContain('medical_bill')
  })

  it('sets stripe customer id', () => {
    const user = createUser('g@h.com')
    setStripeCustomer(user.id, 'cus_123')
    expect(getUserByEmail('g@h.com')?.stripe_customer_id).toBe('cus_123')
  })

  it('enforces foreign key on analyses', () => {
    const db = getDb()
    expect(() =>
      db.prepare('INSERT INTO analyses (id, user_id, doc_type, paid, created_at) VALUES (?, ?, ?, 0, ?)')
        .run('x', 'nonexistent', 'job_offer', Date.now()),
    ).toThrow()
  })
})
