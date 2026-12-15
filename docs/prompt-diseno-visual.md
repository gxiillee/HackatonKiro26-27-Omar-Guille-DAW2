# Prompt para el chat de diseño visual

**Modelo recomendado:** Claude **Opus 5.5** con esfuerzo **alto** (es el mejor para criterio visual, maquetación y CSS complejo).
Para retoques pequeños después (cambiar un color, ajustar un espaciado) basta con **Sonnet 5.5**, que es más rápido.

Cómo usarlo: abre un chat nuevo en este mismo proyecto, elige el modelo y pega todo lo que hay debajo de la línea.

---

Actúa como **director de arte y diseñador de producto sénior** especializado en interfaces web modernas, accesibles y con movimiento. Tienes criterio propio y huyes de lo genérico. Vas a diseñar los **mockups de alta fidelidad** de "afda · dona", la subweb de donaciones de la asociación AFDA.

## 0. Antes de nada, lee el contexto

Lee completos, en este orden:

1. `Readme.md` (las bases del hackathon)
2. `docs/analisis/11-ideas-visuales-afda.md` ← **la fuente principal de verdad visual**
3. `docs/analisis/06-diseno-visual.md` (componentes, formas y principios de movimiento; su paleta está sustituida por la del doc 11)
4. `docs/analisis/04-datos-arquitectura-y-pantallas.md` (pantallas, rutas, flujo de la demo)
5. `docs/analisis/03-requisitos.md` y `docs/analisis/07-funcionalidades-extra.md` (qué debe mostrar cada pantalla)
6. `docs/analisis/10-decisiones.md`
7. `docs/hoja-de-ruta.html` (el tono interno)

Mira la web actual de AFDA (https://asociacionafda.com/ y /colabora/donaciones/) para entender de dónde partimos: es plana y antigua, y **queremos que se reconozca como AFDA pero que parezca de 2026**. Si aparece un banner de cookies, recházalas.

Si después de leer ves algo contradictorio o que haría peor el diseño, **dímelo y propón la alternativa** antes de aplicarla. No me des la razón por defecto.

## 1. Qué es y para quién

- AFDA es una asociación de Aragón de apoyo a personas con **ansiedad y depresión**. Su tono es cercano, sereno y de bienestar.
- La app la usa la **gestora de la ONG** (poco técnica, con poco tiempo) para registrar donantes y donaciones y emitir **certificados fiscales** (art. 24 de la Ley 49/2002) con un QR verificable.
- También hay páginas públicas: **la verificación del certificado** (la que ve quien escanea el QR) y el **formulario "Dona a AFDA"**.
- Dirección visual decidida: **"Sol sereno"**. El sol de rayos del logo de AFDA es el sistema gráfico: calma luminosa, rigor documental y movimiento suave.

## 2. Qué NO quiero (anti-plantilla de IA)

Es tan importante como lo que sí. Prohibido:

- Hero centrado + 3 tarjetas de "características" con iconos + botón degradado.
- Degradados violeta–azul, neón, "aurora" morada genérica, fondos de malla aleatorios.
- Inter / Roboto / fuente del sistema como identidad. Emojis usados como iconos.
- Cuadrículas de tarjetas idénticas (mismo tamaño, sombra, radio y padding) repetidas sin jerarquía.
- *Glassmorphism* por todas partes, sombras grandes grises, bordes de 1 px gris en todo.
- Ilustraciones genéricas de gente sonriendo con portátiles, fotos de stock de "manos con corazón".
- *Lorem ipsum*, "John Doe", cifras redondas falsas (1.000 €, 100 donantes). Usa **datos sintéticos realistas en español** (nombres variados, importes como 37,50 €, fechas reales del ejercicio, NIF ficticios bien formados y enmascarados en los listados: `***4567*`).
- Textos de relleno de marketing ("Potencia tu impacto con soluciones innovadoras"). Microcopy útil, cercano y en tuteo.
- Animaciones que rebotan sin sentido, parpadeos o movimientos bruscos (el público es de salud mental).

## 3. Qué SÍ quiero (nivel de referencia)

Calidad de producto como Linear, Stripe Dashboard, Vercel, Raycast o Arc, pero con **calidez humana y la marca AFDA**, no con su frialdad tecnológica.

- **Jerarquía tipográfica fuerte**: títulos grandes y con carácter (Plus Jakarta Sans 700–800, *tracking* negativo), cifras grandes con `tabular-nums` y texto legible (Atkinson Hyperlegible Next a 16 px como mínimo). "afda · dona" en Comfortaa. El certificado en Fraunces.
- **Composición no uniforme**: *bento grid* con tarjetas de distintos tamaños y peso visual, asimetría intencionada, espacio en blanco generoso y alineado a una retícula de 12 columnas y una escala de 4 px.
- **Profundidad sutil**: capas, sombras suaves teñidas de turquesa (nunca grises), bordes de luz interiores (`inset 0 1px 0 rgb(255 255 255 / .6)`), "auroras" difuminadas turquesa y sol **solo** en zonas concretas (login, cabecera de la ficha, verificación).
- **El sol como sistema** (indicador de carga, anillo de 12 rayos por meses, sello del certificado, insignia de recurrente con 1–3 rayos) dibujado en **SVG propio**, coherente en trazo y radio.
- **Iconos**: Lucide en línea (trazo 1,75 px, redondeado).
- **Texturas mínimas**: ruido/grano muy sutil (2–3 %) en las auroras para que no parezcan degradados de plantilla.
- **Detalles de oficio**: estados *hover*, foco, activo, deshabilitado, carga, vacío y error en cada componente; *skeletons* con forma real; tooltips; atajos de teclado visibles (`⌘K`).

## 4. Sistema de diseño (respétalo; puedes proponer mejoras justificadas)

Paleta "AFDA 2.0" (contrastes ya comprobados, ver doc 11 §4):

| Token | Hex | Regla |
|---|---|---|
| `--afda-turquesa` | `#00BBB4` | Marca. **Solo decorativo**, o con texto `--tinta` encima. **Nunca como texto ni como botón con texto blanco** (2,4:1). |
| `--primario` | `#00756F` | Botones, enlaces e iconos activos. Texto blanco encima (5,6:1). |
| `--primario-hover` | `#005A55` | Hover y títulos de marca. |
| `--primario-tinte` | `#E2F5F4` | Fondos suaves y chips. |
| `--fondo` / `--superficie` | `#F7FAF9` / `#FFFFFF` | |
| `--tinta` / `--texto-sec` | `#0B2B2A` / `#46605E` | |
| `--sol` / `--sol-texto` / `--sol-tinte` | `#FFD166` / `#8A5A00` / `#FFF3D6` | Logros y recurrentes. El amarillo, siempre con texto tinta. |
| `--coral` | `#C2452D` | **Exclusivo** para la acción "Emitir certificado". |
| `--borde` | `#7C8F8D` | Bordes de campos (3,4:1). |
| Foco | anillo `#0B2B2A` de 3 px + halo `#FFD166` | Visible sobre cualquier fondo. |
| Modo oscuro | fondo `#0A1918`, superficie `#112423`, texto `#E6F2F1`, turquesa `#2FD3CB`, sol `#FFD166` | |

Radios: 8 px (campos), 16 px (tarjetas), 999 px (chips); el certificado lleva esquinas rectas. Objetivos táctiles de 44 px como mínimo.

## 5. Movimiento (moderno, sereno y con propósito)

Implementa con **CSS + JS vanilla** (sin GSAP, Framer ni librerías). Solo `transform` y `opacity`. Duraciones de 150–400 ms (las de ambiente, más largas) con *easing* `cubic-bezier(.2,.8,.2,1)`. **Todo** bajo `@media (prefers-reduced-motion: no-preference)` y con un interruptor manual.

Obligatorios en los mockups:

- **W1 Amanecer**: tras el login, la aurora se desplaza y aclara (~800 ms) y las tarjetas del panel entran escalonadas (40–60 ms entre ellas).
- **W2 Sello-sol**: al emitir, el certificado se asienta con un leve *scale/blur*, el sello se estampa y sus 12 rayos se iluminan en secuencia; después aparece el QR.
- **W3 Rayos de meses**: el anillo del panel enciende un rayo por cada mes con donaciones al entrar en pantalla (`animation-timeline: view()` con *fallback*).
- **W4 View Transitions** entre documentos (`@view-transition { navigation: auto; }`): la tarjeta del donante se convierte en la cabecera de su ficha.
- **W5 Sol que respira** (escala 1 → 1,04 cada 4 s) en el login y en la carga.
- **W6 Contadores** de cifras con `Intl.NumberFormat('es-ES')`; el valor final siempre está en el DOM.
- **W7 Spotlight**: un halo turquesa que sigue al cursor sobre las tarjetas del panel (solo con puntero fino).
- **W8 Lote completado**: una ola de luz que cruza la pantalla (sin confeti).
- **Microinteracciones**: el botón se hunde un poco al pulsarlo, el check del NIF se dibuja con un trazo, el error de un campo hace una sacudida de 2 px como máximo, y la paleta de comandos ⌘K aparece con el fondo desenfocado.

## 6. Entregables

Todo en **`docs/mockups/`** como HTML/CSS/JS **estático y autocontenido** (sin CDN; las fuentes, si las usas, en local o con un *fallback* documentado):

1. `00-design-system.html`: tokens, tipografía, colores con su contraste, botones, campos (todos sus estados), chips, insignias, tablas que pasan a tarjetas en móvil, toasts, el sol en todas sus variantes y una demo de cada animación con el interruptor de movimiento reducido.
2. `01-login.html`
3. `02-panel.html` (*bento*: recaudado con anillo-sol, donantes, recurrentes, pendientes con "Emitir todos", gráfico mensual + su tabla, actividad reciente)
4. `03-donantes.html` (lista con filtros en chips, buscador y avatares de iniciales)
5. `04-ficha-donante.html` (línea temporal por año, racha de recurrencia, simulador IRPF)
6. `05-nueva-donacion.html` (formulario con validación en vivo, casilla de privacidad sin marcar, información básica RGPD)
7. `06-certificado.html` (vista A4, checklist del art. 24, botón Emitir en coral, sello-sol, QR, Imprimir / PDF / Leer en voz alta)
8. `07-verificacion-publica.html`
9. `08-dona-publico.html` (importes en tarjetas 10/25/50/otro + "te cuesta X €" en vivo)
10. `index.html`: galería navegable de todos los mockups con capturas y notas de diseño.

Cada pantalla debe:

- Funcionar de 320 px a 1440 px sin scroll horizontal (en móvil, barra de navegación inferior).
- Tener HTML semántico: `lang="es"`, *landmarks*, un solo `h1`, enlace "Saltar al contenido", `label` en cada campo, `alt` en las imágenes.
- Funcionar entera con teclado y con el foco visible.
- Llevar en el pie: Aviso legal · Privacidad · Cookies · Accesibilidad.
- Tener modo oscuro y alto contraste conmutables.
- Tener un comentario al principio con **el porqué** de las decisiones de composición.

## 7. Proceso

1. **Primero, una propuesta breve** (sin código todavía): un *moodboard* en texto con 3–4 referencias concretas y qué tomas de cada una, la retícula, cómo usarás el sol y un boceto ASCII del panel y del certificado. **Espera a que la confirme.**
2. Luego, `00-design-system.html` → **espera a que lo confirme.**
3. Después, las pantallas, en el orden del flujo de la demo: login → panel → donantes → nueva donación → certificado → verificación → el resto.
4. Al terminar cada pantalla, ábrela en el navegador, **compruébala tú mismo** a 375 px y a 1280 px (capturas), revisa el contraste y la navegación con teclado, y corrige antes de enseñármela.

## 8. Reglas del repositorio

- **No hagas commits** ni toques `src/`, `.kiro/` ni `docs/analisis/` (si quieres cambiar algo del análisis, propónmelo).
- Logo de AFDA: está pendiente su permiso. **Pregúntame antes de descargar** nada. Mientras tanto, usa un marcador SVG propio "afda + sol" claramente provisional; si te doy el visto bueno, la versión oficial (color y blanco) va a `docs/mockups/img/afda/`.
- Todos los datos, inventados. Nada de NIF, IBAN ni datos reales de AFDA ni de personas.
- Si dudas entre dos opciones visuales, enséñame las dos lado a lado en lugar de elegir a ciegas.
