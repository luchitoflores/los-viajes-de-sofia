# Cinco niveles construidos con Kenney

Para probar solo estas cinco versiones, abre **kenney-5-niveles.json** en GDevelop. En **Kenney · 5 niveles**, abre **Kenney_01_Bosque** y pulsa Vista previa. Siguiente y Anterior cambian de nivel. Esta copia carga únicamente 86 recursos utilizados y no la biblioteca de texturas anterior.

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
