# 01 · Contexto del reto y estrategia

> Fase de análisis. Aquí no hay código: solo lo que necesitamos tener claro antes de abrir Kiro.

## 1. El reto en una frase

Una aplicación web para que una **ONG acogida a la Ley 49/2002** registre las **donaciones en dinero** que recibe y emita **certificados fiscales válidos** (art. 24) para que sus donantes se deduzcan la donación en el IRPF (o en el Impuesto sobre Sociedades si son empresas).

## 2. ¿A quién ayuda? (personas)

| Persona | Quién es | Qué le duele hoy | Qué quiere |
|---|---|---|---|
| **Gestora de la ONG** (usuaria principal) | Técnica o voluntaria de administración, pocos conocimientos técnicos, poco tiempo. | Excel sueltos, certificados hechos a mano en Word, errores de NIF, enero de locos con el modelo 182. | Dar de alta donantes y donaciones rápido, sacar el certificado en un clic y no equivocarse. |
| **Responsable / firmante** (presidencia, secretaría) | Firma los certificados. | Firmar documentos que no sabe si son correctos. | Confiar en que el certificado cumple la ley. |
| **Persona donante** (beneficiaria indirecta) | Particular o empresa que dona. | No recibe el certificado, o lo recibe tarde o con datos erróneos. | Su certificado a tiempo y saber cuánto se va a deducir. |
| **Hacienda (AEAT)** | Destino del modelo 182. | Datos mal informados → discrepancias en el borrador de la renta del donante. | Datos correctos y en plazo (enero). |

> Para el pitch: el usuario directo es la gestora; el impacto llega al donante (deduce más y fideliza) y a la ONG (más tiempo para su misión).

## 3. Cómo se puntúa y qué implica

| Criterio | Peso | Qué hacer para no perder puntos |
|---|---|---|
| Uso de IDE y especificaciones | 20 % | Specs completas (requisitos → diseño → tareas) **antes** de generar código. Steering desde el minuto 1. Al menos 1–2 hooks. Trazabilidad: cada tarea referencia su requisito. |
| Funcionalidad | 25 % | El **núcleo** vale hasta el 80 % de este peso. Certificado legalmente correcto. Validación de NIF. |
| Accesibilidad y responsive | 20 % | Steering de accesibilidad desde el principio. Probar a 320 px y solo con teclado. |
| Protección de datos | 10 % | Aviso legal + privacidad en todas las páginas, casilla de consentimiento sin marcar, minimización. Extras baratos: NIF enmascarado en listados, exportar/borrar datos. |
| Impacto social | 10 % | Foco en la gestora sin perfil técnico: lenguaje claro, pocos pasos, ayudas contextuales. |
| Presentación | 15 % | Demo con datos sintéticos realistas, guion ensayado, vista móvil en directo. |

**Conclusión estratégica:** el 55 % de la nota (specs + accesibilidad + RGPD + impacto) **no depende de hacer muchas funcionalidades**, sino de hacerlas bien y documentadas. Mejor un núcleo impecable + 2 mejoras bien hechas que todo a medias.

## 4. Orden de prioridad (alcance)

1. **Núcleo obligatorio** (sí o sí): ficha entidad, donantes, donaciones, certificado individual imprimible.
2. **Transversales obligatorios**: accesibilidad mínima, responsive, RGPD mínimo.
3. **Mejoras con mejor ratio esfuerzo/puntos**:
   1. Exportación a PDF (casi gratis si el certificado ya es imprimible).
   2. Certificado anual por ejercicio (reutiliza la plantilla del individual).
   3. Histórico por donante (una vista filtrada).
   4. Donaciones periódicas (más modelo de datos; la última).
4. **Desafío** (solo si sobra tiempo): simulador IRPF con recurrencia → exportación modelo 182.

## 5. Plan del día (3 h de desarrollo, 09:00–12:00)

| Franja | Bloque | Resultado |
|---|---|---|
| 09:00–09:20 | Steering + specs de requisitos | `.kiro/steering/*` y `requirements.md` revisados (ya los traemos pensados de este análisis). |
| 09:20–09:35 | Diseño + tareas | `design.md` y `tasks.md` generados por Kiro y revisados. |
| 09:35–10:50 | **Núcleo** | Entidad, donantes, donaciones, certificado individual. Datos sintéticos cargados. |
| 10:50–11:00 | Checkpoint | ¿Funciona el núcleo de punta a punta? Si no, no se pasa de aquí. |
| 11:00–11:35 | Mejoras | PDF → certificado anual → histórico → (periódicas / simulador). |
| 11:35–11:50 | Pulido | Pasada de accesibilidad (teclado, contraste, 320 px), textos legales, README con checklists. |
| 11:50–12:00 | Entrega | Commit + push. Ensayo rápido del pitch. |

Reparto sugerido en pareja: **una persona conduce Kiro/código**, la otra **revisa specs, prepara datos sintéticos, textos legales, README y pitch**, y prueba accesibilidad. Rotar en el checkpoint para que los dos sepan explicar el proceso (regla 2.5).
