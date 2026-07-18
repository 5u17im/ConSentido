# Flujo local (desarrollo y prueba)

Guia para arrancar DecodificaTuDocumento en tu maquina. El proveedor de
IA por defecto es NVIDIA NIM, pero esta guia usa Google Gemini (ver abajo).

## 1. Prerrequisitos
- Node.js 22 o superior
- Una API key de IA (NVIDIA NIM o Google Gemini)
- Una cuenta de Stripe en modo test (para el pago real)

## 2. Configurar el entorno
```bash
cp .env.example .env
```
Edita .env. Dos opciones de IA (compatible OpenAI):

### Opcion A - NVIDIA NIM (por defecto en el codigo)
```
AI_API_KEY=nvapi-...
AI_MODEL=meta/llama-3.1-8b-instruct
AI_BASE_URL=https://integrate.api.nvidia.com/v1
```

### Opcion B - Google Gemini (endpoint OpenAI-compatible)
Key en https://aistudio.google.com/apikey
```
AI_API_KEY=AQ.Ab8...   (o AIza...)
AI_MODEL=gemini-2.5-flash
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
```
Modelos Gemini verificados como funcionan con este endpoint:
- gemini-2.5-flash
- gemini-3.1-flash-lite
- gemini-3.5-flash

Notas Gemini:
- El codigo normalize el slash final de AI_BASE_URL, asi que puedes
  ponerlo con o sin "/" al final.
- Algunos modelos Gemini devuelven el JSON envuelto en markdown
  (```json ... ```); el parser lo extrae de forma robusta.
- No se usa response_format con Gemini (el codigo reintenta sin el si
  el provider lo rechaza con 400/404).

Stripe (modo test):
```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID=price_...
```
El resto puede quedar con valores por defecto. SESSION_SECRET debe ser
una frase larga y aleatoria (>= 32 chars).

## 3. Instalar y arrancar
```bash
npm install
npm run build
# Arranque simple (Windows):
pwsh -File run-server.ps1
# O bien:
node dist/server.js
```
El servidor escucha en http://localhost:3000

Nota: en Windows el arranque directo con `node dist/server.js` requiere
que el directorio de la base de datos (./data) exista; el codigo ya lo
crea automaticamente. El entrypoint usa un check de isMain tolerante a
mayusculas/minusculas de ruta en Windows.

## 4. Probar el flujo sin pagar (modo dev)
En desarrollo el codigo OTP se imprime en la consola del servidor,
no se envia por email (ver src/lib/email.ts).

1. Abre http://localhost:3000
2. Pon tu correo y pulsa "Enviar codigo"
3. Copia el codigo que aparece en la consola: `[dev] OTP for ...: ABC123`
4. Pegalo y pulsa "Confirmar"
5. Elige tipo de documento, pega un texto y pulsa "Analizar y pagar"
6. La IA (Gemini/NIM) analiza y guarda el resultado. Luego vas a
   Stripe (modo test). Usa la tarjeta de prueba: 4242 4242 4242 4242
7. Tras el pago, Stripe redirige a /result y el webhook marca el
   analisis como pagado.

## 5. Probar la API directamente (sin frontend)
```bash
# 1. Pedir OTP
curl -X POST localhost:3000/api/auth/request \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}'
# Copia el codigo de la consola

# 2. Verificar y obtener token
TOKEN=$(curl -X POST localhost:3000/api/auth/verify \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","code":"ABC123"}' | python -c "import sys,json;print(json.load(sys.stdin)['token'])")

# 3. Analizar (docType "auto" lo detecta solo; requiere IA configurada)
curl -X POST localhost:3000/api/analyze \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"docType":"auto","content":"RECIBO FARMACIA total $12000. Cargo envio $3500 no informado. Vence 2026-07-20 o recargo 10%."}'
# Devuelve: {"ok":true,"analysisId":"...","paid":false}

# 4. Crear sesion de pago (requiere Stripe test)
curl -X POST localhost:3000/api/checkout \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"analysisId":"<id anterior>"}'
# Devuelve: {"ok":true,"url":"https://checkout.stripe.com/...","sessionId":"..."}

# 5. Suscribirse (tras 3 gratis, el analyze devuelve 402 upgrade)
curl -X POST localhost:3000/api/subscribe \
  -H "Authorization: Bearer $TOKEN"
# Devuelve: {"ok":true,"url":"https://checkout.stripe.com/...","sessionId":"..."}

# 6. Historial y alertas
curl localhost:3000/api/history -H "Authorization: Bearer $TOKEN"
curl localhost:3000/api/alerts -H "Authorization: Bearer $TOKEN"
```

## 6. Verificar salud
```bash
curl localhost:3000/api/health
# {"status":"ok"}
```

## 7. Notas de seguridad
- Cabeceras de seguridad (CSP, HSTS, nosniff, X-Frame, referrer) en
  todas las respuestas, incluida la raiz.
- Rate limiting por IP y por usuario.
- No se persiste el texto original del documento del usuario (solo el
  resultado estructurado).
- La unica desviacion de ASVS L3 es la falta de MFA; documentada en
  docs/security/asvs-l3.md con controles mitigantes.
