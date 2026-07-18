# Specification — DecodificaTuDocumento

## Problema
Las personas reciben documentos con jerga (recibos médicos, ofertas de trabajo,
cartas de desalojo, denegaciones de seguro) y no entienden qué significan ni
qué hacer. Eso genera estrés y pérdida de oportunidades (p.ej. no apelar un
cargo erroneo).

## Usuario objetivo
Consumidor individual en un momento de confusión/estres. No empresas.
Alcance inicial: 1–2 tipos de documento (empezar por recibos médicos y
ofertas de trabajo), expandir según demanda.

## Qué construir (WHAT, no HOW)
1. **Entrada**: el usuario pega texto o sube un archivo (PDF/txt, límite pequeño).
2. **Procesamiento**: la app produce una explicación en lenguaje claro con:
   - Explicación general (qué es este documento y qué está pasando).
   - Puntos clave (importes, plazos, riesgos).
   - Próximos pasos accionables (qué puede hacer el usuario).
   - Bandera de riesgo (si algo requiere atención urgente).
3. **Salida**: resultado legible en pantalla, con opción de copiar/descargar.
4. **Pago**: el análisis se ejecuta tras confirmación de pago (Stripe).
   Pago por análisis o suscripción ligera mensual.
5. **Cuenta ligera**: email + enlace mágico (sin MFA, ver desviación ASVS).
   Historial de análisis del usuario.

## Fuera de alcance (MVP)
- No asesoramiento legal médico real (descargo de responsabilidad claro).
- No integración con proveedores (portal del paciente, etc.).
- No multiidioma complejo (empezar en español; inglés después).

## Criterios de éxito
- Usuario obtiene explicación útil en < 2 minutos tras el pago.
- 10–20 usuarios pagantes en el primer mes vía distribución orgánica.
- 99%+ margen en coste de IA por análisis.
- Cero incidentes de seguridad (sin fuga de PII, sin abuso de API).
