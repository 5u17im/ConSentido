# Consistency Analysis — spec / plan / tasks

Revisión de conflictos, huecos y ambigüedades entre los artefactos.

## spec.md vs plan.md
- ✅ El stack en plan.md (Node+Hono, Cloudflare, Stripe, SQLite/Postgres)
  cubre todos los requisitos funcionales de spec.md. Sin conflictos.
- ✅ La auth por enlace mágico en plan.md respeta la desviación ASVS citada
  en spec.md y detallada en docs/security/asvs-l3.md.

## plan.md vs tasks.md
- ✅ Todas las fases de tasks.md derivan del plan. Sin tareas "sueltas".
- ✅ ASVS está cubierto: T4 (headers/rate limit), T3 (auth), T5/T6 (validación),
  T8.1 (errores/logs). La desviación MFA queda fuera de tasks por diseño.

## Ambigüedades restantes (resueltas por decisión)
- **Tipo de documento inicial**: spec dice "empezar por recibos médicos y
  ofertas de trabajo". plan.md y tasks asumen ambos vía mismo pipeline de IA
  con `doc_type` como parámetro. No requiere cambio.
- **Suscripción vs pago por uso**: spec permite ambos. T6.2 usa Stripe Checkout
  por análisis; añadir plan de suscripción es tarea futura (no bloquea MVP).
- **Persistencia de texto original**: T5.3 y T8.1 dicen "no persistir si no
  requerido". Decisión: NO persistir el texto original del usuario; solo
  `result_json` y metadatos. Reduce superficie ASVS V8.

## Veredicto
Sin conflictos bloqueantes. Listo para `/speckit.implement`.
