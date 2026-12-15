# 04 · Arquitectura, modelo de datos y pantallas

> **Decisión cerrada:** Node.js + **SQLite**, con las páginas generadas en el servidor (HTML real, accesible y funcional sin JavaScript) y JavaScript añadido solo para mejorar la experiencia (animaciones, paleta de comandos, validación en vivo). Ver justificación en [10-decisiones.md](10-decisiones.md).

## 1. Stack

| Capa | Elección | Por qué |
|---|---|---|
| Runtime | **Node.js 24 LTS o superior** (en el equipo: v26.9) | Lo conocemos de DAW2; trae SQLite integrado. |
| Base de datos | **SQLite** mediante el módulo nativo **`node:sqlite`** (`DatabaseSync`) | Sin compilar nada en Windows (comprobado: funciona en Node 26 con SQLite 3.53). Alternativa si falla: `better-sqlite3`. |
| Servidor | **Express 5** | Estándar, con un ecosistema de seguridad maduro. |
| Plantillas | **Nunjucks** (herencia de layouts, macros de componentes, escapado automático contra XSS) | HTML semántico controlado al 100 %: clave para la accesibilidad. |
| Validación | **Zod**: esquemas compartidos de formularios | Mensajes de error en español, un único sitio para las reglas. |
| Seguridad | `helmet` (cabeceras + CSP), `express-session`, `csrf-sync`, `express-rate-limit`, `bcryptjs` | El token CSRF va en los formularios; las contraseñas se guardan con hash. `bcryptjs` es JS puro: nada que compilar. |
| PDF | **Puppeteer**: imprime la *misma* plantilla HTML del certificado a PDF A4 | Una sola plantilla para la pantalla, la impresión y el PDF. Plan B: `window.print()` con `print.css`. |
| QR | `qrcode` | Código de verificación en el certificado (extra E-01). |
| Gráficos | SVG generado en el servidor + tabla equivalente | Accesible y sin librerías pesadas. |
| CSS | CSS propio con *custom properties* (tokens) y capas `@layer` | Sin dependencias, control total del contraste y de los modos. |
| JS cliente | Vanilla, módulos ES, sin *bundler* | Cero configuración. |
| Tipografías | `@fontsource` (archivos servidos desde nuestro servidor) | **Sin CDN de Google**: así no se envían IP a terceros (punto RGPD). |
| Tests | `node:test` + `supertest` + `@axe-core/playwright` o `pa11y-ci` | Unitarios, de integración y de accesibilidad automatizada. |
| Calidad | ESLint (flat config) + Prettier + EditorConfig | Ver [09-calidad-codigo.md](09-calidad-codigo.md). |

## 2. Arquitectura por capas

```
Navegador
   │  HTML (SSR) + CSS + JS progresivo
   ▼
routes/        → define URL y middlewares (auth, csrf, validación)
controllers/   → lee la petición, llama al servicio, renderiza la vista o redirige
services/      → LÓGICA DE NEGOCIO pura: certificados, cálculo fiscal, recurrencia, modelo 182
domain/        → funciones puras sin E/S: nif.js, importes.js, deduccion.js, fechas.js  (100 % testeadas)
repositories/  → ÚNICO sitio con SQL (consultas parametrizadas)
db/            → conexión, migraciones .sql numeradas, semilla
```

Reglas: los controladores no tocan SQL; los repositorios no tienen lógica de negocio; `domain/` no importa nada de Express ni de la base de datos.

## 3. Estructura de carpetas

```
src/
  app.js                 ← crea la app Express (exportable para los tests)
  server.js              ← arranca el puerto
  config/                ← lectura de .env validada con Zod
  db/
    connection.js
    migrations/001_inicial.sql, 002_…
    seed/semilla.js      ← datos sintéticos
  domain/                ← nif.js, importes.js, fechas.js, deduccion.js, recurrencia.js
  repositories/          ← entidad, donantes, donaciones, certificados, usuarios, auditoria
  services/              ← certificados, pdf, modelo182, simulador, privacidad
  controllers/
  routes/
  middlewares/           ← auth, csrf, errores, locals (usuario, flash, preferencias a11y)
  validation/            ← esquemas Zod
  views/
    layouts/base.njk
    partials/            ← cabecera, pie legal, navegación, toasts
    components/          ← macros: campo, botón, tabla-responsive, tarjeta, badge
    pages/
    certificados/        ← plantilla A4 compartida (pantalla/impresión/PDF)
  public/
    css/  tokens.css, base.css, components.css, print.css, motion.css
    js/   motion.js, command-palette.js, nif-live.js, contador.js, a11y-panel.js, tts.js
    fonts/ img/
data/
  app.db (ignorado por git), demo/semilla.json
tests/  unit/, integration/, a11y/
.kiro/  steering/, specs/, hooks/
```

## 4. Modelo de datos (SQLite)

Borrador de DDL para el `design.md`; Kiro lo convertirá en la migración `001_inicial.sql`.

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE entidad (
  id INTEGER PRIMARY KEY CHECK (id = 1),          -- solo una ONG por instalación
  denominacion TEXT NOT NULL,
  nif TEXT NOT NULL,
  acogida_ley_49_2002 INTEGER NOT NULL CHECK (acogida_ley_49_2002 IN (0,1)),
  domicilio TEXT NOT NULL, cp TEXT NOT NULL CHECK (length(cp)=5),
  municipio TEXT NOT NULL, provincia TEXT NOT NULL,
  firmante_nombre TEXT NOT NULL, firmante_cargo TEXT NOT NULL,
  logo_path TEXT,
  actualizado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE donante (
  id INTEGER PRIMARY KEY,
  tipo TEXT NOT NULL CHECK (tipo IN ('FISICA','JURIDICA')),
  nombre TEXT NOT NULL,                 -- nombre o razón social
  apellidos TEXT,                       -- solo persona física
  nif TEXT NOT NULL UNIQUE,
  domicilio TEXT NOT NULL, cp TEXT NOT NULL, municipio TEXT NOT NULL, provincia TEXT NOT NULL,
  email TEXT,                           -- opcional
  privacidad_version TEXT NOT NULL,     -- versión de la información aceptada
  privacidad_fecha TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1,    -- borrado lógico / bloqueo
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE donacion_periodica (
  id INTEGER PRIMARY KEY,
  donante_id INTEGER NOT NULL REFERENCES donante(id),
  importe_cent INTEGER NOT NULL CHECK (importe_cent > 0),
  periodicidad TEXT NOT NULL CHECK (periodicidad IN ('MENSUAL','TRIMESTRAL','ANUAL')),
  forma_pago TEXT NOT NULL,
  inicio TEXT NOT NULL, fin TEXT,
  activa INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE donacion (
  id INTEGER PRIMARY KEY,
  donante_id INTEGER NOT NULL REFERENCES donante(id),
  fecha TEXT NOT NULL,                  -- ISO yyyy-mm-dd
  ejercicio INTEGER GENERATED ALWAYS AS (CAST(substr(fecha,1,4) AS INTEGER)) STORED,
  importe_cent INTEGER NOT NULL CHECK (importe_cent > 0),
  forma_pago TEXT NOT NULL CHECK (forma_pago IN ('TRANSFERENCIA','BIZUM','TARJETA','DOMICILIACION','EFECTIVO')),
  periodica_id INTEGER REFERENCES donacion_periodica(id),
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_donacion_donante_ejercicio ON donacion(donante_id, ejercicio);

CREATE TABLE certificado (
  id INTEGER PRIMARY KEY,
  numero TEXT NOT NULL UNIQUE,          -- 2025-0007
  tipo TEXT NOT NULL CHECK (tipo IN ('INDIVIDUAL','ANUAL')),
  ejercicio INTEGER NOT NULL,
  donante_id INTEGER NOT NULL REFERENCES donante(id),
  donacion_id INTEGER REFERENCES donacion(id),
  importe_total_cent INTEGER NOT NULL,
  codigo_verificacion TEXT NOT NULL UNIQUE,  -- para el QR (extra E-01)
  hash_contenido TEXT NOT NULL,              -- SHA-256 del snapshot
  snapshot_json TEXT NOT NULL,               -- datos tal como se certificaron
  emitido_en TEXT NOT NULL DEFAULT (datetime('now')),
  anulado INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE usuario (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('ADMIN','GESTION')),
  password_hash TEXT NOT NULL,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE auditoria (
  id INTEGER PRIMARY KEY,
  usuario_id INTEGER REFERENCES usuario(id),
  accion TEXT NOT NULL,                 -- CREAR_DONANTE, EMITIR_CERTIFICADO, EXPORTAR_DATOS…
  objeto TEXT, objeto_id INTEGER,
  fecha TEXT NOT NULL DEFAULT (datetime('now'))
);
```

Decisiones de diseño a defender ante el jurado:

- **Importes en céntimos (enteros)**: sin errores de coma flotante.
- **CP separado**: el código de provincia del modelo 182 sale de sus dos primeros dígitos.
- **Snapshot + hash** en el certificado: lo emitido no cambia aunque se editen los datos, y el QR permite comprobar que no se ha alterado.
- **`ejercicio` como columna generada**: consultas por año rápidas y sin duplicar datos.
- **Recurrencia calculada**, no guardada.
- **Borrado lógico** del donante: hay obligación de conservar los datos fiscales.
- **Consultas siempre parametrizadas** (`?`) en los repositorios: nada de SQL concatenado.

## 5. Rutas

| Método y ruta | Acceso | Qué hace |
|---|---|---|
| `GET/POST /login`, `POST /logout` | público | Sesión. |
| `GET /` | autenticado | Panel del ejercicio. |
| `GET/POST /entidad` | ADMIN | Ficha de la entidad (asistente si no existe). |
| `GET /donantes`, `GET/POST /donantes/nuevo`, `GET /donantes/:id`, `GET/POST /donantes/:id/editar` | autenticado | CRUD de donantes. |
| `POST /donantes/:id/baja`, `GET /donantes/:id/exportar` | ADMIN | Derechos RGPD. |
| `GET /donaciones`, `GET/POST /donaciones/nueva`, `…/:id/editar` | autenticado | CRUD de donaciones. |
| `GET/POST /periodicas…` | autenticado | Donaciones periódicas. |
| `POST /certificados` | autenticado | Emite un certificado (individual o anual). |
| `GET /certificados/:numero`, `GET /certificados/:numero.pdf` | autenticado | Vista y PDF. |
| `GET /verificar/:codigo` | **público** | Verificación del certificado vía QR (muestra los datos mínimos y el NIF enmascarado). |
| `GET /simulador` | autenticado | Simulador IRPF/IS. |
| `GET /exportar/modelo182?ejercicio=` | ADMIN | CSV y fichero del modelo 182. |
| `GET /auditoria` | ADMIN | Registro de actividad. |
| `GET /aviso-legal`, `/privacidad`, `/accesibilidad`, `/cookies` | público | Textos legales. |
| `GET /api/nif/validar?nif=` | autenticado | Validación en vivo (JSON). |
| `GET /api/buscar?q=` | autenticado | Paleta de comandos (JSON). |

## 6. Mapa de pantallas

1. **Login**: marca, ilustración y formulario accesible.
2. **Panel**: contadores animados (recaudado, donantes, recurrentes, certificados pendientes), gráfico de donaciones por mes con tabla alternativa, y accesos rápidos.
3. **Asistente de la entidad** (si no existe): pasos *Datos → Régimen fiscal → Firmante → Listo*.
4. **Donantes**: tabla en escritorio, tarjetas en móvil, buscador y filtros (tipo, recurrente).
5. **Ficha del donante**: datos, racha de recurrencia, histórico por año (barras), donaciones, certificados y acciones RGPD.
6. **Donaciones**: lista por ejercicio + alta con un selector de donante con búsqueda.
7. **Certificado**: vista A4, checklist del art. 24, sello animado al emitirlo, botones Imprimir / PDF / Leer en voz alta.
8. **Simulador**: control deslizante del importe, barras de "deducción frente a coste real" y aviso de recurrencia.
9. **Exportaciones**: modelo 182, certificados anuales en lote, copia de seguridad.
10. **Auditoría**: lista del registro.
11. **Verificación pública**: "Certificado auténtico ✓" o "No encontrado".
12. **Legales y accesibilidad**: textos y panel de preferencias.

**Flujo de la demo (~60 s):** login → panel (contadores) → nuevo donante (NIF erróneo a propósito → error accesible → se corrige) → nueva donación → emitir certificado (sello) → PDF → escanear el QR con el móvil → verificación ✓ → vista móvil + teclado.
