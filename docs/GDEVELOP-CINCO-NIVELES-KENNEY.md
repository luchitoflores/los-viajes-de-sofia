# Cinco niveles Kenney para comparar diseños

Proyecto recomendado para estas pruebas: public/lab/gdevelop/kenney-5-niveles.json. Contiene exactamente cinco escenas y 86 imágenes utilizadas. Carga solo los recursos Kenney y los sprites de Sofía, evitando la biblioteca de materiales anterior. Las versiones iniciales de las mismas escenas también se añaden a la plantilla general; las ediciones de los dos archivos no se sincronizan automáticamente. Para continuar esta prueba, editar el archivo ligero.

El entorno procede exclusivamente de los nuevos paquetes del autor: Kenney New Platformer Pack 1.1 y Background Elements Remastered. Se conservan sus licencias CC0 y la procedencia de los 75 recursos en assets/kenney/sources.json. No hay arte generado con IA ni texturas de la prueba anterior en estos niveles. Sofía mantiene sus sprites y la escala/animación existentes.

## Recorridos

1. Kenney_01_Bosque: tramos de hierba, puente de troncos y dos claros, con una repisa alternativa.
2. Kenney_02_Rio: cinco islas a alturas diferentes y repisas de apoyo; caer al agua devuelve al inicio.
3. Kenney_03_Desierto: suelo continuo y mesetas unidas por rampas; las máscaras triangulares permiten caminar subiendo y bajando sin exigir saltar.
4. Kenney_04_Caverna: sala baja y galería superior conectadas por una escalera, con cámara vertical; la llave es necesaria para completar la bandera superior.
5. Kenney_05_Lava: plataformas separadas y repisas alternativas sobre lava; la caída recupera al jugador al inicio sin bloqueo permanente.

Las tres monedas de cada nivel son opcionales. La bandera cambia y el mensaje de meta se actualiza cuando se completa. Los botones de anterior/siguiente permiten comparar sin exigir terminar; reintentar reinicia solo el laboratorio. Son niveles de prueba de construcción, no capítulos filosóficos ni migración del juego Phaser.

## Autoría nativa

Todos los terrenos son sprites de 64 × 64 con piezas superiores, esquinas, lados, centro y base. No se aplanan los escenarios en una imagen. Los terrenos sólidos, repisas Jumpthru, rampas y escalera se editan desde sus objetos y comportamientos nativos. Fondos, árboles y decoraciones no bloquean. El parallax, monedas, llave, meta, reinicio, controles y animaciones son eventos nativos sin JavaScript personalizado. Los archivos .py de pruebas son automatización externa, no código del juego.

Los fondos usan la versión Double y los árboles Retina, manteniendo nítidos los contornos. Solo se convierte en transparencia el cielo blanco vacío de las capas de parallax para que no tapen la capa de cielo con franjas blancas. No se modifican los originales del autor. La guía de uso está en public/lab/gdevelop/GUIA-KENNEY.md.

La exportación web de GDevelop en Pages usa el proyecto ligero. La plantilla completa y los laboratorios anteriores permanecen disponibles como archivos del repositorio; Phaser no cambia.

La prueba usa velocidad máxima 280 y salto de altura constante (sin prolongación al mantener el botón), para que un toque corto y Espacio tengan el mismo alcance. Los claros principales se reducen a 128 px para facilitar la comparación y evitar exigir maniobras ajustadas. El perfil solo afecta a estos cinco niveles.

## Resultado comprobado

144 pruebas automatizadas correctas y compilación TypeScript/Vite correcta, con el aviso habitual de tamaño del bundle. Los cinco niveles se recorrieron hasta la bandera con teclado, sin teletransportar al personaje ni forzar la meta. Se verificó también el retorno por lava, las rampas, la escalera y la llave. En viewport móvil se comprobaron el salto mediante toque y la navegación por las cinco versiones; no se afirma un recorrido completo en teléfono físico. La exportación normal de GDevelop usa solo los 86 recursos necesarios.

Evidencia: public/lab/gdevelop/VALIDACION-KENNEY.json. Comparación visual: docs/images/kenney-cinco-niveles.png. Paquete portátil local: sofia-kenney-5-niveles.zip en la raíz del espacio de trabajo; descomprimir y abrir el JSON con assets/ al lado.
