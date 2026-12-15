# 02 · Marco legal y fiscal

> Resumen orientativo para diseñar el prototipo. **No es asesoramiento fiscal.** Las cifras corresponden a la normativa tras la reforma del Real Decreto-ley 6/2023 (en vigor desde 2024); hay que **confirmarlas en la web de la AEAT** el día del hackathon y citar la fuente en la app.

## 1. Ley 49/2002 (mecenazgo)

- Regula el régimen fiscal de las **entidades sin fines lucrativos** (art. 2: fundaciones, asociaciones de utilidad pública, ONGD, etc.) y los incentivos fiscales al mecenazgo.
- Solo las entidades **acogidas al régimen fiscal especial** (art. 16) pueden emitir certificados que den derecho a deducción → por eso la ficha de la entidad debe tener el campo **"acogida a la Ley 49/2002: sí/no"** y la app **no debe permitir emitir certificados si es "no"** (requisito clave de validez).

## 2. Contenido obligatorio del certificado (art. 24)

| Elemento | Campo en la app |
|---|---|
| a) NIF y datos de identificación del **donante** y de la **entidad** | Donante: nombre y apellidos / razón social, NIF, domicilio fiscal. Entidad: denominación, NIF, domicilio. |
| b) **Mención expresa** de que la entidad está incluida entre las beneficiarias del mecenazgo (art. 16 Ley 49/2002) | Texto fijo en la plantilla. |
| c) **Fecha e importe** del donativo (si es dinerario) | Fecha e importe de la donación. |
| d) Documento que acredite la entrega (solo donativos **no** dinerarios) | No aplica: el reto es solo dinero. |
| e) Mención expresa del **carácter irrevocable** | Texto fijo en la plantilla. |

Elementos **no exigidos por el art. 24 pero recomendables** para que el certificado parezca y funcione como uno real:

- Número de certificado correlativo (p. ej. `2025-0001`).
- Lugar y fecha de emisión.
- Nombre y cargo de la persona firmante + espacio para firma.
- Forma de pago (aporta trazabilidad).
- Ejercicio fiscal al que corresponde.

**Texto base propuesto** (a pulir en la spec):

> D./D.ª [firmante], en calidad de [cargo] de [denominación entidad], con NIF [NIF entidad] y domicilio en [domicilio], **CERTIFICA** que la entidad se encuentra incluida entre las reguladas en el artículo 16 de la Ley 49/2002, de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo, y que ha recibido de [donante], con NIF [NIF donante] y domicilio fiscal en [domicilio], un donativo dinerario por importe de [importe] € en fecha [fecha], mediante [forma de pago]. La donación tiene carácter **irrevocable**, sin perjuicio de lo establecido en las normas imperativas civiles que regulan la revocación de donaciones.

## 3. Deducciones (para el simulador del desafío)

### Personas físicas – IRPF (art. 19 Ley 49/2002)

| Tramo | % deducción |
|---|---|
| Primeros **250 €** donados en el año (a todas las entidades) | **80 %** |
| Resto | **40 %** |
| Resto, si es **donante recurrente** a la misma entidad | **45 %** |

- **Recurrencia:** haber donado a la **misma entidad** en los **dos ejercicios anteriores** con derecho a deducción, por importe **igual o superior** en cada uno al del ejercicio anterior.
- **Límite:** la base de deducción no puede superar el **15 % de la base liquidable** del donante.
- Algunas comunidades autónomas tienen deducciones propias adicionales → fuera de alcance; mencionarlo como aviso.

### Personas jurídicas – Impuesto sobre Sociedades (art. 20)

| Caso | % deducción |
|---|---|
| General | **40 %** |
| Recurrente (misma regla de 2 años) | **50 %** |
| Límite | 15 % de la base imponible (exceso aplicable en los 10 años siguientes) |

**Ejemplo para la demo:** particular dona 500 € en 2025 a la misma ONG, y en 2023 donó 300 € y en 2024 400 € (recurrente).
250 × 80 % = 200 € + 250 × 45 % = 112,50 € → **deduce 312,50 €; el donativo le cuesta 187,50 €.** Mensaje de impacto potente para el pitch.

## 4. Modelo 182 (declaración informativa de donativos)

- La presenta **la ONG** cada año, en **enero**, con los donativos del ejercicio anterior. Así Hacienda los incorpora al borrador de renta del donante.
- Datos por donante declarado (los relevantes para nosotros):
  - NIF del donante (y del representante legal si es menor).
  - Apellidos y nombre / razón social.
  - **Código de provincia** (2 dígitos, se obtiene de los 2 primeros dígitos del código postal) → **por eso hay que guardar el CP separado del domicilio.**
  - Clave (donativos acogidos a la Ley 49/2002).
  - % de deducción, importe total del año.
  - Donativo en especie (no, en nuestro caso).
  - Naturaleza del declarante: **F** física / **J** jurídica / **E** entidad en régimen de atribución de rentas.
  - **Recurrencia** de donativos (1 = sí, 2 = no).
- Formato oficial: fichero de registros de longitud fija (tipo 1 = declarante, tipo 2 = declarados). Para el prototipo: **exportar CSV con esos campos** y, si sobra tiempo, el fichero de longitud fija; dejar indicado que el diseño de registro debe verificarse con el publicado por la AEAT.

## 5. Validación de NIF (robustez del certificado)

| Tipo | Formato | Control |
|---|---|---|
| DNI | 8 dígitos + letra | Letra = `"TRWAGMYFPDXBNJZSQVHLCKE"[número % 23]` |
| NIE | X/Y/Z + 7 dígitos + letra | Sustituir X→0, Y→1, Z→2 y aplicar la regla del DNI |
| NIF de entidad (antiguo CIF) | Letra (A, B, G…) + 7 dígitos + control | Dígito o letra de control por el algoritmo de suma pares/impares. ONG suelen ser **G** (asociaciones/fundaciones) |

Validar formato + dígito de control en cliente **y** en servidor (si lo hay). Normalizar a mayúsculas y sin espacios ni guiones.

## 6. Protección de datos (RGPD, LOPDGDD, LSSI)

**Mínimo obligatorio del reto:**

- Enlaces a **Aviso legal** y **Política de privacidad** en el pie de **todas** las páginas.
- En cada formulario con datos personales: **información básica** (responsable, finalidad, legitimación, destinatarios —AEAT—, derechos, enlace a info adicional) y **casilla de consentimiento sin marcar**.
- **Minimización:** solo los datos que exige el certificado y el modelo 182 (nombre, NIF, domicilio fiscal, CP). Email/teléfono opcionales y justificados.
- Textos legales marcados como **"borrador orientativo generado con ayuda de IA"**.

Matiz para el jurado: la base legal real para tratar los datos fiscales es el **cumplimiento de una obligación legal** (modelo 182), no solo el consentimiento; el consentimiento aplica a usos extra (p. ej. enviar comunicaciones). Explicarlo da puntos.

**Extras (de más barato a más caro):**

1. NIF **enmascarado** en listados (`****5678Z`).
2. Registro de la **versión** de la política aceptada y fecha.
3. **Exportar** (JSON/CSV) y **borrar** los datos de un donante (con aviso: si hay donaciones del ejercicio en curso, la ONG debe conservarlas por obligación fiscal → borrado lógico / bloqueo).
4. Login con **contraseña cifrada** (hash con bcrypt/argon2 o PBKDF2).

## 7. Datos sintéticos

- **Prohibido** usar personas o NIF reales.
- Generar NIF con formato y letra de control válidos pero inventados, nombres ficticios, direcciones inventadas con CP reales de provincia (para que funcione el código de provincia).
- Incluir casos de prueba útiles para la demo: persona física recurrente, persona física nueva, empresa, donante con varias donaciones en el año, donante que supera 250 €.
- Dejar el script/JSON de semilla en `data/` y declararlo en el README.
- ✅ **Hecho:** [`data/demo/`](../../data/demo/README.md) tiene 147 donantes y unas 800 donaciones de 2022 a 2026, generadas de forma reproducible, con 9 casos fiscales preparados en [`casos-demo.md`](../../data/demo/casos-demo.md).
- Interpretación de la recurrencia usada (**verificar en la AEAT**): es recurrente en N si donó en N-1 y en N-2, con total(N-1) ≥ total(N-2) ≥ total(N-3). Los casos de la demo están diseñados para que el resultado sea el mismo con cualquier lectura razonable de la norma.
