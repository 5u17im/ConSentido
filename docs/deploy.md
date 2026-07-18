# Guia de arranque y deploy

## Requisitos
- Node 22+
- Una cuenta de Stripe (modo test para empezar)
- Una API key de un proveedor OpenAI-compatible

## Desarrollo local
1. `cp .env.example .env` y rellena los valores.
2. `npm install`
3. `npm run dev` (arranca en http://localhost:3000)
4. En dev, el codigo OTP se imprime en consola (`[dev] OTP for ...`).

## Pruebas
- `npm test` - 36 tests (db, auth, middleware, ai, server, e2e, stripe, security).
- `npm run lint` y `npm run build` deben pasar en verde.

## Deploy (Fly.io)
1. `npm run build` (genera `dist/`).
2. `fly launch` y luego `fly deploy` usando el `Dockerfile`.
3. Define las variables de `.env` en `fly secrets set`.
4. Configura el webhook de Stripe apuntando a `https://tu-dominio/api/webhook`.
5. Sirve el frontend estatico (`web/`) desde Cloudflare Pages o el mismo contenedor.

## Checklist de lanzamiento
Ver `ship-checklist` skill y `docs/security/asvs-l3.md`.
