# DecodificaTuDocumento — Plan de Producto y Desarrollo

Aplicación web que convierte documentos confusos y de alto estrés (recibos médicos,
ofertas de trabajo, cartas de desalojo, denegaciones de seguro) en explicaciones
claras en lenguaje natural + próximos pasos accionables, usando IA.

## Objetivo de negocio
- Conseguir 10–20 usuarios pagantes en el primer mes.
- Inversión mínima: ~$15 dominio + infraestructura $0–20/mes.
- Modelo: pago por análisis ($7–19) o suscripción mensual ligera.
- Distribución: comunidades (Reddit, Discord, TikTok/Reels mostrando antes/después).
  Sin publicidad pagada.

## Principios de diseño (NO vibecode)
- Diseño sencillo, claro, legible. Colores funcionales que guíen al usuario
  (no neón, no gradientes arbitrarios).
- Jerarquía visual clara: una acción principal por pantalla.
- Sin código spaghetti: arquitectura por capas, funciones pequeñas, sin lógica
  de negocio en la UI.
- Documentación primera: todo decisiones y flujos quedan en `/docs`.

## Stack técnico (decidido en plan.md)
- Frontend: HTML/CSS/JS vanilla o framework ligero (sin sobre-ingeniería).
- Backend: API en Node/Python con un único propósito.
- IA: modelo de proveedor (OpenAI/Anthropic) con prompt fijo y salida estructurada.
- Datos: almacenamiento mínimo (SQLite/Postgres serverless).
- Pagos: Stripe (Checkout / Payment Links).
- Hosting: Cloudflare Pages / Fly.io (gratis o casi).

## Estructura del repositorio
```
docs/
  product.md          # este archivo
  architecture.md     # decisiones técnicas
  security/asvs-l3.md # mapeo OWASP ASVS L3 + desviación MFA
.opencode/skill/      # agent skills del equipo (skills.sh)
.specify/             # Spec Kit: constitution, spec, plan, tasks
src/                  # código fuente
```

## Flujo de desarrollo (Spec-Driven + Agent Skills)
1. `specify init` + `/speckit.constitution` → principios (calidad, seguridad, UX).
2. `/speckit.specify` → qué construir (sin stack).
3. `/speckit.clarify` → resolver ambigüedades.
4. `/speckit.plan` → stack + arquitectura.
5. `/speckit.checklist` + `/speckit.tasks` → desglose.
6. `/speckit.analyze` → consistencia.
7. `/speckit.implement` → build por tareas.
8. `/speckit.converge` → verificar contra spec.

Las skills en `.opencode/skill/` encapsulan procedimientos (seguridad, despliegue,
revisión) para que el agente los aplique en cada fase.
