# Taller de materiales en GDevelop

Mismo proyecto: public/lab/gdevelop/plantilla-plataformas.json. En 02 Laboratorios de diseño → Taller con todas las texturas están las cinco combinaciones, el planeta de materiales y el catálogo. Desde el planeta inicial, Construir caverna con texturas abre el taller; los botones Tema y 458 materiales navegan por los ejemplos. No se ha modificado Phaser.

## Biblioteca

Se importan las 458 variantes de color disponibles en los 50 ZIP de la carpeta texturas del autor. Son objetos globales nativos Tiled Sprite, organizados por categoría. Los originales siguen intactos. catalogo.json registra la procedencia de cada archivo y su nombre de objeto. Los mapas PBR adicionales (altura, normal, brillo, etc.) no se usan para esta prueba 2D.

Los objetos globales repiten mosaicos de 64 × 64 para mantener una escala pequeña respecto a Sofía. El catálogo muestra imágenes completas de 256 × 256 mediante sprites reducidos, sin recortar accidentalmente una esquina del material. Toda la colección permanece disponible, aunque cada ejemplo combina solo una paleta acotada.

## Ejemplos editables

- Caverna: piedra y tonos neutros, con fondo ilustrado existente y pequeños revestimientos laterales.
- Exterior: tierra y hierba, con fondo existente y piezas de construcción independientes.
- Río: roca de orilla y agua en movimiento. No añade daño al agua del ejemplo.
- Sombras: piedra oscura y panel existente de proyecciones.
- Fuego: terreno quemado y lava reservada a una franja, con fondo suave. No añade daño por lava.
- Planeta: cuatro revestimientos derivados de hierba, lava, nieve y material alienígena, proyectados sobre un círculo con iluminación simple. El recorrido radial usa los eventos originales; no sustituye el planeta existente.

Los suelos, bloques y plataformas de los cinco escenarios usan Tiled Sprite con comportamiento Plataforma. Las repisas son Jumpthru y la escalera conserva la animación de escalada. Los materiales globales y los fondos no llevan colisión. No hay eventos JavaScript nuevos. La forma rectangular es una pieza de construcción, no un borde orgánico de tileset terminado; para un acabado artístico final siguen haciendo falta bordes y decoraciones.

## Cómo editar

La guía paso a paso está en public/lab/gdevelop/GUIA-TEXTURAS.md. Duplicar una pieza física conserva su colisión. Sustituir su imagen permite cambiar material sin reconstruir la escena. Arrastrar un material global crea revestimiento sin colisión; no debe confundirse con una plataforma. No cambiar el comportamiento global de un fondo para hacer un suelo local.

## Verificación

La prueba estructural comprueba todos los objetos y carpetas globales, las 458 rutas y las variantes, enlaces y colisiones de los ejemplos. Se conservaron exactamente las escenas anteriores, salvo el enlace añadido al menú del planeta.

Chrome verificó los cinco temas, los cuatro materiales del planeta y su movimiento circular, desplazamiento del catálogo, salto real sobre un bloque, caída a la sala inferior, escalada, portal y regreso desde el menú. Se repitió con viewport móvil y controles de tema/salto mediante toque emulado; el recorrido también usa teclado. No se probó en un teléfono físico. Evidencia: public/lab/gdevelop/VALIDACION-TEXTURAS.json.

Pruebas automatizadas: 142 correctas; las tres comprobaciones estructurales del proyecto GDevelop se repitieron tras los ajustes visuales. Compilación TypeScript/Vite correcta, con el aviso conocido de tamaño del bundle.
