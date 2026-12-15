# 10 · Registro de decisiones

## Cerradas

| # | Decisión | Alternativas descartadas | Motivo |
|---|---|---|---|
| D-01 | **SQLite** como base de datos | MySQL, ficheros JSON, localStorage | Decidido por el equipo. Un único fichero, sin servidor y transaccional. |
| D-02 | **Node.js + Express 5** | PHP, Python/Streamlit | Stack de DAW2, ecosistema de seguridad y los mismos lenguajes en cliente y servidor. |
| D-03 | **`node:sqlite` integrado** (plan B: `better-sqlite3`) | ORM (Prisma, Sequelize) | Nada que compilar en Windows (comprobado en Node 26.9 / SQLite 3.53). SQL explícito, más fácil de explicar. |
| D-04 | **HTML generado en el servidor (Nunjucks) + JS progresivo** | SPA con React o Vue | Accesible por defecto, funciona sin JS, menos código y menos créditos. El efecto "wow" se consigue con View Transitions y CSS. |
| D-05 | **Una sola plantilla de certificado** para la pantalla, la impresión y el PDF (Puppeteer) | jsPDF/PDFKit con una plantilla duplicada | Una única fuente de verdad, así que el PDF siempre coincide. |
| D-06 | **Importes en céntimos enteros** | `REAL` | Sin errores de redondeo. |
| D-07 | **Snapshot + hash + código de verificación** en cada certificado | Regenerar a partir de los datos actuales | Integridad documental y verificación por QR. |
| D-08 | ~~Paleta verde azulado + terracota~~ → **Paleta "AFDA 2.0"**: turquesa de marca `#00BBB4` (solo decorativo) + primario accesible `#00756F` + sol `#FFD166` + coral `#C2452D` solo para "Emitir" | Turquesa original como texto (2,4:1, no cumple) | Se reconoce como AFDA y cumple AA (doc 11 §4). |
| D-09 | **Comfortaa (solo el nombre) + Plus Jakarta Sans (títulos) + Atkinson Hyperlegible Next (texto) + Fraunces (certificado)**, servidas por nosotros | Lato a 14 px gris, Google Fonts por CDN | Continuidad con AFDA, legibilidad y RGPD (doc 11 §5). |
| D-10 | **Movimiento con View Transitions + CSS**, siempre con reducción de movimiento | GSAP, Framer Motion | Sin dependencias y es el estándar moderno. |
| D-11 | **Kiro construye y Codex revisa** | Codex construyendo en paralelo | El 20 % de la nota es la trazabilidad con Kiro. |
| D-12 | **Extras por oleadas** (doc 07) | Hacer todo a la vez | Primero el núcleo; la nota de funcionalidad depende de él. |
| D-13 | **Una ONG por instalación** (`entidad.id = 1`) | Multientidad | Es lo que pide el reto; simplifica el modelo. |
| D-14 | **Base legal de los datos fiscales: obligación legal** (modelo 182); el consentimiento solo para usos extra | Basarlo todo en el consentimiento | Es lo correcto según el RGPD y suma puntos si el jurado pregunta. |
| D-15 | **La app es la subweb de donaciones de AFDA** (asociación de ansiedad y depresión de Aragón) | ONG ficticia | Problema real: hoy sus certificados se piden y se hacen a mano. |
| D-16 | **Nombre: "afda · dona"** (antes P-01) | Mecenia, Gratia, DonaCert | Al ser una subweb, usa la marca de AFDA. |
| D-17 | **Dirección visual "Sol sereno"**: el sol del logo como sistema gráfico; animaciones calmadas, sin confeti | Cristal turquesa, editorial | Encaja con la marca y con un público de salud mental (doc 11 §3). |
| D-18 | **Importe mínimo para el certificado configurable** (demo: 15 €, como AFDA) | Fijo en el código | Es una política de cada entidad, no de la ley. |
| D-19 | **Demo en local** (antes P-04) | GitHub Pages (no sirve con Node) | Opcional: Render/Railway si sobra tiempo. |
| D-20 | **Steering y specs se generan el día del reto con Kiro** a partir de estos docs (antes P-05) | Llevarlos ya escritos | Más creíble para el criterio "uso de IDE". |
| D-21 | **Probar Puppeteer antes del reto**; si falla, `window.print()` (antes P-06) | — | Es un riesgo de red del instituto. |
| D-22 | **Datos sintéticos con un generador propio y reproducible** (`data/demo/`), sin Faker | Faker o CSV públicos | Hacen falta NIF con letra de control válida, casos de recurrencia fiscal y estacionalidad (10-oct, Navidad), que ninguna librería da. |

## Pendientes

| # | Pregunta | Propuesta |
|---|---|---|
| P-02 | ¿La organización permite usar Codex además de Kiro? | Preguntarlo; si no, Codex solo para revisión fuera del repo. |
| P-03 | Reparto de roles | Propuesta en la hoja de ruta: **Omar → Kiro/código**, **Guille → Codex/QA/diseño/pitch**; se rota en el punto de control. |
| P-07 | **Permiso de AFDA para usar su logo y su marca** | Mandarles un email. Plan B: una marca ficticia con el mismo diseño. |
| P-08 | Dirección visual definitiva (A, B o C del doc 11) | A "Sol sereno"; se confirma con los mockups. |
