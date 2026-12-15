# 03 · Requisitos (borrador para la spec de Kiro)

> Kiro redacta los criterios de aceptación en formato **EARS** ("CUANDO… EL SISTEMA DEBE…"). Este borrador ya va en ese formato para pegarlo o usarlo de guía en `requirements.md`. Cada requisito lleva un ID para la trazabilidad con `tasks.md`.

Prioridad: **N** = núcleo · **M** = mejora · **D** = desafío · **T** = transversal obligatorio · **X** = extra.

## RF-01 Ficha de la entidad · N

*Como gestora, quiero registrar los datos de mi ONG para que aparezcan en los certificados.*

1. EL SISTEMA DEBE permitir guardar denominación, NIF, domicilio (calle, CP, municipio, provincia), indicador de acogida a la Ley 49/2002 y nombre y cargo del firmante.
2. CUANDO el NIF de la entidad no tenga formato o dígito de control válido, EL SISTEMA DEBE mostrar un error asociado al campo y no guardar.
3. MIENTRAS la entidad no esté acogida a la Ley 49/2002, EL SISTEMA DEBE impedir emitir certificados e informar del motivo.
4. MIENTRAS no exista ficha de entidad, EL SISTEMA DEBE guiar a la gestora a crearla antes de cualquier otra acción.
5. EL SISTEMA DEBE permitir configurar un importe mínimo para emitir certificado (por defecto 0 €; en la demo de AFDA, 15 €) y avisar cuando una donación no lo alcance.

## RF-02 Donantes · N

*Como gestora, quiero dar de alta donantes para poder asociarles donaciones.*

1. EL SISTEMA DEBE permitir crear, consultar, editar y listar donantes con: tipo (persona física / jurídica), nombre y apellidos o razón social, NIF, domicilio fiscal (vía, CP, municipio, provincia).
2. CUANDO el NIF sea inválido, EL SISTEMA DEBE mostrar el error y no guardar.
3. CUANDO ya exista un donante con el mismo NIF, EL SISTEMA DEBE avisar y no duplicarlo.
4. EL SISTEMA DEBE exigir la casilla de consentimiento/información (sin marcar por defecto) antes de guardar.
5. EL SISTEMA DEBE permitir buscar donantes por nombre o NIF.
6. EL SISTEMA DEBE mostrar el NIF enmascarado en los listados. *(X)*

## RF-03 Donaciones en dinero · N

*Como gestora, quiero registrar cada donación recibida.*

1. EL SISTEMA DEBE permitir registrar una donación con donante, fecha, importe y forma de pago (transferencia, Bizum, tarjeta, domiciliación, efectivo).
2. CUANDO el importe sea ≤ 0 o tenga más de 2 decimales, EL SISTEMA DEBE rechazarlo.
3. CUANDO la fecha sea futura, EL SISTEMA DEBE rechazarla.
4. EL SISTEMA DEBE listar donaciones filtrando por ejercicio y donante, con total.
5. CUANDO una donación tenga certificado emitido, EL SISTEMA DEBE avisar antes de editarla o borrarla.

## RF-04 Certificado individual · N

*Como gestora, quiero generar el certificado de una donación para entregarlo al donante.*

1. CUANDO la gestora pida el certificado de una donación, EL SISTEMA DEBE generar un documento con todo el contenido del art. 24 (ver doc 02 §2).
2. EL SISTEMA DEBE asignar un número de certificado correlativo por ejercicio.
3. EL SISTEMA DEBE ofrecer una versión imprimible (estilos de impresión: sin menús ni botones, A4).
4. EL SISTEMA DEBE mostrar el importe en formato español (`1.234,56 €`) y la fecha en formato largo (`15 de diciembre de 2025`).

## RF-05 Certificado anual · M

1. CUANDO la gestora elija un donante y un ejercicio, EL SISTEMA DEBE generar un certificado con la lista de donaciones (fecha, importe) y el total del ejercicio.

## RF-06 Exportación a PDF · M

1. EL SISTEMA DEBE permitir descargar los certificados en PDF con nombre `certificado_<ejercicio>_<número>.pdf`.

## RF-07 Donaciones periódicas e histórico · M

1. EL SISTEMA DEBE permitir definir una donación periódica (importe, periodicidad mensual/trimestral/anual, fecha de inicio y fin opcional) y generar las donaciones correspondientes.
2. EL SISTEMA DEBE mostrar en la ficha del donante su histórico de donaciones con totales por año.

## RF-08 Simulador de deducción IRPF · D

1. CUANDO se elija un donante persona física y un ejercicio, EL SISTEMA DEBE calcular la deducción (80 % hasta 250 €, 40 % o 45 % el resto) aplicando la regla de recurrencia con los datos de los 2 ejercicios anteriores.
2. EL SISTEMA DEBE marcar visualmente a los donantes recurrentes en los listados.
3. EL SISTEMA DEBE mostrar el "coste real" de la donación para el donante y un aviso de que el cálculo es orientativo (límite 15 % base liquidable, deducciones autonómicas).
4. Opcional: tratamiento de personas jurídicas (40 % / 50 %).

## RF-09 Exportación modelo 182 · D

1. CUANDO se elija un ejercicio, EL SISTEMA DEBE exportar un fichero con un registro por donante: NIF, nombre, código de provincia, clave, % deducción, importe total, naturaleza (F/J), recurrencia (1/2).

## RF-10 Acceso y roles · X (E-03)

1. EL SISTEMA DEBE exigir inicio de sesión para todas las rutas excepto login, verificación pública y páginas legales.
2. EL SISTEMA DEBE guardar las contraseñas con hash bcrypt (coste ≥ 10) y nunca en claro.
3. CUANDO haya 5 intentos fallidos de login desde la misma IP en 15 min, EL SISTEMA DEBE bloquear temporalmente nuevos intentos.
4. MIENTRAS el usuario tenga rol GESTION, EL SISTEMA DEBE impedir editar la entidad, exportar el modelo 182, dar de baja donantes y ver la auditoría.
5. EL SISTEMA DEBE usar cookies de sesión `HttpOnly`, `SameSite=Lax` y token CSRF en todos los formularios.

## RF-11 Verificación del certificado · X (E-01, E-02)

1. CUANDO se emita un certificado, EL SISTEMA DEBE generar un código de verificación aleatorio (≥ 128 bits), guardar el hash SHA-256 del snapshot y mostrar un QR que apunte a `/verificar/<codigo>`.
2. CUANDO alguien acceda a `/verificar/<codigo>` válido, EL SISTEMA DEBE mostrar número, entidad, fecha, importe y NIF del donante enmascarado, y confirmar que el contenido coincide con el hash.
3. CUANDO el código no exista o el certificado esté anulado, EL SISTEMA DEBE indicarlo claramente sin revelar más datos.
4. MIENTRAS falte algún dato obligatorio del art. 24, EL SISTEMA DEBE mostrar la checklist con el elemento pendiente y deshabilitar "Emitir".

## RF-12 Derechos de protección de datos · X (E-04, E-05, E-06, E-14)

1. EL SISTEMA DEBE guardar la versión y la fecha de la información de privacidad aceptada para cada donante.
2. EL SISTEMA DEBE permitir exportar en JSON todos los datos de un donante (datos personales, donaciones y certificados).
3. CUANDO se solicite la baja de un donante con donaciones en los últimos 4 ejercicios, EL SISTEMA DEBE bloquear sus datos (borrado lógico) e informar de la obligación de conservación; si no las tiene, DEBE permitir el borrado definitivo con confirmación.
4. EL SISTEMA DEBE registrar en la auditoría las altas, ediciones, emisiones, exportaciones y bajas, con usuario y fecha.

## RF-13 Panel y búsqueda · X (E-10, E-11)

1. EL SISTEMA DEBE mostrar en el panel el total recaudado, el número de donantes, los recurrentes y los certificados pendientes del ejercicio, y un gráfico mensual con una tabla equivalente accesible.
2. CUANDO el usuario pulse Ctrl/⌘+K, EL SISTEMA DEBE abrir una paleta de comandos navegable con teclado que busque donantes y acciones.

## RF-14 Certificados en lote · X (E-12)

1. CUANDO se elija un ejercicio, EL SISTEMA DEBE generar los certificados anuales de todos los donantes con donaciones en ese ejercicio que no tengan uno emitido, y ofrecerlos en un único PDF.

## RF-15 Preferencias de accesibilidad · X (E-07, E-08, E-13)

1. EL SISTEMA DEBE ofrecer modo alto contraste, modo oscuro, tamaño de texto (100–200 %) y reducción de movimiento, recordados en una cookie técnica.
2. EL SISTEMA DEBE respetar `prefers-reduced-motion`, `prefers-color-scheme` y `forced-colors`.
3. EL SISTEMA DEBE ofrecer un botón "Leer en voz alta" en el certificado y en las ayudas, usando la voz en español del navegador.
4. EL SISTEMA DEBE incluir una página de ayuda en lectura fácil.

## RNF – Requisitos no funcionales

| ID | Tipo | Requisito |
|---|---|---|
| RNF-01 | T · Accesibilidad | WCAG 2.1 AA: todo usable con teclado, foco visible, contraste ≥ 4,5:1, `<label>` en todos los campos, `alt` en imágenes, jerarquía de encabezados correcta, `lang="es"`. Errores de formulario anunciados (`aria-describedby`, `aria-live`). |
| RNF-02 | T · Responsive | Correcto desde 320 px hasta escritorio, sin scroll horizontal, objetivos táctiles ≥ 44×44 px. Tablas que se transforman en tarjetas en móvil. |
| RNF-03 | T · RGPD | Aviso legal y privacidad en el pie de todas las páginas; info básica + casilla sin marcar en formularios; minimización. |
| RNF-04 | T · Datos | Solo datos sintéticos en la demo, cargables con un script de semilla. |
| RNF-05 | Seguridad | Sin secretos en el repositorio (`.env` en `.gitignore`, `.env.example`). Validación también en servidor si lo hay. Escapar salidas (XSS). |
| RNF-06 | Calidad | Código modular (validaciones, cálculo fiscal y plantillas separados). Tests unitarios mínimos de validación de NIF y cálculo de deducción. |
| RNF-07 | Idioma | Interfaz, specs y código comentado en español; textos claros, sin jerga fiscal sin explicar. |
| RNF-08 | X · Accesibilidad | Modo alto contraste, `prefers-reduced-motion`, lectura en voz alta del certificado (Web Speech API), versión de lectura fácil de la ayuda, prueba con lector de pantalla (NVDA), zoom 200 %. |

## Fuera de alcance (decirlo explícitamente en la spec)

- Donaciones en especie.
- Firma electrónica cualificada de certificados.
- Pasarela de pago real.
- Presentación telemática del modelo 182 a la AEAT.
- Deducciones autonómicas.
