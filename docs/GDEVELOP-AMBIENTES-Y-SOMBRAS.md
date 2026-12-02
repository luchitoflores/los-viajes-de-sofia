# Laboratorios de ambientes y sombras Kenney

Proyecto: `public/lab/gdevelop/kenney-5-niveles.json`. Conserva su nombre para no romper los enlaces, pero contiene ahora nueve pruebas visuales y cinco habitaciones de aventura. Abrir la carpeta **Kenney - 9 pruebas** en GDevelop. Anterior/Siguiente recorren las nueve; Reintentar reinicia la escena.

| Escena | Prueba |
| --- | --- |
| Kenney_04_Caverna | Entrada vertical conservada, pared iluminada, sombras móviles de caballo/soldado/jarrón, cristales incrustados, paso de techo bajo, pinchos arriba/abajo con regreso seguro. |
| Kenney_06_Medieval_Sartre | Castillo modular, arcos, ventanas, estandartes y puentes. Prueba estética solicitada; no representa el contexto histórico de Sartre. |
| Kenney_07_Industrial_Marx | Acero, máquinas, tuberías, señalización y engranajes giratorios. Prueba de ambiente; sin misión ni teoría de Marx implementada. |
| Kenney_08_Nieve | Suelo nevado, pinos y saltos entre islas sobre agua helada. El agua devuelve al inicio. |
| Kenney_09_Volcan_Subterraneo | Cámara subterránea, techo de piedra, pinchos superiores y río de lava con islas. Lava/pinchos devuelven al inicio. |

## Cómo están hechas las sombras

`SombraCaballo`, `SombraSoldado` y `SombraJarron` son sprites independientes, oscuros, detrás de Sofía y delante de `ParedProyecciones`. Las imágenes conservan el alfa de figuras de Kenney y se convierten a siluetas oscuras; no son sombras físicas calculadas por luces. Eventos nativos modifican su X/Y mediante seno del tiempo. El soldado tiene dos fotogramas de marcha; caballo y jarrón se desplazan como figuras de teatro, sin animación articulada nueva. En el editor se pueden cambiar posición, tamaño, amplitud/velocidad de desplazamiento e imágenes. No hay JavaScript de juego.

El caballo proviene de Block Pack; el soldado de Platformer Characters 1 y la vasija de Generic Items. La procedencia por archivo se conserva en `assets/kenney-ambientes/sources.json`, con licencia CC0. La pared cálida y los fondos de ambiente son composiciones de tiles Kenney con color y transparencia; no son ilustraciones generadas por IA ni recursos originales nuevos publicados por Kenney.

## Paisajes sin IA

Se pueden usar fondos dibujados por una persona en Krita/GIMP, escenarios vectoriales en Inkscape, fondos con licencia compatible o composiciones de packs de un mismo artista. Separar cielo, montañas/arquitectura lejana, ambiente y primer plano permite parallax. La geometría jugable se define aparte con plataformas o zonas invisibles. Un paisaje ilustrado puede combinarse con rocas, puertas, mecanismos y suelo modular; no obliga a que todo tenga aspecto de cuadrícula. Revisar licencia, perspectiva, resolución y paleta antes de mezclar packs.

## Límites

Estos cuatro niveles nuevos reutilizan recorridos probados de las pruebas anteriores: permiten evaluar decoración, plataformas, peligros y reutilización sin crear mundos narrativos definitivos. No añaden NPC filosóficos, misiones ni conocimiento coleccionable. Phaser y la plantilla general permanecen sin cambios. Los borradores `.autosave` antiguos no se sustituyen ni se aplican sobre el proyecto nuevo.
