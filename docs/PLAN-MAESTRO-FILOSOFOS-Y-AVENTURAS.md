# Sofía y los mundos de las ideas — Plan maestro filosófico, pedagógico y jugable

**Fecha:** 30 de noviembre de 2026. **Alcance:** documento maestro único para todos los pensadores del proyecto, solicitado por el autor. No modifica código, mapas, diálogos publicados ni partidas. Reorganiza las fuentes existentes y añade propuestas de autoría claramente identificadas.

## 0. Cómo utilizar este documento

Este archivo será el índice central de planificación de contenidos. Los documentos históricos y los JSON ejecutables se conservan como evidencia y fuente de detalle; no hace falta crear un nuevo MD por pensador para continuar el diseño. Las nuevas decisiones de contenido, dimensiones, guion y actividades se incorporarán aquí bajo el pensador correspondiente. Las contradicciones se resolverán mediante decisión explícita del autor, no mediante sustitución silenciosa de lo aprobado.

Estados:
- **[Aprobado]**: decisión documentada del autor; no implica implementación.
- **[Prototipo]**: existe en datos/código publicados, con el alcance documentado; no implica arte final ni validación de GDevelop.
- **[Planificado]**: aparece en documentos previos como futuro contenido.
- **[Propuesta]**: nueva organización académica, tamaño, guion o actividad para revisar con el autor.
- **[Pendiente]**: aún no definido o no implementado. No usar esta marca como prueba de ausencia absoluta de borradores locales.

Jerarquía común: pensador → ejes temáticos → temas y objetivos → aventuras/entradas → zonas narrativas → guion, actividades, evidencia y recompensa. Un eje puede tener varias aventuras y una aventura puede ser transversal. Un sector geográfico no constituye por sí mismo un eje. Una zona narrativa no equivale a una escena técnica: la decisión reciente del autor es **una escena GDevelop por misión con múltiples zonas internas**; la migración de los prototipos antiguos aún no está realizada.

### 0.1. Ficha de autoría obligatoria

Por pensador:
1. Identidad, corriente, problema central, obras de referencia y cobertura curricular.
2. Ejes temáticos con contenidos concretos, objetivos observables y vínculos entre ejes. La clasificación es pedagógica, no una atribución de títulos al filósofo.
3. Entradas del planeta: nombre de aventura, acceso visible, eje, requisitos, estado y recompensa.
4. Para cada zona: ID narrativo estable, tema(s), objetivo de aprendizaje, tipo/tamaño de mapa, apariencia de entrada y salida, capas, terreno y obstáculos; NPC y objetos; guion por momentos; diálogo (referencia o borrador), acción jugable, actividad pedagógica, respuesta/criterio y feedback; estado y dependencias.
5. Cierre ERCA, capítulo del pergamino, evidencias y aplicación a una situación nueva.

No dibujar un mapa grande simplemente porque hay una plantilla disponible. El contenido y la acción determinan el espacio. Cada zona debe tener una finalidad pedagógica explícita; **no es obligatorio abrir un cuestionario o minijuego en todas las zonas**: observar, experimentar, dialogar, argumentar o reconstruir son actividades válidas. Un salto, una moneda o vencer a un enemigo, por sí solos, no demuestran comprensión filosófica. Los tramos de desplazamiento conectan las experiencias y pueden ser breves. En zonas repetidas, cambiar el acontecimiento/diálogo según el progreso sin duplicar el escenario.

### 0.2. ERCA y criterios de aprendizaje [Aprobado]

Experiencia: vivir una situación, explorar, manipular, observar o dialogar. Reflexión: interrogar lo observado, comparar, revisar una creencia. Conceptualización: poner nombre y relacionar conceptos, con explicación breve del mentor. Aplicación: transferir a casos nuevos, justificar o resolver un problema. El ciclo puede abarcar varias zonas, no exige las cuatro fases en cada pantalla. Metacognición: reconocer qué y cómo se aprendió. Bloom depende de la consigna cognitiva (no del formato del minijuego). Distinguir reconstruir/ordenar una secuencia de clasificar conceptos en categorías. Aceptar elecciones filosóficas abiertas si se justifican con el criterio definido; no imponer una respuesta moral arbitraria.

Diálogos de ficción didáctica: breves, ramificados cuando convenga, con acción y respuesta; no escribir citas literales no verificadas. Primero conservar IDs y textos publicados, luego aprobar nuevos nodos. El pergamino es un compendio de aprendizajes, distinto de la llave, herramienta o moneda. Un capítulo por aventura completada, otorgado una sola vez; el portal definitivo se habilita tras la evidencia requerida, con reintentos y pistas. No bloquear el progreso por una opinión legítima.

### 0.3. Catálogo espacial [estándar previo]

Tile: 64 × 64 px; cámara lógica horizontal móvil/PC: 1280 × 720 px; módulo de piso: 16 tiles = 1024 px; suelo habitual: 3 tiles = 192 px; plataforma: 1 tile. Altura libre habitual sin techo: 13 tiles. Ver [estándar completo](ESTANDAR-DIMENSIONES-Y-TILEMAPS.md) para personajes, física, obstáculos, precipicios, grosor, márgenes y colisiones.

| Código | Tipo | Tiles | Píxeles | Parallax orientativo |
|---|---|---|---|---|
| A | Pequeña | 20 × 16 | 1280 × 1024 | Ninguno si cámara fija; fondo estático o decoración |
| B | Horizontal | 40 × 16 | 2560 × 1024 | Horizontal sencillo |
| C | Galería larga | 60 × 16 | 3840 × 1024 | Horizontal |
| D | Galería extensa | 100 × 16 | 6400 × 1024 | Horizontal |
| E | Dos pisos | 40 × 32 | 2560 × 2048 | Según movimiento X/Y |
| F | Tres pisos | 60 × 48 | 3840 × 3072 | Según movimiento X/Y |
| G | Cuatro pisos | 80 × 64 | 5120 × 4096 | Según movimiento X/Y |

Son módulos flexibles, no obligaciones. El autor informó haber creado las siete plantillas vacías; su contenido no se ha inspeccionado en esta revisión. Una zona puede ocupar una fracción de un módulo, compartirlo con otra o ampliarse. Si se exige caída libre de 3072 px y además suelo de 192 px, reservar al menos 51 tiles más márgenes pertinentes; no confundir altura total con caída libre. No insertar suelos que interrumpan el pozo. El mapa global de una misión se dimensiona por su geometría, no sumando mecánicamente los rectángulos de zonas.

Tiled para terrenos, pinceles y geometría; GDevelop para actores, cámaras, iluminación, parallax, eventos, misiones y prueba. La importación de capas/colisiones y la integración de zonas deben verificarse. Fondos de cueva, Grecia, naturaleza, cielo, ciudad europea e industria reutilizables; no crear cuatro imágenes nuevas por cada sala de diálogo. Preferir arte lateral 2D coherente con la dirección Kenney que está explorando el autor. Las antiguas ilustraciones se conservan. No asumir sincronización automática entre editores. Una habitación de tamaño A puede tener algo de recorrido vertical; cámara fija es un perfil, no una consecuencia inevitable del tamaño.

---

# 1. Platón

**ID:** plato. **Corriente:** filosofía clásica griega. **Problema central:** distinguir apariencia, realidad, conocimiento, formación del alma y justicia. **Cobertura curricular:** 07; vínculos 54, 55, 56 y 52 según contenido. **Obras de referencia para desarrollo:** República (especialmente IV, VI–VII), Fedro para el carro alado. La alegoría se sitúa en República VII, 514a–521b. Las escenas con Sofía, la linterna y el encapuchado son adaptaciones, no personajes del texto original.

Fuentes de proyecto: [diseño rector aprobado, 24-11](mundos/PLATON.md), [corrección de linterna](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/INTRODUCCION-PLATON-SOLICITUD.md), [llave y caída, 28-11](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/PLATON-LLAVE-Y-CAIDA.md), [decisiones](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/DECISIONES-DE-DISENO.md) y [descriptor](../public/worlds/plato.json). El plan de expansión del 23-11 con ocho capítulos era propuesta previa; no sustituye las cinco entradas aprobadas.

## 1.1. Ejes temáticos y entradas [Aprobado: temas y nombres]

| Bloque | Contenidos a abordar | Aventura | Entrada visual y dimensión predominante [Propuesta] |
|---|---|---|---|
| Introducción transversal (no eje autónomo) | Apariencia/realidad, ignorancia, educación, liberación, ascenso, Bien, regreso y resistencia | 1. La caverna | Boca de cueva existente; misión mixta |
| Ontología | Mundo sensible e inteligible; cambio/permanencia; Ideas, participación, Bien | 2. El templo de las Ideas | Templo griego; interior A y paisaje C |
| Epistemología | Doxa/episteme, sentidos/razón, imaginación, creencia, pensamiento discursivo, intelección | 3. El laberinto del conocimiento | Pórtico/laberinto; E |
| Antropología filosófica | Cuerpo/alma; partes racional, irascible, concupiscible; armonía y virtudes; carro alado | 4. Los secretos del alma | Santuario; B |
| Ética y filosofía política | Justicia individual/colectiva, productores, guardianes auxiliares, gobernantes, virtudes, filósofo gobernante | 5. La ciudad ideal | Puerta de polis; C, ampliable D |

Ética y política se distinguen como contenidos aunque compartan aventura por su conexión con justicia y virtud. Se puede ampliar más adelante, sin añadir puertas arbitrarias. La Academia/ágora existente puede reutilizarse como interior de consulta o inicio del templo; su función definitiva y la vinculación de entradas requieren aprobación. No crear un sexto capítulo independiente automáticamente.

## 1.2. Aventura 1: La caverna (introducción transversal)

[Aprobado] Cinco zonas A–E y retorno obligatorio tras el primer ascenso, segundo ascenso y cierre pedagógico. [Prototipo] Phaser conserva habitaciones independientes, flujo de llave/rescate y caída inicial de unos 400 px; el laboratorio GDevelop tiene otra geometría. [Propuesta] Rediseño continuo con cinco zonas en una escena y pozos de tres pisos. El dibujo reciente del autor no ha sido inspeccionado como mapa editable en esta revisión: conservar su geometría y ajustar estos tamaños de referencia a ella.

### Encuentro exterior (no cuenta como sexta zona)

Platón cerca de la entrada visible: conversación breve activa «Una luz en la oscuridad». La linterna se encuentra dentro de A, **no** en la superficie (corrección posterior explícita). La entrada inicial permite recogerla; un portal independiente permite volver a Platón sin subir por el pozo. Tras obtener permiso, encender la linterna habilita el paso a B. No confundir el regreso temprano con la salida definitiva tras el segundo ascenso. Actividad de experiencia: observar una limitación de los sentidos; predecir qué cambia con una fuente de luz. Guion textual publicado: arrival, linterna-busqueda, linterna-regreso, linterna-permiso. No reemplazar sin autorización.

### Zona A · Descenso y linterna (entrada)

- **Temas:** ignorancia, limitación de la percepción, inicio de la búsqueda; no anticipar la explicación de las Ideas ni el origen de las sombras.
- **Objetivo:** distinguir ver de comprender y reconocer la utilidad de investigar.
- **Espacio [Propuesta]:** F 60 × 48 tiles como envolvente orientativa; ampliar altura si la caída libre exige tres módulos completos más suelo. Pozo a la izquierda sin superficie visible ni plataformas de retorno; galería inferior hacia la derecha, precipicios alcanzables, antorchas, rocas, cristales. Aterrizaje seguro. Parallax vertical en pozo y horizontal abajo; peligros claramente diferenciados. Portal temprano independiente; salida a B condicionada.
- **Acción y acontecimientos [Aprobado/prototipo según fuente]:** caer, aterrizar, explorar, hallar y recoger linterna; volver por portal a Platón, obtener permiso, retornar, encenderla y seguir hacia voces. No asignar daño inevitable a la caída inicial.
- **Actividad pedagógica [Propuesta]:** contrastar un objeto visible con otro oculto sin luz; elegir qué se sabe por observación y qué sigue siendo una suposición. Feedback: la luz hace visibles cosas, pero no garantiza conocer su causa. Experiencia/reflexión; no exigir minijuego largo.
- **Diálogo:** conservar entrada-observacion y los nodos de linterna. Borrador temático nuevo: «¿Ahora que puedo verlo, sé ya qué es y por qué está aquí?» (revisar).
- **Evidencia y avance:** recogida/uso real de la herramienta y distinción en interacción breve. La evidencia filosófica propuesta no se declara implementada; los flags existentes controlan la ruta.

### Zona B · Prisioneros y sombras

- **Temas:** apariencia, creencia, ignorancia, costumbre, educación/liberación; más tarde resistencia y responsabilidad.
- **Objetivo:** reconocer una proyección aunque cambie de tamaño u orientación; distinguir reconocimiento visual de conocer la causa; comprender el rechazo a revisar creencias.
- **Espacio [Propuesta]:** 80 × 24 tiles del estándar anterior o C 60 × 16 si el mapa del autor resulta suficiente; no reducir el laberinto sin revisar su diseño. Corredores estrechos y cámaras amplias, pared de sombras, NPC encadenados de espaldas. No mostrar el fuego ni los objetos causantes en B. Parallax oscuro sencillo.
- **Primera visita:** conversar con prisionero, observar sombras, resolver reto de siluetas, desbloquear investigación en C.
- **Actividad [Aprobado para desarrollo]:** reconocer la misma silueta entre imágenes giradas y escaladas, una solución inequívoca, distractores cercanos y pistas; no Dobble. Pregunta de reflexión propuesta: «¿Reconocer la figura significa que sabes qué la produce?».
- **Regreso desde C [Prototipo Phaser]:** explicar el origen, obtener consentimiento, usar la llave ganada al encapuchado y abrir cadenas. No permitir liberación sin ambos requisitos. Compañero acompaña solo dentro de la aventura.
- **Regreso tras primera salida [Aprobado]:** otros prisioneros rechazan lo narrado; conversar privadamente con el compañero, que decide quedarse a ayudar o salir. Ambas alternativas válidas; evaluar razones, no elección.
- **Diálogo:** prisionero, pared-sombras, otros-prisioneros, regreso-conflicto, companero. Usar variantes por visita, no copiar tres mapas.
- **Evidencia:** silueta identificada y explicación de que la creencia puede ser incompleta; al volver, identificar una razón del rechazo. Reto visual aprobado pero pendiente de integración definitiva; el prototipo usa diálogo como avance en varios pasos.

### Zona C · Fuego y origen de las sombras

- **Temas:** causa de las apariencias, observación/investigación, manipulación de creencias, diferencia entre objeto físico y representación.
- **Objetivo:** explicar la relación luz → objeto → sombra; comprender que el objeto físico tampoco equivale a una Idea platónica.
- **Espacio [Propuesta]:** B 40 × 16 para cámara compacta o 60 × 24 si se conservan los corredores del diseño previo. Área segura para diálogo, espacio suficiente para combate común, foco cálido, figuras y sombras; parallax sencillo, luz dinámica.
- **Acción vigente [Prototipo]:** tocar al encapuchado, escuchar su explicación del fuego y las figuras y su intención de conservar poder; vencer en combate genérico y recibir llave; volver a B. No es un boss ni un personaje histórico de República. La actualización 28-11 retiró inspecciones obligatorias de caballo, vasija, figura y fuego; no reintroducirlas silenciosamente.
- **Actividad pedagógica [Propuesta compatible para revisar]:** tras el diálogo y antes o después de la victoria según ritmo, asociar siluetas con sus objetos y ordenar luz/objeto/proyección, como reto breve independiente de la pelea, retomando el emparejamiento aprobado del guion rector. No exigir recorrer de nuevo objetos retirados. Feedback explica por qué al tapar luz cambia la proyección. Confirmar si será obligatoria en C o integrada en E. El combate no cuenta como evidencia de saber.
- **Diálogo:** encapuchado-inicio, encapuchado-victoria. Los antiguos observar-fuego/caballo/vasija/figura son compatibilidad, no ruta vigente.
- **Evidencia y avance:** llave por victoria (mecánica) y relación causal comprendida (pedagogía). Con la llave y consentimiento se libera al prisionero en B; luego acceso al ascenso.

### Zona D · Camino del ascenso

- **Temas:** educación como proceso, dificultad de abandonar lo familiar, adaptación progresiva, tránsito del conocer.
- **Objetivo:** explicar por qué aprender implica esfuerzo y reajuste, sin equiparar destreza motriz con conocimiento.
- **Espacio [Propuesta]:** vertical de 24 × 48 tiles del estándar previo, ampliable a F 60 × 48 si la geometría del autor lo necesita. Tres pisos con plataformas, pendientes o escaleras solo si encajan, luz gradualmente mayor; checkpoints y saltos probados en móvil. Parallax vertical. No usar la entrada de A como retorno.
- **Acción [Aprobado]:** subir con el liberado; tras E volver físicamente por D a B, y subir de nuevo sola o acompañada. Mismo espacio, distintos estados. El control del prototipo anterior utiliza pendientes/escaleras; el rediseño con saltos es propuesta actual, no migración realizada.
- **Actividad [Propuesta]:** en un descanso seguro, comparar dos momentos del trayecto y elegir una explicación de por qué el prisionero tarda en aceptar lo nuevo. Tras regresar, revisar la primera respuesta si procede. No interrumpir cada salto.
- **Diálogo:** duda-ascenso y variantes del compañero; breve pregunta guiada pendiente de aprobación.
- **Evidencia:** explicar el ascenso como proceso de formación, no solo desplazamiento físico. Checkpoints conservan el avance correspondiente sin conceder conocimiento automáticamente.

### Zona E · Exterior iluminado (primer y segundo ascenso)

- **Temas:** realidad y conocimiento, luz como símbolo, Idea del Bien, educación, regreso y responsabilidad; límites de la alegoría.
- **Objetivo:** reconstruir la secuencia de la alegoría, interpretar sus símbolos y transferirla a una situación cotidiana.
- **Espacio [Propuesta]:** B 40 × 16 (o A 20 × 16 si solo se necesita encuentro final); exterior luminoso narrativo distinto de la superficie circular. Paisaje abierto, templo/mirador opcional, lugar de diálogo con Platón, portal definitivo bloqueado al primer ascenso. Parallax horizontal si se desplaza la cámara; de otro modo fondo estático.
- **Primera visita [Aprobado]:** observar luz y reacción del prisionero, comprender dificultad de adaptación; volver por D a B; no entregar capítulo.
- **Segunda visita [Aprobado]:** diálogo de síntesis con Platón y evaluación antes de portal. Borrador para revisar: Platón pregunta qué creyó el prisionero, qué descubrió y por qué volvió; invita a ordenar la historia. IDs primera-salida y cierre; preservar sus textos publicados hasta aprobar cambios.
- **Actividad 1 [Aprobado y reiterado por el autor 30-11]: Ordenar acontecimientos.** Tarjetas ilustradas desordenadas: prisioneros y sombras → descubrimiento de su origen → liberación → ascenso y adaptación a la luz → regreso y rechazo. Puede añadirse segundo ascenso de Sofía como tarjeta del videojuego, distinguiéndolo de la fuente original. Verificar relaciones temporales; error permite reintentar con pista; no llamar a esta actividad clasificación. Bloom: comprender/reconstruir secuencia (según consigna); ERCA reflexión.
- **Actividad 2 [Aprobado para desarrollo]: Relacionar símbolos y significados.** Cadenas/ignorancia, sombras/apariencias, liberación/educación, ascenso/proceso de conocimiento, sol/Idea del Bien, regreso/responsabilidad. Explicar que el exterior físico es una representación narrativa, no el mundo de las Ideas literalmente. ERCA conceptualización.
- **Actividad 3 [Aprobado para desarrollo; caso propuesto]:** una imagen o rumor aceptado por repetición; elegir qué evidencia investigar y justificar qué cambiaría la creencia. ERCA aplicación. No basta memorizar la secuencia.
- **Metacognición:** ¿qué creías al principio?, ¿qué te hizo cambiar?, ¿cómo puedes investigar una apariencia? Respuesta abierta o selección de razones con feedback, sin falsa única opinión correcta.
- **Cierre:** completar requisitos pedagógicos, desbloquear una vez capítulo 1 del pergamino y portal de salida. Los minijuegos de este cierre son diseño aprobado pendiente de integración definitiva; el JSON de Platón no tiene actividades publicadas. No declarar que ya funcionan por existir el diálogo de cierre.

## 1.3. Aventura 2: El templo de las Ideas — ontología

[Aprobado] contenidos y nombre; [Propuesta] desarrollo espacial y actividades. Entrada: templo griego existente, evaluar reutilización del ágora. Una misión con tres zonas, reutilizar el templo como retorno en lugar de duplicarlo.

| Zona | Contenido y experiencia | Actividad / evidencia | Espacio |
|---|---|---|---|
| T1. Templo/ágora | Platón invita a comparar objetos; mesa de papiros, ánforas u otros ejemplos | ¿Qué cambia y qué permanece al comparar ejemplares? Registrar hipótesis | A, fondo fijo |
| T2. Mundo sensible | Explorar variaciones de forma/tamaño, objetos imperfectos y cambiantes | Clasificar propiedades cambiantes y rasgos compartidos; elegir un contraejemplo | B, parallax simple |
| T3. Hiperuranio simbólico | Cielo, nubes e islas flotantes; contemplar formas como recurso visual | Asociar múltiples ejemplos con forma/concepto; explicar diferencia entre Idea y objeto; aplicar a caso nuevo | C, parallax horizontal de cielo/nubes; ampliable si se justifica |

Cierre en T1 o mirador de T3: Platón explica participación, permanencia y Bien en lenguaje breve; no afirmar que las Ideas están físicamente en las nubes ni que son simples imágenes mentales. El pergamino registra ontología y ejemplos. NPC, diálogo por turnos, cantidad de objetos, criterios concretos de participación y puzle de salida pendientes de aprobación. No confundir esta misión con la epistemología de la puerta 3.

## 1.4. Aventura 3: El laberinto del conocimiento — epistemología

[Aprobado] temas y nombre; [Propuesta] entrada de pórtico bifurcado; E 40 × 32 (dos pisos), cuatro zonas pequeñas conectadas con rutas claras. No usar una escalera para afirmar jerarquía literal de personas. Parallax de arquitectura moderado.

| Zona | Tema | Acción y actividad / evidencia |
|---|---|---|
| L1. Reflejos | Imaginación | Comparar reflejos y figuras, distinguir representación de aquello representado |
| L2. Objetos | Creencia | Examinar objetos, diferenciar opinión basada en percepción de una explicación fundada |
| L3. Razones | Pensamiento discursivo | Relacionar premisas/representaciones y conclusiones, elegir razones |
| L4. Principios | Intelección | Examinar supuestos, interpretar los grados de la línea y justificar clasificación de un caso nuevo |

Platón introduce doxa/episteme y guía la comparación al final; no reducir conocimiento a sentidos malos/razón buena. Actividad final: clasificar ejemplos de los cuatro grados con justificación y retroalimentación, distinguir opiniones de conocimiento. Capítulo 3. Guion exacto, entradas físicas y recursos pendientes.

## 1.5. Aventura 4: Los secretos del alma — antropología

[Aprobado] temas y nombre; [Propuesta] santuario con carro alado como motivo, B 40 × 16 con espacio A para encuentro y actividad. No necesita combate ni altura.

| Zona | Contenido | Acción y actividad / evidencia |
|---|---|---|
| S1. Santuario | Cuerpo y alma, partes | Escuchar a Platón y reconocer motivaciones en ejemplos |
| S2. Patio de decisiones | Razón, ánimo/valor, deseo | Elegir y explicar motivaciones en tres situaciones; clasificar conductas sin estereotipos |
| S3. Carro alado | Armonía y virtudes | Relacionar elementos de la alegoría del Fedro; interpretar tensiones y comparar con República IV, sin identificarlas mecánicamente |

Cierre: caso nuevo que exige ponderar deseos, valor y razón; justificar armonía. Capítulo 4. Parallax mínimo; carro, NPC y posibles interacciones específicas pendientes.

## 1.6. Aventura 5: La ciudad ideal — ética y política

[Aprobado] temas y nombre; [Propuesta] entrada de ciudad amurallada, C 60 × 16 ampliable a D 100 × 16 si las actividades lo requieren. Fondo urbano, arquitectura griega y caminos; no obligar tres pisos.

| Zona | Tema | Acción y actividad / evidencia |
|---|---|---|
| P1. Mercado/talleres | Productores y necesidades | Hablar con trabajadores y relacionar funciones |
| P2. Guardia | Guardianes auxiliares, valor | Examinar un conflicto y diferenciar función/problema ético |
| P3. Consejo | Gobernantes, filósofo gobernante, sabiduría | Deliberar y justificar decisiones de organización |
| P4. Plaza de cierre | Justicia individual/colectiva y virtudes | Relacionar funciones y virtudes; contrastar propuesta histórica con situación actual, argumentar |

Diálogo con Platón y actividad de organización de polis; no presentar la organización histórica como norma contemporánea obligatoria ni clasificar a estudiantes por clase. Capítulo 5. Recursos y guion pendientes.

---

# 2. Jean-Paul Sartre

**ID:** sartre. **Corrientes:** existencialismo y fenomenología. **Problema:** cómo existe una conciencia que no se reduce a una cosa, se proyecta en situaciones y responde ante otros. **Cobertura:** 31, 52; vínculos 30 y 57 según desarrollo. **Obras de referencia registradas:** El existencialismo es un humanismo, El ser y la nada, La trascendencia del ego, La imaginación/Lo imaginario, La náusea, A puerta cerrada, ¿Qué es la literatura?, Cuestiones de método, Crítica de la razón dialéctica, Situaciones. Fuente: [plano filosófico y geográfico](SARTRE-DISENO.md), [JSON](../public/worlds/sartre.json). El café y la sala de los dos caminos tienen actividades publicadas; los demás accesos son planificados. No atribuirle Sísifo, Caronte ni el dilema del tranvía.

## 2.1. Organización de ejes [Propuesta de clasificación de contenidos ya registrados]

| Eje | Temas | Acceso/experiencia vinculada |
|---|---|---|
| Introducción al humanismo existencialista y antropología | Existencia precede a esencia, proyecto, responsabilidad | Encuentro inicial y cortapapeles (superficie) |
| Ontología fenomenológica | Ser-en-sí, ser-para-sí, negación, conciencia e intencionalidad | Mirador; raíces (contingencia) |
| Fenomenología de la conciencia | Perspectiva, imaginación, relación con lo ausente | Montaña/mirador |
| Ética existencial y antropología | Libertad situada, facticidad, mala fe, angustia, elección, responsabilidad | Café, dos caminos, río/puente |
| Intersubjetividad | Mirada del Otro, objetivación, relaciones | Anfiteatro |
| Filosofía social y política | Historia, praxis, relaciones sociales y compromiso | Valle habitado |
| Literatura y experiencia de la contingencia | La náusea, materialidad, contingencia, literatura comprometida | Bosque/raíces; vínculo al valle |

Humanismo es un horizonte interpretativo y una introducción, no el único eje. La clasificación cruza contenidos sin duplicar necesariamente misiones. No fijar todavía número final de capítulos/puertas de Sartre: existen siete sectores geográficos, uno de ellos incluye café y anfiteatro.

## 2.2. Entradas, escenas y actividades

Las posiciones siguientes provienen del plano previo; son anclajes de diseño, no coordenadas de arte final. Los tamaños son nuevos [Propuesta]. Los dos interiores publicados miden 1600 px de ancho y suelo Y=470 en Phaser; no modificar automáticamente para convertirlos a la cuadrícula nueva.

### ST0 · Encuentro inicial (−40° a 25°)
[Prototipo] Conversación con Sartre cerca del aterrizaje; ejemplo del cortapapeles introducido verbalmente. IDs first-meeting, mentor-talk; flag intro-complete. Actividad: distinguir objeto fabricado según función/concepto previo y existencia humana que no se reduce a una esencia prefijada. [Propuesta] observar un cortapapeles independiente, comparar ejemplos; comprobar mediante pregunta y justificación. No atribuir la pipa provisional al cortapapeles. Superficie; A solo si se decide interior. Sin parallax adicional.

### ST1 · Montaña y mirador (25° a 60°)
[Planificado] ID sartre-mirador. Entrada: sendero hacia mirador; B 40 × 16 o E si hay puntos de observación a distintas alturas. Parallax de montañas. [Propuesta] zona de observación de objeto/paisaje, luego zona de imaginación; Sofía compara perspectivas y evoca algo ausente. Diálogo: ¿cómo se dirige la conciencia hacia algo? Actividad: distinguir percepción e imaginación, explicar intencionalidad; conceptos ontológicos se desarrollarán con rigor en revisión del guion. Evidencia: describir objeto desde una perspectiva y justificar la diferencia con imaginarlo. No premiar altura como verdad.

### ST2 · Café de las Máscaras (60° a 115°)
[Prototipo] Interior cafe, actividad roles-pairs y cafe-classification, diálogo cafe-talk, flag cafe-complete. Entrada: café francés integrado en colina; A 20 × 16 recomendado; sin parallax complejo. Guion: hablar con Sartre, investigar cuaderno, relacionar conceptos y clasificar cuatro evidencias en reducción rígida al papel, negación de la situación y reconocimiento de posibilidades situadas. El camarero no incurre en mala fe simplemente por trabajar. [Propuesta] incluir una situación nueva para justificar por qué una conducta expresa mala fe o no; feedback sobre facticidad y proyecto. Recompensa de prototipo: concepto de mala fe; capítulo del pergamino unificado pendiente.

### ST3 · Anfiteatro (mismo sector 60° a 115°)
[Planificado] ID sartre-amphitheater. Entrada visible teatro junto al café; A 20 × 16, fondo fijo, escenario y personajes independientes. [Propuesta] escena breve de interacción entre Sofía y personajes inspirada en el problema de la mirada; dos perspectivas de una situación, distinguir sentirse objetivado de afirmar que toda relación es idéntica. Actividad: interpretar una escena y justificar qué cambia al verse desde la mirada ajena. Referencia A puerta cerrada, sin convertirla en resumen de toda la filosofía. NPC y guion literal pendientes.

### ST4 · Sala de los Dos Caminos (115° a 175°)
[Prototipo] Interior choice-room; diálogo young-person-talk; actividad young-person-choice; flag choice-complete. Entrada pabellón y bifurcaciones. B 40 × 16 si ambos caminos se recorren; A si se mantiene decisión de diálogo. [Propuesta] materializar las dos rutas y consecuencias narrativas sin construir dos grandes mapas; parallax simple. Caso del joven de El existencialismo es un humanismo: quedarse o partir; justificar atendiendo a situación, conflicto y responsabilidad. Ambas elecciones válidas; no medir moral por ruta. Recompensa: conceptos libertad situada y responsabilidad según progresión; capítulo unificado pendiente.

### ST5 · Río y puente (175° a 225°)
[Planificado] ID sartre-river-bridge. Entrada puente; C 60 × 16, parallax horizontal, reutilizar biblioteca natural. [Propuesta] obstáculos dados, alternativas de acción y posible cooperación; no asignar un significado filosófico a cada salto. Tras cruzar, distinguir lo que no se eligió de cómo se actuó en la situación; actividad de clasificación de condicionamientos/posibilidades y justificación de proyecto. No es un minijuego de puente ya programado ni una alegoría de Caronte.

### ST6 · Valle habitado (225° a 280°)
[Planificado] ID sartre-valley. Entrada plaza/ciudad; C 60 × 16, parallax horizontal. [Propuesta] conversaciones con habitantes sobre un conflicto común, organizar una acción cooperativa y discutir sus límites. Actividad: comparar decisiones individuales y condiciones sociales; justificar un compromiso y reconocer consecuencias. Distinguir filosofía temprana y aproximación posterior a la praxis; fuentes/guion a contrastar antes de producir.

### ST7 · Bosque de las raíces (280° a 320°)
[Planificado] ID sartre-roots. Entrada entre raíces; B 40 × 16, parallax moderado o A para contemplación. [Propuesta] explorar una raíz y cuestionar su familiaridad; breve reflexión sobre contingencia y materialidad, no reducir la ontología a un símbolo. Actividad: diferenciar existencia contingente de una explicación necesaria en un caso; interpretar pasaje adaptado o escena de La náusea (texto exacto pendiente). El bosque cierra el sendero al aterrizaje sin teletransporte de superficie.

---

# 3. Immanuel Kant

**ID:** kant. **Corriente:** criticismo. **Cobertura:** 18, 51; vínculos 54–57 según actividades. **Problema:** condiciones y límites del conocer, examen de máximas y autonomía moral. **Obras de referencia para ampliación [Propuesta]:** Crítica de la razón pura, Fundamentación de la metafísica de las costumbres, Crítica de la razón práctica. [Datos](../public/worlds/kant.json), [prototipos](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/MUNDOS-GENERICOS.md), [blueprints](../public/worlds/blueprints.json).

| Eje [clasificación propuesta] | Contenidos registrados / ampliación | Entrada y tamaño propuestos |
|---|---|---|
| Epistemología y crítica | Experiencia, sensibilidad, entendimiento, condiciones del conocer; límites y juicios en currículo | Estudio, A |
| Ética | Máxima, deber, autonomía, universalización, personas como fines | Sala de las máximas, A |

[Prototipo] una entrada exterior al estudio con Elena, cuaderno y piedra; puerta interior a Sala de las máximas con Kant. No se inventa segunda puerta exterior existente. Ambos interiores publicados son de 1280 px de ancho; misión/actividades formales vacías, hay diálogos y flags.

- K1 Estudio: observar piedra, revisar cuaderno, conversar con Elena (knowledge). [Propuesta] relacionar impresiones, formas/reglas de organización y reconocimiento de objeto; caso nuevo; feedback: conocer no es copia pasiva ni invención arbitraria. A, fondo fijo.
- K2 Máximas: diálogo morality, promesa falsa en préstamo. [Propuesta] identificar máxima, intentar universalizarla, explicar por qué socava la promesa y reconocer persona como fin. A, fondo fijo. No premiar solo beneficios.
- Cierre propuesto: dos evidencias separadas; decidir si son capítulos/puertas independientes o zonas de una misión, conservando prototipo. No hay pergamino nuevo implementado.

# 4. Georg Wilhelm Friedrich Hegel

**ID:** hegel. **Corriente:** idealismo alemán. **Cobertura:** 19. **Problema:** desarrollo de formas de vida y pensamiento, tensiones internas y mediaciones. **Obras de referencia [Propuesta]:** Fenomenología del espíritu, Ciencia de la lógica, Principios de la filosofía del derecho. [Datos](../public/worlds/hegel.json), [blueprints](../public/worlds/blueprints.json).

| Eje [Propuesta] | Temas | Acceso |
|---|---|---|
| Ontología/metafísica y lógica | Devenir, contradicción, Absoluto, superación/conservación (currículo); no receta tesis–antítesis–síntesis | Sala de la transformación |
| Filosofía social e histórica | Libertad concreta, instituciones y conflicto social; mediaciones | Mismo espacio, encuentros diferenciados |

[Prototipo] una sala de transformación de dos niveles conectados por escalera, Marco y Ana, diálogos conflict/development, flags hegel-conflict/hegel-development; 1280 px de ancho. [Propuesta] E 40 × 32 si se necesita recorrido vertical; B si los niveles son solo simbólicos; parallax simple. H1: escuchar a Marco sobre comunidad que proclama libertad pero excluye; identificar tensión interna. H2: subir, conversar con Ana y examinar qué se conserva y modifica al transformar instituciones. Actividad propuesta: ordenar relaciones (pretensión, regla, contradicción, revisión), argumentar solución sin fórmula automática ni equiparar ascenso a progreso inevitable. Cierre: explicar mediación en caso nuevo. Capítulos, diálogos adicionales y arte definitivo pendientes.

# 5. Martin Heidegger

**ID:** heidegger. **Corriente en catálogo:** fenomenología. **Cobertura:** vínculos 30 y 31 con matices. **Problema:** pregunta por el ser a partir de la existencia situada. **Obra de referencia [Propuesta]:** Ser y tiempo. [Datos](../public/worlds/heidegger.json), [blueprints](../public/worlds/blueprints.json).

| Eje [Propuesta] | Contenidos registrados | Entrada |
|---|---|---|
| Ontología fundamental / analítica existencial | Ser-en-el-mundo, cuidado, ocupación y posibilidades | Sendero/cabaña |
| Temporalidad | Situación previa, pasado/presente/posibilidades; unidad del cuidado | Habitación del tiempo |

[Prototipo] sendero con Clara y cabaña; puerta a habitación del tiempo con Clara; diálogos everyday, temporality; flags heidegger-care/heidegger-time. [Propuesta] H1 B 40 × 16, recorrido cotidiano, herramientas y tareas; actividad asociar objeto con contexto de uso, distinguir mundo significativo de colección de cosas. H2 A 20 × 16, conversación y proyecto; relacionar pasado, presente y posibilidades en una situación, sin reducir temporalidad a reloj/cronología. Parallax horizontal sencillo solo en sendero. Cierre: explicar cuidado en caso nuevo; no trasladar sin más libertad de Sartre. Actividades, capítulos y diseño final pendientes.

# 6. Albert Camus

**ID:** camus. **Corriente en catálogo:** absurdo; tratar su relación con existencialismo sin equipararlo automáticamente a Sartre. **Cobertura:** vínculo 31. **Problema:** confrontación entre búsqueda humana de sentido y silencio del mundo. **Obra de referencia registrada:** El mito de Sísifo. [Datos](../public/worlds/camus.json), [blueprints](../public/worlds/blueprints.json).

| Eje [Propuesta] | Temas registrados | Entrada |
|---|---|---|
| Condición humana / absurdo | Búsqueda de claridad, ausencia de garantía definitiva, repetición | Montaña de Sísifo |
| Ética de la existencia | Lucidez, rebelión, continuar sin negar el absurdo | Misma montaña, reflexión final |

[Prototipo] montaña con roca y Sísifo, diálogo arrival/sisyphus-talk y flag sisyphus-reflected; no minijuego de empujar roca publicado. [Propuesta] B 40 × 16 o E 40 × 32 si se prueba una breve subida; parallax de montañas. Z1: observar esfuerzo repetido, dialogar; Z2: experimentar repetición corta opcional, comparar respuestas ante ella. Actividad: distinguir lucidez de esperar una recompensa garantizada, justificar cómo continuar; caso nuevo sin transformar absurdo en nihilismo simple. No forzar repetición interminable. Capítulo, guion ampliado y posible mecánica de roca pendientes.

---

# 7. Pensadores futuros: primeras fichas curriculares (sin planeta publicado)

Los siguientes ejemplos provienen del currículo maestro y de las conversaciones de diseño. No se han publicado como mundos en el catálogo inspeccionado. Ejes y dimensiones son propuestas, no doctrinas completas ni nuevas decisiones aprobadas.

| Pensador | Ejes y temas iniciales | Entrada / acción / actividad propuesta | Tamaño orientativo |
|---|---|---|---|
| Heráclito | Ontología: cambio, identidad, logos | Río; observarlo en dos momentos, contrastar cambio del agua y continuidad del cauce; argumentar por qué cambio no equivale a caos | C 60 × 16 |
| Karl Marx | Antropología y trabajo: alienación; filosofía social/política y crítica de economía política: producción, propiedad, relaciones de clase, ideología | Ciudad industrial/fábrica de zapatos, planta de trabajo y sector de propietarios; seguir un producto, identificar quién trabaja/posee/decide, analizar condiciones y argumentar una alternativa | F 60 × 48, solo si tres niveles aportan; E o C también posibles |
| Friedrich Nietzsche | Crítica de valores/ética, cultura y existencia: crisis de fundamentos, genealogía de valores, autosuperación, eterno retorno | Sendero o plaza de decisiones, contrastar valores y razones; no representar supremacía biológica ni boss | B o C, entrada definitiva pendiente |

Marx: la fábrica de tres pisos es una idea del autor para explorar, no un guion aprobado. No reducir su teoría a una jerarquía literal de pisos ni a una cuenta de monedas; el análisis de las relaciones sociales es la actividad central. En Heráclito, el laboratorio de río GDevelop no es un planeta/aventura filosófica completa.

## 7.1. Inventario de autores nombrados en el currículo para futuras fichas

Se deja aquí la cola de planificación de los demás pensadores nombrados en el [currículo maestro](CURRICULO-MAESTRO-FILOSOFIA-INEVAL-2026.md), agrupados por el contenido en que aparecen, no como clasificación exclusiva ni orden de desbloqueo. Aún no se asignan entradas, dimensiones o guiones sin diseñar su actividad pedagógica. Cada autor que se incorpore tendrá su propia sección en este mismo archivo. Distinguir autores que aparecen como referencias transversales de mundos realmente aprobados.

| IDs curriculares | Pensadores pendientes mencionados | Eje de trabajo inicial del material |
|---|---|---|
| 02 | Tales, Anaximandro, Anaxímenes | Principios de la naturaleza |
| 03, 47 | Parménides, Zenón (de Elea), tradición pitagórica | Ser/cambio, paradojas |
| 04 | Empédocles, Anaxágoras, Demócrito | Modelos de la naturaleza |
| 05 | Protágoras, Gorgias | Persuasión, razones, posiciones |
| 06 | Sócrates | Método, definiciones, ética |
| 08, 37, 44–45, 52, 54, 56 | Aristóteles | Lógica, metafísica, causalidad, ética y política |
| 09, 55 | Epicuro, Zenón de Citio, Pirrón | Deseos, juicio, duda |
| 10 | Séneca, Epicteto, Marco Aurelio, Cicerón | Decisiones, control propio, deber público |
| 11 | Plotino | Uno, Intelecto y Alma |
| 12 | Agustín de Hipona | Memoria, tiempo, mal, fe/razón |
| 13 | Tomás de Aquino, Anselmo, Abelardo, Ockham | Escolástica, argumentos, universales |
| 14 | Pico, Erasmo, Montaigne, Maquiavelo | Humanismo y pensamiento renacentista |
| 15, 55–56 | Descartes, Spinoza, Leibniz | Duda, razón y deducción |
| 16, 51, 54, 56–57 | Locke, Berkeley, Hume | Experiencia, impresiones, conocimiento |
| 17 | Rousseau, Voltaire, Montesquieu, Diderot | Derechos, tolerancia, poder, educación |
| 20 | Schopenhauer, Kierkegaard | Deseo, representación, angustia |
| 21 | Feuerbach, Büchner | Explicaciones materiales y proyecciones |
| 22 | Comte | Observación y explicaciones positivas |
| 23 | Bentham, John Stuart Mill | Consecuencias y criterios utilitaristas |
| 24, 28 | Bergson, Ortega y Gasset | Vida, duración, circunstancia |
| 25 | Engels | Materialismo y relaciones sociales |
| 26 | Perry, Moore, Russell | Sujeto, objeto, independencia de lo real |
| 27 | Carnap, Schlick, Neurath | Enunciados y contrastación |
| 29 | Peirce, William James, Dewey | Hipótesis, creencias y consecuencias |
| 30, 57 | Husserl, Merleau-Ponty | Vivencia, perspectiva, fenomenología |
| 31 | Simone de Beauvoir | Existencia y libertad situada (ampliación pendiente) |
| 32 | Adorno, Horkheimer, Marcuse, Habermas | Cultura, dominación, deliberación |
| 33 | Foucault, Lyotard, Derrida, Deleuze | Narrativas, instituciones, poder |
| 34 | Saussure, Lévi-Strauss, Barthes | Signos, sistemas y relaciones |
| 35 | Roig, Kusch, Zea, Salazar Bondy, Dussel, Mariátegui, Freire | Pensamiento latinoamericano, emancipación |
| 36 | Martí, Rodó (también Mariátegui) | Ensayo latinoamericano, argumentación situada |
| 53 | Scheler | Teorías de los valores |

Los grupos no obligan a crear planetas colectivos; cada filósofo tiene identidad propia. No inventar fichas para los «otros» innominados del material. Averroes, mencionado en la planificación histórica del autor fuera de las filas de ese currículo, queda como posible ampliación medieval por confirmar; no afirmar que tiene planeta publicado. Lógica, ética y epistemología transversales conservan sus IDs 37–57 y pueden enlazar varios mundos; no crear un planeta abstracto «Lógica». Tierra es centro de navegación de Sofía, no filósofo. La cobertura curricular de 57 ítems es una referencia de planificación, no certificación de una convocatoria INEVAL vigente ni prueba de que los 57 estén enseñados ya.

## 8. Producción por orden de trabajo

1. Cerrar guion, actividades y mapa ya dibujado de la caverna. Revisar el reto C y el cierre E, y comprobar que el segundo ascenso es obligatorio. Conservar permisos y llave.
2. Antes de generar imágenes de cada puerta nueva, aprobar su ficha temática, objetivo y evidencia, luego elegir plantilla Tiled y capas. Una sala de conversación no necesita tres pisos ni parallax complejo.
3. Reutilizar minijuegos configurables del [framework de preguntas](https://github.com/luchitoflores/framework-preguntas) cuando haya adaptador probado: ordenar, asociar, clasificar, decisiones, etc. No confundir el catálogo documentado con mecánicas ya integradas.
4. Profundizar Platón y Sartre con las nuevas fichas; ampliar los otros cuatro prototipos desde sus diálogos existentes sin inventar que tienen misiones finalizadas. Añadir futuros autores aquí.
5. Pruebas: recorrido real, teclado/táctil, actividad correcta e incorrecta, feedback, guardado, retorno y capítulo único; validar geometría y no duplicar programación.

## 9. Fuentes internas y límites

- [Catálogo publicado de planetas](../public/worlds/index.json): seis pensadores prototipo y Tierra.
- [Currículo de 57 contenidos](CURRICULO-MAESTRO-FILOSOFIA-INEVAL-2026.md).
- [Platón aprobado](mundos/PLATON.md), [actualización de llave](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/PLATON-LLAVE-Y-CAIDA.md), [decisiones](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/DECISIONES-DE-DISENO.md).
- [Sartre](SARTRE-DISENO.md), [mundos genéricos](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/MUNDOS-GENERICOS.md), [blueprints](../public/worlds/blueprints.json).
- [Dimensiones y tilemaps](ESTANDAR-DIMENSIONES-Y-TILEMAPS.md).
- [Framework de preguntas](https://github.com/luchitoflores/framework-preguntas).

Este documento sintetiza fuentes del repositorio, no constituye una investigación académica exhaustiva nueva. Los nuevos ejes, actividades, dimensiones y borradores deberán contrastarse y aprobarse con el autor; las obras indicadas como referencia de ampliación no equivalen a pasajes ya estudiados. Se preservan todos los archivos originales como historial y detalle técnico. No se ha modificado ni ejecutado el juego.
