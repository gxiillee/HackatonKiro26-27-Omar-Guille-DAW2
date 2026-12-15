# 06 · Diseño visual: identidad, paleta, tipografía y movimiento

> ⚠️ **La paleta (§2), la tipografía (§3), la identidad (§7) y el efecto M10 quedan sustituidos por el [doc 11 · Ideas visuales AFDA](11-ideas-visuales-afda.md).** Siguen valiendo los componentes (§5), las formas y el espacio (§4) y los principios de movimiento (§6).

## 1. Concepto

**"Papel oficial con calidez humana."** La app produce documentos oficiales (confianza, rigor, sello), pero la usa gente de una ONG (cercanía, gratitud). La interfaz mezcla:

- **El certificado como protagonista**: textura de papel, tipografía con serifa en los títulos, un sello de lacre o tinta.
- **Una interfaz limpia y amable**: mucho aire, esquinas redondeadas suaves, verde azulado (confianza, solidaridad) y un acento terracota cálido (generosidad, el "gracias").

Palabras guía: *confiable · cálida · clara · precisa*. Lo que evitamos: el aspecto de banco frío, los degradados chillones y las ilustraciones infantiles.

## 2. Paleta (contrastes comprobados con la fórmula WCAG)

### Modo claro (por defecto)

| Token | Hex | Uso | Contraste |
|---|---|---|---|
| `--color-papel` | `#FBF8F3` | Fondo de la app (blanco roto, cálido) | — |
| `--color-superficie` | `#FFFFFF` | Tarjetas, formularios, certificado | — |
| `--color-texto` | `#1B2A27` | Texto principal | **14,1:1** sobre papel |
| `--color-texto-sec` | `#4A5753` | Texto secundario y ayudas | **7,1:1** |
| `--color-primario` | `#0E5E57` | Botones principales, enlaces, cabecera | **7,2:1** sobre papel · blanco encima **7,6:1** |
| `--color-primario-hover` | `#0A4842` | Hover y pulsado | 10,4:1 |
| `--color-primario-tinte` | `#E3F1EE` | Fondos suaves, filas seleccionadas | texto encima 12,9:1 · primario encima 6,6:1 |
| `--color-acento` | `#B5452B` | Terracota: acciones de "emitir", resaltes, gratitud | **5,2:1** sobre papel · blanco encima **5,5:1** |
| `--color-acento-tinte` | `#FBE7DF` | Fondos cálidos (insignia "recurrente") | acento encima 4,6:1 |
| `--color-sello` | `#8A6A1F` | Oro viejo: sello del certificado, detalles premium | 4,8:1 |
| `--color-foco` | `#C2410C` | Anillo de foco (3 px + separación) | 4,9:1 (WCAG pide 3:1) |
| `--color-borde` | `#7A8783` | Bordes de campos (componentes de UI) | 3,7:1 (WCAG pide 3:1) |
| `--color-exito` | `#1E6B3A` | Validaciones correctas | 6,5:1 |
| `--color-error` | `#B3261E` | Errores | 6,5:1 |
| `--color-aviso` | `#8A5300` | Avisos | 6,3:1 |
| `--color-info` | `#1F4E9C` | Información | 8,0:1 |

Regla: **el color nunca es el único indicador**. Los errores llevan icono y texto, y las insignias llevan texto.

### Modo oscuro (extra)

| Token | Hex | Contraste sobre `#0F1716` |
|---|---|---|
| Fondo / superficie | `#0F1716` / `#17221F` | — |
| Texto / secundario | `#E8F0EC` / `#A9B7B2` | 15,7:1 / 8,8:1 |
| Primario | `#5EC4B6` | 8,7:1 |
| Acento | `#F29B7E` | 8,5:1 |
| Borde | `#6B7D77` | 4,2:1 |

### Alto contraste (extra obligatorio para puntuar)

Fondo `#000000`, texto `#FFFFFF` (21:1), enlaces y foco `#FFE600` (16,6:1), bordes blancos de 2 px, sin sombras ni fondos con textura. También se respeta `forced-colors: active` (modo de contraste de Windows).

## 3. Tipografía

| Uso | Fuente | Motivo |
|---|---|---|
| Interfaz y textos | **Atkinson Hyperlegible Next** | Diseñada por el Braille Institute para baja visión: argumento directo de accesibilidad para el pitch. |
| Títulos y certificado | **Fraunces** (serifa variable) | Aire de documento oficial y cálido. |
| Cifras e importes | Atkinson con `font-variant-numeric: tabular-nums` | Las columnas de importes quedan alineadas. |

Escala fluida con `clamp()`, base de 1 rem = 16 px como mínimo y altura de línea de 1,5 en el texto. Tamaños: 0.875 · 1 · 1.125 · 1.375 · 1.75 · 2.25 · 3 rem. Las fuentes se sirven desde nuestro propio servidor.

## 4. Formas, espacio y elevación

- **Radio de esquinas**: 6 px (campos), 12 px (tarjetas), 999 px (insignias). El certificado tiene esquinas rectas: es papel.
- **Espaciado** en escala de 4 px: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64.
- **Sombras** suaves y teñidas de verde (`0 1px 2px rgb(14 94 87 / .08), 0 8px 24px rgb(14 94 87 / .08)`).
- **Objetivos táctiles** de 44 × 44 px como mínimo.
- **Puntos de corte**: 320 (base, se diseña primero para móvil) · 600 (tableta vertical) · 900 (tableta horizontal y escritorio pequeño) · 1200.
- **Iconos**: Lucide (SVG en línea, `aria-hidden` si acompañan a un texto).

## 5. Componentes clave

- **Campo de formulario**: etiqueta siempre visible (sin *placeholder* como etiqueta), ayuda debajo, error con icono, `aria-describedby` y `aria-invalid`. NIF con validación en vivo: un check verde dibujado con trazo animado.
- **Botones**: primario (verde), emitir (terracota), secundario (contorno), fantasma. El estado de carga lleva un *spinner* y `aria-busy`.
- **Tabla responsive**: en menos de 600 px cada fila pasa a ser una tarjeta con pares etiqueta–valor (`data-label`).
- **Insignias**: Recurrente (terracota), Persona física / Empresa, Certificado emitido.
- **Toasts** en una región `aria-live="polite"`, que desaparecen tras 6 s y se pueden cerrar con teclado.
- **Enlace "Saltar al contenido"**, visible al recibir el foco.
- **Pie** con Aviso legal · Privacidad · Cookies · Accesibilidad en todas las páginas.

## 6. Movimiento: efectos "wow" profesionales

Principios: **el movimiento explica y no decora**. Las duraciones van de 150 a 400 ms, con curvas `cubic-bezier(.2,.8,.2,1)` (salida) y *spring* suaves. **Todo se desactiva con `prefers-reduced-motion`** y con el interruptor del panel de accesibilidad (se cambia por fundidos de 0 ms).

| # | Efecto | Dónde | Técnica |
|---|---|---|---|
| M1 | **Transiciones entre páginas** sin recargar visualmente: la tarjeta del donante se transforma en la cabecera de su ficha | Toda la app | **View Transitions API entre documentos** (`@view-transition { navigation: auto; }` + `view-transition-name`). Es CSS puro y sigue siendo SSR. |
| M2 | **Sello de emisión**: al emitir, el certificado "cae" sobre el papel, el sello dorado se estampa con un pequeño rebote y aparece el número de certificado | Certificado | Animación CSS (`scale` + `rotate` + sombra) y SVG del sello con `stroke-dashoffset`. |
| M3 | **Contadores animados** en el panel (0 → 12.450,00 €) | Panel | `requestAnimationFrame` + `Intl.NumberFormat`; el valor final siempre está en el DOM para lectores de pantalla. |
| M4 | **Gráfico que se dibuja** (barras que crecen, línea que se traza) al entrar en pantalla | Panel, ficha | Animaciones CSS ligadas al *scroll* (`animation-timeline: view()`), con *fallback* estático. |
| M5 | **Check de NIF válido** dibujado con trazo; el error hace una pequeña sacudida | Formularios | SVG `stroke-dashoffset`, keyframes. |
| M6 | **Paleta de comandos** (Ctrl/⌘ + K) que aparece con un desenfoque de fondo | Global | `<dialog>` nativo + `backdrop-filter`. |
| M7 | **Simulador vivo**: al mover el deslizador, la barra "coste real" se encoge y la de "deducción" crece | Simulador | Transiciones de `inline-size` + contador. |
| M8 | **Racha de recurrencia**: tres puntos que se encienden en secuencia (2023 · 2024 · 2025) | Ficha del donante | Animación escalonada (`animation-delay`). |
| M9 | **Microinteracciones**: botón con un leve hundimiento al pulsar, *ripple* sutil, *hover* con elevación | Global | `transform` + `transition`. |
| M10 | **Confeti discreto en color corporativo** al emitir el **lote anual** de certificados | Exportaciones | Lienzo ligero (≈ 1 s); se omite si hay movimiento reducido. |

Rendimiento: solo se animan `transform` y `opacity`, y nada bloquea la interacción.

## 7. Identidad

- **Nombre** (pendiente, ver [10-decisiones.md](10-decisiones.md)). Propuesta preferida: **"Mecenia"** (de *mecenazgo*, suena a producto). Alternativas: *Gratia*, *DonaCert*, *Certifica*.
- **Logotipo**: un sello circular con una hoja o corazón formado por dos trazos (dar y recibir), en verde azulado con un punto terracota. Versión monocroma para el certificado.
- **Eslogan**: *"Certificados de donación en un clic. Más tiempo para tu causa."*
- **Ilustraciones**: trazos lineales sencillos con los dos colores de marca (estado vacío: "Aún no hay donantes, ¡da de alta el primero!").
- **Tono de voz**: tuteo cercano, frases cortas, sin jerga fiscal sin explicar (cada término técnico lleva un tooltip o un "¿Qué es esto?").
