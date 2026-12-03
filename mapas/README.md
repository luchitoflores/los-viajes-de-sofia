# Mapas y plantillas

## Taller independiente y generación

Abrir `/mapas.html` o «Mapas y Tiled» desde el motor. El probador utiliza el framework `frameworks/tiled/`, sin cargar ni guardar partidas. Permite abrir mapas publicados, seleccionar TMX/TMJ y sus recursos locales, comprobar colisiones, caminar/saltar y descargar un ZIP portátil. La misma física y animaciones se reutilizan en Phaser. No simula la historia ni el combate.

Los cinco respaldos con rampas están preparados en `public/maps/taller/rampas-*.tmj`; abrir `rampas-ascenso.tmj` en Tiled. Paquete completo: `public/maps/taller/platon-rampas-tiled.zip`. El fondo está separado de las piezas de terreno: las rampas conservan el gráfico aprobado y un polígono editable, no son un atlas nuevo para pintar celda a celda. La aventura actual y GDevelop permanecen intactos.

Para pintar nuevos escenarios con tiles, usar «Generar con Kenney»: caverna, bosque o desierto; rampas o plataformas; tamaño y semilla. Descargar, descomprimir y abrir `escenario.tmj` en Tiled. También: `npm run tiled:generar -- --theme bosque --layout ramps --columns 40 --floors 1 --seed 25`. El generador escribe un archivo nuevo y no sobrescribe diseños. La altura por módulos permite preparar ascensos; los presets son terreno inicial, no aventuras terminadas.

Guía de APIs, herramientas y límites: [framework Tiled](../frameworks/tiled/README.md).

## Phaser: mapas editables en Tiled

Los cinco originales de Platón están en `../public/maps/plato/`: `entrada.tmj`, `prisioneros.tmj`, `fuego.tmj`, `ascenso.tmj` y `salida.tmj`. Abrir directamente esos archivos en Tiled; sus imágenes están vinculadas mediante rutas relativas a `public/assets/maps/plato/`. Son mapas editables, no capturas. Mantener juntos los archivos gráficos al compartirlos.

Flujo: editar mapa en Tiled → entregar TMX/TMJ/JSON y tilesets/imágenes → validar con `npm run tiled:importar -- "ruta/mapa.tmx" --scene entrada` → revisar → añadir `--apply` para incorporarlo. La aplicación crea respaldo del JSON y mapa previos en `.sofia-project-backups/tiled/`. Regenerar derivados con `npm run recursos:optimizar-phaser`, probar y compilar antes de publicar. No ejecutar el generador histórico de GDevelop para refrescar un mapa Tiled editado.

Capas: fondos/parallax, terreno, decoración y Jugabilidad. Clasificar tiles como `suelo` (sólido), `plataforma` (atravesable desde abajo), `peligro` o `escalera` (pendiente con polígono). Los tiles sin clase son decoración. Puede indicarse una capa completa mediante `--solid-layer "Nombre"`. Los rectángulos marcados `generated` son una referencia de la importación original; las colisiones nuevas se reconstruyen desde los tiles y objetos del autor.

Objetos: punto `inicio` para los pies de Sofía; `npc`, `puerta` y `objeto` con el nombre/ID estable del elemento creado en el editor; `moneda` para recogibles. Los diálogos y condiciones se mantienen en el mundo, no se inventan al importar el dibujo. Las propiedades del mapa `floor`, `cameraMinY` y `entryFallHeight` ajustan referencia de cámara y caída inicial; no sustituyen las plataformas físicas. La posición inicial en el aire también cae por gravedad.

Admite mapas finitos ortogonales TMX, TMJ/JSON, TSX/TSJ externos, atlas e imágenes individuales; TMX CSV/XML/base64 con zlib/gzip. No convierte silenciosamente mapas infinitos/isométricos ni polígonos arbitrarios en física exacta. Las pendientes lineales requieren su polígono. Validar cada recorrido.

## GDevelop

Fuente conservada: `../public/lab/gdevelop/mapas/`. Mapa del autor: `habitacion-3pisos/`, con TMX y TSX originales. Su probador es `Laboratorio_Mapas_Universal`. Este traslado no modifica el proyecto GDevelop ni sincroniza Cloud.
