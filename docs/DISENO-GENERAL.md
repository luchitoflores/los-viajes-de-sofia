# Diseño general y prioridades de autoría

## Regla prioritaria de diseño: la filosofía se experimenta mediante las plataformas — 9-dic-2026

Directriz explícita del autor para la planificación de todos los mundos y ejes. Prevalece sobre propuestas anteriores incompatibles de escenarios meramente decorativos, economías, NPC conversacionales secundarios o mecánicas de juego independientes. No implica que las funcionalidades descritas estén ya implementadas.

- Diseñar cada nivel como un recorrido de plataformas y terrenos cuya interacción permita experimentar el concepto filosófico. Los fondos parallax y la ambientación refuerzan esa experiencia, pero no la sustituyen. No basta dibujar una casa, mercado, ciudad, reloj o símbolo: especificar qué hace el terreno, cómo se recorre y qué concepto permite comprender.
- Mantener los verbos de juego de Sofía: correr, saltar y nadar. No exigir nuevos controles, sistemas económicos, compras ni géneros de juego distintos por filósofo.
- Libertad para combinar plataformas horizontales, verticales, circulares y ruedas o plataformas dependientes entre sí; superficies que aparecen, desaparecen, se deshacen al pisarlas, se congelan, derriten o transforman (p. ej. fuego a hielo); interruptores y palancas; desplazamiento entre pisos o zonas; cambios de terreno y parallax al decidir o alcanzar un punto. Usar suelo firme, hielo, terreno volcánico, agua para nadar, viento, fuego y otras variantes compatibles. Reutilizar comportamientos parametrizables; no limitar artificialmente estas combinaciones.
- Monedas exclusivamente recolectables: orientan el recorrido y los enemigos las sueltan al ser pisados. Runas coleccionables forman el nombre del filósofo. No usar monedas para pagar, comprar ni como requisito de una economía.
- Enemigos: patrulla de un lado a otro, sin diálogo. El filósofo es el interlocutor del mundo y conversa únicamente cuando el recorrido de plataformas lo requiera; no interrumpir constantemente los saltos. En mundos compartidos, el representante del nivel cumple esa función.
- Evitar exigir casas, ciudades, personajes o arquitecturas detalladas cuya producción exceda las posibilidades del autor. Priorizar tiles, sprites reutilizables, comportamientos físicos y fondos parallax.
- Formato para futuras propuestas: filósofo y eje; concepto riguroso en pocas líneas; recorrido por tramos con terreno, comportamiento de las plataformas, acción concreta de Sofía y aprendizaje asociado; diálogo filosófico solo donde resulte pertinente. La mecánica debe ser comprensible y jugable incluso sin leer las explicaciones. Distinguir siempre metáfora jugable de doctrina literal. Proponer y acordar antes de implementar.
- Conservar la organización aprobada de planetas individuales y compartidos y las experiencias existentes; adaptar solo lo necesario. No exigir cinco habitaciones distintas si un recorrido reutilizable y transformable funciona mejor. La regla no implica reconstrucción del juego ni eliminación automática de contenidos.

## Dirección vigente acordada con el autor

- GDevelop es la implementación principal para nuevas ediciones: `public/lab/gdevelop/propuesta-platon-parallax.json` conforme al catálogo y a las instrucciones de autoría de esa carpeta; Phaser conserva su funcionalidad previa y Godot queda experimental. No ejecutar generadores sobre proyectos modificados por el autor.
- Un videojuego, cuatro galaxias históricas, sistemas/corrientes, un planeta por filósofo y Tierra como hogar de Sofía.
- Planetas con silueta circular transitable; PNG transparente sin puertas ni edificios incorporados; las entradas son objetos independientes. Consultar el Atlas para los 93 diseños.
- Interiores laterales diseñados con tiles de 64 × 64; suelo de tres tiles (192 px); adaptar plantillas al recorrido, sin imponer escaleras ni plataformas donde no hagan falta. Tiled sirve para diseño; el laboratorio integrado usa `MapaTiled` y máscaras por clases `suelo`, `plataforma`, `escalera`, `peligro`. La extensión a cada aventura sigue requiriendo pruebas. Consultar `public/lab/gdevelop/LABORATORIO-MAPAS-TILED.md` y `FISICA-SOFIA.md`. La física global vigente usa altura de salto 300, tiempo en aire 0,8 y velocidad máxima de caída 1800.
- Metodología ERCA; diálogos originales, ramificados, con feedback positivo y reorientación con explicación según el filósofo, reintento y convergencia; minijuegos reutilizables; un pergamino por filósofo con folios desbloqueados por evidencias.
- Platón: cinco aventuras (caverna, templo de las Ideas, laberinto del conocimiento, secretos del alma, ciudad ideal). **Corrección explícita del autor del 1-dic-2026:** recoger y encender linterna dentro de la caverna y continuar directamente a los prisioneros; NO regresar temprano a Platón para pedir permiso. Conservar regreso obligatorio después del primer ascenso y segundo ascenso, llave y rescate, cierre pedagógico. Esta corrección de diseño prevalece sobre referencias antiguas; no implica que ya esté implementada.
- Sartre: consultar su diseño y el plan maestro; no declarar nuevas misiones jugables sin pruebas.
- Mantener por separado guiones, contenido curricular, mapas, recursos y adaptadores de cada motor.
- No reemplazar ni publicar la copia del autor sin recuperar primero su versión local/Cloud actual. GitHub y GDevelop Cloud no se sincronizan automáticamente.

## Dirección pedagógica y artística acordada — 6-dic-2026

Sofía es una **aventura narrativa educativa de filosofía con plataformas y elementos de RPG**, una evolución de los itinerarios de aprendizaje de Genially hacia mundos explorables. No es un metroidvania de combate al que se añade contenido curricular. Paper Mario es la referencia para el ritmo de aventura y conversaciones; Kaze and the Wild Masks para la estética, animación, monedas y plataformas; Socrates Jones: Pro Philosopher para la participación intelectual; Wordwall/Educaplay para las actividades reutilizables. Crear recursos originales y no copiar gráficos ni guiones de terceros.

- El núcleo es dialogar, descubrir, responder, argumentar y aplicar filosofía. La estética de pixel art moderno, el parallax, saltos, monedas, obstáculos, secretos y enemigos sencillos son importantes para captar atención, divertir y alternar momentos de lectura con movimiento. No todo objeto o enemigo necesita un significado académico.
- ERCA continúa siendo la metodología: experimentar, reflexionar, conceptualizar y aplicar. Intervenciones breves, preguntas antes de explicaciones, retroalimentación específica, reintento y pistas. Las decisiones narrativas legítimas y la reflexión abierta no tienen una única respuesta obligatoria. Mantener textos extensos opcionales en el pergamino.
- Reutilizar los frameworks de diálogos, preguntas y actividades existentes; evitar un nuevo motor paralelo. Incorporar la presentación swipe como opción de interfaz, con botones/teclado equivalentes; evaluar primero su código y contrato. Las actividades deben iniciarse y devolver resultados a la misma misión, sin duplicar progreso.
- **Monedas con letras:** repartir monedas especiales con las letras del nombre del filósofo por los recorridos. Cada moneda tiene ID único, letra y posición de la palabra; el HUD muestra las casillas en orden (p. ej., P L A T Ó N). Recogida en cualquier orden, persistente y sin doble recompensa al volver a una habitación. Completar el nombre concede un reconocimiento/bonificación coleccionable, distinto de aprobar la aventura. Por defecto no bloquear el aprendizaje por una letra perdida; admitir revisitas y nombres con tildes o letras repetidas. Especificación inicial, aún no implementada.
- Prioridad inmediata: cerrar la caverna completa como plantilla maestra narrativa, pedagógica y técnica, antes de ampliar la cantidad de enemigos, motores o aventuras. Mantener las cinco habitaciones, IDs y decisiones de recorrido vigentes, incluyendo regreso obligatorio, segundo ascenso y liberación por consentimiento (ver corrección posterior). Ver [Platón](mundos/PLATON.md) y [arquitectura de diálogos](ARQUITECTURA-AUTORIA-DIALOGOS-MISIONES-I18N.md).
- La dirección es independiente de motor. No cambia por sí misma la elección documentada de GDevelop como entorno de autoría, ni descarta Phaser o modifica las copias locales/Cloud. Confirmar el objetivo de integración ejecutable antes de migrar.

## Fuentes y precedencia

Este documento es una síntesis de dirección de trabajo, no reemplaza especificaciones detalladas. Consultar [índice](INDICE.md). Si una instrucción histórica contradice una corrección explícita posterior, prevalece esta última. Las propuestas técnicas no son implementaciones. Validar cada modificación en los motores afectados.


## Corrección del autor — caverna sin llaves, 6-dic-2026

**Decisión de diseño para la siguiente revisión del guion:** simplificar la aventura y recuperar el ascenso pedagógico de tres pisos. Esta sección prevalece sobre referencias anteriores a llave, rescate condicionado por combate, piedras y mecanismos. No implica cambios ya realizados en el ejecutable.

- La linterna es el único objeto utilitario obligatorio: caer, explorar a oscuras, encontrarla, encenderla y continuar. No buscar una piedra ni programar un acertijo físico. Mantener las monedas normales y las seis letras PLATÓN como colección opcional.
- B: examinar las afirmaciones de los prisioneros sin adelantar la causa de las sombras. C: observar el fuego y las figuras existentes, relacionar sombras y objetos, registrar evidencias. Volver a B, dialogar, presentar una evidencia pertinente y obtener el consentimiento del compañero. Liberación mediante la interacción/animación existente o transición visual sencilla, sin llave, combate ni otro objeto de inventario.
- Reusar enemigos y obstáculos del bestiario (sombras, criaturas originales, patrullas y otros comportamientos sencillos) para entretenimiento, no como condición pedagógica obligatoria. No construir nuevos jefes o sistemas físicos para terminar esta aventura.
- D: tres pisos y tres puertas educativas, con iluminación creciente, plataformas, monedas y puntos seguros de conversación. Puerta 1: reconocer que el deslumbramiento no demuestra falsedad (diálogo y pregunta); puerta 2: distinguir opinión no examinada de investigación razonada, camino hacia la episteme (clasificación); puerta 3: comprender la educación como transformación de la manera de conocer (diálogo y pregunta de aplicación). Feedback explicativo y reintento local; puerta abre únicamente tras acreditar comprensión. Reusar condiciones/acciones de misiones; no implementar tres mecanismos distintos. Guardar apertura; regreso y segundo ascenso sin repetir pruebas superadas. El portal final sigue condicionado al regreso y cierre pedagógico.
- Mantener los cinco mapas y ocho momentos de conversación, los tres encuentros socráticos, el regreso físico obligatorio y las dos decisiones legítimas del compañero. Las actividades y los diálogos enseñan antes de evaluar; no se requieren monedas, derrotar enemigos ni memorizar respuestas para aprobar. Distinguir la ficción de la alegoría original.
- Los JSON de guion revisados deben conservar schemaVersion 2 y las otras colecciones del autor. Los metadatos de puertas y modalidad socrática requieren integración; no confundir el simulador con el juego. No eliminar sistemas o recursos existentes ni alterar guardados sin plan de migración y pruebas.


## Planetas con experiencias de formato mixto — acuerdo del autor, 6-dic-2026

**Dirección aprobada:** conservar la superficie radial explorable de cada planeta, la nave, los accesos temáticos y la identidad visual. Una puerta representa un itinerario de aprendizaje, no necesariamente un nivel de plataformas. El formato se elige por los objetivos filosóficos, la atención del estudiante y el coste de producción, sin obligar a todos los filósofos ni a todas sus puertas a tener la misma extensión.

| Formato | Descripción | Recursos comunes |
|---|---|---|
| A — Aventura extensa | Varias habitaciones, exploración, plataformas, encuentros y actividades. Ejemplo: caverna. | Mapas, movimiento, NPC, diálogos, preguntas, progreso. |
| B — Aventura narrativa breve | Una o dos salas, recorrido sencillo, NPC, decisiones y actividades. | Escenarios existentes y los mismos frameworks. |
| C — Novela visual / debate | Escena ilustrada, interlocutores, diálogos socráticos, decisiones swipe, presentación de evidencias y actividades. | Dialogue Studio y QuestionFramework; no requiere física específica. |
| D — Simulación / dilemas | Situaciones y consecuencias configuradas por datos, clasificación, deliberación y decisiones justificadas. | Los mismos diálogos y actividades; no crear un simulador complejo para cada doctrina. |

Los formatos pueden combinarse dentro de una aventura. No construir cuatro motores: compartir el estado de misión, navegación de entrada y retorno a superficie, evidencias, pergaminos, recompensas, diálogos y actividades. El tipo de presentación y la cantidad de habitaciones son decisiones de autoría; el aprendizaje no depende de superar obstáculos físicos. Mantener controles y recursos existentes. Priorizar cerrar dos experiencias contrastantes, probarlas con estudiantes y medir comprensión, interés y horas reales de autoría antes de escalar el catálogo.

### Aprendizaje progresivo y coherencia narrativa — corrección ratificada

Introducir vocabulario y conceptos durante la aventura mediante familiarización opcional (p. ej., sopa de letras sin exigir comprensión previa), experiencia, reflexión, explicación breve y aplicación; recuperar los términos varias veces. No aplazar toda conceptualización al cierre. La única revelación reservada al final de la caverna es que Sofía ha vivido una adaptación de la alegoría; los personajes no saben que están representando una obra. Platón integra y profundiza al cierre. Mantener rigor: investigar objetos sensibles no equivale a alcanzar plenamente la episteme platónica; el Bien no se reduce a portarse bien. Sofía es aprendiz, no narradora omnisciente.

### Marco narrativo y compañero — propuesta del autor para validar

Tierra del año 3000 como hogar futurista de Sofía, exploradora que viaja en su nave por mundos inspirados en el pensamiento filosófico, no reconstrucciones históricas literales. Compañero robot asistente de IA ficticio, nombre/arte por decidir (NOUS es sugerencia, no nombre aprobado). Los filósofos pueden transferir un disco/archivo de su pensamiento al robot al llegar; es recurso narrativo de autoría, no objeto de búsqueda obligatorio. El robot ayuda a preguntar, ofrece pistas, explica términos con brevedad y registra ideas; no sustituye el razonamiento de Sofía ni revela anticipadamente el sentido de la aventura. Preferir diálogo determinista, retrato y panel del cuaderno existentes: no exigir IA generativa, API, nueva física de acompañante, inventario complejo ni seguimiento en tiempo real. Si se representa en pantalla, inicialmente aparición contextual o retrato. Platón y los otros filósofos conservan su autoridad narrativa y el cierre de sus enseñanzas. Pendiente ratificar año, nombre, origen y presentación del robot antes de escribirlo como canon.

### Primer contraste de producción — propuesta

Terminar la caverna como aventura extensa; después producir una experiencia de novela visual o narrativa breve con los frameworks existentes. La Ciudad Ideal de Platón permite probar el formato sin crear otro planeta completo; el caso Sartre ya configurado (Café de las Máscaras / Sala de los Dos Caminos) permite una segunda prueba en otro filósofo. Ver [Platón](mundos/PLATON.md) y [Sartre](SARTRE-DISENO.md). No exigir una aventura extensa por filósofo. Mantener cinco capítulos de Platón según diseño rector, sin dar por construidos sus accesos.


## Mecánica del empirismo: el mundo adquiere color con la experiencia — 7-dic-2026

El autor ha probado en otra implementación de Sofía una mecánica que le gusta: en el mundo de Hume, el terreno jugable empieza sin color y se colorea conforme Sofía pasa por él. Registrar como dirección de diseño para nuestros mundos empiristas, no como implementación ya realizada.

- Mantener suelo y plataformas inicialmente blancos/grises, con contornos y peligros legibles. Revelar sus colores originales progresivamente al recorrerlos o interactuar con ellos; no pintar solo con un filtro global ni revelar todo al entrar.
- El color descubierto representa la huella de la experiencia en la mente, no la creación literal de la realidad exterior. Propuesta técnica: máscara de revelado o estado por tile/zona, persistente por escena y partida; reutilizar los mapas y colisiones, sin necesidad de añadir física nueva. Conservar lo descubierto al regresar. Probar saltos, rendimiento móvil y guardado.
- Locke: tabula rasa como metáfora de la adquisición de ideas a partir de sensación y reflexión. Hume: distinguir impresiones vivas de ideas menos vivas que reproducen las impresiones simples; asociar experiencias en la imaginación. La causalidad y la inducción pueden trabajarse aparte mediante acontecimientos repetidos y expectativas que no constituyen certeza lógica.
- Posible eje epistemológico de cinco escenas para Hume (propuesta): llegada sin color; valle de las impresiones; galería de recuerdos e ideas; taller de asociación; laboratorio de hábito y causalidad. Nous interviene mediante diálogos y no requiere seguimiento físico permanente. Introducir los conceptos a partir de lo experimentado y usar actividades existentes; el porcentaje de terreno coloreado no acredita por sí solo comprensión.
- No reconstruir mundos o sistemas ya funcionales; este efecto debe ser un componente configurable y reutilizable, con variantes por filósofo. No confundir una metáfora jugable con una tesis filosófica literal.



### Corrección del autor — Locke, no Hume (7-dic-2026)

La mecánica observada en la otra implementación pertenece al planeta de John Locke. Son específicamente los sprites/tiles del terreno jugable por los que camina Sofía los que adquieren color al contacto, no una franja de todo el escenario ni necesariamente sus fondos. Adoptar como identidad principal del mundo de Locke (tabula rasa, sensación y reflexión). Propuesta: cada tile transitable empieza desaturado y recupera su textura original cuando Sofía lo pisa; conservar el color al revisitarlo y mantener colisiones intactas. No exigir colorear todos los tiles para aprobar. El efecto representa la adquisición de ideas por experiencia, no la creación del mundo externo. Mantener para Hume una identidad diferenciada basada en impresiones, ideas, asociación, hábito y causalidad. Las variantes anteriores son propuestas, no funcionalidades implementadas.



### Precisión visual del autor — Locke: activación cromática tipo piano

La referencia observada no consiste en desaturar texturas ni recuperar sus colores originales. Cada bloque del terreno jugable cambia a un color nuevo al pisarlo Sofía, como las teclas o notas iluminadas de un videojuego musical. Esta precisión sustituye las propuestas previas de desaturación/revelado. Propuesta de implementación: paleta multicolor configurable por tile, transición luminosa al contacto, estado de activación independiente de la textura y de la colisión. Conservar las texturas y fondos existentes; no aplicar filtro global. La persistencia al volver es una propuesta de diseño, no una característica comprobada de la app de referencia. Metáfora de la experiencia en Locke; no se requiere introducir música, ritmo obligatorio ni un motor adicional. Pendiente implementar y probar.
