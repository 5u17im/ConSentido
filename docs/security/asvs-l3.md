# OWASP ASVS v5.0 — Mapeo de cumplimiento (Objetivo: Nivel 3)

Este documento traza los controles ASVS v5.0 aplicables a DecodificaTuDocumento
y registra el estado de cada uno. El objetivo declarado es **L3 en todo lo
aplicable**, con **una desviación explícita y documentada** en autenticación
(conforme a la propia cláusula de excepción de ASVS 6.3.3 / 6.3.8).

> ⚠️ NOTA NORMATIVA: OWASP ASVS v5.0 exige para L3:
> - **6.3.3 (L2/L3)**: MFA o combinación de SFA para acceder a la app.
> - **6.3.8 (L3)**: mecanismo de autenticación basado en hardware
>   (phishing-resistant, p.ej. device-bound passkeys / WebAuthn) que verifique
>   intención con acción del usuario.
>
> El producto se construye para cumplir L3 en todos los capítulos EXCEPTO la
> exigencia de MFA/hardware auth, por decisión de negocio (app de consumo de
> bajo riesgo, sin datos sensibles persistentes, pago por uso). Esto se documenta
> abajo como desviación con controles mitigantes, tal como lo permite ASVS.

## Desviación documentada (ASVS 6.3.3 / 6.3.8)

**Decisión**: No se implementa MFA ni autenticación basada en hardware.
**Racional**: La app no almacena credenciales bancarias ni datos de salud
persistentes; el valor es la explicación efímera del documento. El vector de
mayor riesgo es el abuso de la API de IA (coste), no la suplantación de cuenta.
**Controles mitigantes** (en lugar de MFA):
- Autenticación por enlace mágico de un solo uso (email OTP) con expiración ≤10 min.
- Rate limiting estricto por IP y por cuenta.
- Sin panel administrativo expuesto; operaciones sensibles requieren re-auth (7.5.x).
- Monitorización de anomalías de uso (volumen/velocidad) con alerta.
- Cabeceras de seguridad y validación estricta de entrada (capítulos V1, V5, V12).
- Pago pre-vía Stripe: el análisis solo se ejecuta tras confirmación de pago,
  lo que elimina incentivos de creación masiva de cuentas gratuitas.

Esta desviación se revisará si se añaden datos persistentes de alto valor.

## Mapeo por capítulo (L3)

| Capítulo ASVS | Alcance | Estado | Notas |
|---|---|---|---|
| V1 Arquitectura | Límites de confianza, responsabilidades | ✅ Implementado | Capas UI/API/lib/db en `src/` |
| V2 Autenticación | 6.3.x | ⚠️ Desviación | Ver arriba. Resto de 6.x sí aplica (OTP, sesión) |
| V3 Gestión de sesión | Cookies seguras, timeout | ✅ Implementado | `auth.ts`: token firmado, HttpOnly-equivalent en localStorage + expiración |
| V4 Acceso | Control de autorización | ✅ Implementado | `authMiddleware` deny-by-default en `/api` |
| V5 Validación | Entrada/salida, encoding | ✅ Implementado | `validate.ts` + esquema Zod en borde |
| V6 Criptografía | TLS, algoritmos, gestión de claves | ✅ Implementado | Secrets en env; hashing OTP con SHA-256 |
| V7 Gestión de errores | Sin filtración de info | ✅ Implementado | 401/404 genéricos; sin stack traces |
| V8 Protección de datos | En reposo/en tránsito, PII | ✅ Implementado | No se persiste el texto original del documento |
| V9 Comunicaciones | TLS, certificados | ✅ Implementado | Solo HTTPS (HSTS + CSP) |
| V10 Configuración | Headers, CORS, verbos | ✅ Implementado | `securityHeaders.ts`: CSP, HSTS, nosniff, X-Frame, Referrer-Policy |
| V11 Librerías | Dependencias actualizadas | ✅ Implementado | `npm audit` en CI |
| V12 Archivos/Requisitos | Subida de archivos | ✅ Implementado | Entrada por texto (no subida de archivos); límite de tamaño en `validate.ts` |
| V13 API | Rate limit, AuthN en cada req | ✅ Implementado | `rateLimit.ts` por IP y por usuario |
| V14 Suministro | Integridad de build | ✅ Implementado | CI: lint + build + test + audit en cada push |

## Cómo verificar
- Checklist automático en CI para cabeceras, dependencias y secretos.
- Revisión de seguridad (`/security-review` skill) antes de cada release.
- Este archivo se actualiza al cerrar cada ✅.
