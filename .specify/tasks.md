# Tasks  - ConSentido (by Nothing Sense)

Dependency-ordered. Cada tarea es pequena y testeable de forma aislada.

## Phase 1  - Foundation (completada)
- [x] T1.1 Repo con package.json, tsconfig, src/, web/.
- [x] T1.2 GitHub Actions: lint + test + audit.
- [x] T1.3 config.ts con variables de entorno.

## Phase 2  - Data (completada)
- [x] T2.1 Tabla users (id, email, stripe_customer_id, plan, analysis_count, created_at).
- [x] T2.2 Tabla analyses (id, user_id, doc_type, result_json, paid, verdict, risk_amount, deadline, doc_title, created_at).
- [x] T2.3 Migracion SQLite con ALTER para columnas nuevas.

## Phase 3  - Auth (completada, desviacion ASVS documentada)
- [x] T3.1 OTP unico, expira 10 min, hash.
- [x] T3.2 OTP por email (modo dev: consola).
- [x] T3.3 Sesion firmada Bearer token.

## Phase 4  - Security middleware (completada)
- [x] T4.1 securityHeaders (CSP, HSTS, nosniff, X-Frame, Referrer).
- [x] T4.2 rateLimit por IP y cuenta.
- [x] T4.3 validate.ts (tamano, tipo permitido).

## Phase 5  - AI layer (completada)
- [x] T5.1 ai.ts prompt con veredicto, sobrecosto, plantillas.
- [x] T5.2 Parseo/validacion JSON robusto (markdown fences).
- [x] T5.3 Sin PII en logs; no persistir texto original.

## Phase 6  - API endpoints (completada)
- [x] T6.1 POST /analyze (auth + validacion + IA + guarda no-pagado).
- [x] T6.2 POST /checkout (Stripe Checkout).
- [x] T6.3 POST /webhook (firma Stripe, marca paid + suscripcion).
- [x] T6.4 GET /health, /history, /result.
- [x] T6.5 GET /alerts (recargos/vencimientos proximos).
- [x] T6.6 POST /subscribe (suscripcion mensual).

## Phase 7  - Frontend (completada, glassmorphism + branding)
- [x] T7.1 Header ConSentido + byline Nothing Sense.
- [x] T7.2 Entrada: pegar texto / subir .txt/.pdf + autodeteccion tipo.
- [x] T7.3 Resultado: veredicto, monto en riesgo, por que abusivo, plantillas copiar, descargar.
- [x] T7.4 Historial con chips + cuenta atras; alertas en portada.
- [x] T7.5 Modal upgrade freemium (3 gratis -> suscripcion).
- [x] T7.6 Footer firma Nothing Sense.

## Phase 8  - Hardening & ship (completada)
- [x] T8.1 Errores genericos; logging sin PII.
- [x] T8.2 security-review cerrado en asvs-l3.md.
- [x] T8.3 Deploy docs + ship-checklist.
- [ ] T8.4 Test de pago real $1 + analisis end-to-end (requiere Stripe test keys).
- [ ] T8.5 Distribucion mes 1 (Reddit/Discord/Reels, sin ads).

## Phase 9  - Mejora continua (pendiente)
- [ ] T9.1 Extraer texto de PDF con pdf-parse (hoy usa file.text()).
- [ ] T9.2 OCR para imagenes de recibos.
- [ ] T9.3 Edicion de doc_title por el usuario.
- [ ] T9.4 Comparar dos analisis (ej. dos ofertas).
- [ ] T9.5 Webhook de Stripe en entorno real (ngrok/tunel).
