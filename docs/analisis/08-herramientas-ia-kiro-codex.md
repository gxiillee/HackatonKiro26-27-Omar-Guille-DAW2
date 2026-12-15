# 08 · Cómo repartimos el trabajo entre Kiro y Codex

Recursos: **Kiro con 2.000 créditos** y **Codex (plan de pago)**.

## 1. Regla de oro

El 20 % de la nota es "uso de IDE y especificaciones" **con Kiro**: trazabilidad entre la especificación y el código, steering, hooks y el chat. Por eso:

- **Kiro es el autor principal**: specs, steering, hooks y ejecución de las tareas de `tasks.md`. Todo lo que se construye debe salir de una tarea de una spec.
- **Codex es el revisor y especialista**: revisa, encuentra errores, escribe tests extra, audita la accesibilidad y la seguridad, y hace refactors puntuales. No construye funcionalidades por su cuenta.
- Si Codex cambia código, el commit debe referenciar la tarea de Kiro (`[T-2.3] Corrige el redondeo de céntimos (revisión con Codex)`), y Kiro debe saberlo (marcar la tarea o añadir una nueva).

> ⚠️ **Confirmar con la organización** que se permite usar otra herramienta de IA además de Kiro. El reto dice "construye con Kiro". Si hay duda, Codex se limita a revisión y tests, y se menciona con transparencia en el README.

## 2. Presupuesto de créditos de Kiro

No sabemos el coste exacto de cada acción, así que lo repartimos **en porcentajes** y medimos en el primer bloque:

| Fase | % aprox. | Créditos | Notas |
|---|---|---|---|
| Steering + specs (requisitos, diseño, tareas) ×3 | 20 % | ~400 | Ahorro: llevamos ya redactados los docs 02, 03, 04 y 06 → Kiro refina, no inventa. |
| Núcleo (RF-01 a RF-04 + transversales) | 35 % | ~700 | La prioridad absoluta. |
| Oleada 1 de extras | 20 % | ~400 | |
| Mejoras y desafío (RF-05 a RF-09) | 15 % | ~300 | |
| Reserva para errores y demo | 10 % | ~200 | **No se toca hasta las 11:30.** |

Consejos para gastar menos:

- Usar el modo **spec**, con tareas pequeñas y concretas; pedir "ejecuta la tarea 2.3", no "haz la app".
- Usar el steering para no repetir instrucciones en cada mensaje.
- No regenerar pantallas enteras para cambiar un color: eso se hace a mano o con Codex.
- Ver el consumo de créditos tras la primera tarea y ajustar.

## 3. Qué hace cada herramienta

| Tarea | Herramienta |
|---|---|
| `requirements.md`, `design.md`, `tasks.md` | **Kiro** (a partir de estos docs) |
| Steering (`product`, `tech`, `structure`, accesibilidad, RGPD, dominio fiscal, estilo de código) | **Kiro** |
| Hooks (tests al guardar, revisión de accesibilidad, actualizar el README) | **Kiro** |
| Ejecución de las tareas de construcción | **Kiro** |
| Revisión de código de cada bloque terminado (errores, seguridad, SQL, XSS) | **Codex** |
| Tests unitarios de los límites de `domain/` (NIF, céntimos, deducción, recurrencia) | Kiro mediante un hook; **Codex** amplía los casos límite |
| Auditoría de accesibilidad (axe/pa11y) y corrección de detalles | **Codex** |
| Generador de datos sintéticos (NIF válidos inventados) | Kiro (tarea de la spec) y revisión de Codex |
| Textos legales (borradores orientativos) | Kiro |
| README, checklists y guion del pitch | Kiro + nosotros |

## 4. Flujo de trabajo en pareja

```
[Persona A · Kiro]  spec → tarea → código → test verde → commit [T-x.y]
                                                 │
[Persona B · Codex] ◄────── revisa el commit ────┘  → issues/fixes → avisa a A
                    + datos sintéticos, textos legales, README, pruebas de teclado y móvil
```

Se rota en el punto de control de las 10:50 para que **los dos sepan explicar Kiro** (regla de parejas).

## 5. Prompts preparados (para no pensar el día del reto)

1. **Kiro, crear la spec del núcleo**: "Usando el steering y estos requisitos [pegar RF-01..RF-04 y RNF del doc 03], genera `requirements.md` en formato EARS manteniendo los IDs; después, `design.md` con la arquitectura del doc 04, y `tasks.md` con tareas pequeñas que referencien los IDs de los requisitos."
2. **Codex, revisión**: "Revisa este diff buscando errores de lógica, inyección SQL, XSS, CSRF, errores de redondeo en céntimos y problemas de accesibilidad WCAG 2.1 AA en las plantillas Nunjucks. Prioriza y no reescribas lo que funciona."
3. **Codex, tests límite**: "Escribe tests con `node:test` para `domain/deduccion.js`: 0 €, 250 €, 250,01 €, recurrencia con importes iguales, decreciente o con un hueco de año, y persona jurídica."
