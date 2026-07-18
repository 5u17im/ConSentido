import { describe, it, expect, vi, beforeEach } from 'vitest'
import { analyzeDocument, analysisResultSchema, DOC_LABELS } from './ai.js'

beforeEach(() => {
  vi.restoreAllMocks()
})

describe('analysisResultSchema', () => {
  it('accepts a well-formed result', () => {
    const ok = analysisResultSchema.safeParse({
      explicacion: 'Esto es un recibo.',
      puntos_clave: ['Monto: $50'],
      proximos_pasos: ['Revisa con tu aseguradora'],
      bandera_riesgo: 'Ninguno',
    })
    expect(ok.success).toBe(true)
  })

  it('rejects missing fields', () => {
    const bad = analysisResultSchema.safeParse({ explicacion: 'x' })
    expect(bad.success).toBe(false)
  })
})

describe('analyzeDocument', () => {
  it('parses a valid JSON response from the model', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: JSON.stringify({
            explicacion: 'Recibo de $50.',
            puntos_clave: ['Monto: $50'],
            proximos_pasos: ['Llama a tu aseguradora'],
            bandera_riesgo: 'Ninguno',
          }) } }],
        }),
      })) as unknown as typeof fetch,
    )

    const result = await analyzeDocument('medical_bill', 'some bill text'.repeat(5))
    expect(result.explicacion).toContain('Recibo')
    expect(DOC_LABELS['medical_bill']).toBe('recibo medico')
  })

  it('throws on a non-JSON model response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ choices: [{ message: { content: 'not json' } }] }),
      })) as unknown as typeof fetch,
    )
    await expect(analyzeDocument('job_offer', 'x'.repeat(30))).rejects.toThrow()
  })

  it('throws when the model response is missing required fields', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ choices: [{ message: { content: JSON.stringify({ foo: 1 }) } }] }),
      })) as unknown as typeof fetch,
    )
    await expect(analyzeDocument('job_offer', 'x'.repeat(30))).rejects.toThrow()
  })
})
