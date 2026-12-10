# Framework de mapas Tiled

## Flujo vigente: atlas original + TSX + TMX

El preset [Caverna y curvas](../../mapas.html?map=caverna-curvas) se abre en el playground de mapas y se puede descargar como paquete editable para Tiled. `createCurvedCave` de `src/cave.ts` ensambla el [material de piedra](../../public/maps/taller/piedra-curva) con cuatro curvas de 128 × 128 px, dos bordes rectos de 64 × 64 px y un tile de relleno. Los PNG adaptan la piedra CC0 de Kenney con un tinte y bordes nuevos. El suelo usa ocho segmentos de pendiente por curva y el techo usa colisión sólida escalonada. En el playground, **Ver colisiones** muestra la geometría y **Descargar mapa + imágenes para Tiled** exporta el conjunto. La [muestra visual](../../public/lab/curvas-caverna.html) conserva las descargas individuales.

El terreno usa `public/maps/taller/atlas/spritesheet-tiles-default.png` completo: tiles de 64×64, margen 0 y separación 1. `kenney-default.tsx` contiene nombres y colisiones; `kenney-double.tsx` corresponde a la hoja de 128×128 (separación 1), como alternativa, no se mezcla automáticamente con mapas de 64. Los PNG son copias exactas de los originales Kenney.

Abrir `public/maps/taller/atlas/rampas-ascenso.tmx` en Tiled. Hay cinco plantillas, con terreno pintable por celdas y fondos separados. Son adaptaciones a la cuadrícula de 64, no los recortes del respaldo anterior ni sustituciones de la aventura. El generador y su descarga usan el mismo atlas; las rampas emplean las piezas Kenney inclinadas con volteo horizontal. El paquete contiene `escenario.tmx`, TSX e imágenes compartidas. El renderizador usa fotogramas de una textura y el importador conserva el atlas completo: no exporta un PNG por tile.

Preparación explícita: `npm run tiled:preparar`, con protección frente a ediciones posteriores. Generar: `npm run tiled:generar -- --theme bosque --layout ramps --seed 25` crea TMX con TSX externo. El probador sigue aceptando los mapas TMJ históricos. Copias con recortes grandes, formato anterior y comandos de respaldo permanecen como compatibilidad; no son el flujo recomendado.


Entrada web: [`mapas.html`](../../mapas.html). Código independiente de Phaser en `src/`; adaptador de renderizado existente en `src/gameplay/phaser/tiled-scene.ts`. No es un motor nuevo ni escribe partidas. La aventura sigue consumiendo el lector mediante la reexportación compatible `src/maps/tiled.ts`.

- `tiled.ts`: colocaciones, capas, parallax, animaciones y volteos.
- `geometry.ts`: adaptación pura de las clases a suelo, plataformas, pendientes y peligros, inicio y monedas.
- `browser-import.ts`: lectura local o publicada, TMX/TMJ y tilesets TSX/TSJ externos; atlas e imágenes individuales. Los archivos locales permanecen en el navegador.
- `generator.ts`: presets deterministas con materiales reales Kenney. Caverna, bosque y desierto; rampas continuas o plataformas; ancho 20–100 tiles y altura 1–4 módulos de 1024 px. No genera guiones, aventuras completas ni garantiza la accesibilidad de un mapa editado: probar el recorrido.
- `package.ts`: ZIP portátil con TMJ e imágenes; se abre en Tiled después de descomprimir.
- `tools/`: importador a Phaser y preparación explícita de recursos/copias de rampas. Los comandos anteriores en `herramientas/` permanecen como entradas compatibles.

Desde la raíz: `npm run tiled:generar -- --theme bosque --layout ramps --columns 40 --floors 1 --seed 25`. Se escribe un TMJ nuevo en `public/maps/taller/generados/`, con referencias relativas a las imágenes compartidas; nunca sobrescribe archivos existentes. La web usa el mismo generador y descarga un paquete completo. Editar allí y volver a probar desde la selección de archivos o carpeta.

Para incorporar un mapa al juego: `npm run tiled:importar -- "mapa.tmx" --world plato --scene entrada`, revisar y después añadir `--apply`. Conserva IDs de historia y hace respaldo. El importador requiere Python/Pillow y Node; la página web publicada no los requiere. Los NPC nuevos se crean primero en el editor de historias, luego se vinculan por ID. No inventar acciones al importar un dibujo. Un mapa más pequeño puede exigir reubicar explícitamente objetos existentes; la validación impide dejarlos fuera de la habitación.

Clases: `suelo`, `plataforma`, `escalera` con polígono lineal, `peligro`; objetos `inicio`, `moneda`, `npc`, `puerta`, `objeto`. La altura es la del mapa, no la de cámara (1280×720). Fondo/parallax y terreno son capas distintas. `generated` marca referencias históricas de colisión y no se importa como geometría duplicada.

Límites: finitos ortogonales; las pendientes lineales aceptan volteo horizontal. Rotaciones o volteos verticales/diagonales de colisiones deben normalizarse; no convertir polígonos arbitrarios a rectángulos silenciosamente. Los JSON deben guardar capas de tiles como matrices; TMX admite CSV/XML/base64 zlib/gzip. Las capas de imagen deben convertirse en objetos tile para la versión actual. El probador usa la física y animaciones comunes, pero no simula diálogos, combate, iluminación narrativa, inventario persistente ni puertas del mundo. Eso se valida después en la aventura.

Las copias `public/maps/taller/rampas-*.tmj` separan el fondo y piezas de terreno del respaldo aprobado. Sus rampas son recortes gráficos con polígonos, no un nuevo atlas de tiles Kenney. Permiten mover/redimensionar piezas y editar los polígonos en Tiled. Para pintar celda por celda, generar un preset Kenney nuevo. No sustituyen las cinco habitaciones actuales ni la copia GDevelop.

En peligros o caídas al vacío, el probador muestra golpe, secuencia de derrota de seis fotogramas y pausa final (1,6 s en total) antes de volver al punto `inicio`. Bloquea el movimiento durante la secuencia y conserva monedas recogidas; Reiniciar prueba sí las reinicia. Reutiliza los sprites alineados de GDevelop y el adaptador `src/gameplay/phaser/sofia-defeat.ts`, también aplicado a los peligros de mapas Phaser. El combate narrativo conserva su flujo de reintento.
