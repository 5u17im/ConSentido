import { z } from 'zod'
import { getConfig } from '../config.js'

export const DOC_LABELS: Record<string, string> = {
  medical_bill: 'recibo medico',
  job_offer: 'oferta de trabajo',
}

export const analysisResultSchema = z.object({
  explicacion: z.string().min(1),
  puntos_clave: z.array(z.string()).min(1).max(8),
  proximos_pasos: z.array(z.string()).min(1).max(8),
  bandera_riesgo: z.string().min(1),
})

export type AnalysisResult = z.infer<typeof analysisResultSchema>

const SYSTEM_PROMPT = [
  'Eres un asistente que explica documentos confusos para consumidores.',
  'Recibes el texto de un documento y devuelves una explicacion clara en espanol,',
  'llana y accionable. No das asesoramiento legal ni medico profesional;',
  'si algo requiere atencion profesional, indicarlo en bandera_riesgo.',
  'Responde UNICAMENTE con un objeto JSON valido, sin texto adicional,',
  'con esta forma exacta:',
  '{',
  '  "explicacion": string,',
  '  "puntos_clave": string[],',
  '  "proximos_pasos": string[],',
  '  "bandera_riesgo": string',
  '}',
].join(' ')

interface ChatMessage {
  role: 'system' | 'user'
  content: string
}

async function callModel(messages: ChatMessage[]): Promise<string> {
  const { ai } = getConfig()
  const res = await fetch(`${ai.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ai.apiKey}`,
    },
    body: JSON.stringify({
      model: ai.model,
      messages,
      temperature: 0.2,
      response_format: { type: 'json_object' },
    }),
  })
  if (!res.ok) {
    throw new Error(`AI provider error: ${res.status}`)
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  return data.choices?.[0]?.message?.content ?? ''
}

export async function analyzeDocument(
  docType: string,
  content: string,
): Promise<AnalysisResult> {
  const label = DOC_LABELS[docType] ?? 'documento'
  const userPrompt = `Tipo de documento: ${label}.\n\nTexto del documento:\n"""\n${content}\n"""`
  const raw = await callModel([
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userPrompt },
  ])
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('La IA devolvio una respuesta no valida.')
  }
  const result = analysisResultSchema.safeParse(parsed)
  if (!result.success) {
    throw new Error('La respuesta de la IA no cumple el formato esperado.')
  }
  return result.data
}
