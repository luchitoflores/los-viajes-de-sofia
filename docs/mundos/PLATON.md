# Sofía y los mundos de las ideas — Diseño rector aprobado

## Estado implementado · 28 de noviembre de 2026

Cambio acotado en Phaser: entrada a A por caída desde lo alto, con un nuevo fondo sin puerta lateral; el pozo no permite volver a subir. Un portal independiente conserva el regreso temprano necesario para la misión de linterna. La sala C se simplifica a tocar al encapuchado, conversar sobre cómo se producen las sombras y su intención de mantener encadenados a los prisioneros, combatir y obtener una llave. Volver a B, escuchar el consentimiento y abrir las cadenas con esa llave. No es necesario inspeccionar los objetos de C. El resto de la aventura mantiene su funcionamiento anterior, incluidos ambos ascensos y el regreso. Detalle vigente: [Llave y caída](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/PLATON-LLAVE-Y-CAIDA.md).

El diseño rector que sigue conserva sus propuestas futuras; no debe confundirse con una lista de funcionalidades ya implementadas.

**Fecha:** 24-11-2026. **Estado:** aprobado para desarrollo; no equivale a implementación. Sustituye las propuestas anteriores incompatibles. Preservar código, escenarios, arte, guardados, editores y mecánicas existentes; adaptar de forma incremental. Repositorio: https://github.com/luchitoflores/los-viajes-de-sofia.

## Visión y arquitectura del videojuego
Aventura educativa 2D para Bachillerato: un planeta por filósofo, superficie radial recorrible y puertas que conducen a aventuras temáticas interiores. Viajes entre planetas mediante la nave y universo por épocas. La superficie es el nexo narrativo, no un menú de cuestionarios. Cada aventura combina movimiento, exploración, diálogos breves, objetos, obstáculos, minijuegos y, cuando aporta variedad, combate sencillo. No toda acción necesita ser un ejercicio académico; el jugador aprende para completar la aventura. Mantener arte coherente, móvil primero y controles de escritorio, editor visual y configuración por datos; reutilizar servicios y plantillas, evitar código específico por filósofo. Mantener álbum de filósofos y colecciones existentes.

## Metodología ERCA — obligatoria para diseñar cada capítulo
| Fase | Experiencia de juego | Evidencia |
|---|---|---|
| Experiencia | Explorar, jugar, observar, conversar, resolver obstáculos, investigar y vivir un conflicto | Acciones y descubrimientos |
| Reflexión | Preguntarse qué ocurrió, por qué, qué sintió y qué creencias cambian | Diálogo, decisiones, reconstrucción de lo vivido |
| Conceptualización | El mentor nombra, explica y relaciona brevemente los conceptos con la experiencia | Asociación de símbolos y conceptos, síntesis |
| Aplicación | Transferir lo aprendido a situaciones nuevas y resolver retos de comprensión | Clasificación, interpretación, decisiones razonadas |
ERCA es el ciclo pedagógico, no un orden rígido de pantallas: puede repetirse dentro de una escena. La evaluación final incluye reconstrucción (R), interpretación (C) y transferencia (A). La metacognición atraviesa el ciclo: ¿qué aprendí y cómo lo descubrí? El ciclo jugable explorar → jugar → comprender → demostrar → obtener conocimiento → avanzar complementa ERCA; la recompensa y el portal son progresión, no fases pedagógicas.

## Pergaminos, capítulos y puertas
Un pergamino por filósofo, con capítulos coleccionables que se desbloquean al completar cada aventura. Contiene síntesis ilustrada, conceptos, ejemplos y actividades consultables. Antes de salir definitivamente de un interior, el mentor guía la reflexión y pruebas obligatorias; al completarlas se registra el capítulo una única vez y se habilita el portal. Reintentos con pistas; no penalizar elecciones narrativas legítimas ni convertir metacognición abierta en una respuesta única. Diferenciar capítulo, objeto utilitario e insignia. Persistir estado por partida y modo; en Historia distinguir completar la caverna de completar todo el planeta; configurar avance interplanetario sin confundirlos. Libre y viajes existentes se conservan fuera de la aventura. Proteger rutas alternativas y reanudaciones contra saltarse el cierre. Prever recuperación de partida y compatibilidad con guardados anteriores.

## Planeta de Platón: cinco entradas temáticas
| Capítulo y aventura | Eje | Saberes y experiencia |
|---|---|---|
| 1. La caverna | Introducción transversal: ontología, epistemología, educación, ética/política | Alegoría de República VII, ignorancia, apariencias, liberación, ascenso, luz, Bien, regreso y resistencia; vivir la historia y reconstruir su significado |
| 2. El templo de las Ideas | Ontología | Mundo sensible e inteligible, cambio y permanencia, Ideas, participación, Bien; explorar objetos cambiantes, comparar ejemplos y formas, clasificar palabras e imágenes |
| 3. El laberinto del conocimiento | Epistemología | Doxa y episteme, sentidos y razón, grados del conocimiento (imaginación, creencia, pensamiento discursivo, intelección); investigar ilusiones y afirmaciones, clasificar y justificar, aplicar criterios a nuevos casos |
| 4. Los secretos del alma | Antropología filosófica | Cuerpo y alma, partes racional, irascible y concupiscible, virtudes, armonía; situaciones de razón, valor y deseo, adaptación del carro alado del Fedro sin identificarlo simplistamente con el esquema de República; clasificar conductas y tomar decisiones |
| 5. La ciudad ideal | Ética y filosofía política | Justicia individual y colectiva, clases de productores, guardianes auxiliares y gobernantes, virtudes y filósofo gobernante; ayudar a organizar una polis y evaluar decisiones; distinguir la propuesta histórica de su valoración actual |
Cada capítulo reusa conceptos de la caverna. El primero no desarrolla exhaustivamente los otros ejes. Nombres y alcance aprobados; el guion de las puertas 2–5 se desarrollará después, sin inventar que existen ya sus escenarios. Reutilizar el ágora/templo si encaja.

## Capítulo 1: guion rector de la caverna
Conservar las cinco habitaciones reales A entrada, B prisioneros, C fuego, D ascenso, E salida luminosa (exterior narrativo dentro de la experiencia, distinto de la superficie explorable). No crear ocho habitaciones nuevas; reutilizar D/B/E en el regreso. Fuente ejecutable actual: public/worlds/plato.json.
1. Llegada a la superficie; Sofía controla el movimiento y encuentra a Platón cerca de la caverna. Conversación breve: ¿qué hay dentro?, es oscuro, busca una linterna. Activar misión. No revelar el origen de las sombras.
2. Buscar la linterna en la superficie, recogerla, añadir al inventario, volver a Platón o a la entrada. La puerta exige el objeto; la luz tiene función visual real. Reusar lámpara, equipamiento y controles existentes, no duplicarlos. Tutorial natural de búsqueda/recolección/uso, aplicable a llaves y otros objetos en cualquier mundo.
3. A: descenso y oscuridad, iluminación y exploración, voces. No enseñar teoría extensa todavía.
4. B: conversar con un prisionero convencido de que las sombras son toda la realidad. Desafío de reconocer la misma silueta entre alternativas giradas y de distinto tamaño (no Dobble). Distractores próximos, una solución inequívoca, pistas y dificultad configurable. No mostrar objetos reales antes de descubrir C. Completar conduce a investigar.
5. C: breve diálogo con encapuchado que bloquea el camino. Enemigo común de la adaptación, no un boss; combate genérico breve con proyectiles oscuros opcionales y ataque básico universal. Linterna no es arma. Al vencer, se retira, se desbloquea la investigación; sin violencia gráfica. No atribuirlo al relato original.
6. C: examinar fuego y figuras (caballo, figura humana, vasija según contenido disponible), descubrir origen de sombras y emparejar cada silueta con el objeto que la produce. Aclarar después que los objetos físicos siguen siendo sensibles, no Ideas. Volver a B, explicar hallazgo, obtener consentimiento del prisionero y abrir sus cadenas; una llave es opcional si aporta exploración, no requisito aprobado indispensable.
7. D → E: primer ascenso acompañado, dificultad de la luz y descubrimiento gradual del exterior narrativo. No habilitar salida definitiva todavía. Volver físicamente E → D → B con prisionero.
8. B: contar experiencia, escuchar rechazo; conversación privada y decisión del prisionero de quedarse a ayudar o volver con Sofía. Ambas válidas y persistentes. Segundo ascenso D → E, sola o acompañada.
9. E: Platón antes del portal definitivo. Diálogo de reflexión: qué vio, qué creyó, cómo cambió su comprensión. Explicar que vivió una adaptación de la alegoría. Ordenar imágenes de los acontecimientos (sombras, origen, liberación, ascenso, regreso); emparejar elementos/significados (cadenas/ignorancia, sombras/apariencias, liberación/educación, ascenso/proceso de conocer, sol/Idea del Bien, regreso/responsabilidad). Presentar una situación nueva para aplicar y una pregunta metacognitiva. Diferenciar original y ficción (Sofía, linterna y antagonista). No calificar elección del prisionero.
10. Solo tras completar las pruebas, desbloquear capítulo 1 del pergamino de Platón, activar portal y salir a la superficie para la siguiente puerta. No basta diálogo de cierre ni primer exterior. Bloquear bypass de salida A durante la aventura iniciada, conservando opciones seguras de pausa/guardar/reiniciar; una vez completada puede revisitar. No impedir viajes normales desde la superficie.

## Sistemas reutilizables aprobados
Misiones por estados y eventos, inventario de objetos funcionales, requisitos de puertas, interacciones/diálogos condicionales, reconocimiento visual con rotación y escala, emparejamiento imagen-imagen o imagen-texto, ordenamiento de imágenes, clasificación, pruebas de aplicación, metacognición, acompañante, checkpoint, combate común, recompensas y capítulos. Editor visual: configurar objetos, NPC, diálogo, encuentros, eventos, requisitos, recompensas, preguntas, sprites y parámetros. Mantener sistemas existentes y extenderlos cuando sea necesario. No duplicar motor o minijuegos para cada autor.

## Combate universal (primera implementación: encapuchado)
Ataque básico de Sofía sin usar linterna; acción exacta aún por definir, usar efecto visual provisional sencillo si hace falta. Enemigos por preset: estático, patrulla o persecución; daño por contacto o proyectil opcional, HP, velocidad, alcance, intervalo, daño, aspecto y recompensa configurables. Un solo ataque básico, impactos, retroceso breve, invulnerabilidad temporal, indicador de vida, derrota sin sangre y reintento desde checkpoint. Sin fases, boss, combos, habilidades por mundo o sprites animados complejos. Reutilizar gameplay core y controles existentes; habilitar ataque solo donde proceda, no interferir con diálogo o interacción. Al terminar diálogo hostil, activar combate; victoria una vez desbloquea acceso, derrota reinicia encuentro sin perder avances anteriores. Configurar el encapuchado como instancia de un sistema genérico. Probar segunda instancia de otro aspecto en playground sin lógica nueva.

## Implementación y validación
Prioridad: conservar las cinco habitaciones y flujo existente, corregir inicio con linterna, implementar combate común y encuentro, conectar minijuegos reutilizables, cierre ERCA y bloqueo de portal, capítulos del pergamino, luego guiones y puertas 2–5. El código vigente puede diferir de este diseño. Revisar README, docs/CAVERNA-JUGABLE.md, docs/GAMEPLAY-CORE-SOFIA.md, docs/CONTROLES-Y-EQUIPAMIENTO.md, docs/ARQUITECTURA-MOTOR.md y descriptor; conservar historial de Git como referencia de documentación anterior. Probar guardados nuevos y antiguos, ambos desenlaces, no saltarse pruebas, recompensas idempotentes, móvil y escritorio, editor y otras escenas. No declarar como implementado lo que solo está especificado.

## Caverna Kenney trasladada a Phaser — 3-dic-2026

Se utiliza el recorrido de `propuesta-platon-parallax.json`, no la composición de rampas de la entrega anterior. Mapas Tiled: A 2560×1728, B/C 1280×1152, D 2560×1536 y E 2560×1152. Conserva caída A, saltos entre plataformas D, monedas 4/3/3/6/5, cristales, trampas, capas de caverna, fuego animado y exterior con templo. NPC, diálogos y progreso conservan sus IDs; el escenario visual y sus colisiones son datos importables.

El primer recinto contiene la linterna; encenderla permite continuar directamente a B. Se retira del recorrido la antigua obligación de volver a Platón para pedir permiso. Se conservan llave, rescate y los dos ascensos de la experiencia narrativa. Los pasos laterales son bidireccionales; los portales siguen siendo interacciones explícitas.

La variante anterior está respaldada en `art-source/variantes/platon-rampas-2026-12-02/`: JSON y cinco PNG. No es un mapa Tiled. El respaldo no introduce otro planeta canónico y sus recursos públicos permanecen. Los nuevos TMJ están en `public/maps/plato/`.


## Cierre narrativo y pedagógico — dirección 6-dic-2026

Esta actualización desarrolla el diseño general acordado y complementa, no reemplaza, el guion rector. Prevalece la corrección de linterna dentro de A, sin regreso temprano a Platón. Mantener llave, rescate, regreso obligatorio y segundo ascenso, con ambas decisiones del prisionero. Referencia filosófica: República VII, 514a–521b; distinguir la ficción añadida de la alegoría original. No confundir objetos sensibles vistos detrás del muro con Ideas.

**Diagnóstico de contenido:** el JSON de Platón en main revisado tiene 20 conversaciones nominales (incluidas variantes antiguas de linterna), 9 misiones, 6 interiores (5 de caverna más ágora), registros activities y concepts vacíos. Esto no prueba ausencia de toda actividad en otros motores o archivos; sí indica que faltan contenidos conectados en este JSON. El intérprete Phaser ya tiene question/pairs/classify/decisions. El repositorio de Actividades Interactivas contiene componentes React: QuizGame, MatchGame, GroupsGame y SortGame revisados; gestionan estado local y no reciben callback de resultado externo. MatchGame limita a 8 parejas y admite imagen en la izquierda, no en ambos lados en su versión inspeccionada; SortGame trabaja con texto. Ampliar solo lo necesario para las actividades visuales, sin duplicar sus motores.

| Momento | Ritmo de juego y diálogo | Actividad/evidencia a conectar |
|---|---|---|
| A: entrada | Caída, caminar a oscuras, recoger y encender linterna, monedas y saltos; pregunta breve: ¿algo deja de existir si no lo vemos? | Existencia y percepción; continuar directo a B. |
| B: prisioneros | Explorar y conversar; «Las sombras son todo lo real porque siempre las vemos». Preguntar qué significa, qué fundamento tiene, cuestionar la conclusión sin revelar aún C. | Reconocer siluetas; registrar perspectiva limitada como pista, no resolución anticipada. |
| C: fuego | Descubrir figuras y fuego; conservar el encuentro genérico con el encapuchado y la llave; alternar movimiento, breve conversación y observación. | Emparejar objetos con sombras (caballo, figura humana y vasija existentes; árbol opcional si se incorpora); distinguir representación y realidad. |
| B: liberación | Regresar, mostrar evidencia pertinente, escuchar y obtener consentimiento; abrir cadenas con llave según flujo vigente. | Objeción fundada, no mero conteo de pistas. |
| D: primer ascenso | Tres tramos de luz creciente, obstáculos accesibles y diálogos cortos. El prisionero teme abandonar sus creencias. | Clasificar opinión/conocimiento fundamentado y reconocer educación como transformación; puertas mediante evidencias de aprendizaje donde encaje, no exámenes repetitivos. |
| E: primer exterior | Descubrimiento gradual de reflejos, objetos y sol; breve diálogo sobre Bien y conocimiento. | Reconocer el sentido simbólico sin habilitar salida definitiva. |
| E-D-B: regreso | Recorrer de vuelta, escuchar rechazo. «Ahora ves peor nuestras sombras; salir fue un error». Presentar la idea de adaptación a oscuridad y distinguir dificultad perceptiva de invalidez del conocimiento. | Debate con evidencias; elegir quedarse a ayudar o acompañar, ambas opciones legítimas. |
| D-E: segundo ascenso y cierre | Mantener continuidad, rescate y llave según misiones actuales; Platón sintetiza la experiencia. | Ordenar sucesos; emparejar símbolos/significados; aplicar a una situación actual de desinformación; reflexión abierta «¿Qué cavernas existen hoy?». Desbloquear folio y portal solo tras pruebas obligatorias. |

### Monedas especiales de PLATÓN (propuesta de distribución)
- A: P; B: L; C: A; D: T y Ó; E: N. Distribución editable, no coordenadas definitivas. Usar rutas seguras con algunos desvíos de exploración y permitir recuperación al volver.
- La colección tiene HUD de seis casillas, identidad y persistencia separadas de las monedas comunes. Completarla concede insignia o bonus; no sustituye las evidencias ERCA ni bloquea portal pedagógico. Conservar las 21 monedas comunes existentes en los mapas.
- Registrar cada moneda por ID y posición, no por carácter únicamente (permite letras repetidas en otros filósofos). Probar revisita, reanudación y recogida fuera de orden sin recompensas duplicadas.

### Criterios de cierre
1. Revisar diálogos existentes antes de reescribir: reutilizar IDs y ramificaciones. Intercalar intervenciones de 1–3 frases con exploración; evitar penalizar reflexión abierta.
2. Integrar primero un desafío de comprensión, uno de emparejar/ordenar y una objeción con evidencia usando los frameworks existentes; ampliar solo las modalidades que falten. Ver [arquitectura](../ARQUITECTURA-AUTORIA-DIALOGOS-MISIONES-I18N.md).
3. Probar desde caída hasta cierre, ambas decisiones del prisionero, regreso y segundo ascenso, reintentos, guardado/carga, recuperación de letras, recompensas únicas, controles móvil/escritorio y no bypass de portal. Mantener separación entre autoría GDevelop y runtime Phaser.
4. Estos cambios son especificaciones documentales: no se han cambiado mapas, escenas, código ejecutable, diálogos JSON ni guardados, ni se ha probado la integración swipe.


## Corrección del autor — caverna sin llaves, 6-dic-2026

**Decisión de diseño para la siguiente revisión del guion:** simplificar la aventura y recuperar el ascenso pedagógico de tres pisos. Esta sección prevalece sobre referencias anteriores a llave, rescate condicionado por combate, piedras y mecanismos. No implica cambios ya realizados en el ejecutable.

- La linterna es el único objeto utilitario obligatorio: caer, explorar a oscuras, encontrarla, encenderla y continuar. No buscar una piedra ni programar un acertijo físico. Mantener las monedas normales y las seis letras PLATÓN como colección opcional.
- B: examinar las afirmaciones de los prisioneros sin adelantar la causa de las sombras. C: observar el fuego y las figuras existentes, relacionar sombras y objetos, registrar evidencias. Volver a B, dialogar, presentar una evidencia pertinente y obtener el consentimiento del compañero. Liberación mediante la interacción/animación existente o transición visual sencilla, sin llave, combate ni otro objeto de inventario.
- Reusar enemigos y obstáculos del bestiario (sombras, criaturas originales, patrullas y otros comportamientos sencillos) para entretenimiento, no como condición pedagógica obligatoria. No construir nuevos jefes o sistemas físicos para terminar esta aventura.
- D: tres pisos y tres puertas educativas, con iluminación creciente, plataformas, monedas y puntos seguros de conversación. Puerta 1: reconocer que el deslumbramiento no demuestra falsedad (diálogo y pregunta); puerta 2: distinguir opinión no examinada de investigación razonada, camino hacia la episteme (clasificación); puerta 3: comprender la educación como transformación de la manera de conocer (diálogo y pregunta de aplicación). Feedback explicativo y reintento local; puerta abre únicamente tras acreditar comprensión. Reusar condiciones/acciones de misiones; no implementar tres mecanismos distintos. Guardar apertura; regreso y segundo ascenso sin repetir pruebas superadas. El portal final sigue condicionado al regreso y cierre pedagógico.
- Mantener los cinco mapas y ocho momentos de conversación, los tres encuentros socráticos, el regreso físico obligatorio y las dos decisiones legítimas del compañero. Las actividades y los diálogos enseñan antes de evaluar; no se requieren monedas, derrotar enemigos ni memorizar respuestas para aprobar. Distinguir la ficción de la alegoría original.
- Los JSON de guion revisados deben conservar schemaVersion 2 y las otras colecciones del autor. Los metadatos de puertas y modalidad socrática requieren integración; no confundir el simulador con el juego. No eliminar sistemas o recursos existentes ni alterar guardados sin plan de migración y pruebas.


## Cinco capítulos, formatos mixtos — 6-dic-2026

La estructura de cinco aventuras del diseño rector se mantiene. Se aprueba como principio general que las puertas conduzcan a experiencias de distinta complejidad, no todas a niveles extensos. La asignación siguiente es una propuesta de producción para validar, no una ampliación ya implementada.

| Capítulo | Formato sugerido | Alcance mínimo y evidencia |
|---|---|---|
| Caverna | A: aventura extensa | Conservar A–E y las tres puertas del ascenso, regreso y segundo ascenso. Diálogo socrático, actividades, monedas; sin llave ni combate obligatorio. |
| Templo de las Ideas | B/C: narrativa breve y diálogo | Reutilizar el ágora/templo si encaja; una galería, ejemplos particulares y Formas; clasificación y explicación. |
| Laberinto del conocimiento | C: investigación/debate | Paneles de afirmaciones, evidencias y niveles de conocimiento; laberinto conceptual, no necesidad de construir otro mapa físico. |
| Secretos del alma | B/C: narrativa y decisiones | Adaptar el carro alado mediante ilustraciones y decisiones sobre motivaciones; distinguir el Fedro de República IV. No exigir vuelo ni física nueva. |
| Ciudad ideal | C/D: novela visual y deliberación | Una plaza o consejo ilustrado, tres o cuatro interlocutores, conflictos sobre justicia, educación y gobierno; diálogo socrático, swipe y clasificación. Distinguir la propuesta histórica de Platón de su evaluación crítica actual. No imponer aceptación del modelo político ni construir un city builder. |

**Estado comprobado de main:** public/worlds/plato.json registra seis interiores (cinco de la caverna y ágora), dos puertas activas en la superficie (temple y cave), una casa con objeto door sin interacción de entrada y ningún registro de actividades en ese JSON. No están conectadas las cinco aventuras del diseño rector como experiencias jugables completas. El documento PLATON-PLAN-DE-EXPANSION.md recoge una propuesta histórica de siete entradas y un capítulo avanzado; no ampliar el alcance actual por esa referencia. El Dialogue Studio entregado contiene guiones de las otras aventuras, que son material de autoría, no prueba de integración en Phaser/GDevelop.

**Propuesta de prueba:** terminar primero la caverna y producir después Ciudad ideal como experiencia corta de diálogo y minijuegos en el mismo planeta. Así se prueba que un mismo portal puede abrir una presentación diferente y volver a la superficie con un folio de progreso. Como contraste entre filósofos, Sartre ya tiene Café de las Máscaras y Sala de los Dos Caminos configurados en public/worlds/sartre.json, con actividades pairs, classify y decisions; adaptar una a los nuevos frameworks antes de construir más mapas. No declarar jugabilidad nueva sin prueba.

**Guion:** introducir doxa, episteme, sensible/inteligible y Bien progresivamente en conversaciones y actividades, no reservar todo al final. La revelación de que la vivencia corresponde a una adaptación de la alegoría sí queda para Platón al cierre. La familiarización inicial de vocabulario no es evaluación de comprensión. El robot compañero propuesto en el diseño general puede asumir intervenciones breves del mentor mientras Sofía sigue siendo aprendiz; pendiente confirmar canon y adaptar guion, sin implementar seguimiento físico nuevo.
