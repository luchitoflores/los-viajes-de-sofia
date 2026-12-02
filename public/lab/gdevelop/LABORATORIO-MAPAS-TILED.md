# Laboratorio universal para mapas de Tiled

## Abrir

Todo está en el proyecto principal `propuesta-platon-parallax.json`.

En GDevelop: **Escenas → 04 · Laboratorio de mapas → Laboratorio_Mapas_Universal → Vista previa de la escena**. La vista previa del proyecto completo sigue entrando por la Tierra. No se han cambiado las cinco habitaciones de Platón.

La escena se puede duplicar. Los eventos externos **LaboratorioMapas** reúnen los recogibles, checkpoints, NPC y diagnóstico; Sofía conserva el controlador y las animaciones existentes. No volver a ejecutar las recetas técnicas de creación sobre escenas ya editadas.

## Tu flujo: Tiled → JSON → GDevelop

1. Diseña el terreno en Tiled. El mapa de ejemplo editable está en `mapas/laboratorio.json`, con su atlas Kenney `mapas/laboratorio-kenney.png`. Puedes abrirlo directamente en Tiled para estudiar las capas y clases.
2. Exporta tu mapa como **JSON (.json)**. El ejemplo usa un mapa ortogonal, de tamaño finito y un tileset incrustado con una imagen atlas. Conserva juntos JSON e imágenes.
3. Copia tus archivos dentro de `sofia_gdevelop/mapas/`. No sustituir `propuesta-platon-parallax.json`: ese es el proyecto de GDevelop, no el mapa de Tiled.
4. En GDevelop, abre el objeto **MapaTiled**, en **00 · Mapa de Tiled**. Selecciona tu JSON y tu imagen atlas. Si el tileset está incrustado, deja vacío el JSON de tileset adicional.
5. En **SolidosTiled, PlataformasTiled, EscalerasTiled y PeligrosTiled**, selecciona el mismo JSON. Si usas un tileset externo, configura también su JSON en el mapa visible y en las cuatro máscaras.
6. Mantén la misma posición y escala para el mapa y las máscaras. La escena comparte su posición vertical mediante `MapaOffsetY` (16 en el ejemplo; puedes poner 0 para tu mapa).
7. En las variables de la escena configura **InicioX** e **InicioY**, que indican los pies de Sofía al comenzar. Coloca los NPC, checkpoints y recogibles en GDevelop sobre tu terreno.
8. Cierra y vuelve a iniciar la vista previa tras reexportar el mapa. Si la imagen conserva una versión antigua, recarga el recurso desde el editor o vuelve a abrir el proyecto.

La cámara toma la anchura y altura del Tilemap cargado. No impone filas de suelo ni recoloca tus tiles. Conserva la referencia de pies alrededor de Y=560 en pantalla; las alturas del mapa las decides en Tiled. El ejemplo incluye recorrido horizontal y tres niveles para probar ambas direcciones.

## Colisiones desde Tiled

En el editor de tileset de Tiled, asigna estas **clases** a los tiles (en versiones antiguas se llama tipo). No basta con dar ese nombre a una capa.

| Clase del tile | Objeto que la usa en GDevelop | Resultado |
| --- | --- | --- |
| `suelo` | SolidosTiled | Suelo y paredes sólidos. |
| `plataforma` | PlataformasTiled | Plataforma atravesable desde abajo. |
| `escalera` | EscalerasTiled | Subir y bajar con el controlador de Sofía. |
| `peligro` | PeligrosTiled | Derrota y reaparición en el checkpoint. |
| `decoracion` | Ninguna máscara | Dibujo sin colisión. |

Si un tile completo debe colisionar, su clase permite construir la máscara completa. Para pinchos o formas irregulares, dibuja su máscara en el editor de colisiones del tileset de Tiled. El ejemplo incluye una máscara acotada para el peligro.

Son los objetos nativos **External Tilemap** y **Tilemap collision mask** de GDevelop, con comportamiento Plataforma donde corresponde. No se reconstruye tu mapa con sprites ni se infiere el suelo desde una imagen. Referencia: https://wiki.gdevelop.io/gdevelop5/objects/tilemap/

## Componentes que colocas desde GDevelop

- **RecogibleMapa:** duplica y coloca. `Tipo` admite `moneda`, `cristal` o `llave`; `Valor`, `Nombre` y `Descripcion` son editables. La animación se adapta al tipo durante la prueba; en el editor también puedes escoger la animación para reconocerlo visualmente.
- **CheckpointMapa:** duplica la bandera y dale un `Nombre` único. Su base debe apoyarse en el suelo. Al tocarla cambia el punto de reaparición; puedes regresar y reactivar uno anterior. Reiniciar la escena vuelve al inicio.
- **NPCMapa:** duplica y configura `Id` único, `Nombre`, `Dialogo` y `PuedeHablar` (1/0). `Dialogo` referencia un nodo de `dialogues/laboratorio-mapas.yarn.json`. Incluye `Guia_Mapa` e `Investigador_Mapa`. Tocar acerca a Sofía y abre la conversación; estando cerca también funcionan E, Enter o Hablar. El nombre configurado aparece en el cuadro.
- **BloqueMapa:** obstáculo nativo adicional opcional, con colisión automática al colocarlo.
- **PinchosPropuesta:** peligro adicional opcional que puedes colocar sin modificar Tiled.
- **BarreraLlave:** objeto sólido que desaparece al tener el número de llaves indicado en `RequiereLlaves`.

Las capas de objetos de Tiled no se convierten automáticamente en NPC de GDevelop. El terreno y sus colisiones se editan en Tiled; estos componentes dinámicos se colocan en GDevelop.

## Controles y cámara

A/D o izquierda/derecha: caminar. Espacio: saltar. Arriba/abajo: escalera. S: agacharse. E/Enter: hablar y avanzar un turno. El celular tiene controles táctiles de movimiento, salto, agacharse y Hablar. Los controles de exploración se ocultan durante el diálogo.

La cámara recorre horizontalmente el mapa y sigue la escalera en vertical. Durante un salto normal mantiene su altura. Los fondos de caverna conservan tres capas con diferentes velocidades parallax; puedes reemplazar sus imágenes desde los objetos y capas FondoLejano, FondoMedio y FondoCercano de GDevelop.

**F2 o «Colisiones»** activa/desactiva el diagnóstico. Verde: sólidos; azul: escaleras; rojo: peligros; amarillo: recogibles; violeta: NPC; cian: Sofía. Se muestran las máscaras reales, incluidas las generadas desde Tiled. El dibujo de diagnóstico no añade ninguna colisión.

## Guardado y alcance

Guardar el proyecto conserva el diseño y las propiedades de la escena. El inventario y los checkpoints de esta prueba son temporales: no modifican las misiones, monedas ni guardados de Platón. Al duplicarla para una misión futura se debe decidir explícitamente cómo conectar sus resultados al progreso jugado.

El mapa incluido es un ejemplo técnico editable con los materiales existentes. No sustituye a tu mapa ni es un nuevo nivel de la historia.

## Validación realizada

- Exportación HTML5 nativa de GDevelop y compilación TypeScript/Vite correctas.
- Movimiento por teclado y toque emulado en 932×430, colisiones de suelo y pared, recogida de los tres tipos, barrera con llave y diálogo Yarn con nombre configurable.
- Peligros de Tiled, animación de derrota, reaparición en checkpoint y reactivación de un checkpoint anterior.
- Cámara horizontal y vertical, fondos parallax y visor de colisiones.
- Sustitución del JSON de prueba por otro de 48×40 tiles, con clases modernas sin el antiguo campo type: límites y colisiones se adaptaron sin cambiar el controlador.
- Las pruebas no escribieron la partida de historia. Se usaron posiciones controladas para aislar componentes; no equivale a recorrer manualmente cada plataforma de un mapa propio. No se probó en un teléfono físico.

Informes y capturas en `pruebas/laboratorio-mapas/`, `pruebas/laboratorio-mapas/toque/` y `pruebas/laboratorio-mapas/importacion-tiled.json`.

## Mapa del autor cargado

El laboratorio ahora utiliza **Habitación_3Pisos**, de 3840×3072, enviado por el autor. El ejemplo anterior `mapas/laboratorio.json` se conserva como muestra. Instrucciones específicas y archivo editable: [mapas/habitacion-3pisos/LEEME.md](mapas/habitacion-3pisos/LEEME.md).
