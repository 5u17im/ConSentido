import { z } from 'zod'
import { getConfig } from '../config.js'

export const DOC_LABELS: Record<string, string> = {
  medical_bill: 'recibo medico',
  job_offer: 'oferta de trabajo',
  utility_bill: 'factura de servicio (luz, agua, gas, internet, telefono)',
  contract: 'contrato (alquiler, servicio, membresia)',
  bank_charge: 'recargo o comision bancaria',
  suspicious_message: 'mensaje sospechoso (SMS, WhatsApp, correo de estafa)',
}

export const analysisResultSchema = z.object({
  veredicto: z.enum(['ok', 'atencion', 'riesgo']),
  explicacion: z.string().min(1),
  puntos_clave: z.array(z.string()).min(1).max(8),
  proximos_pasos: z.array(z.string()).min(1).max(8),
  bandera_riesgo: z.string().min(1),
  monto_en_riesgo: z.number().nullable(),
  por_que_abusivo: z.string().nullable(),
  fecha_limite: z.string().nullable(),
  resumen_ejecutivo: z.string().min(1),
  plantillas_accion: z
    .array(z.object({ titulo: z.string().min(1), texto: z.string().min(1) }))
    .min(1)
    .max(4),
})

export type AnalysisResult = z.infer<typeof analysisResultSchema>

const SYSTEM_PROMPT = [
  'Eres ConSentido, un asistente que protege a consumidores frente a documentos',
  'y mensajes confusos. Recibes el texto de un documento y devuelves un analisis',
  'claro en espanol, llano y accionable.',
  'Tu objetivo principal es DETECTAR si el usuario esta perdiendo o va a perder',
  'dinero: sobrecostos, cargos ocultos, comisiones abusivas, clausulas leoninas,',
  'estafas o recargos por pagar tarde. Cuando encuentres un monto en riesgo,',
  'estimalo en la moneda local y explicas POR QUE es abusivo o inusual.',
  'Si no hay riesgo, dilo claramente y explica el documento igualmente.',
  'No das asesoramiento legal ni medico profesional; si algo requiere atencion',
  'profesional, indicarlo en bandera_riesgo.',
  'Responde UNICAMENTE con un objeto JSON valido, sin texto adicional, con:',
  '{',
  '  "veredicto": "ok" | "atencion" | "riesgo",',
  '  "explicacion": string,',
  '  "puntos_clave": string[],',
  '  "proximos_pasos": string[],',
  '  "bandera_riesgo": string,',
  '  "monto_en_riesgo": number | null,',
  '  "por_que_abusivo": string | null,',
  '  "fecha_limite": string | null,',
  '  "resumen_ejecutivo": string,',
  '  "plantillas_accion": [{"titulo": string, "texto": string}]',
  '}',
  'Reglas: monto_en_riesgo es el dinero estimado en riesgo (numero) o null.',
  'por_que_abusivo explica por que es abusivo/sobrecosto o null si no aplica.',
  'fecha_limite es una fecha ISO (YYYY-MM-DD) de vencimiento o recargo, o null.',
  'plantillas_accion son textos listos para copiar (responder, reclamar, bloquear).',
].join(' ')

interface ChatMessage {
  role: 'system' | 'user'
  content: string
}

async function callModel(messages: ChatMessage[]): Promise<string> {
  const { ai } = getConfig()
  const baseUrl = ai.baseUrl.replace(/\/+$/, '')
  const buildBody = (withJsonFormat: boolean) =>
    JSON.stringify({
      model: ai.model,
      messages,
      temperature: 0.2,
      ...(withJsonFormat ? { response_format: { type: 'json_object' } } : {}),
    })

  const tryRequest = async (withJsonFormat: boolean): Promise<Response> =>
    fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ai.apiKey}`,
      },
      body: buildBody(withJsonFormat),
    })

  let res = await tryRequest(false)
  if (!res.ok && (res.status === 400 || res.status === 404)) {
    res = await tryRequest(true)
  }
  if (!res.ok) {
    throw new Error(`AI provider error: ${res.status}`)
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  return data.choices?.[0]?.message?.content ?? ''
}

function parseJsonRobust(raw: string): unknown {
  const trimmed = raw.trim()
  try {
    return JSON.parse(trimmed)
  } catch {
    // Algunos proveedores envuelven el JSON en markdown: ```json ... ```
    const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
    if (fence && fence[1]) return JSON.parse(fence[1])
    // O hay texto suelto alrededor del objeto JSON
    const start = trimmed.indexOf('{')
    const end = trimmed.lastIndexOf('}')
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1))
    }
    throw new Error('Respuesta no es JSON valido.')
  }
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
    parsed = parseJsonRobust(raw)
  } catch {
    throw new Error('La IA devolvio una respuesta no valida.')
  }
  const result = analysisResultSchema.safeParse(parsed)
  if (!result.success) {
    throw new Error('La respuesta de la IA no cumple el formato esperado.')
  }
  return result.data
}

const CLASSIFY_PROMPT =
  'Clasifica el texto en uno de estos tipos y responde SOLO la palabra clave:' +
  ' medical_bill, job_offer, utility_bill, contract, bank_charge, suspicious_message.' +
  ' Si no encaja en ninguno, responde "contract".'

export async function classifyDocType(content: string): Promise<string> {
  const raw = await callModel([
    { role: 'system', content: CLASSIFY_PROMPT },
    { role: 'user', content: `Texto:\n"""\n${content}\n"""` },
  ])
  const key = raw.trim().toLowerCase().replace(/[^a-z_]/g, '')
  return DOC_LABELS[key] ? key : 'contract'
}
