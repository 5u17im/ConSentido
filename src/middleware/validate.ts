import { z } from 'zod'
import { getConfig } from '../config.js'

export const DOC_TYPES = [
  'medical_bill',
  'job_offer',
  'utility_bill',
  'contract',
  'bank_charge',
  'suspicious_message',
] as const

export const analyzeInputSchema = z.object({
  docType: z.enum([...DOC_TYPES, 'auto'] as [string, ...string[]]),
  content: z
    .string()
    .min(20, 'El texto es demasiado corto.')
    .max(getConfig().ai.maxInputChars, 'El texto es demasiado largo.'),
})

export type AnalyzeInput = z.infer<typeof analyzeInputSchema>

export function validateAnalyzeBody(body: unknown): {
  ok: true
  value: AnalyzeInput
} | { ok: false; error: string } {
  const result = analyzeInputSchema.safeParse(body)
  if (!result.success) {
    return { ok: false, error: result.error.issues[0]?.message ?? 'Entrada invalida.' }
  }
  return { ok: true, value: result.data }
}
