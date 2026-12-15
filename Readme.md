<p align="center">
  <img src="images/aws-logo.png" alt="Logotipo de AWS" height="60">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="images/cfp-logo.png" alt="Logotipo de Campus Digital FP" height="60">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="images/apser-logo.png" alt="Logotipo de Apser" height="60">
</p>

# Hackathon Kiro AWS × Campus Digital FP

*Briefing interno*


## 1. El reto

### Reto: Donaciones económicas con certificado fiscal

Las ONG y entidades sociales hacen una labor enorme con recursos muy ajustados, y gran parte de su tiempo se va en tareas que la tecnología puede simplificar, como gestionar donaciones y sus certificados fiscales. En este hackathon, cada participante o pareja construye con Kiro un prototipo web funcional, siguiendo un método profesional que parte de las especificaciones.

Objetivo: aplicación para que una ONG registre las donaciones en dinero que recibe y emita certificados válidos para que las personas donantes se deduzcan la donación en el IRPF.

### 2.1. Niveles del reto

| **Nivel** | **Qué significa** |
|---|---|
| **Núcleo obligatorio** | Lo que debe funcionar sí o sí. Está pensado para completarse en el tiempo de desarrollo. |
| **Mejoras** | Funcionalidades que suman puntos una vez que el núcleo funciona. |
| **Desafío** | Para quien vaya más rápido y quiera llegar más lejos. |

*Completa primero el núcleo obligatorio: las mejoras y el desafío solo puntúan si el núcleo funciona.*

### 2.2. Funcionalidades

#### Núcleo obligatorio

- Ficha de la entidad: denominación, NIF y acogida al régimen fiscal de la Ley 49/2002.
- Alta de donantes: nombre y apellidos o razón social, NIF y domicilio fiscal.
- Registro de donaciones en dinero: fecha, importe y forma de pago.
- Certificado individual de una donación en versión imprimible, con el contenido del artículo 24 de la Ley 49/2002:
  - NIF y datos de identificación de la persona donante y de la entidad.
  - Mención de que la entidad está incluida entre las beneficiarias del mecenazgo.
  - Fecha e importe de la donación.
  - Carácter irrevocable de la donación.

#### Mejoras

- Certificado anual que agrupe las donaciones de un ejercicio.
- Exportación a PDF.
- Donaciones periódicas e histórico por donante.

#### Desafío

- Simulador de la deducción en el IRPF según la normativa vigente, que detecte a los donantes recurrentes.
- Exportación de los datos para el modelo 182, la declaración informativa de donativos.

### 2.3. Diseño accesible y responsive

Ambos requisitos son obligatorios en su nivel mínimo. Los extras suman puntos.

| **Requisito** | **Mínimo obligatorio** | **Extras** |
|---|---|---|
| **Accesibilidad (WCAG 2.1 AA)** | Uso completo con el teclado y foco visible, contraste de 4,5:1, etiquetas en los formularios, texto alternativo en las imágenes, encabezados correctos e idioma de la página. | Comprobación con lector de pantalla, ampliación al 200 %, lectura en voz alta con la voz del navegador, alto contraste, lectura fácil y reducción del movimiento. |
| **Diseño responsive** | Se ve correctamente en un móvil (desde 320 px) y en el escritorio, sin desplazamiento horizontal, con botones cómodos de pulsar. | Vista para tableta, y tablas y gráficos adaptados a pantallas pequeñas. |

*Consejo: fija los criterios mínimos de accesibilidad en una regla de proyecto (steering) de Kiro desde el principio. Así se cumplen solos en cada pantalla que generes.*

### 2.4. Entregables a subir a Github

1. Prototipo funcionando en local y demo en vivo, en el ordenador y en vista móvil.
2. Carpeta de especificaciones de Kiro.
3. Ficheros md de skills y steerings de Kiro.
4. Scripts de procesamiento y creación del prototipo siguiendo buenas prácticas de limpieza, modularidad y seguridad (evitar contraseñas, secrets, api keys, etc.)
   - (Opcional) Usar Github Pages o herramientas como Streamlit Cloud para publicar el prototipo creado
5. Datos sintéticos utilizados en la demo (ficticios: sin datos personales ni NIF reales).
6. Fichero README con las instrucciones para arrancar la aplicación y la lista de comprobación de accesibilidad y de diseño responsive.
7. Pitch de 3 minutos: a quién ayuda, qué problema resuelve, cómo se ha construido y qué impacto tiene.

### 2.5. Reglas comunes

- **Desarrollo spec driven:** el proyecto se construye a partir de especificaciones (requisitos, diseño y lista de tareas) y se entrega la carpeta de especificaciones. Se valora usar reglas de proyecto (steering) para fijar convenciones, idioma y criterios de accesibilidad, y automatizaciones (hooks) para generar tests o documentación. Se permiten frameworks y librerías de código abierto.
- **Protección de datos (RGPD, LOPDGDD y LSSI):** aviso legal y política de privacidad enlazados en todas las páginas, información básica y casilla de consentimiento sin marcar en los formularios, y solo los datos necesarios. Los textos legales pueden partir de un borrador de Kiro, indicando que son orientativos. Extras: registro de la versión aceptada, consulta/exportación/borrado de datos propios, datos ocultos parcialmente en listados y contraseñas cifradas.
- **Datos sintéticos:** todos los datos de la demo deben ser ficticios. No se pueden usar datos personales reales ni NIF reales.
- **Parejas:** en caso de participar por parejas, ambos miembros deben poder explicar cómo se ha construido la solución con Kiro.

## 3. Agenda del día (15-dic · 8:30–13:30)

| **Hora** | **Dur.** | **Bloque** | **Descripción** |
|---|---|---|---|
| **08:30–08:45** | 15 min | **Apertura** | Bienvenida institucional (Campus Digital FP + AWS + Apser). |
| **08:45–09:00** | 15 min | **Briefing del reto** | Detalle del problema, criterios de evaluación y entregables. Recordatorio rápido de Kiro (kick-off realizado el día anterior) |
| **09:00–12:00** | 3 h | **Desarrollo del hackathon** | Ideación, arquitectura, desarrollo de la solución, testing final, preparación de la demo |
| **12:00–12:10** | 10 min | **Entrega soluciones** | Entrega de soluciones a Github |
| **12:10–12:30** | 20 min | **Filtrado AWS** | Filtrado de las soluciones entregadas para seleccionar las finalistas / Sesión Apser. |
| **12:30–12:55** | 25 min | **Presentaciones** | Soluciones finalistas presentan (2–3 min/solución: pitch) |
| **12:55–13:10** | 15 min | **Deliberación** | El jurado evalúa las soluciones finalistas. |
| **13:10–13:30** | 20 min | **Premios y cierre** | **Anuncio de ganadores y entrega de premios por Luis Mariano Mallada Bolea (DG de Planificación, Centros y FP). Foto de grupo** |

## 4. Criterios de evaluación

La evaluación ponderada se aplica a cada participante o pareja finalista sobre los entregables del punto 2.4.

| **Criterio** | **Peso** | **Qué se valora** |
|---|---|---|
| **Uso de IDE y especificaciones** | 20 % | Calidad de los requisitos y del diseño, trazabilidad entre especificación y código, uso de steering, hooks y del chat de IA en todo el proceso (ver punto 2.5). |
| **Funcionalidad** | 25 % | Que funcionen las funcionalidades del reto (incluida la validez del certificado), la robustez y la calidad del código. |
| **Accesibilidad y diseño responsive** | 20 % | Cumplimiento de los requisitos del punto 2.3 y extras incorporados. |
| **Protección de datos** | 10 % | Cumplimiento del requisito de protección de datos del punto 2.5 y extras incorporados. |
| **Impacto social** | 10 % | Utilidad real para una entidad social y foco en las personas. |
| **Presentación** | 15 % | Claridad del pitch, demo con datos realistas y respuestas al jurado. |

*Regla del núcleo obligatorio: la funcionalidad se valora sobre el núcleo obligatorio (hasta el 80 % de su peso). Las mejoras y el desafío completan el 20 % restante. Si el núcleo no funciona, las mejoras no puntúan.*

## Cómo arrancar afda · dona (demo)

Requisitos: Node.js 24 o superior (usa el SQLite integrado `node:sqlite`, sin compilar nada).

```powershell
npm install
npm run seed     # crea data/afda-dona.db con los datos ficticios de data/demo
npm start        # http://localhost:3000
```

Acceso de demo: `gestion@afda-demo.test` / `Demo-Gestion-2026!` (o `admin@afda-demo.test` / `Demo-Admin-2026!`).

Flujo de la demo: login → panel (cifras reales de la BD) → Donantes → ficha de Carmen Royo (recurrente, deducción 312,50 €) → **Emitir certificado 2026** → imprimir/PDF → abrir la verificación pública del QR. Desde el panel, **Emitir los N** genera todos los certificados pendientes del ejercicio.

Para volver a dejar la base limpia antes de una demo: para el servidor y ejecuta `npm run seed`.
