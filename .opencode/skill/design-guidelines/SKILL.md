---
name: design-guidelines
description: UI/visual design rules for DecodificaTuDocumento. Use when building or modifying any frontend, component, or page. Enforces a clean, non-"vibecode" look with functional colors. Trigger on "design", "UI", "style", "colors", "frontend".
---

# Design Guidelines (No Vibecode)

Rules for a simple, understandable UI with functional, purposeful colors.

## Principles
- One primary action per screen. Clear visual hierarchy.
- Legible first: system font stack, sufficient contrast (WCAG AA).
- Functional color, not decorative:
  - Primary action: un azul sólido y calmado (#2563EB) sobre fondo blanco.
  - Éxito / "listo": verde (#16A34A) solo para confirmación.
  - Riesgo / alerta: ámbar (#D97706) o rojo (#DC2626) solo para advertencias reales.
  - Fondo: gris muy claro (#F8FAFC) o blanco. Sin gradientes arbitrarios.
- Sin neón, sin sombras excesivas, sin animaciones que distraigan.
- Espaciado generoso, contenedor máx ~720px para lectura.

## Components
- Inputs: borde 1px (#CBD5E1), foco visible (outline 2px azul).
- Botones: esquinas 8px, padding cómodo, texto legible.
- Resultado del análisis: secciones claras (Explicación / Puntos clave /
  Próximos pasos / Bandera de riesgo) con tipografía diferenciada.

## Anti-patterns (prohibido)
- Colores pastel indistinguishable, texto sobre fondo ruido.
- 3+ botones llamativos compitiendo en la misma vista.
- Jerga en la UI; lenguaje plano y cercano al usuario.
