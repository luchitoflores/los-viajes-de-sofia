# Luz, figuras del teatro y encuadre del camino

Esta revisión corresponde a la propuesta GDevelop `public/lab/gdevelop/propuesta-platon-parallax.json`.

## Sala B: linterna personal

Se conserva la recogida en A y su bandera `PropuestaLinternaRecogida`. La nueva bandera de encendido `PropuestaLinternaEncendida` es global, por lo que cambiar de sala no apaga el equipo. En B, **L** o el control **Encender/Apagar** alternan su estado. La interfaz permanece visible en la oscuridad; se puede volver a A sin quedar encerrado por apagarla.

Se reutiliza `assets/platon-kenney/oscuridad.png` de la iluminación existente. Tres instancias superpuestas oscurecen el exterior y conservan un centro transparente alrededor de Sofía. `RadioLinterna=260` controla su tamaño y posición. Apagada se muestra una cubierta oscura. No se dibuja un círculo claro encima del personaje: se revela el escenario bajo la máscara.

## Sala C: fuego animado y luz variable

El recurso generado `assets/caverna-luz-v1/fuego-hoja.png` contiene cuatro fotogramas. Se extraen sus cuatro celdas en `fuego-0.png` a `fuego-3.png` para la animación nativa de GDevelop (bucle a 0,13 segundos por fotograma). Sus orígenes se apoyan en la base de los troncos para conservar la altura. La hoja original se conserva; la extracción no repinta ni modifica el arte.

La opacidad y el centro del halo cálido varían suavemente. Las superficies y el fondo reciben una modulación cálida de baja amplitud, iluminando toda la sala. No se presenta una imagen fija con escala variable como animación del fuego.

## Nuevos objetos completos

Generación con la herramienta integrada `image_gen`, con transparencia, inspirada en el estilo de Kenney. No son recursos oficiales del paquete.

- `assets/caverna-luz-v1/caballo-palo.png`
- `assets/caverna-luz-v1/cantaro-palo.png`
- `assets/caverna-luz-v1/soldado-palo.png`
- `assets/caverna-luz-v1/encapuchado.png`
- `assets/caverna-luz-v1/pergamino.png`

Cada figura ya incluye su palo. Se retiran los pedestales anteriores. La sombra utiliza exactamente la misma imagen del objeto, teñida de negro y proyectada a mayor tamaño, conservando su silueta y transparencia. Las sombras oscilan suavemente. El NPC de C mantiene su objeto existente `CustodioPropuesta` y recibe el aspecto encapuchado; esta revisión no añade conversaciones ni combate narrativo nuevos.

El pergamino de E conserva su recogida con Enter y su estado de colección. El templo y los grupos de cristales aprobados no cambian.

Prompts completos: [prompts-luz-y-recursos.json](prompts-luz-y-recursos.json).

## Camino y paisaje: qué significa 560

**560 es la línea de los pies en la pantalla 1280×720**, configurable mediante `CameraPiesPantalla`. No se desplazan los suelos físicos ni las conexiones para imponer esa coordenada a todas las habitaciones. La cámara se coloca para que el camino plano aparezca cerca de Y=560; así quedan unas 160 unidades de suelo visible y más espacio para el paisaje. Durante saltos y caídas no se fuerza a Sofía a esa línea.

La inicialización de cámara se mantiene antes del primer fotograma, sin el barrido vertical entre salas. A conserva el encuadre superior inicial para su caída. El exterior permite mirar más arriba sin cambiar la entrada D–E ni la terraza del templo.

## Reproducir y validar

`scripts/apply_cave_lighting_and_props.py` aplica los objetos y eventos nativos sobre la propuesta existente. Si se reconstruye la distribución, ejecutar primero `scripts/apply_plato_hand_mockups.py` y después este script. Exportar con el SDK nativo de GDevelop.

Prueba: `tests/browser_gdevelop_cave_lighting_props.py`. Comprueba recogida, encendido con teclado y clic, luminosidad cercana/lejana, seguimiento, radio configurable, conservación entre salas, avance real de fotogramas y oscilación de luz. Verifica también el encuadre exterior y la recogida del pergamino. Capturas, GIF e informe en `luz-y-recursos/`. Estas pruebas usan Chrome de escritorio, no un teléfono físico.
