# 11 · Ideas visuales: la subweb de donaciones de AFDA

> **Sustituye** a la paleta, las tipografías y la identidad del [doc 06](06-diseno-visual.md). Del doc 06 siguen valiendo los componentes, la accesibilidad y los principios de movimiento. Esta fase es solo de ideas: los mockups vienen después.

## 1. ¿Quién es AFDA? (contexto real)

- **AFDA**: asociación de Aragón de apoyo a personas con **ansiedad y depresión**. Ofrece apoyo terapéutico, neuropsicología, fisioterapia, grupos, talleres…
- Su web tiene un apartado **Colabora → Donaciones**. Hoy funciona así: transferencia bancaria con el concepto "Donación + nombre" y, si superas los 15 €, **pides el certificado de desgravación a mano**.
- 👉 **Ese es nuestro problema real para el pitch**: "Hoy, en AFDA, cada certificado se pide y se hace a mano. Con nuestra subweb sale en un clic, verificable con QR y listo para la renta".

## 2. Análisis de su marca actual

| Elemento | Hoy en asociacionafda.com | Qué hacemos |
|---|---|---|
| Logo | "afda" en minúscula redondeada + **un sol de rayos** turquesa | **Lo mantenemos tal cual** (versión de color y versión en blanco). El sol pasa a ser nuestro motivo gráfico. |
| Color | Turquesa **`#00BBB4`** en la barra superior, el pie y las líneas | Lo mantenemos como color de marca, **pero solo decorativo**: como texto o botón sobre blanco da **2,4:1 y no cumple AA**. Creamos una versión oscura accesible. |
| Tipografía | **Comfortaa** (títulos) + **Lato** (texto, 14 px, gris `#666`) | Comfortaa queda solo para el nombre de la subweb (guiño a la marca). Texto a 16 px como mínimo con una fuente más legible. |
| Estructura | Barra turquesa "Área privada" → cabecera blanca con el logo → carrusel con foto → pie turquesa | Respetamos el esqueleto (barra superior, logo a la izquierda, pie de marca) para que se reconozca como "suya", pero modernizado. |
| Estilo | Plano, carrusel, mucho texto gris, botones azules genéricos, sin jerarquía | **Huimos de esto**: tarjetas con profundidad suave, jerarquía clara, microinteracciones y modo oscuro. |
| Tono | Cercano, salud mental, bienestar, "cuida tu presente" | Lo mantenemos: **calma, serenidad, nada agresivo**. Importante por el público de salud mental. |

## 3. Concepto: "Sol sereno"

> **"La luz que llega cuando alguien ayuda."** El sol del logo de AFDA es el hilo conductor: cada donación "enciende un rayo".

- **Calma**: mucho aire, fondos suaves y animaciones lentas y fluidas (nada de parpadeos ni sacudidas fuertes: es una asociación de salud mental).
- **Luz**: degradados suaves turquesa → aguamarina, destellos cálidos de sol en los momentos de logro.
- **Rigor**: el certificado sigue siendo un documento serio y limpio.

Alternativas de dirección (por si en la fase de mockups no convence):

| | A · **Sol sereno** ⭐ (recomendada) | B · Cristal turquesa | C · Editorial cálido |
|---|---|---|---|
| Sensación | Calma luminosa, orgánica | Tecnológica, *glassmorphism* | Revista, mucha tipografía |
| Fondos | Blanco verdoso con "auroras" difuminadas | Superficies translúcidas con desenfoque | Papel crema, grandes titulares |
| Riesgo | Bajo | El contraste del cristal es difícil de cumplir | Se aleja más de la marca AFDA |

## 4. Paleta "AFDA 2.0" (contrastes comprobados con la fórmula WCAG)

### Modo claro

| Token | Hex | Uso | Contraste |
|---|---|---|---|
| `--afda-turquesa` | `#00BBB4` | **Color de marca original.** Barra superior, decoración, degradados, sol. Con texto **tinta** encima, nunca blanco | tinta encima **6,3:1** · ❌ nunca como texto sobre blanco (2,4:1) |
| `--primario` | `#00756F` | Botones, enlaces, iconos activos (turquesa profundo accesible) | blanco encima **5,6:1** · sobre fondo 5,3:1 |
| `--primario-hover` | `#005A55` | Hover, pulsado, títulos de marca | 8,1:1 |
| `--primario-tinte` | `#E2F5F4` | Fondos suaves, filas seleccionadas, chips | primario encima 4,9:1 · tinta 13,4:1 |
| `--fondo` | `#F7FAF9` | Fondo de la app (blanco con un toque verde) | — |
| `--superficie` | `#FFFFFF` | Tarjetas, formularios, certificado | — |
| `--tinta` | `#0B2B2A` | Texto principal (casi negro verdoso, más cálido que `#000`) | **14,4:1** |
| `--texto-sec` | `#46605E` | Texto secundario (sustituye al `#666` de AFDA) | 6,5:1 |
| `--sol` | `#FFD166` | Acento cálido: logros, "recurrente", destellos. Con texto tinta | tinta encima **10,5:1** |
| `--sol-texto` | `#8A5A00` | Cuando el acento cálido es texto | 5,9:1 |
| `--sol-tinte` | `#FFF3D6` | Fondo de insignias y avisos amables | ámbar encima 5,4:1 |
| `--coral` | `#C2452D` | **Solo la acción "Emitir certificado"** y los errores destructivos (es el único color "caliente" de acción) | blanco encima 5,0:1 |
| `--borde` | `#7C8F8D` | Bordes de campos | 3,4:1 (mínimo 3:1) |
| `--foco` | anillo doble: `#0B2B2A` 3 px + halo `#FFD166` | Foco visible sobre cualquier fondo | 14,4:1 |
| Estado | éxito `#1E6B3A` · error `#B3261E` · info `#1F4E9C` | | 6,5 · 6,5 · 8,0 |

### Modo oscuro

Fondo `#0A1918`, superficie `#112423`, texto `#E6F2F1` (15,7:1), secundario `#9DB5B3` (8,3:1), **turquesa `#2FD3CB` (9,7:1)**, sol `#FFD166` (12,5:1) y borde `#5E7775` (3,8:1). En oscuro, el turquesa de marca **sí** se puede usar como texto.

### Alto contraste

Negro, blanco y amarillo `#FFE600`, como en el doc 06.

### Degradados de marca

- **Aurora** (fondos de cabecera o login): manchas difuminadas de `#00BBB4` → `#7FE0D9` → `#FFD166` al 25–35 % de opacidad sobre `#F7FAF9`. Nunca hay texto directamente encima de la parte saturada.
- **Profundo** (bloques destacados, pie): `#005A55` → `#00756F`, con texto blanco encima (≥ 5,6:1).

## 5. Tipografía

| Uso | Fuente | Por qué |
|---|---|---|
| Nombre de la subweb ("afda · dona") | **Comfortaa** | Es la de su marca: continuidad. |
| Títulos y cifras grandes | **Plus Jakarta Sans** (600–800) | Moderna y geométrica, con terminaciones suaves que encajan con Comfortaa sin su aspecto anticuado. |
| Texto e interfaz | **Atkinson Hyperlegible Next** | Diseñada para baja visión: accesibilidad (y argumento para el pitch). |
| Certificado | **Fraunces** (títulos del documento) + Atkinson | Aspecto de documento oficial. |

Todas servidas desde nuestro servidor (sin CDN de Google, por el RGPD).

## 6. Lenguaje gráfico: el sol como sistema

| Pieza | Idea |
|---|---|
| **Indicador de carga** | Los rayos del sol del logo girando lentamente o encendiéndose uno a uno. |
| **Progreso / objetivos** | Un anillo con forma de sol: cada rayo es un mes con donaciones (12 rayos = 12 meses). |
| **Sello del certificado** | Un sello circular con el sol de AFDA, el texto "Ley 49/2002 · Certificado verificado" en el borde y el número en el centro. |
| **Insignia de recurrente** | Un pequeño sol con 1, 2 o 3 rayos encendidos (años consecutivos). |
| **Estados vacíos** | Ilustración lineal: un sol a medio salir + "Aún no hay donaciones este año. ¡Registra la primera!". |
| **Iconos** | Lucide, con trazo redondeado de 1,75 px (encaja con la redondez de la marca). |
| **Formas** | Radios de 8 px (campos), 16 px (tarjetas) y 999 px (chips). Sombras suaves teñidas de turquesa. |

## 7. Ideas por pantalla (para los mockups)

1. **Login** – pantalla dividida: a la izquierda, una aurora turquesa con el sol de AFDA que respira despacio y la frase *"Cada donación es luz para alguien"*; a la derecha, el formulario limpio. En móvil, la aurora pasa a una franja superior.
2. **Cabecera de la subweb** – barra fina turquesa arriba (como la de AFDA) con "← asociacionafda.com", y debajo una cabecera blanca con el logo, un separador "·" y **"dona"** en Comfortaa. Menú lateral en escritorio y barra inferior en móvil (Panel · Donantes · Donaciones · Más).
3. **Panel** – *bento grid* con tarjetas de distinto tamaño:
   - Una tarjeta grande "Recaudado en 2025" con contador animado y el anillo-sol de meses.
   - Tarjetas de donantes, recurrentes y certificados pendientes (con el botón "Emitir todos").
   - Un gráfico de barras redondeadas por mes con su tabla equivalente.
   - Actividad reciente.
4. **Donantes** – tarjetas con avatar de iniciales en un círculo de color generado, insignia de sol recurrente, filtros en *chips* y buscador grande. En móvil, lista de tarjetas.
5. **Ficha del donante** – cabecera con aurora suave, línea temporal vertical de donaciones por año y simulador integrado ("este año deducirá 312,50 €").
6. **Emitir certificado** – momento estrella:
   1. La vista previa A4 flota sobre un fondo desenfocado.
   2. La checklist del art. 24 se va marcando con checks animados.
   3. Al pulsar **Emitir** (coral), el sello-sol se estampa y sus rayos se expanden como un destello suave.
   4. Aparece el QR.
7. **Verificación pública** (lo que ve quien escanea el QR) – página mínima con la marca AFDA, un gran sol con un check y "Certificado auténtico", los datos mínimos y el NIF enmascarado.
8. **Formulario público "Dona a AFDA"** (extra E-17) – lo que podría sustituir a su página actual de donaciones: elegir un importe en tarjetas (10 / 25 / 50 / otro) y una calculadora en vivo ("Si donas 50 €, te cuesta 10 €"), con la casilla de privacidad sin marcar.

## 8. Efectos "wow" (adaptados a la marca y al público)

Se cambia el confeti (M10 del doc 06) por algo más sereno, acorde con la salud mental:

| # | Efecto | Detalle |
|---|---|---|
| W1 | **Amanecer al entrar** | Tras el login, la aurora del fondo "amanece" (se desplaza y aclara en unos 800 ms) mientras aparecen las tarjetas del panel, escalonadas. |
| W2 | **Sello-sol** | Al emitir, el sello se estampa y sus 12 rayos se iluminan en secuencia. |
| W3 | **Rayos que se encienden** | En el anillo de meses, cada mes con donaciones enciende su rayo al entrar en pantalla. |
| W4 | **Transiciones entre páginas** | View Transitions: la tarjeta del donante se convierte en la cabecera de su ficha. |
| W5 | **Sol que respira** | El logo en el login y en el indicador de carga escala de 1 a 1,04 cada 4 s, como una respiración (guiño a la relajación). |
| W6 | **Cifras que cuentan** | Contadores en el panel y en el simulador. |
| W7 | **Cursor de luz** (solo escritorio, extra) | Un halo turquesa muy suave sigue al ratón sobre las tarjetas del panel (efecto *spotlight*). |
| W8 | **Lote anual completado** | En lugar de confeti, un amanecer completo: una ola de luz cruza la pantalla y aparece "¡124 certificados listos!". |

Todo se desactiva con `prefers-reduced-motion` o con el panel de accesibilidad.

## 9. Avisos importantes ⚠️

1. **Permiso de AFDA**: usar su logo y su marca en un repositorio de GitHub y en una presentación pública requiere **pedirles permiso** (un email basta). Además da mucha fuerza al pitch ("lo hemos hablado con ellos"). Si no responden a tiempo: plan B con una marca ficticia ("Asociación Sol Sereno") manteniendo el mismo diseño.
2. **Datos sintéticos**: aunque la entidad sea AFDA, **el NIF, la dirección del firmante y los donantes de la demo son ficticios** (lo exige el reto). No usamos su IBAN ni sus datos reales. Se indica en el README.
3. **Sus 15 € mínimos**: el umbral para pedir el certificado es una política suya, no de la ley. Lo hacemos **configurable** en la ficha de la entidad ("Importe mínimo para certificado") y en la demo lo ponemos a 15 €.
4. **Logo**: se descargará el archivo oficial (versión de color y versión en blanco, WebP) de su web en la fase de diseño, a `public/img/afda/`, con su atribución en el README.
