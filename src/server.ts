import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { readFile } from 'node:fs/promises'
import { getConfig } from './config.js'
import { securityHeaders } from './middleware/securityHeaders.js'
import { rateLimit } from './middleware/rateLimit.js'
import { validateAnalyzeBody } from './middleware/validate.js'
import {
  createAnalysis,
  getAnalysisById,
  getUserById,
  listAnalysesForUser,
  markAnalysisPaid,
  setAnalysisResult,
} from './db.js'
import {
  createSessionToken,
  generateOtp,
  getOrCreateUser,
  verifyOtp,
  verifySessionToken,
} from './auth.js'
import { sendOtpEmail } from './lib/email.js'
import { analyzeDocument } from './lib/ai.js'
import { createCheckoutSession, getStripe } from './lib/stripe.js'

function authMiddleware(c: any, next: () => any) {
  const ctx: any = c
  const token = c.req.header('authorization')?.replace('Bearer ', '')
  const userId = verifySessionToken(token)
  if (!userId) {
    return c.json({ error: 'No autenticado.' }, 401)
  }
  const user = getUserById(userId)
  if (!user) {
    return c.json({ error: 'No autenticado.' }, 401)
  }
  ctx.set('userId', userId)
  ctx.set('userEmail', user.email)
  return next()
}

export function createApp() {
  const app = new Hono()

  app.use(securityHeaders)
  app.use('/api/*', cors({ origin: getConfig().stripe.successUrl }))

  app.get('/api/health', (c) => c.json({ status: 'ok' }))

  const staticFile = (relPath: string, contentType: string) => async (c: any) => {
    try {
      const data = await readFile(relPath)
      return c.body(data, 200, { 'Content-Type': contentType })
    } catch {
      return c.body('Not found', 404)
    }
  }
  app.get('/styles.css', staticFile('web/styles.css', 'text/css'))
  app.get('/app.js', staticFile('web/app.js', 'text/javascript'))
  app.get('/', staticFile('web/index.html', 'text/html'))

  app.post('/api/auth/request', rateLimit(), async (c) => {
    const body = await c.req.json().catch(() => null)
    const email = String(body?.email ?? '').toLowerCase().trim()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return c.json({ error: 'Email invalido.' }, 400)
    }
    getOrCreateUser(email)
    const code = generateOtp(email)
    await sendOtpEmail(email, code)
    return c.json({ ok: true, message: 'Codigo enviado.' })
  })

  app.post('/api/auth/verify', rateLimit(), async (c) => {
    const body = await c.req.json().catch(() => null)
    const email = String(body?.email ?? '').toLowerCase().trim()
    const code = String(body?.code ?? '')
    if (!verifyOtp(email, code)) {
      return c.json({ error: 'Codigo invalido o expirado.' }, 401)
    }
    const user = getOrCreateUser(email)
    const token = createSessionToken(user.id)
    return c.json({ ok: true, token })
  })

  app.post('/api/analyze', authMiddleware, rateLimit(), async (c) => {
    const body = await c.req.json().catch(() => null)
    const validation = validateAnalyzeBody(body)
    if (!validation.ok) {
      return c.json({ error: validation.error }, 400)
    }
    const userId = (c as any).get('userId') as string
    const analysis = createAnalysis(userId, validation.value.docType)
    try {
      const result = await analyzeDocument(validation.value.docType, validation.value.content)
      setAnalysisResult(analysis.id, JSON.stringify(result))
    } catch (err) {
      console.error('analyze failed:', err)
      return c.json({ error: 'No se pudo analizar el documento. Intenta mas tarde.' }, 502)
    }
    return c.json({ ok: true, analysisId: analysis.id, paid: false })
  })

  app.post('/api/checkout', authMiddleware, rateLimit(), async (c) => {
    const body = await c.req.json().catch(() => null)
    const analysisId = String(body?.analysisId ?? '')
    const analysis = getAnalysisById(analysisId)
    if (!analysis || analysis.user_id !== ((c as any).get('userId') as string)) {
      return c.json({ error: 'Analisis no encontrado.' }, 404)
    }
    const session = await createCheckoutSession(analysisId, (c as any).get('userEmail') as string)
    return c.json({ ok: true, url: session.url, sessionId: session.id })
  })

  app.post('/api/webhook', async (c) => {
    const signature = c.req.header('stripe-signature') ?? ''
    const payload = await c.req.text()
    let event: any
    try {
      event = getStripe().webhooks.constructEvent(
        payload,
        signature,
        getConfig().stripe.webhookSecret,
      )
    } catch {
      return c.json({ error: 'Firma invalida.' }, 400)
    }
    if (event.type === 'checkout.session.completed') {
      const analysisId = event.data.object.metadata?.analysis_id
      if (analysisId) markAnalysisPaid(analysisId)
    }
    return c.json({ received: true })
  })

  app.get('/api/history', authMiddleware, (c) => {
    const userId = (c as any).get('userId') as string
    const items = listAnalysesForUser(userId).map((a) => ({
      id: a.id,
      docType: a.doc_type,
      paid: Boolean(a.paid),
      createdAt: a.created_at,
    }))
    return c.json({ ok: true, items })
  })

  app.get('/api/result/:id', authMiddleware, (c) => {
    const id = c.req.param('id')
    const analysis = getAnalysisById(id)
    const userId = (c as any).get('userId') as string
    if (!analysis || analysis.user_id !== userId) {
      return c.json({ error: 'No encontrado.' }, 404)
    }
    return c.json({
      ok: true,
      paid: Boolean(analysis.paid),
      result: analysis.result_json ? JSON.parse(analysis.result_json) : null,
    })
  })

  return app
}

const isMain =
  process.argv[1] !== undefined &&
  (import.meta.url === `file://${process.argv[1]}` ||
    import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` ||
    import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/')))
if (isMain) {
  const app = createApp()
  const port = getConfig().port
  console.log(`Listening on :${port}`)
  await (async () => {
    const { serve } = await import('@hono/node-server')
    serve({ port, fetch: app.fetch })
  })()
}
