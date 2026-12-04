# Sofía y los mundos de las ideas

Videojuego educativo de filosofía. **Entorno principal de autoría: GDevelop.** Phaser y Godot se conservan para compatibilidad y experimentación.

## Empezar

- [Proyecto principal GDevelop](public/lab/gdevelop/propuesta-platon-parallax.json): abrir en GDevelop de escritorio desde la carpeta local completa.
- [Manual de autor](public/lab/gdevelop/LEEME.md) y [trabajo en la nube](public/lab/gdevelop/NUBE-Y-REGRESO.md).
- [Índice documental](docs/INDICE.md): punto de entrada a decisiones, currículo, arte y aventuras.
- [Diseño general vigente](docs/DISENO-GENERAL.md).
- [Plan de reorganización y estado](docs/REORGANIZACION.md).

## Proyectos conservados

| Proyecto | Ruta | Estado |
|---|---|---|
| GDevelop | public/lab/gdevelop/propuesta-platon-parallax.json | Principal de autoría; aventura Kenney integrada |
| GDevelop | public/lab/gdevelop/plantilla-sofia.json | Apoyo; no sustituye el proyecto principal |
| GDevelop | public/lab/gdevelop/game.json | Compatibilidad histórica |
| Kenney | public/lab/gdevelop/kenney-5-niveles.json | Laboratorio |
| Plantillas GDevelop | public/lab/gdevelop/plantilla-plataformas.json | Laboratorio |
| Phaser | package.json, src/, public/ | Implementación anterior conservada |
| Godot | public/lab/godot/project.godot | Experimental |

El [catálogo de proyectos](public/lab/gdevelop/CATALOGO-PROYECTOS.json) y las [instrucciones de GDevelop](public/lab/gdevelop/AGENTS.md) determinan la versión vigente. Para editar mapas, consultar [laboratorio Tiled](public/lab/gdevelop/LABORATORIO-MAPAS-TILED.md) y [física compartida](public/lab/gdevelop/FISICA-SOFIA.md).

## Herramientas de mantenimiento

**Antes de abrir GDevelop o Godot:** ejecutar `Preparar-Recursos-Compartidos.cmd` (o `npm run recursos:preparar`). [Biblioteca común](recursos/README.md).

En Windows, con Node.js instalado: Auditar-Recursos.cmd, Preparar-Biblioteca.cmd y Verificar-Proyectos.cmd. Son herramientas de lectura y preparación; no eliminan recursos ni sobrescriben escenas. La biblioteca generada es de revisión, no una migración final.

La documentación anterior de Phaser queda preservada en [README-PHASER-HISTORICO.md](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/README-PHASER-HISTORICO.md). No sustituir el proyecto local/Cloud del autor por un JSON antiguo.

## Organización de trabajo

- `proyectos/`: catálogo y entradas de GDevelop, Phaser y Godot.
- `frameworks/`: mecánicas extraídas; contrato y estado de diálogos.
- `playgrounds/`: probadores de mecánicas, Tiled y muestras Kenney.
- `contenido/`, `mapas/`, `recursos/`: fuentes y biblioteca común.
- `herramientas/`: verificación, preparación y adaptación de fondos.

Ejecutar `npm run proyectos:listar` para localizar cada proyecto y `npm run proyectos:verificar` para comprobar las rutas. Las fuentes ejecutables conservan sus rutas compatibles; ver el estado real y pendientes en [Reorganización](docs/REORGANIZACION.md).

Taller de mapas independiente: [mapas.html](mapas.html), también desde «Mapas y Tiled» en el motor. Importar y probar Tiled, generar con Kenney y descargar copias editables con rampas. [Guía](frameworks/tiled/README.md). No modifica partidas ni reemplaza la aventura.

Laboratorio visual de parallax: [parallax.html](parallax.html). Componer cuatro capas, ajustar posición, velocidad y repetición X/Y, importar PNG, probar un personaje provisional y exportar proyecto o imágenes. [Guía y límites](docs/ESTANDAR-DIMENSIONES-Y-TILEMAPS.md#laboratorio-parallax-independiente). Prototipo aislado: no sustituye escenas ni mapas.
