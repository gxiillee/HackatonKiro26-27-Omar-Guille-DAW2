# 05 · Propuestas de valor, preparación de Kiro y pitch

## 1. Propuestas para diferenciarnos

> **Superado:** la lista cerrada y priorizada de extras está en [07-funcionalidades-extra.md](07-funcionalidades-extra.md), y las decisiones en [10-decisiones.md](10-decisiones.md). Esta tabla se conserva como histórico de la ideación.

Ideas ordenadas por relación **impacto / esfuerzo**.

| # | Idea | Criterio que sube | Esfuerzo |
|---|---|---|---|
| P1 | **"Certificado imposible de hacer mal"**: la app bloquea emitir si falta cualquier dato del art. 24 y muestra un checklist verde de cumplimiento junto al certificado. | Funcionalidad, impacto | Bajo |
| P2 | **Vista previa del coste real** para el donante en el propio certificado anual ("Te deducirás aprox. X €; tu donativo te cuesta Y €"). Fideliza donantes. | Impacto, desafío | Bajo-medio |
| P3 | **Aviso de recurrencia**: "A Laura le falta donar 50 € este año para mantener el 45 % el año que viene". Ayuda a la ONG a captar. | Impacto, desafío | Medio |
| P4 | **Panel de accesibilidad**: alto contraste, tamaño de texto, reducir movimiento, leer certificado en voz alta. | Accesibilidad (extras) | Bajo-medio |
| P5 | **Ayuda en lectura fácil**: "¿Qué es un certificado de donación?" explicado en frases cortas. | Accesibilidad, impacto | Bajo |
| P6 | **Envío en lote de certificados anuales** (genera todos los de un ejercicio en un PDF/ZIP). Lo que de verdad ahorra horas en enero. | Impacto, funcionalidad | Medio |
| P7 | **Exportar/borrar mis datos** por donante + registro de versión de privacidad aceptada. | RGPD (extras) | Bajo |
| P8 | **Importar donantes desde CSV/Excel** (las ONG ya tienen sus hojas). | Impacto | Medio |
| P9 | **Hook de Kiro** que genere tests al guardar `nif.js`/`deduccion.js` y otro que actualice el README/checklist. | Specs/IDE (20 %) | Bajo |

**Propuesta recomendada para el día:** núcleo + P1 + P4 (parcial) + P7 + P9 + mejoras PDF y certificado anual. Si sobra tiempo: P2/P3 (que son el desafío del simulador presentado con foco social).

Nombre provisional del producto (elegir uno): **"DonaCert"**, **"Certifica"**, **"Mecenas"**, **"GraciasCert"**.

## 2. Preparación de Kiro (lo que llevamos pensado)

### Steering (`.kiro/steering/`)

| Fichero | Contenido |
|---|---|
| `product.md` | Qué es, para quién (personas del doc 01), alcance y fuera de alcance. |
| `tech.md` | Stack elegido, librerías permitidas, cómo arrancar, sin secretos en el repo. |
| `structure.md` | Estructura de carpetas (doc 04) y convenciones de nombres. |
| `idioma-y-estilo.md` | Todo en español; formatos `1.234,56 €` y fechas largas; lenguaje claro. |
| `accesibilidad.md` | Los mínimos WCAG 2.1 AA del reto como reglas obligatorias para cada pantalla (labels, foco, contraste, `lang`, headings, 320 px, 44 px). |
| `rgpd.md` | Pie legal en todas las páginas, casilla sin marcar, info básica, minimización, enmascarado de NIF, datos solo sintéticos. |
| `dominio-fiscal.md` | Resumen del doc 02: art. 24, porcentajes, recurrencia, validación NIF. Así Kiro no se inventa la normativa. |

### Specs (`.kiro/specs/`)

Opción simple y trazable: **una spec por bloque**.

1. `nucleo-certificados/` (RF-01 a RF-04 + RNF) ← la primera y más cuidada.
2. `mejoras/` (RF-05 a RF-07).
3. `desafio-fiscal/` (RF-08, RF-09).

Cada una con `requirements.md`, `design.md`, `tasks.md`. En las tareas, referenciar los IDs (`_Requisitos: RF-02.2, RNF-01_`).

### Hooks (`.kiro/hooks/`)

- Al guardar un fichero de `js/validacion` o `js/fiscal` → generar/actualizar tests unitarios.
- Al guardar una vista → revisar checklist de accesibilidad de la pantalla.
- Manual: "Actualizar README" con instrucciones y checklists.

### Skills

Si Kiro permite skills en el proyecto: una skill "generar-datos-sinteticos" (NIF válidos inventados) y otra "revisar-accesibilidad".

## 3. Checklist de entregables (punto 2.4)

- [ ] Prototipo funcionando en local + demo en escritorio y móvil
- [ ] `.kiro/specs/`
- [ ] `.kiro/steering/` (y skills/hooks)
- [ ] Código limpio, modular, sin secretos (`.gitignore`, `.env.example` si aplica)
- [ ] (Opcional) GitHub Pages
- [x] `data/demo/` con datos sintéticos (hecho: generador reproducible + JSON/CSV + casos de demo)
- [ ] README: cómo arrancar + checklist accesibilidad + checklist responsive
- [ ] Pitch de 3 min

## 4. Guion del pitch (3 min)

| Tiempo | Bloque | Contenido |
|---|---|---|
| 0:00–0:25 | **Problema** | "En enero, la administrativa de una ONG pequeña dedica días a hacer certificados a mano. Un error en un NIF y el donante pierde su deducción." |
| 0:25–0:45 | **A quién ayuda** | Gestora de la ONG → donantes → la misión de la ONG. |
| 0:45–1:50 | **Demo** | Flujo principal (doc 04 §3) + cambio a móvil + navegación con teclado. |
| 1:50–2:30 | **Cómo lo hemos construido** | Specs → steering (accesibilidad y fiscal) → hooks de tests. Enseñar 1 requisito EARS y su tarea. |
| 2:30–3:00 | **Impacto** | "Un donativo de 500 € le cuesta al donante 187,50 €; nuestra app se lo dice y le ayuda a repetir." Horas ahorradas, cero errores de certificado. |

Preguntas probables del jurado (preparar respuesta):

- ¿Por qué el certificado es válido? → art. 24, checklist P1, bloqueo si la entidad no está acogida.
- ¿Qué pasa con los datos? → local/sintéticos, base legal, enmascarado, exportar/borrar.
- ¿Cómo comprobasteis la accesibilidad? → teclado, contraste, 320 px, lector de pantalla.
- ¿Qué hizo la IA y qué hicisteis vosotros? → revisamos y corregimos specs, decisiones de diseño propias (céntimos, snapshot, CP).

## 5. Riesgos

| Riesgo | Mitigación |
|---|---|
| Se nos va el tiempo en mejoras y el núcleo falla | Checkpoint 10:50 innegociable. |
| Kiro genera normativa incorrecta | Steering `dominio-fiscal.md` con datos verificados. |
| Accesibilidad al final = no da tiempo | Steering desde el principio, probar cada pantalla al terminarla. |
| Datos reales por descuido | Solo semilla generada; revisar antes del push. |
| Uno de la pareja no sabe explicar Kiro | Rotar roles en el checkpoint. |

## 6. Decisiones

Movidas a [10-decisiones.md](10-decisiones.md). La arquitectura queda cerrada: Node + SQLite.

Añadidos al steering: `codigo.md` (doc 09) y `diseno.md` (paleta, tipografía y movimiento del doc 06).
