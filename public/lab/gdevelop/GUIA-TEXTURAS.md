# Construir escenarios con la colección de texturas

Se utilizan las texturas de color de todos los ZIP de la carpeta del autor: 458 variantes en 50 categorías. Los originales se conservan. Los mapas de normales, altura, brillo, metal y oclusión no se usan en esta prueba 2D; no son variantes de color adicionales.

## Primera prueba en GDevelop

1. Abre `plantilla-plataformas.json`, el mismo proyecto de los laboratorios anteriores.
2. En **02 Laboratorios de diseño**, abre **Taller con todas las texturas → Laboratorio_Texturas_Caverna** y ejecuta Vista previa.
3. En el editor, abre la carpeta de objetos **02 · Construir con texturas**. Selecciona **SueloTexturado** y coloca otra instancia arrastrándola al lienzo.
4. Cambia su anchura a 400 y altura a 100. La imagen se repite; no se estira. El objeto ya tiene comportamiento Plataforma.
5. Duplica la pieza y mueve la copia. Para una repisa que se atraviese al subir utiliza **PlataformaTexturada**. Para un bloque que frene a Sofía utiliza **ObstaculoTexturado**.
6. Ejecuta Vista previa para comprobar las colisiones. Deshacer o eliminar en el editor funciona con los controles normales de GDevelop. Guarda el proyecto antes de cerrar.

## Usar cualquier material

En el panel de objetos, despliega **Objetos globales → Biblioteca de texturas**. Las carpetas conservan los nombres de los paquetes: Grass, Ground, Cave Wall, Cave Floor, Water, Lava, Volcano, Roots, Snow, Alien Planet, etc. Cada objeto `Textura_categoria_numero` corresponde a una variante. Puede arrastrarse a cualquier escena y redimensionarse como un mosaico.

Los objetos globales de material no tienen colisión: sirven como revestimiento/fondo. Para hacer un suelo o muro físico con otro material, duplica uno de los objetos físicos del laboratorio, edítalo y sustituye su imagen por el archivo correspondiente de `assets/biblioteca-texturas/`. Así conservas el comportamiento de plataforma. No añadas colisión a una textura global utilizada como fondo en otras escenas, porque afectaría a todas sus instancias.

## Ejemplos

Los botones de tema del laboratorio recorren ejemplos de caverna, exterior, río, sombras y fuego. Comparten un recorrido de prueba para comparar materiales. El ejemplo de planeta mantiene el movimiento circular y cambia su revestimiento mediante botones nativos; no altera el planeta original. El catálogo visual reúne todas las variantes y permite desplazarse con flechas o controles en pantalla.

Estas texturas son materiales repetibles, no un tileset completo con esquinas, bordes, escaleras o siluetas recortadas. Dan libertad para construir geometría; un acabado orgánico requiere componer bordes, decoraciones y luces. Las combinaciones son muestras editables, no nuevos capítulos filosóficos terminados. El agua y la lava de esta galería son visuales, sin daño añadido.

## Procedencia e intercambio

`assets/biblioteca-texturas/catalogo.json` registra ZIP, archivo original, variante y objeto global. Se convierte únicamente el mapa diffuseOriginal a WebP: 256 × 256 para la vista completa del catálogo y 64 × 64 para los mosaicos utilizados en los escenarios; los BMP originales de 1024 × 1024 permanecen en los ZIP del autor. La plantilla usa rutas relativas y la copia portátil incluye los materiales. No se ha modificado el motor de Phaser. Los ejemplos usan grano pequeño y paletas de piedra/tierra compatibles; los materiales brillantes se reservan para acentos y corrientes.
