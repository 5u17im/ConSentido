# Architecture Decisions

Decisiones técnicas para DecodificaTuDocumento. Mantener simple y mantenible
por una sola persona (~5h/semana tras launch).

## Componentes
- **Web (estática + islas)**: landing, subida de documento, resultado.
  HTML/CSS/JS vanilla. Sin framework pesado. CSS con variables de tema
  funcionales (ver `docs/design.md` cuando exista).
- **API (`/api`)**: un servicio. Endpoints mínimos:
  - `POST /analyze` — recibe texto/archivo, devuelve explicación estructurada.
  - `POST /checkout` — crea sesión de pago Stripe.
  - `GET /health` — estado.
- **IA (capa `lib/ai`)**: prompt fijo, salida JSON (explicación, puntos clave,
  próximos pasos, banderas de riesgo). Sin lógica de negocio en el prompt.
- **Datos (`lib/db`)**: SQLite en dev, Postgres serverless en prod.
  Solo: análisis (id, user_id, tipo_doc, resultado, created_at),
  usuarios (id, email, stripe_customer_id).
- **Pagos**: Stripe Checkout. Webhook para marcar análisis como pagado.

## Seguridad (ver docs/security/asvs-l3.md)
- Validación de entrada en el borde (límite de tamaño, tipo, sanitización).
- Rate limiting por IP y por usuario.
- Secrets en variables de entorno, nunca en código.
- Logs sin PII (no guardar contenido del documento del usuario en claro
  más de lo necesario; se puede no persistir el texto original).
- Cabeceras de seguridad (CSP, HSTS, X-Content-Type-Options, etc.).
- Sesiones: se decide en spec/plan. Nota: ASVS L3 pide MFA/hardware auth;
  ver desviación documentada en `docs/security/asvs-l3.md`.

## Despliegue
- Frontend: Cloudflare Pages (gratis).
- API: Fly.io / Cloudflare Workers (según lenguaje elegido).
- CI: lint + tests + scan de dependencias en cada push.
