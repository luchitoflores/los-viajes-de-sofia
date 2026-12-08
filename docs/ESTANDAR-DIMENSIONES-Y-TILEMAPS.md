# Sofía y los mundos de las ideas — Estándar de dimensiones y construcción de niveles 2D

Fecha: 30 de noviembre de 2026.
Estado: guía de autoría y estándar inicial acordado en conversación. Las dimensiones de diseño son recomendaciones revisables, no límites técnicos ni cambios ya implementados.

## 1. Arquitectura del mundo

Universo → Planeta → Misión (una escena de GDevelop) → Zonas → Habitaciones, pasadizos y objetos.

Se prefiere una escena por misión filosófica, con varias zonas internas de dimensiones variables. La cámara, iluminación, fondos, audio y objetivos podrán cambiar al entrar en una zona, sin cambiar necesariamente de escena. La integración de zonas inteligentes y mapas Tiled en la plantilla está pendiente de validación.

## 2. Escala común

| Parámetro | Medida |
|---|---:|
| Tile (unidad de cuadrícula) | 64 × 64 px |
| Cámara/resolución lógica landscape | 1280 × 720 px (16:9) |
| Tiles visibles horizontalmente | 20 |
| Tiles visibles verticalmente | 11,25 |
| Altura de un módulo de piso | 16 tiles = 1024 px |
| Grosor estándar del suelo | 3 tiles = 192 px |
| Grosor habitual de plataformas | 1 tile = 64 px |

Un mapa de 60 × 72 tiles contiene 60 columnas y 72 filas, y mide 3840 × 4608 px. La cámara no limita el tamaño del mapa; el jugador puede desplazarse horizontal y verticalmente. Mantener la escala lógica de la cámara y adaptar la presentación a móvil horizontal y ordenador, sin deformar la imagen.

La altura de un módulo de piso (16 tiles) incluye el grosor del suelo si existe. Por tanto, con un suelo de 3 tiles quedan 13 tiles libres (832 px) antes de descontar techo, obstáculos y decoración. En pozos y ascensos no dibujar pisos continuos que corten el recorrido. Si se necesitan 3072 px de caída libre más un suelo de 192 px, reservar altura adicional: 51 tiles como mínimo desde la cota inicial, antes de márgenes o techo.

## 3. Biblioteca de dimensiones de habitaciones y zonas

| Tipo | Ancho × alto (tiles) | Ancho × alto (px) | Uso |
|---|---:|---:|---|
| Habitación pequeña | 20 × 16 | 1280 × 1024 | NPC, diálogos, minijuegos |
| Habitación horizontal | 40 × 16 | 2560 × 1024 | Exploración y obstáculos |
| Galería larga | 60 × 16 | 3840 × 1024 | Tres anchos de cámara |
| Galería extensa | 100 × 16 | 6400 × 1024 | Exploración prolongada |
| Habitación de dos pisos | 40 × 32 | 2560 × 2048 | Laberintos, rutas alternativas |
| Caverna de tres pisos | 60 × 48 | 3840 × 3072 | Caída, exploración y ascenso |
| Caverna de cuatro pisos | 80 × 64 | 5120 × 4096 | Exploración vertical y horizontal |

La anchura se puede aumentar independientemente de la altura. No todas las habitaciones necesitan una altura múltiplo de 16 tiles. Los tamaños son rectángulos de referencia, no obligan a construir pisos completos ni corredores rectos. La proporción y la topología deben responder a la misión.

Para zonas extensas, usar mapas finitos grandes. Un mapa infinito de Tiled permite ampliar la cuadrícula sin límites predefinidos; no equivale a generación infinita en ejecución. El importador externo documentado de GDevelop no admite mapas infinitos; una zona realmente infinita requeriría generación/reciclaje de segmentos.

## 4. Terrenos, obstáculos y saltos

| Elemento | Medida inicial en tiles | Equivalencia en px |
|---|---:|---:|
| Plataforma flotante (grosor) | 1 | 64 |
| Plataforma flotante (ancho) | 3–5 | 192–320 |
| Puente (grosor) | 1 | 64 |
| Suelo normal (grosor) | 2–3 | 128–192 |
| Suelo de caverna (grosor) | 3–4 | 192–256 |
| Techo (grosor) | 2–4 | 128–256 |
| Muro (grosor) | 2–4 | 128–256 |
| Pasadizo estrecho (altura libre) | 3 | 192 |
| Pasadizo cómodo (altura libre) | 4–5 | 256–320 |
| Cámara amplia (altura libre) | 8–13 | 512–832 |
| Obstáculo pequeño (altura) | 1 | 64 |
| Obstáculo mediano (altura) | 2 | 128 |
| Precipicio fácil (ancho) | 2–3 | 128–192 |

Las alturas libres se miden entre la superficie transitable y el obstáculo/techo más próximo. Las distancias de salto se miden entre bordes físicos de plataformas, no entre centros de sprites. Estas recomendaciones son puntos de partida: probar cada salto, descenso y paso estrecho con los controles reales de Sofía, en teclado y táctil; no se han establecido todavía los máximos seguros.

Separar terreno sólido, repisas atravesables desde abajo, rampas, escaleras, peligros (pinchos, agua, lava, zonas de caída) y decoración sin colisión. Los cristales decorativos no son necesariamente coleccionables; las monedas/cristales recogibles pueden indicar rutas y saltos. Diferenciar visualmente los pinchos dañinos de las estalactitas y estalagmitas decorativas. Variar el grosor del terreno, el ancho de los pasadizos y la altura de las plataformas.

## 5. Escala de personajes y objetos

| Elemento | Tamaño dentro del juego | Estado |
|---|---|---|
| Sofía | 104 × 117 px (aprox. 1,6 × 1,8 tiles) | Comprobado en Kenney_04_Caverna |
| Sprite fuente de Sofía | 280 × 314 px | Dimensiones de referencia de los fotogramas normalizados |
| NPC filósofo adulto | 128–150 px de alto | Propuesto |
| Prisionero sentado | 64–96 px de alto | Propuesto |
| Puerta | 192 px de alto | Propuesto |
| Cofre | 64 px de alto | Propuesto |
| Cristal coleccionable | 24–32 px de alto | Propuesto |
| Antorcha | 64 px de alto | Propuesto |

El tamaño completo del sprite incluye transparencia. Alinear los pies con la superficie y conservar origen y máscara física; no utilizar los límites de la imagen como si fueran necesariamente la colisión. Los NPC de otros prototipos no se han comprobado individualmente.

Referencia de física existente en Kenney_04_Caverna: velocidad máxima horizontal 280, gravedad 550, velocidad inicial de salto 690, velocidad máxima de caída 800, velocidad de escalada 200; salto sin prolongación al mantener el botón. Estos valores corresponden al prototipo, no son una obligación para todas las misiones.

## 6. Aplicación a Platón: alegoría de la caverna

Una misión con cinco zonas internas conectadas caminando, cayendo o saltando; la salida no vuelve por el pozo de entrada.

| Zona | Ancho × alto de referencia (tiles) | Dimensiones (px) |
|---|---:|---:|
| A. Caída y galería inferior | 60 × 48 | 3840 × 3072 |
| B. Cámara de prisioneros | 80 × 24 | 5120 × 1536 |
| C. Sala del fuego | 60 × 24 | 3840 × 1536 |
| D. Ascenso | 24 × 48 | 1536 × 3072 |
| E. Exterior | 40 × 16 | 2560 × 1024 |

Son dimensiones orientativas de zonas, no de cinco archivos independientes ni del rectángulo total de la misión. Definir el mapa global según la ubicación y conexión de las zonas; no sumar mecánicamente todos sus anchos. Se pueden ajustar estas dimensiones conforme a los bocetos del autor.

A: pozo estrecho de aproximadamente tres pisos de profundidad, sin superficie visible ni plataformas que permitan regresar por él; aterrizaje seguro y recorrido inferior hacia la derecha con precipicios, plataformas y búsqueda de la linterna.
B: oscuridad, corredores estrechos y zonas amplias; prisioneros y pared con sombras.
C: fuego, figuras y origen de las sombras; espacio para diálogo, reflexión y minijuegos.
D: ascenso de tres pisos por plataformas y obstáculos, con luz creciente y una salida distinta de la entrada.
E: superficie iluminada, paisaje, templo y diálogo final con Platón.

Dato histórico comprobado: el último laboratorio Kenney de caverna (commit 125c3bd) usa una cámara de 1280 × 720 px, un mapa de 2560 × 2112 px (40 × 33 tiles), suelo continuo de 128 px desde Y=1984 y Sofía inicia en X=320, Y=32. La demo vertical anterior documentaba 2400 × 2160 px. No confundir esas dimensiones implementadas con las nuevas medidas propuestas.

## 7. Configuración de Tiled y atlas Kenney

- Orientación ortogonal, cuadrícula de 64 × 64 px.
- Mapa de tamaño fijo, capas de tiles CSV (sin compresión) como punto de partida para el exportador/importador.
- Atlas spritesheet-tiles-default.png: 1169 × 1169 px, 18 columnas y 18 filas; tile 64 × 64 px, margen 0, separación 1 px.
- Si se necesita un atlas sin separación para el Tilemap nativo de GDevelop, preparar una copia de 1152 × 1152 px sin alterar el original.
- Configurar terrenos/pinceles automáticos, bordes, esquinas, rellenos, colisiones y grupos de objetos reutilizables.
- Capas artísticas: lejana (aprox. 0,10), media (0,40), jugable (1,00), cercana/primer plano (1,20). Capa técnica de colisiones a escala 1,00, invisible en ejecución. Estos factores son valores iniciales, no obligatorios.
- Mantener los NPC, puertas, luces, peligros y mecanismos interactivos separados del fondo pintado.

Flujo deseado: dibujar en Tiled → exportar JSON compatible con el importador → cargar en escena de prueba de GDevelop → ajustar dimensiones de cámara y colisiones → jugar → corregir en Tiled → actualizar recurso y repetir. No asumir sincronización bidireccional, importación automática de todas las capas/propiedades ni que ya exista la escena universal de prueba. Conservar el mapa de Tiled como fuente de autoría si se usa el importador externo.

## 8. Criterio de aceptación de la plantilla

El autor debe poder dibujar, duplicar o ampliar una zona, colocar objetos inteligentes y probar el recorrido sin añadir eventos de programación ni consumir créditos de Codex/Work. Los saltos y colisiones deben probarse con la escala y física reales. El estándar se revisará si las pruebas indican que una distancia, grosor o escala no funciona.

## Referencias internas y técnicas

- [Prototipo Kenney](../public/lab/gdevelop/kenney-5-niveles.json)
- [Guía Kenney](../public/lab/gdevelop/GUIA-KENNEY.md)
- [Demo vertical anterior](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/docs/GDEVELOP-CAVERNA-VERTICAL.md)
- [Documentación de Tiled](https://doc.mapeditor.org/)
- [Tilemap de GDevelop](https://wiki.gdevelop.io/gdevelop5/objects/tilemap/)

## Implementación Phaser — 3 de diciembre de 2026

Los cinco mapas de `propuesta-platon-parallax.json` se conservan como Tiled editables en `public/maps/plato/*.tmj`, con terreno, objetos y fondos separados. Las alturas del mapa (1152–1728 px) son independientes de la cámara 1280×720. La caminada mantiene los pies cerca de Y=560 de pantalla; el salto corriente no arrastra la cámara verticalmente. El pozo y el ascenso desplazan la cámara con límites; caer al vacío no arrastra la vista bajo el suelo.

Física reutilizable en `frameworks/mecanicas/src/platformer.ts`, lectura Tiled en `frameworks/tiled/src/tiled.ts` (reexportación compatible en `src/maps/tiled.ts`), adaptador gráfico en `src/gameplay/phaser/tiled-scene.ts`. Terreno cacheado en bloques de 16×16 tiles; capas de fondo con parallax. Recursos cargados por habitación.

El importador `herramientas/importar-tiled-phaser.py` valida antes de escribir y requiere `--apply`. El autor puede entregar mapas desde Tiled sin reconstruir una imagen ni volver a programar la escena. Guía práctica y límites: `mapas/README.md`. El conversor `importar-caverna-gdevelop.py` documenta la transferencia inicial; no usar `--refresh` sobre ediciones posteriores sin comparar.

## Laboratorio parallax independiente

Prototipo solicitado el 4-dic-2026, inspirado en la distribución de Sorceress, con diseño propio. Entrada `parallax.html`, interfaz `playgrounds/parallax/`, compositor independiente `frameworks/parallax/src/compositor.mjs`. Ejecutar `npm run dev` y abrir `/parallax.html`; Vite incluye la entrada en el build. No cambia GDevelop, Tiled, guardados narrativos ni la aventura de Platón.

- Cámara lógica 1280×720; suelo visual independiente de la guía física de prueba (Y=560 inicial). Cuatro capas ordenadas: background lejano opaco recomendado, midground transparente, ground visual y foreground transparente sobre el personaje. Velocidades iniciales X/Y 0,12; 0,35; 1; 1,2. Cada capa tiene escala, posición X/Y, velocidad X/Y, opacidad, visibilidad, repetición independiente y anclaje vertical.
- Cargar las muestras Kenney del catálogo existente `public/maps/taller/kenney.json` (bosque, caverna y desierto) o sustituir cada imagen con PNG/JPEG/WebP local, hasta 4096 px por lado y 15 MB. Las muestras son composiciones de prueba, no arte nuevo; el fondo lejano de muestra incluye un color opaco. La repetición no corrige automáticamente juntas de imágenes no seamless.
- Eliminar un color plano por croma con tolerancia y restaurar la imagen original durante la sesión. No es segmentación IA, ni generador de imágenes ni conversión avanzada a pixel art. El selector de píxeles controla el suavizado del render. Los prompts por capa se guardan como notas reutilizables para generar imágenes fuera del editor.
- Probar Sofía con sus fotogramas originales de marcha y reposo (figura provisional si no cargan), con flechas/A-D, espacio para saltar y W/S para cámara vertical; controles táctiles incluidos. Reutiliza los recortes de marcha de Sofía, pero no todavía sus animaciones de salto ni la física completa. No prueba colisiones de plataformas de Tiled. La composición usa CanvasTexture de Phaser y un compositor Canvas2D puro para compartir reglas de posicionamiento y exportación.
- Guardar en almacenamiento local o exportar JSON v1 con imágenes embebidas y ajustes; importar para continuar. El almacenamiento local tiene cuota; si se excede, usar exportación JSON. PNG de capa y composición visible sin personaje de prueba. Importar JSON no aplica cambios al juego; la imagen original anterior al croma no se conserva entre sesiones.
- Pruebas unitarias: `node --test tests/parallax-compositor.test.mjs`. Cinco comprobaciones del compositor y sintaxis JavaScript verificadas de forma aislada; pendiente ejecutar build completo y prueba de navegador real antes de fusionar, y definir adaptador de datos al renderizador de la aventura. No afirmar que ya existe generación IA, carga Cloud o sincronización con Tiled.

### Interfaz adaptable a tablet

En horizontal se mantienen tres columnas compactas (proyecto/croma, vista previa y cuatro miniaturas, prompts/inspector), con desplazamiento interno. Las miniaturas permiten escala, altura, visibilidad y restablecimiento sin abrir el inspector avanzado. La barra superior permite ocultar cada lateral y ampliar la vista; Escape restaura la vista normal. En vertical la composición se coloca arriba y los paneles debajo. La resolución lógica de la escena sigue en 1280×720; no cambian el compositor, los formatos guardados ni la física. Los prompts siguen siendo texto para generación externa, no un servicio de IA. Validación de sintaxis JS y estructura de controles realizada; pendiente comprobación visual en tablet y publicación.

### Muestra Caverna de Platón · Cristales violetas

Disponible en el selector de muestras del laboratorio. Carga `public/parallax/presets/caverna-violeta.json` mediante el importador v1 existente. Incluye fondo lejano, plano intermedio y primer plano a escala 2/3 (originales 1920×1080), velocidades 0,12 / 0,35 / 1,20; deja la capa jugable vacía para cargar arte propio. El overlay independiente y los recursos opcionales del kit no se incluyen aún en esta muestra de cuatro capas. No modifica mapas ni escenas de Platón. Pendiente comprobar las uniones de las texturas en movimiento y el aspecto en navegador.

### Ajustes de capa con vista previa en móvil

Al tocar una miniatura o «Editar», el inspector abre los deslizadores de escala, desplazamiento, parallax y opacidad. La vista previa permanece visible mientras se recorren los ajustes de la capa y se actualiza al mover cada deslizador.
