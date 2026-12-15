# 09 · Calidad de código (base del steering `codigo.md`)

## 1. Convenciones

- **JavaScript moderno con módulos ES** (`"type": "module"`), `async/await` y sin callbacks anidados.
- **Nombres en español para el dominio** (`donante`, `importeCent`, `emitirCertificado`) y en inglés para lo técnico estándar (`req`, `res`, `next`, `router`). Coherencia por encima de todo.
- Ficheros en `kebab-case.js`, funciones y variables en `camelCase`, constantes en `MAYUSCULAS`.
- Funciones pequeñas (~30 líneas), una responsabilidad. Sin números mágicos: `TRAMO_80 = 25000` (céntimos).
- Comentarios para el **porqué** (con cita normativa: `// Art. 19.1 Ley 49/2002`), no para el qué.
- Prettier (2 espacios, comillas simples, punto y coma) y ESLint (`eslint:recommended` + `eslint-plugin-n` + `eslint-plugin-security`).

## 2. Reglas de arquitectura

1. Capas del doc 04 §2; nadie se salta capas.
2. El SQL solo en `repositories/` y **siempre parametrizado**.
3. `domain/` son funciones puras con cobertura de tests ≥ 90 %.
4. Los importes van en **céntimos enteros** de principio a fin; solo se formatean en la vista (`Intl.NumberFormat('es-ES', {style:'currency', currency:'EUR'})`).
   - ⚠️ En `es-ES`, `Intl` **no agrupa los miles de 4 cifras** por defecto (`1000,00 €`). Hay que usar `useGrouping: 'always'` para que salga `1.000,00 €`.
5. Las fechas se guardan en ISO `yyyy-mm-dd` y se formatean en la vista (`Intl.DateTimeFormat('es-ES', {dateStyle:'long'})`).
6. Cada entrada del usuario se valida con Zod en el servidor (la validación del cliente es solo para mejorar la experiencia).
7. Errores: un middleware central con páginas 404 y 500 accesibles, y sin trazas de pila en producción.
8. Configuración en `.env` validado al arrancar; el repositorio solo incluye `.env.example`. `SESSION_SECRET` es obligatorio.
9. Operaciones de varias filas (lote, periódicas) **dentro de una transacción**.
10. Numeración de certificados correlativa por ejercicio, generada dentro de una transacción para evitar duplicados.

## 3. Seguridad (checklist)

- [ ] `helmet` con una CSP estricta (`default-src 'self'`; sin `unsafe-inline`, scripts por fichero).
- [ ] Sesión con `HttpOnly`, `SameSite=Lax` y `Secure` en producción.
- [ ] CSRF en todos los `POST`.
- [ ] Límite de intentos en el login.
- [ ] bcrypt (coste ≥ 10).
- [ ] Escapado automático de Nunjucks activado; nunca `| safe` con datos del usuario.
- [ ] Autorización por rol en cada ruta (no basta con ocultar el botón).
- [ ] Ningún secreto, `.db` ni dato real en git (`.gitignore`: `node_modules`, `.env`, `data/*.db`).
- [ ] `npm audit` sin vulnerabilidades altas.

## 4. Tests

| Nivel | Qué | Herramienta |
|---|---|---|
| Unitarios | Los 9 casos de `data/demo/casos-demo.md` como tests de deducción y recurrencia; NIF (DNI, NIE, entidad; válidos e inválidos), céntimos (parseo de `"1.234,56"`), deducción y recurrencia, provincia desde el CP, formato del modelo 182 | `node:test` |
| Integración | Login, CRUD de donantes, emisión de certificado (número correlativo y snapshot), verificación, permisos por rol, CSRF | `node:test` + `supertest` con SQLite en memoria |
| Accesibilidad | axe sobre las páginas principales (0 violaciones serias o críticas) | `@axe-core/playwright` o `pa11y-ci` |
| Manual | Solo teclado, lector de pantalla NVDA, zoom 200 %, 320 px, impresión | Checklist en el README |

Scripts de `package.json`: `dev`, `start`, `test`, `test:a11y`, `lint`, `format`, `db:migrate`, `db:seed`, `db:reset`.

## 5. Definición de "hecho" para cada tarea

1. Cumple los criterios EARS de los requisitos que referencia.
2. Los tests pasan y el lint está limpio.
3. Se ha probado con teclado y a 320 px (si es una pantalla).
4. Lleva el pie legal y la información RGPD (si es un formulario).
5. Commit con el formato `[T-x.y] descripción` y la tarea marcada en `tasks.md`.

## 6. Git

- Ramas: `main` siempre funcional; `feat/<bloque>` para cada bloque.
- Commits pequeños con el ID de la tarea. Push al terminar cada bloque (no esperar a las 12:00).
- Etiqueta `v1-nucleo` en el punto de control; si algo se rompe después, se vuelve ahí.
