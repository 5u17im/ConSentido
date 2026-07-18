# Notas de diseno - Glassmorphism funcional

ConSentido usa un estilo "vidrio" pero respetando las design-guidelines
(sin neon, sin gradientes arbitrarios, colores funcionales, una accion
por pantalla).

## Tokens
- Fondo base: #F8FAFC
- Tarjetas (glass): background rgba(255,255,255,0.65), backdrop-filter
  blur(12px), borde 1px rgba(255,255,255,0.8), radio 16px, sombra suave
  0 4px 16px rgba(15,23,42,0.06).
- Primario: #2563EB (azul solido) para la accion principal.
- Exito: #16A34A | Atencion: #D97706 | Riesgo: #DC2626 (chips solidos).
- Tipografia: system stack, contraste WCAG AA.
- Contenedor max 720px, espaciado generoso.

## Anti-patterns evitados
- Sin gradientes de color de fondo.
- Sin neon ni sombras excesivas.
- Sin 3+ botones llamativos compitiendo.

## Archivos
- web/styles.css (variables :root + .glass)
- web/index.html (estructura)
- web/app.js (render de chips, alertas, plantillas, modal upgrade)
