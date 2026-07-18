# Implementation Plan — DecodificaTuDocumento

## Stack (elegido según constitution)
- **Frontend**: HTML + CSS + JS vanilla. Sin framework. Un solo CSS con
  variables de tema funcionales (ver skill `design-guidelines`).
  Hosting: Cloudflare Pages (gratis).
- **Backend/API**: Node.js (TypeScript) con un framework mínimo (p.ej. Hono
  o Express). Hosting: Fly.io o Cloudflare Workers.
- **IA**: proveedor tipo Anthropic/OpenAI con prompt fijo y salida JSON
  estructurada (schema). Capa `lib/ai.ts` aislada.
- **Datos**: SQLite en dev; Postgres serverless (p.ej. Neon) en prod.
  ORM ligero (Drizzle/Prisma). Tablas: `users`, `analyses`.
- **Pagos**: Stripe Checkout + Webhook para marcar análisis pagado.
- **Auth**: email + enlace mágico OTP (único factor, desviación ASVS L3
  documentada). Sesión por cookie HttpOnly + Secure + SameSite.
- **CI**: GitHub Actions — lint, tests, `npm audit`, scan de secretos.

## Arquitectura (capas)
```
web/                 # estáticos: landing, upload, result
api/
  src/
    routes/          # /analyze, /checkout, /webhook, /health
    lib/
      ai.ts          # prompt + parseo estructurado
      db.ts          # conexión + queries
      auth.ts        # enlace mágico OTP
      validate.ts    # validación de entrada (borde)
    middleware/
      rateLimit.ts
      securityHeaders.ts
    config.ts        # env vars
```

## Tareas resumen (detalle en tasks.md)
1. Scaffold repo + CI.
2. Capa de datos: esquema users/analyses + migración.
3. Auth enlace mágico (OTP email, rate limit, expiración).
4. Middleware: cabeceras seguras + rate limiting (ASVS V10/V13).
5. Capa IA: prompt fijo + parseo JSON + validación de salida.
6. Endpoint `/analyze` (validación borde, sin PII persistente innecesaria).
7. Stripe: `/checkout` + `/webhook` + marcar pagado.
8. Frontend: landing, upload, resultado, historial (skill design-guidelines).
9. Hardening ASVS: errores genéricos, CSP, HSTS, scan deps.
10. Deploy + `ship-checklist` + distribución mes 1.

## Riesgos
- Abuso de API de IA → rate limit + pago previo.
- Fuga de PII → no persistir texto original; logs sin PII.
- Coste → prompt fijo, salida acotada, sin reintentos ciegos.
