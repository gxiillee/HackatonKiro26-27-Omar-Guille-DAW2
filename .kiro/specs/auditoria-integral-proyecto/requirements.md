# Requirements Document

## Introduction

Esta especificación define una auditoría integral, estrictamente de solo lectura, del proyecto **afda · dona**. La auditoría revisará por completo los archivos propios y legibles, contrastará documentación, código y datos, ejecutará comprobaciones no destructivas y comunicará hallazgos accionables sin modificar archivos, bases de datos, dependencias ni configuración.

## Glossary

- **Sistema de Auditoría**: proceso de revisión humana asistida y comprobaciones automáticas usado para inspeccionar el Proyecto.
- **Proyecto**: repositorio de afda · dona contenido en el espacio de trabajo actual.
- **Modo Solo Lectura**: restricción que prohíbe crear, editar, borrar, mover o formatear archivos; instalar paquetes; cambiar configuración; escribir en bases de datos; o ejecutar procesos que alteren el Proyecto.
- **Archivo Propio**: archivo creado para el Proyecto y no perteneciente a dependencias, metadatos internos o artefactos binarios.
- **Archivo Incluido**: Archivo Propio textual que puede leerse y analizarse de principio a fin.
- **Archivo Excluido**: archivo que no se revisa palabra por palabra por ser externo, binario, generado o un artefacto de ejecución.
- **Inventario de Auditoría**: relación completa de archivos clasificados como incluidos o excluidos, con el motivo de cada exclusión.
- **Hallazgo**: defecto, riesgo, incumplimiento, incoherencia o ausencia verificable detectada durante la auditoría.
- **Evidencia**: fragmento, ubicación, salida de una comprobación o comportamiento reproducible que sustenta un Hallazgo.
- **Gravedad**: impacto asignado a un Hallazgo: crítica, alta, media, baja o informativa.
- **Confianza**: grado de certeza del Hallazgo: confirmada, probable o pendiente de verificación.
- **Comprobación Segura**: validación de una sola pasada que respeta el Modo Solo Lectura y no mantiene procesos de larga duración.
- **Datos Sintéticos**: información ficticia preparada para la demostración y sin datos personales reales.
- **WCAG 2.1 AA**: nivel de conformidad de accesibilidad web exigido por el briefing del Proyecto.
- **Informe de Auditoría**: respuesta final en español que registra alcance, método, comprobaciones, Hallazgos y limitaciones sin crear un archivo en el Proyecto.

## Requirements

### Requirement 1

**User Story:** Como responsable del proyecto, quiero conocer el alcance exacto de la revisión para asegurar que ningún archivo propio legible quede sin examinar.

#### Acceptance Criteria

1. THE Sistema de Auditoría SHALL generar un Inventario de Auditoría que enumere todos los archivos presentes en el Proyecto.
2. THE Sistema de Auditoría SHALL clasificar cada archivo del Inventario de Auditoría como Archivo Incluido o Archivo Excluido.
3. IF un archivo pertenece a `.git`, `node_modules`, una imagen, una fuente, una base SQLite, un archivo WAL, un archivo SHM o un fichero generado de bloqueo de dependencias, THEN THE Sistema de Auditoría SHALL clasificarlo como Archivo Excluido e indicar el motivo.
4. IF un Archivo Propio textual no puede leerse por completo, THEN THE Sistema de Auditoría SHALL registrar la limitación y no declarar completa la auditoría de ese archivo.
5. THE Sistema de Auditoría SHALL incluir código, vistas, estilos, scripts, configuración, documentación y conjuntos de Datos Sintéticos textuales dentro del alcance palabra por palabra.

### Requirement 2

**User Story:** Como desarrollador, quiero una revisión exhaustiva de cada archivo incluido para localizar defectos concretos y contradicciones.

#### Acceptance Criteria

1. THE Sistema de Auditoría SHALL revisar el contenido completo de cada Archivo Incluido sin limitarse a firmas, resúmenes o muestras.
2. THE Sistema de Auditoría SHALL comprobar sintaxis, flujo lógico, manejo de errores, validación de entradas, gestión de estado, consultas de datos y uso de recursos en cada Archivo Incluido aplicable.
3. THE Sistema de Auditoría SHALL contrastar nombres, rutas, enlaces, formatos, constantes y reglas compartidas entre todos los Archivos Incluidos relacionados.
4. WHEN dos archivos expresen reglas incompatibles, THE Sistema de Auditoría SHALL registrar un Hallazgo con ambas ubicaciones y explicar la contradicción.
5. IF una afirmación no puede confirmarse mediante el contenido del Proyecto o una Comprobación Segura, THEN THE Sistema de Auditoría SHALL asignarle Confianza pendiente de verificación.

### Requirement 3

**User Story:** Como responsable técnico, quiero comprobaciones automáticas reproducibles para respaldar la lectura manual con evidencia objetiva.

#### Acceptance Criteria

1. WHEN el Inventario de Auditoría esté completo, THE Sistema de Auditoría SHALL ejecutar las Comprobaciones Seguras disponibles para sintaxis, resolución de dependencias y vulnerabilidades conocidas.
2. WHEN el Proyecto defina un script de prueba, lint, formato o accesibilidad, THE Sistema de Auditoría SHALL ejecutarlo en modo de una sola pasada si respeta el Modo Solo Lectura.
3. IF el Proyecto no define una comprobación necesaria, THEN THE Sistema de Auditoría SHALL registrar la ausencia como cobertura faltante sin instalar herramientas ni alterar la configuración.
4. IF una Comprobación Segura falla, THEN THE Sistema de Auditoría SHALL conservar en la conversación la salida relevante, el comando reproducible y el código de salida como Evidencia.
5. THE Sistema de Auditoría SHALL evitar comandos destructivos, inicializaciones, semillas, migraciones, reinicios de la base de datos activa y procesos de servidor de larga duración.

### Requirement 4

**User Story:** Como mantenedor, quiero hallazgos precisos y priorizados para decidir qué corregir primero.

#### Acceptance Criteria

1. THE Sistema de Auditoría SHALL asignar a cada Hallazgo una Gravedad y una Confianza.
2. THE Sistema de Auditoría SHALL registrar para cada Hallazgo un identificador único, categoría, archivo, ubicación, Evidencia, impacto, forma de reproducción y corrección recomendada.
3. THE Sistema de Auditoría SHALL separar los defectos confirmados de las mejoras opcionales y de las limitaciones de la auditoría.
4. WHEN varias evidencias describan la misma causa raíz, THE Sistema de Auditoría SHALL consolidarlas en un Hallazgo y enumerar todas las ubicaciones afectadas.
5. IF un Hallazgo puede causar pérdida de datos, acceso no autorizado, exposición de secretos o emisión fiscal incorrecta, THEN THE Sistema de Auditoría SHALL asignarle Gravedad crítica o alta según su impacto demostrable.

### Requirement 5

**User Story:** Como responsable funcional, quiero verificar que la aplicación implementa lo prometido por sus documentos y por el reto.

#### Acceptance Criteria

1. THE Sistema de Auditoría SHALL crear una trazabilidad entre el briefing, los requisitos de análisis, las decisiones arquitectónicas, la guía de calidad y la implementación existente.
2. THE Sistema de Auditoría SHALL comprobar cada función obligatoria, mejora y desafío documentado contra las rutas, vistas, reglas de dominio, persistencia y datos existentes.
3. WHEN una función documentada no exista o esté incompleta en la implementación, THE Sistema de Auditoría SHALL registrar el alcance afectado y la Evidencia correspondiente.
4. WHEN la implementación contenga una función no descrita en los documentos, THE Sistema de Auditoría SHALL comprobar si contradice decisiones, privacidad, seguridad o alcance declarado.
5. IF una regla legal o fiscal depende de normativa vigente no demostrada dentro del Proyecto, THEN THE Sistema de Auditoría SHALL marcarla como pendiente de validación mediante una fuente oficial actual.

### Requirement 6

**User Story:** Como responsable de seguridad y privacidad, quiero identificar vulnerabilidades y tratamientos de datos inseguros antes de presentar el proyecto.

#### Acceptance Criteria

1. THE Sistema de Auditoría SHALL revisar autenticación, autorización por rol, sesiones, protección CSRF, limitación de intentos, hash de contraseñas y cierre de sesión.
2. THE Sistema de Auditoría SHALL revisar consultas parametrizadas, inyección, XSS, escape de salida, validación de entrada, exposición de errores y generación de códigos de verificación.
3. THE Sistema de Auditoría SHALL buscar secretos, credenciales, datos personales reales y archivos sensibles versionados o documentados.
4. THE Sistema de Auditoría SHALL comprobar minimización, consentimiento cuando corresponda, conservación, borrado, exportación y registro de acciones sobre datos personales.
5. IF se detectan credenciales de demostración, THEN THE Sistema de Auditoría SHALL comprobar que estén identificadas como ficticias y que no permitan acceso a un entorno real.

### Requirement 7

**User Story:** Como persona usuaria, quiero que la interfaz sea accesible, adaptable y coherente para poder utilizarla con distintas capacidades y dispositivos.

#### Acceptance Criteria

1. THE Sistema de Auditoría SHALL revisar todas las vistas y estados disponibles contra WCAG 2.1 AA y los criterios de accesibilidad declarados por el Proyecto.
2. THE Sistema de Auditoría SHALL comprobar navegación por teclado, foco visible, nombres accesibles, etiquetas, mensajes de error, estructura semántica, contraste y reducción de movimiento.
3. THE Sistema de Auditoría SHALL comprobar el diseño desde 320 píxeles hasta escritorio, el desbordamiento horizontal, los objetivos táctiles y los estilos de impresión aplicables.
4. WHEN exista una alternativa textual o tabular para contenido visual, THE Sistema de Auditoría SHALL comprobar que comunique información equivalente.
5. IF una comprobación de accesibilidad requiere interacción manual o tecnología no disponible, THEN THE Sistema de Auditoría SHALL documentar el procedimiento pendiente y no afirmar conformidad total.

### Requirement 8

**User Story:** Como responsable de la demostración, quiero datos y resultados coherentes para evitar fallos durante los casos preparados.

#### Acceptance Criteria

1. THE Sistema de Auditoría SHALL contrastar los Datos Sintéticos equivalentes entre JSON, CSV, Markdown y la lógica de carga.
2. THE Sistema de Auditoría SHALL comprobar identificadores, claves foráneas, formatos de fecha, importes en céntimos, NIF, referencias y valores enumerados de los Datos Sintéticos.
3. THE Sistema de Auditoría SHALL verificar mediante cálculo independiente los casos documentados de recurrencia, deducción, totales y certificados.
4. IF un conjunto de datos contiene información que parece personal o real, THEN THE Sistema de Auditoría SHALL registrar un Hallazgo de privacidad y evitar reproducir el dato completo en el Informe de Auditoría.
5. WHEN una base de datos activa difiera de sus fuentes de Datos Sintéticos, THE Sistema de Auditoría SHALL tratar la diferencia como estado de ejecución y no modificarla para forzar coincidencia.

### Requirement 9

**User Story:** Como equipo del hackathon, quiero un informe final utilizable para corregir errores sin perder el contexto de la revisión.

#### Acceptance Criteria

1. WHEN terminen las revisiones y Comprobaciones Seguras, THE Sistema de Auditoría SHALL presentar un Informe de Auditoría en español dentro de la conversación.
2. THE Sistema de Auditoría SHALL ordenar los Hallazgos por Gravedad, Confianza y dependencia de corrección.
3. THE Sistema de Auditoría SHALL incluir en el Informe de Auditoría el alcance, el Inventario de Auditoría, las comprobaciones ejecutadas, los Hallazgos, las limitaciones y un resumen por área.
4. THE Sistema de Auditoría SHALL incluir para cada Archivo Incluido un estado revisado sin hallazgos, revisado con hallazgos o revisión incompleta.
5. WHILE la auditoría esté en ejecución, THE Sistema de Auditoría SHALL mantener el Modo Solo Lectura en todo el Proyecto.
6. IF permanece algún Archivo Incluido sin revisión completa, THEN THE Sistema de Auditoría SHALL declarar la auditoría incompleta y enumerar los archivos pendientes.
