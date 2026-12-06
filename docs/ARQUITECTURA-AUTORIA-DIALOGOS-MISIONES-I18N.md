# Propuesta de arquitectura: editor visual de diálogos, misiones, escenas y traducciones

**Estado:** experiencia de autoría APROBADA por el autor (23-11-2026). Primera entrega funcional de organización por NPC/escena, momentos, línea de objetivos y plantilla de aceptación; exportador/compilador de fuente por idioma validado. El resto conserva carácter de propuesta. Estado y límites concretos: [Estudio de historias](ESTUDIO-DE-HISTORIAS.md). No se migraron masivamente las fuentes ni las partidas.

## 0. Qué existe realmente y no debemos romper

En el repositorio actual ya existen:

- `/#/edicion`: escenarios, fondos, objetos, zonas de suelo/camino, obstáculos, escaleras, entradas, cadenas ordenadas de acciones, prueba de escenas.
- `/#/dialogos`: índice de conversaciones por mundo y escena, editor de turnos y ramas, vínculos a apariciones, prioridades y condiciones. `/#/apariencia`: presentación global independiente.
- `/#/eventos`: estados, objetivos, resultados y apertura de puertas por condiciones.
- `worlds/dialogues.ts`: formato `sofia-dialogues` (v1) que exporta/importa conversaciones por mundo y sus vínculos, sin reemplazar la escena.
- `public/worlds/plato.json`: contiene actualmente `dialogues`, `missions`, `characters`, `interactions`, `interiors`; 15 conversaciones nominales. El prisionero usa `entries` con distintas condiciones y nodos iniciales de la **misma conversación**.
- Borradores guardados en IndexedDB; exportación `sofia-proyecto-motor.json` e incorporación mediante `npm run apply:project -- <archivo> --apply`. **Guardar en navegador no publica automáticamente en GitHub.**
- Hay un acoplamiento pendiente de separar en `Universe`, `main.ts` y `ContentPlayer`, documentado en `docs/EVOLUCION-MODULAR.md`.

No reemplazar el motor de diálogos existente por TyranoBuilder, Ren'Py, Ink o Yarn. La inspiración es de *usabilidad*, no de dependencia técnica.

## 1. La experiencia de autoría objetivo

**Principio:** el autor no edita TypeScript ni identificadores para escribir una historia. Desde un único «Estudio de historias» selecciona mundo, misión, escena y personaje. Añade conversación, condición y resultado en formularios de lenguaje natural. Un «modo avanzado» muestra ramificaciones y JSON **solo si lo solicita**.

Tres vistas relacionadas, usando el mismo repositorio de datos:
1. **Escenas**: composición de fondo, suelos, escaleras, rutas, NPC y objetos (editor actual mejorado).
2. **Conversaciones**: ficha de cada NPC; conversaciones por escena/etapa; guion de turnos con respuestas; vista previa y simulación de flags.
3. **Misiones**: *línea de tiempo* de objetivos/eventos con precondiciones y efectos; flechas hacia escenas y conversaciones. No es obligatorio un grafo visual universal.

Pestañas: `[Escenario] [Personajes] [Diálogos] [Misión] [Probar]`. Selector superior: `Mundo: Platón › Misión: La caverna › Escena: Prisioneros`.

**Tarjeta de NPC:** nombre, retrato, identidad permanente, apariciones actuales por escena, número de conversaciones únicas, número de intervenciones/nodos, número de variantes condicionadas, misiones relacionadas y lista «Dónde aparece». **Los contadores se calculan** de las referencias, no se escriben manualmente en JSON.

**Diálogo sencillo:** título → con quién → cuándo aparece → guion por turnos → opciones → qué sucede después → guardar/probar. Acciones pueden añadir flags, activar NPC, abrir puerta, mover acompañante, comenzar actividad, obtener folio, mostrar mensaje, cambiar escena. **No ejecutar código arbitrario desde archivos de autoría.**

**Misión sencilla:** «Hablar con prisionero» → «Investigar fuego y figuras» → «Regresar con él» → «Liberar cadenas» → «Ascender» → «Regresar» → «Elegir» → «Segundo ascenso». Cada paso apunta a un *evento u objetivo*, no duplica diálogos.

## 2. El modelo mínimo de datos compartidos

| Concepto | ID / significado | Ejemplo |
|---|---|---|
| Mundo | `worldId`, no cambia al renombrar título | `plato` |
| Escena | `sceneId` permanente | `prisioneros` |
| Identidad del personaje | `characterId`, compartido entre apariciones | `prisionero` |
| Aparición | `instanceId`, concreta en escena (posición, sprite, comportamiento) | `prisionero-b` |
| Conversación | `dialogueId` único por mundo; puede usarse en varias escenas | `prisionero` |
| Nodo de texto | `nodeId` del grafo; identificable de manera estable | `evidencias` |
| Objetivo de misión | `objectiveId` / `flag`; guardado en progreso | `sombras_comprendidas` |
| Evento / efecto | acción permitida del motor | `setFlag`, `enter`, `talk`, `activate` |
| Texto de interfaz | clave estable, independiente del idioma | `ui.actions.talk` |

**No confundir el número de líneas con el número de conversaciones.** Un NPC puede tener 1 conversación con 10 nodos y 4 entradas según el estado; al aparecer en 3 habitaciones no pasa automáticamente a tener 3 identidades.

**Visibilidad de diálogo:** el editor debe resolver por aparición, escena, flags requeridos, prioridad, repetición (una vez / cada visita / siempre), entrada contextual y estado. Si no hay conversación válida, mostrar una respuesta por defecto o no activar el diálogo; no dejar una interfaz en blanco.

**Motor único para todas las relaciones:** `when` = condiciones evaluables; `then` = acciones tipadas; `next` = siguiente nodo o paso; `once` = política de repetición. Reutilizar el esquema existente `requires`, `entries`, `reward.flags` y `actions`; diseñar adaptadores cuando necesitemos una semántica nueva. La interfaz debe traducir «Si Sofía descubrió las sombras» a `requires: ["sombras_comprendidas"]` sin pedir al usuario teclear una clave.

### Ejemplo REAL compatible con el formato actual
El diálogo `prisionero` tiene `start: "pregunta"` y entradas como:
```json
{
  "start": "pregunta",
  "entries": [
    { "requires": ["prisionero_se_queda"], "node": "se-queda" },
    { "requires": ["prisionero_liberado"], "node": "libre" },
    { "requires": ["prisionero_acepta"], "node": "espera" },
    { "requires": ["sombras_comprendidas"], "node": "evidencias" }
  ]
}
```
Se elige la primera entrada cuyas condiciones se cumplen; sin ellas, el nodo por defecto. **Respetar el orden y las prioridades efectivas del intérprete existente**, no cambiarlas al separar archivos.

## 3. Separación de archivos sin perder compatibilidad

**Objetivo de autoría futuro; aún NO es el formato cargado directamente por Phaser.**

```text
content/
  worlds/
    plato/
      scenes.json             # exterior, interiores, NPC colocados, objetos, puertas
      missions.json           # objetivos, condiciones y orden narrativo
      dialogues.flow.json     # nodos, speakerId, elecciones, condiciones, efectos, SIN idioma
      locales/
        es.json               # textos de nodos y respuestas, nombres visibles
        en.json               # traducción futura, mismas claves
    sartre/ ...
  locales/
    es/ui.json                # botones, menús, mensajes globales
    en/ui.json
public/worlds/plato.json      # artefacto COMPILADO/compatible con el motor actual
```

**Importante:** NO crear 10.000 archivos ni exigir al autor navegar carpetas. En la interfaz, «Platón › Diálogos» se siente como **un solo banco**. Si el proyecto sigue pequeño, podemos conservar **un único paquete `sofia-dialogues` por mundo** como archivo de trabajo intermedio y desarrollar la división `flow + locales` mediante un exportador cuando empecemos traducciones. No migrar masivamente antes de validar.

**Dirección recomendada para localización:** separar **lógica del idioma**: los IDs, condiciones y destinos se quedan en `flow`; el texto traducible va en `locales/es.json`, `locales/en.json`. No duplicar reglas y ramas en cada idioma. La interfaz tiene archivos propios; las líneas de NPC se almacenan por mundo. El idioma seleccionado es único en preferencias y tiene español como fallback si falta una traducción. Los cambios de traducción no alteran guardados, condiciones ni resultados.

Ejemplo **propuesto**, no esquema actual:
```json
{
  "dialogueId": "prisionero",
  "nodeId": "evidencias",
  "speakerId": "prisionero",
  "textKey": "dialogue.prisionero.evidencias",
  "choices": [
    { "id": "mostrar", "textKey": "choice.prisionero.mostrar",
      "next": "aceptar" }
  ]
}
```
```json
{
  "dialogue.prisionero.evidencias": "Encontraste objetos detrás del muro. ¿De dónde proceden las sombras?",
  "choice.prisionero.mostrar": "Te mostraré cómo cambia su proyección."
}
```

**Compatibilidad:** `build-content` (o adaptador al `apply:project`) fusionaría las fuentes normalizadas y el idioma por defecto en el JSON final **sin cambiar** el cargador existente al principio. Validar equivalencia lógica/semántica antes de sustituir el JSON integrado.

## 4. Flujo práctico de edición y publicación

1. **Nuevo diálogo**: desde escena → NPC → «Añadir conversación» → nombre, momento, texto, alternativas. El editor asigna UUID/ID estable automáticamente; contador y vínculos se recalculan.
2. **Editar**: seleccionar conversación en el índice. Editar texto, nodo, condición o acción. Revalidar todas las entradas y salidas. Previsualizar con marcas de misión simuladas.
3. **Eliminar**: si no hay referencias, permitir borrado; si una escena/misión lo usa, **advertir dónde**, ofrecer desvincular o archivar. Nunca borrar silenciosamente flags y guardados antiguos. Dar **Deshacer**.
4. **Publicar en su propio navegador**: guardar borrador validado en IndexedDB (como ya ocurre).
5. **Publicar en el repositorio**: exportar paquete/proyecto, ejecutar `npm run apply:project -- ... --apply` con backups y pruebas, o usar una integración de GitHub autenticada que genere PR; **el navegador no puede escribir por sí solo a GitHub de forma segura** sin ese flujo. No confundir «Guardar» con «Publicar».
6. **Internacionalizar**: idioma de interfaz y texto separados; probar faltantes, traducciones de opciones, saltos de línea y expansión de bocadillos.

## 5. Validaciones automáticas obligatorias

- ID inexistente de NPC, escena, actividad, diálogo, texto de idioma, siguiente nodo, puerta o flag.
- Duplicados de IDs, enlaces rotos, ramas sin salida, condiciones imposibles, objetivos sin productor, eventos que vuelven a ejecutarse de manera incontrolada.
- Conversaciones que nunca pueden dispararse (conflicto de prioridades); diálogo de llegada activado cada visita por accidente.
- NPC con varias instancias: comprobar continuidad de estado, retrato y aparición correcta; no duplicar personalidad/identidad al reutilizar sprite.
- Una escena que permite llegar a una puerta bloqueada debe indicar cómo desbloquearla; verificar posibilidad de completar misión.
- Traducciones ausentes: usar fallback, señalar en panel «por traducir»; conservar placeholders.
- Compatibilidad con progreso y partida anterior: flags e IDs nunca se renombran silenciosamente; archivar en vez de borrar contenido usado.
- Contadores reales calculados: conversaciones, nodos, apariciones, ramas, misiones, condiciones y referencias huérfanas.
- Prueba Historia/Libre y móvil horizontal sin que teclado o botones superpuestos impidan diálogo.

## 6. Diseño de interfaz inicial (sin construir Genially completo)

Vista principal de escenas:
```text
[Platón ▾] [La caverna ▾] [B · Prisioneros ▾]  [PROBAR]
┌────────────────────────────────────────┬───────────────────────────┐
│ FOTO DE LA ESCENA Y SPRITES            │ NPC: El prisionero        │
│ Sofía  →  [Prisionero]  [Cadenas]       │ 1 diálogo · 10 turnos     │
│  suelo, puerta, zonas visibles         │ 4 entradas condicionales  │
│                                       │ [Ver conversaciones]      │
└────────────────────────────────────────┴───────────────────────────┘
Misión: La caverna  [Investigar] → [Convencer] → [Liberar] → [Ascender]
```
Vista de conversación:
```text
NPC: Prisionero   Escena: B   Misión: La caverna
Cuándo: [Sofía descubrió sombras ▾] Prioridad: [Auto]
1. Sofía: [Encontré un fuego y objetos detrás del muro...]
2. Prisionero: [¿Cómo puedes saberlo?]
3. Opciones: [+ Mostrar pruebas]  [+ Escuchar temores]
Al escoger [+ Añadir resultado] → [El prisionero acepta salir]
[PROBAR CONVERSACIÓN] [DÓNDE SE UTILIZA] [GUARDAR]
```

**Modo avanzado** opcional: ver grafo de nodos y ramificaciones como TyranoBuilder. El flujo lineal debe ser el predeterminado para que escribir cuatro intercambios no requiera dibujar cuatro flechas.

## 7. Implementación incremental (no romper el motor)

**Etapa 1 — Organización/UX sin nuevo formato:** ficha NPC con contadores y todos sus usos; selector misión/escena; etiquetas legibles para condiciones; navegación entre eventos, diálogos y objetivos; enlaces a «Dónde se usa»; editor rápido de nuevos turnos. Usar directamente `world.dialogues` y el importador existente.

**Etapa 2 — Misiones visuales:** una línea temporal de objetivos sobre `world.missions` y flags que ya existen; tarjetas para activadores y resultados; simulador de progreso; localizador de acciones que producen cada flag. Evitar escribir otro motor de secuencias paralelo.

**Etapa 3 — Arquitectura de archivo y traducción:** fuente descompuesta, validador y empaquetador con formato `sofia-dialogues` compatible; `es/ui.json` y `es/plato.json`; español sin traducción aún; test de equivalencia de JSON compilado al anterior; internacionalización progresiva.

**Etapa 4 — Actividades del minicore:** tipo `activity` y `launchMinigame` enlazado por ID, resultado a flags existentes; no programar minijuegos nuevos dentro del editor de diálogos.

**NO** reescribir `main.ts`, `Universe`, `ContentPlayer`, los cinco interiores de Platón, los scripts de perfil ni el motor radial para implementar estas pantallas.

## 8. Decisiones que debe ratificar el autor antes de migrar fuentes

- El editor presenta **conversaciones por NPC/escena/misión** y cuenta automáticamente; no se pide configurar «cuántos diálogos hay» a mano.
- La lógica se guarda por **ID de conversación**, con variantes por requisitos; NO un archivo entero por línea.
- De momento se conservará el contrato de importación/exportación existente; la separación física de archivos llegará mediante compilación/validación.
- El español es idioma inicial, con catálogo de UI separado y estructura lista para localización; sin duplicar flujos por idioma.
- Los cambios de autoría se guardan en navegador; para escribir en GitHub se usa exportación/aplicación/commit, o una futura integración autenticada explícita.
- Cada mundo documentará personajes, escenas, misiones, conversaciones, acciones y enseñanzas; el **pergamino** consume evidencias de misiones y actividades, no el texto libre de diálogo como «aprobado».

**Fuentes en repo:** [Diálogos por escena](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/DIALOGOS-POR-ESCENA.md), [Diálogos y niveles](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/DIALOGOS-Y-NIVELES.md), [Editor y acontecimientos](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/EDITOR-Y-ACONTECIMIENTOS.md), [Motor y rutas](MOTOR-Y-RUTAS.md), [Evolución modular](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/EVOLUCION-MODULAR.md). Referencia externa de UX: TyranoBuilder (componentes de diálogo/variables), GDevelop (eventos con condiciones y acciones), Ren'Py (separación de guion y traducciones), **sin adoptarlos como motores**.


## 9. Decisión confirmada: «Genially para crear mundos jugables»

**Aprobación del autor, 23-11-2026.** El modelo mental principal del editor será **crear una presentación interactiva como en Genially**; esta analogía define la EXPERIENCIA DE EDICIÓN, no el motor de ejecución.

| Genially | Sofía y los mundos de las ideas |
|---|---|
| Presentación | Planeta/mundo de un filósofo |
| Diapositiva | Escena o habitación lateral; la superficie circular también es una escena especial |
| Fondo de diapositiva | Imagen base del escenario; geometría/colliders configurados independientemente |
| Elemento insertado | NPC, objeto, cadena, antorcha, señal, puerta o zona invisible |
| Interactividad del elemento | Lista ordenada de acciones y condiciones |
| Ir a diapositiva | Ir a habitación interior/volver a escena/salir a superficie; preservar punto de retorno |
| Mostrar texto | Examinar, conversación o comentario con imagen/retrato |
| Plantilla | Patrón reutilizable de habitación y/o misión |
| Vista previa | Probar la escena, incluyendo estado de misión simulado |

**Diferencia indispensable:** la escena es **jugable**. En lugar de pulsar el elemento de forma arbitraria, Sofía camina hasta el NPC/objeto, se aproxima y lo examina/habla/activa; el editor muestra la superficie caminable y las colisiones. Sin destruir la lógica de navegación radial exterior, interiores laterales, controles táctiles landscape o guardados.

### 9.1 Flujo de creación que debe parecer sencillo
1. «Nueva escena» → seleccionar plantilla (habitación plana, ascenso, diálogo, exploración, etc.) → importar/cambiar imagen y nombre.
2. «Añadir elemento» → elegir NPC existente o nuevo, objeto de biblioteca, zona clicable, puerta, antorcha o señal → colocarlo en el lienzo.
3. Tocar elemento → inspector **¿Qué ocurre al interactuar?** con botones grandes: **Conversar**, **Examinar**, **Activar**, **Ir a otra escena**, **Recoger**, **Iniciar actividad** (futuro).
4. Para una secuencia, añadir acciones en orden; permitir moverlas, desactivarlas temporalmente, duplicar y eliminar con validación. Cada acción admite «Solo si…» y «Después…», eligiendo condiciones/resultados por **nombre legible** de un catálogo.
5. «Conectar escena» → elegir destino de una lista de escenas existentes y punto de llegada; ofrecer regreso automático. No requerir cables ni editar rutas manualmente.
6. «Probar» → jugar la escena con marcas de progreso simuladas. Ver si NPC habla, cadena libera, puerta abre, misión avanza y regreso conserva estado.
7. «Guardar» → versión local validada; «Exportar/Publicar» → archivo compatible y flujo de revisión/incorporación GitHub existente, no publicación automática engañosa.

### 9.2 La misión atraviesa varias escenas; no es una diapositiva más
Una misión es una **secuencia de pasos con condiciones y eventos** sobre varias escenas. Panel separado «Mi misión» con línea temporal de tarjetas:
- Hablar con NPC → investigar objetos → cambiar evento «sombras comprendidas» → volver a NPC → aceptar misión/acompañamiento → abrir cadenas → desbloquear puerta.
- Debe permitir reordenar pasos cuando la lógica lo permita, reconocer dependencias, detectar pasos imposibles e ir desde cada paso al NPC, objeto y escena relacionados.
- La misma escena puede participar en varias misiones y un NPC puede hablar en múltiples escenas. El motor no debe duplicar su identidad ni su diálogo solo porque cambia la aparición.

### 9.3 Inspector unificado de objeto / NPC
Al seleccionar cualquier recurso:
- **Aspecto:** sprite, escala, posición y orientación; para planeta radial, ángulo/apoyo; para habitación lateral, coordenadas.
- **Movimiento / accesibilidad:** suelo, hitbox, distancia de interacción, barrera/puerta/camino; mostrar vista de colisión sin adivinar el suelo desde la imagen.
- **Interacciones:** título visible, «al acercarse / al tocar / al entrar en zona / al volver», requisitos, acciones ordenadas, repetición y mensaje si bloqueado.
- **Conversaciones:** seleccionar existente o crear; biblioteca filtrable por NPC/escena/misión, entradas condicionales por progreso, contadores calculados.
- **Destinos:** selector de escenas/mundos válidos, advertencia de referencias rotas y punto de retorno.
- **Seguimiento:** «Dónde se usa», «Qué evento dispara», «Qué se desbloquea» y vista previa.
- **Estado:** identidad permanente (characterId) separada de sprite e instancia, opción para personaje temporal, variaciones por escena y conservación de progreso.

### 9.4 Plantillas de autoría prioritarias
**Plantillas simples**, configurables en JSON, no motores exclusivos: «Conocer NPC», «Investigar varios objetos», «Aceptar misión», «Convencer NPC con evidencias», «Liberar/activar mecanismo», «Abrir puerta por requisito», «Conseguir pergamino» y «Regresar para concluir». Instanciar plantilla genera objetos, referencias, acciones y flags **con IDs únicos y validados**; el usuario cambia nombres, textos, sprites, escena y requisitos. No inventa automáticamente diálogos filosóficos completos.

### 9.5 Alcance y orden de construcción decidido
- **P0 / obligatorio:** preservar el juego, escenas, diálogos, eventos y editor actuales; no introducir una segunda fuente de verdad.
- **P1:** experiencia tipo Genially dentro de `/#/edicion` y paneles actuales: insertar → seleccionar → interactuar → previsualizar; catálogo de NPC con contadores y vistas por escena.
- **P2:** línea temporal visual de misiones reutilizando `world.missions`, `requires`, `reward.flags`, `interactions`; añadir plantillas y validación de dependencias.
- **P3:** organizar/exportar diálogos por mundo, preparar localización separada para interfaz y textos y añadir publicación más asistida, conservando `sofia-dialogues` y `apply:project`.
- **P4:** integrar el framework de minijuegos mediante IDs de actividad/resultado, **sin** rediseñar el editor.

### 9.6 Criterios de aceptación para una primera demostración
Sin editar manualmente ningún archivo TS, desde el editor visual el autor debe poder:
1. Abrir «Platón → Sala B», seleccionar el prisionero y ver todas sus conversaciones, escenas y variantes de estado con contadores.
2. Añadir un NPC genérico con una identidad nueva y otra instancia de un NPC ya existente sin confundirlos.
3. Crear conversación con opciones «aceptar / no aceptar», que registre un evento concreto solo en la rama correspondiente.
4. Colocar objeto «cadenas», vincular condición al evento anterior y abrir puerta a D solo después de la aceptación.
5. Probar el recorrido con varios estados temporales y comprobar qué conversación se elige, sin alterar la partida real.
6. Exportar e importar el resultado conservando IDs, traducciones futuras y enlaces; al publicar, que `npm test` y `npm run build` sigan funcionando.

**Límite:** no construir un clon general de Genially, un editor de animación profesional ni un nuevo intérprete de guiones. Reutilizar escenas Phaser, renderizador, validadores y flujos reales.

## 10. Reparto de trabajo recomendado
- **ChatGPT en conversación:** definir la experiencia pedagógica, reglas, flujo visual, casos límite, criterios de aceptación, estructura de datos, diálogos y revisar el trabajo. Mantener documentos y decisiones coherentes.
- **Codex trabajando en el repositorio:** leer archivos vivos, realizar cambios en módulos TypeScript y tests, ejecutar compilación y pruebas de navegador, mostrar el diff y corregir fallos. Tratar los documentos como especificación, **no** como licencia para reescribir el juego.
- **Autor:** probar cómodamente en móvil y decidir si el editor realmente se siente como Genially.

**No son exactamente lo mismo:** ambos pueden razonar y producir código, pero para una tarea de implementación y validación continua en el repositorio suele convenir Codex; para visión de producto, pedagogía, documento completo y revisión crítica es útil empezar en conversación. La implementación debe verificarse, nunca darse por terminada solo por existir una especificación.


## Prioridad posterior: framework de diálogos independiente (2-dic-2026)

Dirección propuesta en conversación: crear primero un banco de pruebas aislado, reutilizable en Phaser/GDevelop, antes de extender aventuras. Esta sección sintetiza la propuesta reciente; no sustituye automáticamente el intérprete existente ni declara nuevas funciones implementadas.

- **Editor:** modo lineal rápido y grafo visual avanzado; biblioteca por mundo/aventura/escena/NPC/momento, duplicación, orden de turnos, enlaces explícitos, deshacer, búsqueda y simulación sin progreso real.
- **Tipos de diálogo:** lineal, ramificado, decisión swipe izquierda/derecha inspirada en Lapse, pedagógico con refuerzo/reorientación, monólogo, narración, observación y variante condicionada. La clasificación no obliga a crear un intérprete por tipo.
- **Nodos propuestos:** inicio, línea, narración/monólogo, opciones, condición, feedback, acción, actividad, salto, espera y final. El swipe es una presentación de decisión de dos alternativas. Feedback positivo explica por qué; ante error, orientar con ejemplo y contrapregunta/reintento, convergiendo al concepto cuando corresponda. No puntuar como error dilemas genuinos con varias decisiones válidas.
- **Presentación independiente:** Pergamino y Tinta (Phaser existente), bocadillo contextual y tarjeta swipe (propuestas), retrato y nombre, tipografía, dimensiones, posición, aparición progresiva, paginación, voz y sonido opcionales. Ocultar controles de exploración; Enter/toque avanza, selección explícita para alternativas.
- **Condiciones y acciones tipadas:** flags, inventario, objetivos, misión, diálogo previo, abrir puerta, recoger/entregar objeto, activar NPC/acompañante, cambiar escena, mostrar/ocultar objeto, combate, actividad por ID, recompensa/folio, audio y animación. No ejecutar código arbitrario; adaptadores conectan las acciones reales. Mantener estado compartido, IDs estables y retorno seguro.
- **Actividades externas:** invocar framework de preguntas por ID, esperar resultado, aplicar feedback o reintentar; no reconstruir minijuegos dentro del editor. Evidencias desbloquean el pergamino, no solo leer una línea.
- **Simulador/validador:** probar nodo y rama aislados, modificar flags temporales, historial, reinicio, móvil/escritorio; detectar destinos ausentes, IDs duplicados, variables no definidas, referencias, caminos sin salida y condiciones incompatibles. No confundir advertencia estática con prueba exhaustiva de alcanzabilidad.
- **Datos y compatibilidad:** separar lógica, textos/idiomas, estilos y adaptadores. JSON común y adaptador Yarn cuando sea necesario; conservar los recursos Yarn reales de GDevelop y la exportación Phaser `sofia-dialogues`. Yarn no es YAML. Validar ida/vuelta sin perder ramas, condiciones, efectos ni IDs.
- **Secuencia de desarrollo propuesta:** runtime lineal/ramificado → editor → simulador → swipe/feedback → condiciones/acciones → estilos → importación/exportación → minijuegos → escenas/misiones → localización/audio. La integración Tiled se desarrolla separadamente; no reescribir mundos completos para probar una conversación.


## Integración prioritaria para cerrar la caverna — 6-dic-2026

Dirección aprobada: [Diseño general](DISENO-GENERAL.md). No desarrollar otro framework desde cero. La revisión de main (base de código f06dda11e59d2ed4644c18e5046bfe54707e1e65) confirma:

| Componente | Evidencia | Decisión |
|---|---|---|
| Diálogos Phaser | `src/worlds/schema.ts`, `src/engine/content-player.ts`, `src/worlds/dialogues.ts` | Conservar nodos, opciones, entradas condicionales, recompensas, feedback, guardado y editor. |
| Actividades Phaser | `ContentPlayer.activity`, `Activity` y acción `activity` del esquema | Ya ejecuta question, pairs, classify y decisions; usar el punto de invocación existente. |
| [Framework de preguntas](https://github.com/luchitoflores/framework-preguntas) | README: catálogo pedagógico por Bloom; package.json no localizado en main | Referencia curricular; no asumir que todos los modos están programados. |
| [Actividades interactivas / Pizarrón](https://github.com/luchitoflores/actividades-interactivas) | `src/data/types.js` registra 25 modos; `src/pages/Play.jsx` monta GameComp con act y no expone callback de resultado al anfitrión en esa vista | Reutilizar componentes y esquemas mediante adaptador; no abrir la aplicación entera con su editor dentro de la aventura. Auditar componentes concretos, licencias y eventos de finalización. |
| Nuevo framework swipe | El autor informa que lo subió; búsqueda de código y ramas de Sofía no permite localizar su implementación | Solicitar archivo/enlace exacto si no aparece; analizar antes de integrar. No confundir propuesta documentada con código nuevo. |

### Modalidades de conversación

1. Narrativa breve (existente): introducir el problema sin anticipar toda la teoría.
2. Exploratoria (ramas existentes): preguntas opcionales, curiosidad y descubrimientos.
3. Socrática, inspirada en Socrates Jones: afirmaciones examinables; acciones «¿Qué quieres decir?», «¿En qué te fundamentas?», «¿Qué relación tiene?» y «Tengo una objeción». Registrar ideas/evidencias por ID y permitir presentarlas contra afirmaciones concretas. El acierto depende de la pertinencia, no de acumular una cantidad de ideas. Respuesta errónea orienta y permite reintentar; no exigir que todas las conversaciones sean debates.
4. Comprensión: opciones con feedback específico, reutilizando preguntas y ramas.
5. Evidencias: seleccionar un concepto u objeto descubierto, con condiciones y resultado verificable.
6. Dilema: elección y justificación; consecuencias narrativas sin calificar una postura legítima como error. Swipe como presentación opcional de dos alternativas, con botones/teclado equivalentes y confirmación accesible.

### Contrato propuesto, pendiente de validar

- Un único estado de misión y progreso. Adaptador de diálogo o actividad recibe ID estable, contenido, contexto y estado necesario; informa resultado y evidencias. El anfitrión valida y aplica efectos tipados, pausa exploración y restaura controles al cerrar. No permitir que una actividad externa escriba partidas o flags directamente.
- Resultado de actividad: estado completada/cancelada, evidencia de aciertos o elementos completados, intentos y, si procede, elección/justificación. El umbral pedagógico pertenece a la definición de la actividad, no a una recompensa visual. Recompensa una vez, reintento sin duplicar monedas, persistencia y retorno al mismo punto.
- Para la primera integración elegir pocos componentes de Pizarrón (emparejar, clasificación, ordenar y cuestionario), aprovechar los equivalentes nativos donde ya sirvan y añadir solo lo que falte. Inspeccionar los callbacks de final de partida y compatibilidad con imágenes; conservar autoría por datos. Evitar duplicar actividades o introducir una dependencia de Firebase para jugar.
- Primero validar en entorno de prueba; luego enlazar un diálogo y una actividad reales de la caverna mediante IDs y comprobar el flujo completo. No cambiar motores, geometría, guardados ni el proyecto Cloud por esta decisión documental.

Referencias de diseño: [Making a Debate Game](https://www.gamedeveloper.com/design/making-a-debate-game-the-design-challenges-of-socrates-jones) y [Education and Hobbyist Game Design](https://www.gamedeveloper.com/design/socrates-jones-education-and-hobbyist-game-design). Inspiración, no copia de implementación, guion o arte.


## Revisión de los dos frameworks entregados por el autor — 6-dic-2026

Esta sección corrige el diagnóstico de integración anterior: las fuentes concretas son **Dialogue Studio v2 · Platón + Sartre.html** y **Panel_de_pruebas___Framework_de_Preguntas.html**, entregadas como adjuntos. Se inspeccionaron los scripts completos y ambos pasaron `node --check`; no se ha probado aún el navegador ni su integración. No confundir el segundo HTML con Pizarrón/React ni con el README del repositorio framework-preguntas. Priorizar estos dos prototipos reales. Los archivos originales no se han incorporado al repositorio en este cambio documental.

### Dialogue Studio v2
- Fuente `schemaVersion: 2`, collections → conversations → steps; 7 colecciones, 30 conversaciones, 8 conversaciones de la caverna (11 decisiones, 8 tarjetas de actividad: 2 match, 2 quiz, 2 reflect, 1 order, 1 classify). Incluye las otras cuatro aventuras de Platón y ejemplo de Sartre con variables. Conservar autoría, grafo, simulador, JSON, notas de revisión, swipe con flechas/botones y retratos por emoción.
- `sim(whole)` mantiene variables locales y pila de ramas; las acciones `do` se acumulan para mostrar, y las tarjetas de actividad se muestran como texto, no ejecutan minijuegos. No es todavía un runtime conectado al mundo. Extraer adaptador/intérprete sin duplicar el editor existente ni perder IDs, flags o partidas. Mantener `schemaVersion:2` de autoría y mapear a los IDs reales del juego; definir IDs estables para nodos sin ID. Resolver `nid` vs `id`, saltos, ramas anidadas, ausencia de opciones visibles, bloqueo de doble gesto y ciclos. Los efectos deben ser tipados, permitidos y validados, no ejecutar código arbitrario. Las opciones `correct` informan aprendizaje, no obligan a reintentar en todas las decisiones: conservar reorientación y convergencia aprobadas.
- Yarn generado emplea comandos personalizados `accion`, `actividad` y comentarios de etiquetas internas: no asumir compatibilidad directa con Yarn Spinner/GDevelop. Probar exportación antes de usar; preferir JSON como fuente de autoría compartida.
- La modalidad socrática propuesta añade examen de afirmaciones, preguntas y objeciones con evidencia pertinente. No está implementada en el HTML; aprovechar las ramas y variables, añadir solo lo que falte. Dilemas legítimos no llevan calificación moral.
- Guion existente es punto de partida: c1, p1z3, c3, p1z5, p1z6, p1z7, p1z8, p1z9. No sustituir automáticamente diálogos ejecutables: reconciliar el Velador que entrega llaves mediante persuasión con el combate y llave del flujo vigente; reconocer siluetas en B sin anticipar los objetos de C. El bloque final es largo: repartir pruebas y explicaciones entre momentos de juego, manteniendo cierre obligatorio y retorno.

### Framework de Preguntas (HTML Phaser)
- JavaScript y Phaser 3.80.1 por CDN (Sofía usa Phaser 3.90.0 en package.json revisado); 19 plantillas en catálogo con implementación, 12 stubs registrados fuera del catálogo. Banco, editor, importación/exportación JSON/CSV, temas, audio, feedback, sprites originales y layouts horizontal/vertical. Respetar las 11 reglas AGENTS incluidas, especialmente un ejercicio por plantilla en la semilla del panel (no limitar el banco curricular real a 19 ejercicios).
- API real: `QuestionFramework.init({game,bank})`, `loadActivity(filtro,opciones)`, `jugar(act,plantilla,opciones)`, `onComplete(fn)`, `onFail(fn)`, `cerrar()`, `setTheme(nombre)`. Resultado base: completado, puntaje, tiempo, id, plantilla; extras según plantilla. Suscripciones devuelven función de baja. Separar la fachada y el núcleo del arranque del playground encapsulado; no cargar todo el HTML/editor en el juego ni duplicar Phaser global. El lanzador actualmente crea un Phaser.Game separado por actividad y el modo fullscreen pausa las escenas activas del anfitrión; modal/embebido no lo hacen por sí solos. Probar consumo de memoria y ciclo de vida en móvil; restaurar controles y pausa anterior en cualquier salida. Agregar evento cancelación explícito y proteger callbacks/reinicios tardíos; onFail actual relanza. Evitar que la semilla del playground borre banco curricular local.
- Completar no equivale automáticamente a dominio: algunas plantillas arcade completan al agotarse tiempo, flash es autoevaluación, y el resultado base no siempre informa aciertos por ítem. Para requisitos de misión exigir evidencia/criterio explícito, no puntos brutos ni mera finalización. Probar resultados válidos, cancelados, fallidos, repetidos y reanudación.
- Mapeo inicial: classify → ordenporgrupo (mínimo 4 filas y 2 categorías), match → parejas (mínimo 3 pares; revisar soporte multimedia y reto de siluetas), order → reordenar (mínimo 3 elementos), quiz → cuestionario (mínimo 4 alternativas únicas o filas; los dos quiz de cierre del guion tienen 3 alternativas, adaptar datos o criterio), reflect → reflexión abierta del motor narrativo (no forzar respuesta correcta); dilema solo si cumple su mínimo de 3 opciones. La tarjeta de actividad debe referir un ID estable del banco, esperar un resultado y seguir el itinerario. No convertir cada turno de conversación en minijuego.
- Primera prueba vertical: encuentro B, actividad de siluetas, retorno a diálogo con feedback y flag validado; posteriormente C, ascenso, regreso y cierre. Usar el tema sofia preservando valores originales, o cuento para pruebas. Validar resoluciones 1280x720, 960x540, 844x390 y 390x844. No añadir los 12 stubs ni migrar a otro motor para cerrar la caverna.
