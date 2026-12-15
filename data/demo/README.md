# Datos sintéticos de la demo

> **Todos los datos son ficticios.** No hay personas, NIF, IBAN ni direcciones reales. Los NIF tienen formato y letra de control válidos (para que la validación funcione), pero se generan al azar y no están vinculados a nadie. El NIF de la entidad también es inventado (no es el de AFDA).

## Contenido

| Fichero | Qué es |
|---|---|
| `entidad.json` | Ficha de la entidad (AFDA en modo demo, con NIF ficticio, firmante ficticio e importe mínimo para el certificado de 15 €). |
| `usuarios.json` | 2 usuarios de demo (ADMIN y GESTION). Las contraseñas están en claro **solo aquí**: la semilla las guarda con hash bcrypt en la base de datos. |
| `donantes.json` / `.csv` | 147 donantes: 132 personas físicas (incluidos NIE) y 15 empresas o entidades, de 7 provincias (sobre todo Aragón). |
| `donaciones_periodicas.json` | Cuotas mensuales domiciliadas de los socios. |
| `donaciones.json` / `.csv` | ~800 donaciones de 2022 a 2026 (hasta el 14-12-2026), en céntimos. |
| `casos-demo.md` | **Los 9 casos preparados para la demo y los tests**, con la deducción esperada. |
| `generar-datos.mjs` | El generador (reproducible, sin dependencias). |

Los CSV usan `;` como separador, decimales con coma y BOM UTF-8, para que se abran bien en Excel en español.

## Regenerar

```powershell
node data/demo/generar-datos.mjs
```

La semilla es fija, así que siempre salen los mismos datos. El script **se autocomprueba** y aborta si encuentra NIF inválidos o duplicados, fechas futuras, importes no positivos o donaciones anteriores al alta del donante.

## Por qué resultan creíbles

- **Crecimiento realista**: unos 2.900 € en 2022 y unos 27.000 € en 2026. La asociación crece y cada año hay más donantes recurrentes.
- **Estacionalidad**: picos en diciembre (Navidad y Giving Tuesday), en torno al **10 de octubre** (Día Mundial de la Salud Mental, clave para AFDA) y en la cuesta de enero.
- **Perfiles de donante**: socios con cuota mensual domiciliada (que a veces la suben), donantes anuales, esporádicos, Bizum de campaña y empresas con donativos de fin de año.
- **Geografía**: municipios y códigos postales reales (datos públicos), la mayoría en Zaragoza, Huesca y Teruel. Así el código de provincia del modelo 182 funciona.
- **Diversidad**: nombres y apellidos frecuentes en España y en Aragón (tomando como referencia las listas públicas de frecuencia del INE), y también de origen rumano, magrebí o chino, como en la población real de Aragón. Hay NIE además de DNI.
- **RGPD**: versión de la información de privacidad aceptada (1.0 / 1.1), emails opcionales (`@example.com`, un dominio reservado) y un donante dado de baja y bloqueado.
- **Casos fiscales límite** diseñados a mano (`casos-demo.md`): recurrente, casi recurrente, años sin donar, tramo de 250 €, importe bajo el mínimo y empresas al 40 % y al 50 %.

## ¿Por qué no usamos Faker u otra librería?

Una librería de datos falsos (por ejemplo `@faker-js/faker` en español) sirve para nombres y direcciones, pero **no genera NIF con la letra de control correcta, ni casos de recurrencia fiscal, ni estacionalidad**. Con un generador propio controlamos exactamente lo que la demo necesita y no añadimos dependencias.

## Uso previsto en la app

El script `npm run db:seed` (se construirá con Kiro) leerá estos JSON, aplicará el hash a las contraseñas y los insertará en SQLite. Los tests unitarios de deducción y recurrencia usarán los resultados de `casos-demo.md`.
