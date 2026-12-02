# Propuesta 02: cinco cavernas con paralaje

**Versión aprobada y consolidada:** trabajar en `public/lab/gdevelop/plantilla-sofia.json`. Incluye central, mundos conservados, Yarn, combate, escalada y nueve muestras. Los experimentos anteriores se apartaron en Archivo. La cámara ya no sigue las caídas accidentales al vacío. Guía: [Plantilla principal](../../../public/lab/gdevelop/PLANTILLA-PRINCIPAL.md).

**Trampas del suelo:** sustituidas por los pinchos metálicos triangulares de Kenney / Platformer Pack Remastered, sin compresión vertical y con colisión ajustada a las tres puntas visibles. [Procedencia y ajuste](PINCHOS-AFILADOS.md).

**Animación de derrota:** Sofía dispone de seis fotogramas de desplome, pausa y desvanecimiento antes de reaparecer en su punto seguro. Responde a pinchos, caídas y vida cero, conserva las recogidas y restaura el control. Se verificaron los seis fotogramas en el motor, teclado, clic y toque emulado. Recursos, parámetros y origen de los árboles: [Derrota de Sofía](DERROTA-SOFIA.md).

**Último pulido:** soldado con palo unido y linterna con asa, oscuridad ambiental más suave en B, recogibles con oscilación y destello, salida de D con material de caverna y recorrido lineal A ↔ B ↔ C ↔ D ↔ E sin requisitos narrativos. Se probó la ida y el regreso completo hasta el inicio de A. Detalles y recursos: [Pulido y regreso](PULIDO-Y-REGRESO.md). Informe y capturas en `pulido-y-regreso/`.

**Luz y presentación vigentes:** fuego de cuatro fotogramas, iluminación cálida variable, foco personal en B con L/control Linterna, figuras nuevas con palo y sombras coincidentes, encapuchado y pergamino renovados. El camino se encuadra con los pies cerca de Y=560 de pantalla. Detalles, controles y recursos: [Luz, recursos y encuadre](LUZ-RECURSOS-Y-ENCUADRE.md). Capturas, animación e informe de pruebas en `luz-y-recursos/`.

**Distribución actual:** las cinco escenas siguen los [bocetos a mano del autor](DISTRIBUCION-MOCKUPS.md), conservando los materiales y los objetos completos aprobados. Capturas y pruebas del recorrido en `mockups-autor/`. B y C muestran su composición en una pantalla; A y D conservan el recorrido de plataformas y E la subida visible a la terraza.

**Estado vigente:** el templo y los grupos de cristales son objetos completos generados para el proyecto, inspirados en el acabado de Kenney. Se retiró la composición del templo por bloques. La conexión D–E usa bordes enfrentados y suelo Y=448 en ambos lados. Véase [Recursos terminados y paso natural](RECURSOS-TERMINADOS-Y-PASO-NATURAL.md); las revisiones de abajo conservan el historial de propuestas sustituidas.

Proyecto independiente: `public/lab/gdevelop/propuesta-platon-parallax.json`.
Abrirlo en GDevelop; las escenas están en la carpeta **Propuesta 02 - cinco cavernas explorables**. La aventura canónica conserva su archivo y su progreso.

## Composición

Tres planos de fondo con velocidades horizontales de 0,10, 0,26 y 0,52 respecto a la cámara, y terreno jugable a velocidad 1. También hay desplazamiento vertical diferenciado. El paralaje responde al movimiento real de la cámara; no es una imagen plana ni una animación de fondo independiente del jugador. Se retiró el encuadre rocoso delantero: su deslizamiento sobre el suelo no combinaba con el terreno.

Los fondos interiores proceden de las capas originales de `backgrounds/Parallax_Backgrounds_Cave`, aportadas por el autor; no se atribuyen a Kenney. El terreno, los cristales, pinchos, figuras y fondos exteriores reutilizan los recursos Kenney disponibles. Las fuentes se registran en `assets/propuesta-platon-v2/fuentes.json`. No se ha generado otro escenario con IA.

## Habitaciones

| Escena | Propuesta espacial |
| --- | --- |
| A · Pozo | Caída inicial larga, cuello estrecho, bóvedas y repisas a diferentes alturas. |
| B · Prisioneros | Cámara más ancha entre pasos bajos, sombras sobre el fondo y luz cálida sin llama dentro de esta sala. |
| C · Proyecciones | Teatro elevado con figuras, sombras móviles y fuego; espacio para el encuentro con el custodio. |
| D · Escalada | Siete saltos ascendentes entre apoyos, techo escalonado, pinchos y abertura luminosa al final. Caer devuelve al punto de prueba. |
| E · Exterior | La roca se abre progresivamente al cielo, colinas en varios planos y cornisa de salida. |

## Probar

- A/D o flechas: caminar.
- Flecha arriba o Espacio: saltar.
- S/flecha abajo: agacharse. F: disparo de práctica reutilizado.
- O: alternar vista general y cercana. Todas las salas, incluida D, comienzan con cámara cercana.
- Anterior/Siguiente/Reintentar: revisar las composiciones sin completar misiones.
- Enter o clic cerca de la linterna en A y del pergamino en E: recogerlos. Se conservan durante la sesión y al regresar a las habitaciones; esta propuesta no añade guardado en disco.
- Caminar por el extremo derecho conecta A → B → C → D. La abertura de luz sigue conectando D → E. Ya no es necesario usar Siguiente para avanzar.

Esta entrega es una propuesta visual explorable. Los NPC sirven para comprobar composición y escala; no incorpora otra implementación de los diálogos, rescate, combate narrativo ni recompensas de la aventura canónica.

## Validación realizada

Exportación nativa con el SDK local de GDevelop y prueba automatizada en Chrome mediante Playwright. Se midió el desplazamiento de las tres cámaras de fondo al caminar y se completaron los siete saltos de D con controles reales hasta pasar por la luz a E. Las cinco escenas se capturaron desde ese mismo proyecto; el GIF registra el movimiento real. No se ha probado en teléfono físico.

Resultados: `validacion.json`. Prueba reproducible: `tests/browser_gdevelop_propuesta_parallax.py` (requiere exportación en `engine-comparison/build-propuesta-parallax`).

### Corrección de interacción y primer plano

`tests/browser_gdevelop_propuesta_interactions.py` comprobó con teclado real en Chrome: recoger la linterna con Enter, recorrer A y entrar en B sin el botón Siguiente, conservar la recogida y regresar sin duplicar el objeto. Sin errores de ejecución. La captura `correccion-entrada.png` muestra la escena B después de esa transición. Las capturas de la primera entrega y su GIF son anteriores a la retirada del marco delantero.

### Revisión de D y del exterior

D comienza con zoom 1 y seguimiento cercano; la vista general solo se activa con O. La salida ya no usa la imagen de arco/portal: se abre lateralmente al cielo al final del ascenso. E incorpora el templo ilustrado ya disponible (`assets/imported/polis-temple.png`) y columnas del laboratorio (`assets/plantilla-color-columna.png`), colocados en la capa del terreno. Se retiraron los pinos del exterior y se suavizó el color de las colinas. Son una ambientación de inspiración griega, no una reconstrucción arqueológica de un templo concreto de Atenea.

Al salir se aparece en la cornisa próxima a las ruinas. Caminar de vuelta hacia la izquierda (X < 1640) devuelve al último apoyo de D (X=2420, Y=448), sin reiniciar el ascenso. Las capturas D/E se actualizan mediante la prueba del recorrido completo.

### Terraza de la cima y cámara de plataformas

La revisión posterior sustituye el templo ilustrado por una fachada modular de piedra del mismo New Platformer Pack de Kenney que el suelo: fustes, capiteles, cornisa y frontón. La terraza es plana en Y=512 desde X=1536 hasta el extremo derecho. Sofía, Platón, el compañero y el pergamino se apoyan en esa misma cota. Las nubes se sitúan bajo la vista de la cima; no se representa un litoral ni una reconstrucción exacta de la Acrópolis.

La cámara vertical usa `CameraSueloY`: actualiza su anclaje al apoyarse Sofía en un piso y se acerca suavemente al nuevo nivel. Los saltos normales no cambian ese anclaje. Una caída larga puede desplazarlo cuando Sofía cruza el margen inferior de 220 unidades para no perderla de vista. El zoom permanece en 1; O conserva la vista general opcional. Es una regla común a estas cinco escenas, no una cámara nueva por habitación.

Los márgenes transparentes de los sprites se tienen en cuenta para apoyar pinchos y puntas del techo. Las decoraciones no sustituyen la geometría física. Las piedras y gemas adicionales son recursos existentes de Kenney; las gemas incrustadas son decoración, no prometen una recogida ni una recompensa.
