# Laboratorio Kenney: nueve pruebas y aventura de Platón

Abre **kenney-5-niveles.json** en GDevelop. Contiene nueve pruebas visuales en **Kenney - 9 pruebas** y cinco habitaciones en **Aventura completa - Mito de la caverna**. Para jugar la aventura, abre **Platon_Kenney_A_Entrada** y pulsa Vista previa. Desde el bosque también puedes tocar **Aventura de Platón**. Los controles Anterior/Siguiente recorren solo las nueve pruebas independientes.

Las mismas versiones iniciales también están en plantilla-plataformas.json, carpeta 02 Laboratorios de diseño → Kenney · 5 niveles nuevos. Es una copia para comparar con las pruebas anteriores; las ediciones posteriores de uno de los dos archivos no se sincronizan automáticamente. Recomendación: edita kenney-5-niveles.json para esta prueba.

| Escena | Construcción y recorrido |
| --- | --- |
| Kenney_01_Bosque | Suelo con bordes de hierba, árboles, puente de troncos y claros que se cruzan saltando. |
| Kenney_02_Rio | Islas de piedra a alturas diferentes, repisas intermedias y agua que devuelve al inicio si caes. |
| Kenney_03_Desierto | Suelo de arena, cactus, dunas y rampas de 45 grados con colisión triangular. |
| Kenney_04_Caverna | Cámara vertical, piedra, antorchas animadas y escalera. Recoge la llave de la galería superior y llega a la bandera. |
| Kenney_05_Lava | Pasarelas separadas, repisas alternativas y lava que devuelve al inicio sin bloquear la partida. |

En todos hay tres monedas opcionales y una bandera de meta. La bandera cambia al completar el nivel; **Siguiente** y **Anterior** permiten comparar libremente los recorridos, incluso antes de completarlos. **Reintentar** reinicia solo esa prueba. No modifica las partidas de Phaser ni los laboratorios anteriores.

## Editar sin Codex

Los terrenos están construidos con sprites de 64 × 64 de Kenney: piezas superiores, esquinas, laterales, centro y base. No son un fondo aplanado. Abre **02 · Tiles físicos y plataformas** en el panel de objetos; arrastra otra instancia al lienzo o duplica una existente. Mantén la rejilla de 64 para unir las piezas. Los bordes están incluidos en el arte, no se generan con texturas fotográficas.

Las piezas Terreno tienen comportamiento Plataforma normal; las Repisas son de paso desde abajo. La escalera usa Ladder. Las dos rampas del desierto tienen máscara triangular y una dirección visual invertida. Fondo y decoración están separados de la colisión. No hay un pincel de autotiling añadido: se componen y duplican piezas desde las herramientas nativas de GDevelop.

Sofía conserva sus sprites y la animación de escalada existente. El resto del arte de estas cinco escenas procede exclusivamente de los nuevos paquetes Kenney: New Platformer Pack 1.1 y Background Elements Remastered. No se utilizan las texturas ni fondos ilustrados de los laboratorios anteriores en estos cinco niveles.

Los eventos son nativos de GDevelop, sin JavaScript personalizado. Usa A/D o flechas, Espacio y arriba/abajo en la escalera; también están los controles en pantalla. La prueba no incluye combates ni minijuegos nuevos.

## Recursos

`assets/kenney/sources.json` registra los archivos utilizados. Los tiles de terreno se conservan a 64 × 64. Los fondos usan la variante Double y los árboles Retina para conservar bordes nítidos. En las capas de color/fondo se vuelve transparente únicamente el cielo blanco vacío para componer el parallax sin franjas blancas; los originales permanecen intactos. Los dos archivos de licencia CC0 de Kenney están incluidos en la misma carpeta. La plantilla conserva las rutas relativas para funcionar al copiarla con assets/.


## Material de caverna: Kenney Remastered

El nivel 04 utiliza ahora piedra, repisas, escalera, antorcha de dos fotogramas, gemas, cadenas y rocas de `tile/kenney-main/2d/Platformer Pack Remastered`. Recursos importados en `assets/kenney-caverna-remastered/`, con licencia y procedencia. Fondos compuestos a partir de esos tiles; los decorados son independientes y editables. Se conservan las mascaras, la entrada vertical, las posiciones jugables, la llave, las monedas, la meta y los eventos. Los otros cuatro niveles permanecen iguales. Proyecto ligero: `kenney-5-niveles.json`; la plantilla general y Phaser no se modifican. No importar el autosave antiguo sobre esta version si se quiere probar el nuevo material.


## Nueve pruebas y sombras móviles

El archivo conserva su nombre `kenney-5-niveles.json` pero ahora contiene nueve escenas. Las nuevas son 06 Medieval Sartre (prueba estética), 07 Industrial Marx (prueba estética), 08 Nieve y 09 Volcán subterráneo. La caverna 04 incluye proyecciones móviles y pinchos. Ver `docs/GDEVELOP-AMBIENTES-Y-SOMBRAS.md` para autoría, controles y límites.


## Aventura completa de Platón

Dentro del mismo proyecto hay una carpeta **Aventura completa - Mito de la caverna** con cinco habitaciones A–E. Abrir `Platon_Kenney_A_Entrada` y pulsar Vista previa. También se accede desde Aventura de Platón en el bosque. Incluye caída, linterna, sombras, custodio, llave, liberación, dos ascensos, regreso, decisión y pergamino. Guía detallada: `docs/GDEVELOP-AVENTURA-PLATON-KENNEY.md`. El progreso de esta prueba se conserva entre salas durante la sesión de vista previa.


## Controles actualizados

↑ o Espacio: saltar. ↓ o S: agacharse. F: disparar, también manteniendo la tecla. Enter: conversar. Hay botones táctiles de Disparar y Agacharse. Flecha arriba conserva Subir cuando se toca una escalera. El disparo de práctica no daña a los prisioneros. Reabrir el proyecto en GDevelop para cargar los cambios. Detalles: `docs/GDEVELOP-CONTROLES-Y-DISPAROS.md`.


## Barras de vida reutilizables

Sofía y el custodio tienen barras ligadas a su vida real. El evento externo `Componente_Barras_Vida` se comparte entre escenas; las variables del personaje permiten ajustar vida, máximo, ancho, alto, color y posición. Añadir futuros enemigos al grupo `ActoresConVida`. Guía: `docs/GDEVELOP-BARRAS-DE-VIDA.md`.
