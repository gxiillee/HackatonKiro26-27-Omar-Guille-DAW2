# 07 · Funcionalidades extra (cerradas por prioridad)

> Sustituye a la tabla de propuestas P1–P9 del doc 05. Cada extra lleva un ID (E-xx) que pasa a [03-requisitos.md](03-requisitos.md) y luego a las specs de Kiro.

Criterio de orden: **puntos que suma ÷ esfuerzo**, siempre después del núcleo.

## Oleada 1 · Van sí o sí (dan muchos puntos y cuestan poco)

| ID | Extra | Criterio que sube | Por qué |
|---|---|---|---|
| E-01 | **Código de verificación + QR en el certificado** → `/verificar/:codigo` público, que muestra "auténtico" y comprueba el hash | Funcionalidad (validez), wow en la demo | Como el CSV de la AEAT. Escanearlo con el móvil en directo es el momento estrella del pitch. |
| E-02 | **Checklist del art. 24 junto al certificado** y bloqueo si falta algo o la entidad no está acogida | Funcionalidad (validez) | "Certificado imposible de hacer mal". |
| E-03 | **Login con roles** (ADMIN / GESTION) y contraseñas con hash bcrypt | RGPD (extra explícito) | Lo pide el reto como extra. |
| E-04 | **NIF enmascarado** en los listados y en la verificación pública | RGPD (extra explícito) | Una función de presentación. |
| E-05 | **Registro de versión de la política aceptada** (versión y fecha por donante) | RGPD (extra explícito) | Dos columnas y una constante. |
| E-06 | **Exportar (JSON) y dar de baja los datos de un donante** con aviso de conservación fiscal | RGPD (extra explícito) | Derechos de acceso, portabilidad y supresión. |
| E-07 | **Panel de accesibilidad**: alto contraste, modo oscuro, tamaño de texto (100–200 %), reducir movimiento. Se guarda en una cookie técnica | Accesibilidad (extras explícitos) | Cubre 3 extras del reto de una vez. |
| E-08 | **Leer en voz alta** el certificado y las ayudas (Web Speech API, voz en español) | Accesibilidad (extra explícito) | Unas 20 líneas de JS. |
| E-09 | **Transiciones de página y sello animado** (M1, M2 del doc 06) | Presentación, wow | Solo CSS; respeta el movimiento reducido. |

## Oleada 2 · Si el núcleo y la oleada 1 están verdes

| ID | Extra | Criterio |
|---|---|---|
| E-10 | **Panel** con contadores animados y gráfico mensual accesible (SVG + tabla) | Presentación, impacto |
| E-11 | **Paleta de comandos Ctrl+K** (buscar donante, "nueva donación", "emitir anual"…) | Accesibilidad (teclado), wow |
| E-12 | **Certificados anuales en lote** (un PDF con todos o un ZIP) para un ejercicio | Impacto (lo que de verdad ahorra horas en enero) |
| E-13 | **Página "Lectura fácil"**: qué es un certificado y cómo se deduce | Accesibilidad (extra explícito), impacto |
| E-14 | **Registro de auditoría** (quién emitió, exportó o borró y cuándo) | RGPD (responsabilidad proactiva) |
| E-15 | **Aviso de recurrencia**: "A Laura le faltan 50 € este año para mantener el 45 %" | Impacto, desafío |

## Oleada 3 · Solo si sobra tiempo

| ID | Extra | Criterio |
|---|---|---|
| E-16 | **Importar donantes desde CSV** con informe de filas erróneas | Impacto |
| E-17 | **Formulario público "Hazte donante"** (sin pago real) que crea una donación pendiente de confirmar, con casilla de consentimiento | RGPD, impacto |
| E-18 | **Copia de seguridad** (descargar y restaurar el `.db`) | Robustez |
| E-19 | **Carta de agradecimiento personalizada** junto al certificado | Impacto, foco en las personas |
| E-20 | **Anular un certificado** (queda marcado y la verificación muestra "anulado") | Funcionalidad |

## Descartado (y por qué; útil si pregunta el jurado)

| Idea | Motivo |
|---|---|
| Envío real de emails | Requiere un servicio externo con claves (riesgo de secretos) y datos reales. |
| Pasarela de pago | Fuera del reto; riesgo legal. |
| Firma electrónica cualificada | Necesita un certificado digital real. |
| Presentación telemática del 182 | Necesita certificado de la AEAT; exportamos el fichero. |
| Framework SPA (React, etc.) | Más complejidad sin ganar puntos; el SSR es más accesible por defecto. |
