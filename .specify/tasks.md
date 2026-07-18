# Tasks — DecodificaTuDocumento

Dependency-ordered. Cada tarea es pequeña y testeable de forma aislada.
No implementar fuera de esta lista.

## Phase 1 — Foundation
- [ ] T1.1 Inicializar repo con package.json, tsconfig, estructura `api/`, `web/`.
- [ ] T1.2 Configurar GitHub Actions: lint + test + `npm audit` + secret scan.
- [ ] T1.3 Definir `config.ts` para variables de entorno (STRIPE_*, AI_KEY, DB_URL).

## Phase 2 — Data
- [ ] T2.1 Esquema DB: tabla `users` (id, email, stripe_customer_id, created_at).
- [ ] T2.2 Esquema DB: tabla `analyses` (id, user_id, doc_type, result_json, paid, created_at).
- [ ] T2.3 Migración inicial (SQLite dev / Postgres prod) + script de seed mínimo.

## Phase 3 — Auth (desviación ASVS documentada)
- [ ] T3.1 Generar OTP de un solo uso, expiráción ≤10 min, almacenado hash.
- [ ] T3.2 Enviar OTP por email (SMTP/servicio transaccional).
- [ ] T3.3 Verificar OTP → crear sesión cookie HttpOnly + Secure + SameSite.
- [ ] T3.4 Logout + rotación de session id (ASVS V3).

## Phase 4 — Security middleware (ASVS)
- [ ] T4.1 Middleware `securityHeaders`: CSP, HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy.
- [ ] T4.2 Middleware `rateLimit` por IP y por cuenta (ASVS V13).
- [ ] T4.3 `validate.ts`: límite de tamaño (p.ej. 50KB), tipo permitido, sanitización de entrada.

## Phase 5 — AI layer
- [ ] T5.1 `ai.ts`: prompt fijo (rol + formato JSON: explicacion, puntos_clave, proximos_pasos, bandera_riesgo).
- [ ] T5.2 Parseo y validación de salida JSON (schema). Reintento solo si malformado.
- [ ] T5.3 No enviar PII innecesaria a logs; no persistir texto original si no requerido.

## Phase 6 — API endpoints
- [ ] T6.1 `POST /analyze` (auth + validación + llama IA + guarda análisis como no-pagado).
- [ ] T6.2 `POST /checkout` (crea Stripe Checkout, asocia analysis_id).
- [ ] T6.3 `POST /webhook` (verifica firma Stripe, marca análisis paid).
- [ ] T6.4 `GET /health` y `GET /history` (solo análisis del usuario).

## Phase 7 — Frontend (skill design-guidelines)
- [ ] T7.1 Landing: una frase de valor + CTA claro.
- [ ] T7.2 Pantalla de entrada: pegar texto / subir archivo (validación cliente).
- [ ] T7.3 Pantalla de resultado: secciones claras (Explicación / Puntos / Pasos / Riesgo).
- [ ] T7.4 Historial de análisis del usuario + descargo de responsabilidad visible.

## Phase 8 — Hardening & ship
- [ ] T8.1 Errores genéricos al usuario; logging sin PII (ASVS V7/V8).
- [ ] T8.2 Correr skill `security-review` y cerrar ✅ en `asvs-l3.md`.
- [ ] T8.3 Deploy (Cloudflare Pages + Fly/Workers) + `ship-checklist`.
- [ ] T8.4 Test de pago real $1 + análisis end-to-end.
- [ ] T8.5 Plan de distribución mes 1 (Reddit/Discord/Reels, sin ads).
