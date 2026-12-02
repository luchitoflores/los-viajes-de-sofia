# Aventura de pruebas: el mito de la caverna con Kenney

## Abrir y jugar

Abrir `public/lab/gdevelop/kenney-5-niveles.json` en GDevelop. El archivo conserva su nombre para mantener los enlaces: contiene nueve pruebas visuales más las cinco habitaciones de esta aventura. Seleccionar la carpeta **Aventura completa - Mito de la caverna**, abrir **Platon_Kenney_A_Entrada** y pulsar Vista previa. Desde el bosque del laboratorio, el enlace **Aventura de Platón** abre la entrada.

Movimiento: A/D o flechas, controles táctiles y toque en el terreno. Tocar un personaje hace que Sofía se acerque y converse; Enter estando cerca también conversa. Enter o toque en el panel avanza una sola página. No hay botones auxiliares de Continuar. Las decisiones se eligen tocando una opción, con 1/2 o con Tab y Enter. F o el botón Disparar lanzan pulsos de luz, también como práctica fuera del duelo. Flecha arriba o Espacio saltan; flecha abajo o S agachan a Sofía para esquivar. Los prisioneros no reciben daño. Las pendientes se recorren caminando, sin saltos obligatorios.

## Recorrido completo

| Sala | Experiencia y requisito |
| --- | --- |
| A · Entrada | Sofía cae por un pozo y busca una linterna física. Tocar la linterna abre una reflexión breve; terminarla incorpora la herramienta y activa el foco. Sin ella no se cruza a B. |
| B · Prisioneros | Los prisioneros miran las sombras de espaldas, encadenados. Hablar permite conocer su certeza inicial. El prisionero principal permanece encadenado hasta obtener la llave y aceptar su liberación. |
| C · Sombras | El custodio explica el fuego y las figuras proyectadas. Tras conversar comienza un duelo sencillo de luz y sombra, con vida visible, impactos y reintento seguro. Al vencer se recibe la llave. Se regresa a B; observar cada figura no es una lista de tareas obligatoria. |
| B · Liberación | Conversación con la llave disponible. La decisión Abrir las cadenas cambia al mismo personaje a su estado libre. Comienza a acompañar a Sofía. La alternativa Todavía no conserva el estado encadenado y permite volver a hablar. |
| D · Ascenso | Pendiente física continua de ocho tramos y meseta superior. El compañero utiliza el comportamiento nativo de plataformas y camina detrás de Sofía. |
| E · Primera salida | Diálogo manual con Platón sobre la adaptación a la luz. No entrega todavía el pergamino: hay que volver por D y C hasta B. |
| B · Regreso | El compañero cuenta el rechazo de los demás. Puede quedarse para ayudar o volver a salir con Sofía. Ninguna opción se puntúa como incorrecta. Si se queda, permanece en B y deja de acompañar. |
| E · Segundo ascenso | Tras la decisión, se vuelve a E y se conversa con Platón. El cierre entrega un pergamino consultable sobre apariencia, educación, Idea del Bien y responsabilidad de regresar. |

Los cambios de habitación ocurren caminando por el borde: A ↔ B ↔ C ↔ D ↔ E. Las restricciones de progreso se explican en el objetivo superior. Los estados se conservan al cambiar de sala. El regreso a A coloca a Sofía en la cámara inferior, sin repetir la caída ni exigir escalar el pozo.

## Qué enseña y qué es adaptación del juego

Las sombras representan una experiencia limitada, no una demostración de que cualquier percepción sea falsa. Investigar su origen inicia la revisión de una certeza. La subida y la adaptación a la luz expresan la dificultad de educar la mirada. El sol simboliza la Idea del Bien; no equivale a una herramienta luminosa más potente. El regreso introduce las resistencias y responsabilidades hacia quienes siguen en la caverna.

Los diálogos son recreaciones didácticas, no citas de Platón. El custodio, el combate, la llave, la linterna y la elección de quedarse o salir son adaptaciones narrativas del juego. Ganar el combate no demuestra filosóficamente que alguien tenga razón: el diálogo lo aclara. Esta versión autónoma de laboratorio condensa la aventura; no incluye la introducción planetaria, el viaje en nave ni el regreso inicial a la superficie para pedir permiso. No modifica el guion de Phaser.

## Autoría desde GDevelop

Cada habitación tiene sus objetos, instancias y eventos nativos. Editar el escenario en la pestaña Escena. Los diálogos están en grupos **DIALOGO número - inicio del texto**; la acción Cambiar texto contiene la página, las condiciones indican el turno activo y las acciones siguientes contienen el destino y sus consecuencias. Se pueden duplicar y editar esos grupos sin JavaScript. Mantener IDs distintos al añadir páginas y conectar su siguiente turno.

Estados globales exclusivos de esta prueba: `PlatonLampara`, `PlatonLlave`, `PlatonLiberado`, `PlatonPrimerAscenso`, `PlatonRegreso`, `PlatonDecision`, `PlatonCompletado`, `PlatonEntrada`, `PlatonSalaGuardada`. No son variables de las partidas reales de Phaser. El botón **Reiniciar aventura** de A exige confirmación y solo borra estos estados de prueba. El progreso es de sesión: cambiar de habitación lo conserva; recargar la vista previa lo reinicia. No se ha incorporado guardado permanente a esta aventura.

Los prisioneros encadenados usan el bucle existente de seis fotogramas; el compañero libre usa las imágenes existentes `companion-idle`, `companion-step-a` y `companion-step-b`, normalizadas con los pies en el mismo anclaje. No son sprites nuevos generados para esta entrega. El custodio se representa provisionalmente con un soldado Kenney, no con un encapuchado final. Los fondos, suelos, proyecciones y mecanismos reutilizan los materiales del laboratorio.

La oscuridad es una máscara con gradiente transparente que sigue a Sofía por debajo de la UI; no es iluminación física de múltiples luces. Las sombras son siluetas animadas de teatro. Las páginas tienen dimensiones fijas y texto completo; no usan escritura progresiva ni scroll.

## Límites del laboratorio

No se ha migrado todo el juego ni el editor de Phaser. Las nueve pruebas anteriores se conservan, con un enlace adicional desde el bosque. No hay guardado permanente, logros del universo, multidioma, IA generativa ni un editor propio nuevo. La aventura y sus recursos siguen siendo editables en GDevelop. Las partidas y recursos de Phaser no se alteran.

## Guion actual (copia de consulta)

El juego toma los textos de los eventos nativos del proyecto de GDevelop. Este listado solo documenta su estado; editarlo no modifica la aventura.


### Platon_Kenney_A_Entrada

- **DIALOGO 101**: Sofía: Encontré una linterna. Me ayudará a ver el camino, pero todavía tendré que descubrir qué produce las sombras.

### Platon_Kenney_B_Prisioneros

- **DIALOGO 201**: Prisionero: Desde niño miro esta pared. Esas figuras son todo mi mundo. ¿Por qué habría de dudar de ellas?
- **DIALOGO 202**: Sofía: Iré a mirar detrás. Antes de decir que algo es verdadero, quiero saber de dónde viene.
- **DIALOGO 203**: Sofía: Vi el fuego y los objetos que producen las sombras. Tengo la llave. ¿Quieres comprobarlo por ti mismo?
- **DIALOGO 204**: Prisionero: Me da miedo, pero quiero intentarlo. Acompáñame; mis ojos necesitan tiempo para acostumbrarse.
- **DIALOGO 205**: Otros prisioneros: Has vuelto confundido. Aquí conocemos nuestras sombras. No queremos salir.
- **DIALOGO 206**: Compañero: No puedo obligarlos a creerme. Puedo quedarme para escucharlos o salir otra vez contigo.
- **DIALOGO 207**: Sofía: Respetaré tu decisión. Volveré a la luz para contar lo que aprendimos. Ayudar no significa imponer.
- **DIALOGO 208**: Sofía: Volvamos juntos. Lo que vimos no nos autoriza a despreciar a quienes todavía tienen miedo.

### Platon_Kenney_C_Sombras

- **DIALOGO 301**: Custodio: El fuego ilumina estas figuras. Sus sombras bastan para mantener a los prisioneros mirando la pared.
- **DIALOGO 302**: Sofía: Entonces confunden una proyección con aquello que la produce. ¿Por qué no les permites mirar detrás?
- **DIALOGO 303**: Custodio: Mientras crean que solo existe la pared, no cuestionarán mi poder. No te llevarás la llave.
- **DIALOGO 304**: Sofía: Tengo la llave. Vencer al custodio no demuestra qué es verdad: ahora debo invitar al prisionero a investigar por sí mismo.

### Platon_Kenney_D_Ascenso


### Platon_Kenney_E_Luz

- **DIALOGO 501**: Platón: Salir no significa comprenderlo todo de inmediato. La luz puede doler a unos ojos acostumbrados a la oscuridad.
- **DIALOGO 502**: Compañero: Primero distinguí sombras, después reflejos y luego las cosas. Aprender necesita tiempo.
- **DIALOGO 503**: Sofía: Ahora debemos volver. ¿Nos escucharán quienes todavía miran la pared?
- **DIALOGO 504**: Platón: Habéis vuelto y escuchado las objeciones. Educar no consiste en depositar respuestas: exige orientar la mirada.
- **DIALOGO 505**: Sofía: Aprendí a distinguir una apariencia de su origen, a revisar mis certezas y a respetar el tiempo de los demás.
- **DIALOGO 506**: Pergamino · Mito de la caverna: sombras y apariencias; ascenso y educación. El sol simboliza la Idea del Bien, que hace posible conocer. El regreso plantea la responsabilidad hacia los demás.
- **DIALOGO 507**: Colección · Platón: la alegoría invita a examinar lo que tomamos por realidad y a entender la educación como transformación de la mirada. Recreación didáctica.
