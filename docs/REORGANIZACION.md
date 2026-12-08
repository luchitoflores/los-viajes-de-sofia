# Reorganización segura de Sofía

## Diagnóstico de referencia

Base Git: bbed084b08fb9e0188d3b66d5b23277e0d25cfeb. Árbol inspeccionado completo: 1.734 archivos versionados, 73 Markdown. Entre imágenes y audio se detectaron 54 grupos de blobs idénticos y 72 copias redundantes (56.395.510 bytes de tamaño lógico). No equivale al ahorro de almacenamiento interno de Git. No se ha inspeccionado el PC ni GDevelop Cloud.

## Actualización de la base

La rama main incorporó el commit a25025b7054e0274e6da2e67a733b41266390257 (364 rutas cambiadas respecto a la base original; 97 Markdown y 2.082 archivos versionados antes de fusionar). Se conserva cada archivo del trabajo reciente y se actualiza la documentación de entrada al proyecto integrado. El inventario inicial de duplicados corresponde a la base anterior; volver a ejecutar la auditoría sobre el nuevo árbol. Los cambios de la rama de organización no modifican escenas ni recursos originales.

## Estructura objetivo

- docs/: índice único, diseño, currículo, aventuras, arte, minijuegos, manual y arquitectura. Historial consultable sin competir con reglas vigentes.
- recursos/: biblioteca canónica, por función (planetas, entradas, fondos, personajes, objetos, tilesets, animaciones, audio, licencias).
- contenido/: guiones Yarn, misiones, actividades, pergaminos.
- mapas/: plantillas y mapas Tiled.
- proyectos/: GDevelop principal, Phaser conservado, Godot experimental.
- herramientas/: inventario, verificación, sincronización y utilidades locales.

**Importante:** estructura objetivo, no rutas ya migradas. Actualmente el motor principal está en public/lab/gdevelop/propuesta-platon-parallax.json y debe conservar sus recursos relativos. Godot usa res://; Phaser usa recursos públicos; Tiled resuelve rutas de imágenes respecto a mapas/tilesets. No cambiar rutas hasta validar consumidores.

## Biblioteca e inventario local

Ejecutar Auditar-Recursos.cmd desde la raíz (requiere Node.js, ya utilizado por Phaser). Lee recursos y genera un inventario con SHA-256, grupos de duplicados y sugerencia de fuente; no borra ni modifica archivos de juego. Los resultados se guardan en .sofia-auditoria/ y se excluyen de Git.

Preparar-Biblioteca.cmd crea una biblioteca de revisión con una copia por contenido distinto y un catálogo de rutas de procedencia. No se vincula a los motores ni sustituye archivos; no es todavía la biblioteca canónica de producción. Los originales gráficos de calidad distinta se conservan. No usar similitud de nombres como prueba de duplicación.

Verificar-Proyectos.cmd comprueba referencias locales de los JSON GDevelop conocidos y existencia de los archivos de proyecto. No verifica jugabilidad, referencias dinámicas, colisiones ni todos los formatos. Revisar advertencias; las rutas remotas y de Godot/Phaser/Tiled requieren inspección adicional.

## Migración pendiente (orden obligatorio)

1. Exportar/guardar como copia completa del GDevelop Cloud actual, con recursos y Yarn. Copiar los proyectos de PC sin sobrescribir el repositorio. Tomar respaldo de cada versión.
2. Comparar la copia del autor con el repositorio; registrar recursos nuevos y conflictos. No asumir que el archivo de GitHub contiene los planetas más recientes.
3. Confirmar qué proyectos conservar, y resolver referencias y licencias de cada recurso. Clasificar originales, derivados, usados y candidatos a retirada.
4. Diseñar rutas canónicas y actualizar manifiestos de cada motor, mapas, código, diálogos y empaquetado. Las copias imprescindibles de exportación serán derivadas reproducibles; no aplicar enlaces simbólicos como solución universal para Windows/Cloud.
5. Ejecutar validaciones locales y pruebas de escena, vuelo, caverna, tiles, exportación y web. Solo entonces retirar copias y consolidar Markdown físicamente, conservando historial y enlaces.
6. Revisar diff y fusionar rama. Evitar automatizar push/overwrite de trabajo no revisado.

Esta rama instala una primera capa de organización sin mover ni eliminar los recursos originales. No declara implementada la sincronización automática entre motores ni GDevelop Cloud.

## Segunda fase (2-dic-2026)

Base actual: 619397ac92ca9704e711837b2a6da289fcd5526e. Propuesta de rama: 63 documentos archivados mediante referencias a su commit íntegro; conservar guías principales, licencias y notas de recursos. Nuevo índice temático, instrucciones raíz simplificadas y sección del framework de diálogos. La [biblioteca](../recursos/README.md) conserva 63 fuentes únicas y prepara 85 rutas derivadas; no altera JSON de GDevelop. Los originales Tiled permanecen. Pendiente comprobar ejecución de herramientas, referencias y exportaciones en rama antes de fusionar.

## Aplicación local — 2 de diciembre de 2026

- Actualizada la copia local a `d6c04f7`, incorporando la consolidación de la mañana.
- `proyectos/catalogo.json`: entradas comprobables por tecnología y rol, frameworks, probadores y fuentes de contenido. Descriptores en `proyectos/phaser`, `proyectos/gdevelop` y `proyectos/godot`. `npm run proyectos:listar` muestra rutas absolutas; `npm run proyectos:verificar` comprueba sus fuentes.
- `frameworks/mecanicas/src/`: implementaciones sin dependencia de Phaser de condiciones, locomoción, salto, equipamiento, proyectiles, combate, pasos entre habitaciones y orientación. `src/gameplay/` conserva reexportaciones compatibles; adaptadores gráficos quedan en `src/gameplay/phaser/`. No se ha cambiado la física ni migrado eventos nativos GDevelop a JavaScript.
- `playgrounds/`: índice de probadores existentes; `contenido/` y `mapas/`: puntos de entrada a las fuentes vigentes, sin crear copias divergentes. La fuente de diálogos independiente sigue pendiente; ambos motores conservan sus ejecutores actuales.
- Publicación: el build usa la copia versionada. La incorporación de autoría externa deja de ejecutarse automáticamente durante el build. La utilidad antigua requiere `node scripts/prepare-gdevelop-publication.cjs --desde-autoria` y debe usarse solo tras respaldar y comparar.
- Phaser: cinco fondos de caverna adaptados desde capas y materiales GDevelop en `public/assets/compartidos/platon/`; manifiesto `fuentes.json` con hashes, geometría receptora y procedencia. Regeneración explícita: `npm run fondos:platon` (Python/Pillow). Cambian únicamente fondos y sus referencias, no la geometría, los diálogos, las puertas ni los guardados. Los borradores personalizados siguen prevaleciendo sobre el contenido publicado.
- Alcance gráfico: composición estática de materiales existentes sobre la geometría de Phaser. No se ha trasladado el parallax ni la animación del fuego de GDevelop. Trasladar el mapa completo alteraría los apoyos y requiere una tarea jugable específica.

Las carpetas ejecutables antiguas permanecen como rutas compatibles. Esta fase no mueve físicamente toda la aplicación Phaser ni promete sincronización con Cloud. La extracción del framework de diálogos y los adaptadores de datos entre tecnologías siguen siendo el siguiente bloque; no duplicar motores ni regenerar los escenarios aprobados.

El probador de mecánicas tiene ahora su implementación en `playgrounds/mecanicas/`; `playground.html` conserva la URL pública y las importaciones antiguas mantienen compatibilidad.

### Validación de esta entrega

153 pruebas automatizadas pasan; TypeScript y Vite compilan. Las 85 rutas derivadas de recursos compartidos están verificadas; catálogo de proyectos validado. Chrome: cinco habitaciones abiertas con sus texturas nuevas, suelo Y=560 y sin errores JavaScript; captura adicional en 932×430 con toque emulado. Guion reproducible: `tests/browser_shared_backgrounds.py`, configurable con SOFIA_URL. Evidencia local en `captures/fondos-compartidos-validacion.json` y `captures/phaser-compartido-*.png`. No se ha repetido la aventura completa ni probado teléfono físico o Cloud. La adaptación no modifica controles ni estados narrativos.

Playground trasladado validado en Chrome: caminar/correr con animación, agacharse, salto y aterrizaje, capacidades deshabilitadas, linterna, importación/exportación y persistencia de presets, joystick multitáctil y modo nave/proyectiles. Sin errores JavaScript; móvil emulado. Se actualizaron tres supuestos antiguos del guion de prueba: capacidades visibles deshabilitadas, estado inicial variable de linterna y espera de cambio real de fotograma.

## Corrección de carga de Phaser y fondos persistidos

Se detectaron dos causas: `Universe.load` comprobaba/decodificaba todos los recursos del mundo (Platón: 50 referencias, unos 44,4 MB) y el contexto los enviaba de nuevo al cargador Phaser, incluidos fondos antiguos sin uso. Los borradores locales prevalecían y no recibían los nuevos fondos. La versión web tampoco contenía todavía esta entrega local.

Ahora el contexto calcula recursos por escena (fondo, apariciones, combate, acompañante y elevador). La validación completa de imágenes sigue disponible al importar contenido, pero no bloquea cada entrada jugable. El editor carga un recurso nuevo al utilizarlo. Se evita releer las hojas de animación de Sofía cuando sus fotogramas ya existen.

`public/worlds/plato-visuals.json` actualiza únicamente las rutas de fondos publicados reconocidos de las cinco habitaciones, después de las migraciones narrativas. Conserva geometría, diálogos y fondos personalizados. El suelo dibujado queda alineado al suelo físico, también en borradores. Los fondos usan los materiales/capas Kenney de GDevelop preparados en la entrega anterior; no son una importación completa de sus mapas ni de su parallax.

64 derivados WebP en `public/assets/runtime-phaser/`: 39.263.002 bytes originales → 6.408.222 bytes de ejecución (83,7 % menos). Los originales y las rutas de autoría permanecen. Mapeo generado `src/generated/runtime-assets.ts`, resolución `src/engine/runtime-assets.ts`. Regenerar con `npm run recursos:optimizar-phaser` (Pillow); no se exige Python para compilar/jugar. Los derivados no se cargan todos a la vez.

Prueba Chrome con caché desactivada y un borrador del commit d6c04f7: primera sala lista en 3,23 s en este PC; cinco fondos Kenney correctos, 0 solicitudes a fondos ilustrados antiguos o al recurso de prueba sin uso, sin errores JavaScript. Móvil horizontal emulado; no teléfono físico. Evidencia: `captures/plato-carga-validacion.json`; prueba reproducible `tests/browser_plato_loading.py`. La cifra local no es una promesa de tiempo en Internet.


## Mapas originales y autoría Tiled — diciembre de 2026

La adaptación estática anterior queda respaldada en `art-source/variantes/platon-rampas-2026-12-02/`: JSON del mundo y cinco PNG. No era un proyecto Tiled. El juego activo utiliza ahora los cinco mapas editables `public/maps/plato/*.tmj`, extraídos de `sofia_gdevelop/propuesta-platon-parallax.json`, con geometría original, caída inicial, ascenso de plataformas, parallax, fuego animado y 21 monedas. El proyecto GDevelop permanece sin modificaciones.

Tiled es el flujo de autoría del terreno: entregar TMX/TMJ con sus tilesets e imágenes, validar mediante `npm run tiled:importar -- "mapa.tmx" --scene entrada` y aplicar con `--apply` tras revisar. Guía y límites en `mapas/README.md`. Los personajes, diálogos y condiciones conservan IDs y datos del mundo. La física común está en `frameworks/mecanicas/src/platformer.ts`; el acompañante reproduce el recorrido con la misma física en `platform-follow.ts`. El renderizador divide el terreno en bloques de textura para evitar una textura gigante.

Se conservan las partidas y se reubican de forma segura las posiciones de una geometría antigua al migrar su revisión. Las partidas nuevas ya guardan X e Y en los mapas altos. Los escenarios antiguos sin mapa siguen usando el controlador de pendientes anterior.


Validación: 163 pruebas automatizadas; TypeScript y Vite compilan. Chrome con teclas/clic reales: caída de A hasta Y=1536, saltos para recoger la linterna, encendido y paso a B; ascenso de siete plataformas con prisionero hasta Y=448 y regreso E→D junto a la conexión superior. Gesto táctil de salto comprobado a 932×430; sin errores JavaScript. No se ha recorrido otra vez toda la aventura narrativa ni probado teléfono físico. Tiled instalado abre/exporta el TMJ como TMX y el importador valida sus 18 regiones y 15 imágenes sin aplicar cambios al mundo. Evidencia local en `captures/`; guion reproducible `tests/browser_tiled_cave.py`.


## Framework Tiled y taller independiente — 3 de diciembre de 2026

La comprobación de `origin/main` encontró que el plan por frameworks y playgrounds estaba versionado, pero Tiled tenía un lector y comandos dispersos y el probador nativo de GDevelop; faltaba la página independiente Phaser. Ahora `frameworks/tiled/` contiene lector/render-data, geometría pura, importación de navegador, generador Kenney y empaquetado portátil. Las rutas antiguas de `src/maps/tiled.ts` y `herramientas/importar-tiled-phaser.py` delegan allí. El adaptador gráfico Phaser continúa compartido, sin duplicar la aventura.

`mapas.html`, enlazado como «Mapas y Tiled» desde el motor, permite probar mapas publicados y archivos locales con recursos, visualizar colisiones, reiniciar, cambiar explícitamente de vista, generar presets y descargar un ZIP TMJ+imágenes. No escribe progreso, ni simula diálogos, combate, iluminación narrativa o conexiones. La integración final continúa validándose en la aventura con IDs estables y respaldo antes de `--apply`.

Las cinco copias con rampas están en `public/maps/taller/rampas-*.tmj`, con fondo y piezas recortadas separadas, máscaras de pendiente y referencias de objetos. Se conserva el original JSON+PNG y no se reemplazan los mapas actuales de Platón ni GDevelop. Para pintura por celdas, el generador usa tiles Kenney reales de caverna, bosque y desierto y fondos existentes; presets de rampas continuas o plataformas. Una semilla reproduce el resultado. Tanto web como CLI usan `frameworks/tiled/src/generator.ts`. El generador no crea narrativa ni aplica automáticamente mapas al mundo.

La auditoría corrigió offsets y visibilidad de grupos al importar, posición de objetos en grupos, soporte de pendientes al caminar y la unión de su extremo con plataformas. Se rechazan capas de imagen y rotaciones de colisión no compatibles en vez de ignorarlas. Tiled requiere visibilidad y opacidad explícitas en los JSON generados; sus valores se completan antes de exportar.


Validación del taller: 168 pruebas automatizadas pasan y TypeScript/Vite compilan. Navegador: subida completa de la copia con rampas caminando hasta Y=210; generación de los tres materiales; ZIP descargado y abierto/exportado con Tiled instalado; TMX e imágenes reimportados al probador; mapa de 3 módulos verticales; saltos con teclado y toque emulado a 932×430; sin errores JavaScript ni claves de guardado. Tiled nativo conserva capas visibles, objetos y polígonos de las rampas. Evidencia reproducible en `tests/browser_tiled_workshop.py`; capturas locales en `captures/taller/`. No se ha probado un teléfono físico. El importador de integración bloquea mapas más pequeños que dejen objetos narrativos fuera y enumera sus IDs; no se aplicó un preset sobre la partida ni sobre la historia de Platón.


### Corrección del autor: un atlas compartido y mapas TMX

La plantilla vigente usa las hojas originales `spritesheet-tiles-default.png` (64×64, separación 1) y `spritesheet-tiles-double.png` (128×128, separación 1) con TSX externos. `public/maps/taller/atlas/rampas-*.tmx` son cinco adaptaciones a la cuadrícula, pintables por tiles; ya no son recortes gráficos grandes. Los respaldos previos se conservan. El taller ofrece estas plantillas y el generador exporta TMX/TSX con una imagen de terreno compartida. El importador y renderizador conservan el atlas entero y sus fotogramas, sin generar imágenes por bloque/tile.

Validación: 171 pruebas automatizadas; compilación; Tiled nativo abre/exporta la plantilla y el paquete generado; el probador vuelve a importar TMX, TSX y PNG; rampas caminables, tres temas, tres pisos, teclado y toque emulado. La prueba aislada del importador conservó exactamente 1 atlas de terreno y 3 fondos. No se modificaron los mundos activos ni los diálogos. La alternativa double no cambia automáticamente la escala lógica de los mapas de 64.


### Daño y derrota visibles antes de reaparecer

Los peligros y caídas de los mapas ya no devuelven inmediatamente al inicio: muestran una reacción al golpe, los seis fotogramas alineados existentes de `assets/sofia-derrota/` y una pausa en el último fotograma. Duración total 1,6 s, controles bloqueados y cámara estable hasta volver al punto inicial; protección breve al reaparecer. El probador conserva monedas al morir y las reinicia solo con Reiniciar prueba. El adaptador gráfico se comparte con los mapas de la aventura Phaser; no cambia diálogos ni progreso ni el flujo de reintento de combates narrativos.

Prueba reproducible: `tests/browser_map_defeat.py`, recorrido con teclado hasta los pinchos en el probador y en una prueba de escena de la aventura. Se comprobaron al menos cinco texturas distintas durante la caída, el último fotograma, inmovilidad y regreso a (128,1344), sin errores JavaScript. Capturas locales en `captures/derrota/`. No se sustituyó la animación por una imagen estática ni se generó arte nuevo.


### Estabilización del trabajo interrumpido — 4 de diciembre de 2026

Se conservaron las extracciones de la Polis antigua, la escena interior y el controlador de nave, manteniendo las claves de guardado. El editor se carga mediante importación dinámica al entrar en sus rutas. La reducción de main.ts es parcial; no se considera terminada la meta de menos de 150 líneas. El formato se aisló en un commit dedicado, separado de los cambios funcionales; se incorporaron Prettier, EditorConfig y una configuración inicial de ESLint centrada en errores de ejecución.

La publicación Phaser excluye las fuentes editables de public/lab, pero conserva explícitamente los seis fotogramas de derrota de Sofía y la moneda que utiliza el motor. scripts/public-runtime.mjs centraliza esta selección y sus pruebas verifican las publicaciones reducida y completa. npm run build:fuentes permite incluir los laboratorios; sus fuentes originales permanecen intactas.

El archivo del autor se conserva en art-source/prototipos/dialogue-studio-v2-platon-sartre.html. Abre sin errores en navegador: contiene siete colecciones y treinta conversaciones, exportación JSON/Yarn y un simulador. Es una propuesta independiente, no un editor integrado: schemaVersion 2 y collections no corresponden al formato del motor, hay pasos sin ID permanente y las acciones do se registran en una lista de simulación. Antes de integrarlo hacen falta validación, IDs estables y un adaptador de condiciones/acciones. No se reemplazó la narrativa jugada ni se presentó el simulador como puertas, combates o misiones reales.

Verificación de estabilización: TypeScript, ESLint, Prettier, Vite y 180 pruebas automatizadas correctas. La prueba de carga de Platón recorre A–E con un borrador antiguo, solicita recursos optimizados, conserva sus suelos y no registra errores JavaScript; incluye toque emulado horizontal, no teléfono físico. Las evidencias adicionales de navegador se conservan localmente en captures/revision-browser-*.txt.

Límites de la revisión: la batería completa de navegador todavía no queda aprobada. Core alcanza la edición y las cuatro resoluciones, pero busca un marcador de conversación que permanece oculto; nave busca un botón antiguo; inicio usa una URL fija (corregida para aceptar SOFIA_URL) y después espera otro marcador oculto. Derrota pierde la fase hold durante su sondeo; la prueba adicional de navegación rápida entre rutas también agotó su espera. Estos resultados requieren distinguir pruebas desactualizadas de defectos reales antes de publicar o declarar terminada la estabilización. No se publicaron estos cambios. Tamaño medido de dist: 107.459.646 bytes (102,48 MiB), frente a 263.402.602 bytes anteriores. main.ts tiene 1.098 líneas tras formatearlo.
### Sombras de la ignorancia en el laboratorio de Mecánicas

En `playground.html?mode=ignorance` se prueban dos sombras originales con animaciones de seis fotogramas. La Rastreadora persigue a Sofía y hace daño por contacto. La Veladora patrulla y lanza ecos oscuros después de que Sofía disipe a la primera. F o el botón Pulso permiten responder. El encuentro utiliza el controlador de combate común, incluido el reintento, y su estado dura solo durante la prueba.

### Pruebas visuales de lógica, Sartre y Platón

En Mecánicas, la lógica se prueba con soportes quebrados y estructuras reforzadas; Sartre, con máscaras atadas y puertas abiertas. Las siluetas de Platón son cuatro PNG transparentes que revelan su figura al iluminarlas. Los objetivos ocupan posiciones separadas y se reponen después de mostrar el resultado. Se apunta hacia cualquier ángulo al arrastrar el botón Pulso, al tocar el escenario o con I/J/K/L. F y Espacio disparan. El pulso de Sofía sale del emisor de su mano y el de la nave, de su proa. La representación material de los proyectiles se aplica al laboratorio, incluido el combate.

### Bestiario 2D en el laboratorio

La prueba `playground.html?mode=bestiary` incluye la Sombra de Platón, el Velo del Escepticismo y la Piedra del Estoico. Sus hojas PNG transparentes tienen seis fotogramas de 160 × 160. Se puede elegir rival y probar los mismos sprites y reglas de combate en la caverna o en un fondo de prueba iluminado inspirado en el Hiperuráneo. El escenario se cambia en el laboratorio, sin aplicar cambios a un mundo narrativo.

El Bestiario inicia con Sofía a la izquierda y el rival a la derecha. Las barras aparecen al entrar en alcance. Sofía tiene 16 puntos de vida; los rivales tienen 16 o 20. La Sombra ataca por contacto; el Velo y la Piedra alternan orbes altos azules y bajos dorados desde lejos, con aviso antes del disparo. La colisión de Sofía se reduce al agacharse y el salto evita los orbes bajos.

Los rivales del Bestiario tienen ataques propios. La Sombra persigue y golpea por contacto; el Velo lanza un abanico de tres orbes azules; la Piedra lanza orbes bajos dorados y alterna entre ojo cerrado y abierto. Solo un disparo al ojo abierto le quita vida. El brillo del ojo marca la ventana vulnerable.

La práctica añade Golpe cercano (G) y un lanzador 2D para Sofía. El Velo abre su abanico hacia arriba para dejar espacio al agacharse. La Piedra conserva el ojo vulnerable y la puntería se corrige levemente si el disparo ya va hacia el ojo abierto.

El Bestiario usa una plataforma de 192 px de alto cuya superficie coincide con el suelo de colisión, el punto de aparición y el de reintento. La colisión del ojo abierto de la Piedra recorre el trayecto del proyectil entre fotogramas. Un impacto válido muestra una chispa y quita dos puntos de vida.

El emisor de Sofía en el Bestiario es compacto, angular y sujeto al antebrazo. En pantalla completa vertical, la arena conserva sus proporciones al centro de la pantalla y los controles táctiles quedan abajo.

El laboratorio incorpora el Eco Susurrante (ráfaga de dos susurros altos y uno bajo), el Titiritero Sombrío (marioneta unida por un hilo y nudo vulnerable al iluminarse) y el Guardián Ciego de la Cima (onda baja precedida de una postura de carga). Los tres tienen hojas PNG animadas y se pueden probar en ambos escenarios del Bestiario.

El Eco, el Titiritero y el Guardián usan ilustraciones 2D con cuatro poses distintas: reposo, preparación, ataque y recuperación. Los fotogramas se sincronizan con la salida del proyectil. El Guardián alza ambos brazos antes del golpe y produce un temblor breve al lanzar la onda.

### Sombra Encadenada

La Sombra Encadenada es un rival independiente en `playground.html?mode=bestiary&enemy=encadenada`. Su hoja transparente contiene cuatro fotogramas por acción: reposo, caminar, correr, arrastrarse, corte, golpe pesado, bloqueo, ruptura de cadenas, reacción, derrota, fase de vacío y proyección. Los ataques se resuelven en su fotograma de impacto y el bloqueo protege de frente. La fase de vacío es intangible. Se puede practicar en la Caverna o en el Hiperuráneo.


### Sincronización del autor — 8 de diciembre de 2026

Se integran los cambios locales de mantenimiento con los 36 commits nuevos de GitHub hasta 0ad5108, conservando las nuevas mecánicas, recursos, laboratorios y decisiones. Los conflictos de formato se resuelven conservando la implementación remota y las extracciones locales; el enlace al centro de desarrollo se mantiene en Pausa. TypeScript y las 187 pruebas automatizadas pasan. Las limitaciones de pruebas de navegador anotadas el 4 de diciembre no se consideran resueltas por esta sincronización.

La carpeta externa filosofia/tile se copia íntegra a recursos/tiles/kenney, con los paquetes y sus subcarpetas temáticas, licencias y archivos comprimidos. No se mueven los originales ni se añade esta biblioteca a public: versionarla no implica cargarla completa en el juego.
