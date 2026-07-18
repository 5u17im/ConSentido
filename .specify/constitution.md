# Constitution — DecodificaTuDocumento

Principios rectores que toda fase posterior (spec, plan, tasks, implement)
debe respetar. Evaluados en cada paso.

## 1. Calidad y mantenibilidad
- Sin código spaghetti: arquitectura por capas (UI / API / lib / db).
  La lógica de negocio NO vive en la UI ni en los prompts.
- Funciones pequeñas y con nombre claro. Un propósito por módulo.
- Todo cambio notable se documenta en `/docs`.

## 2. Seguridad (ASVS L3, con desviación documentada)
- Cumplir OWASP ASVS v5.0 Nivel 3 en todos los capítulos aplicables.
- La única desviación permitida es MFA/hardware-auth (ver
  `docs/security/asvs-l3.md`), compensada con controles mitigantes.
- Secrets solo en variables de entorno. Validación de entrada en el borde.
- Sin persistencia innecesaria de PII (texto del documento del usuario).

## 3. Experiencia de usuario (sin vibecode)
- Diseño sencillo, legible, una acción principal por pantalla.
- Colores funcionales que guíen, no decorativos (ver skill `design-guidelines`).
- Lenguaje plano; el usuario entiende el resultado en <1 minuto.

## 4. Producto y negocio
- MVP enfocado: subir/pegar documento → explicación clara + próximos pasos.
- Monetización desde el día 1 (Stripe). Pago por análisis o suscripción ligera.
- Objetivo mes 1: 10–20 usuarios pagantes con distribución orgánica (sin ads).

## 5. Rendimiento y coste
- Infraestructura ~$0–20/mes. IA: prompt fijo, salida estructurada, sin
  reprocesamiento innecesario (margen ~99%).
- Tiempo a primer valor < 5 minutos desde el signup.

## 6. Desarrollo dirigido por especificación
- Usar Spec Kit: constitution → specify → clarify → plan → checklist →
  tasks → analyze → implement → converge.
- No implementar fuera de `tasks.md`. No añadir features no solicitadas.
