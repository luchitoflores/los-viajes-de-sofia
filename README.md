# Sofía y los mundos de las ideas

Videojuego educativo de filosofía. **Entorno principal de autoría: GDevelop.** Phaser y Godot se conservan para compatibilidad y experimentación.

## Empezar

- [Proyecto principal GDevelop](public/lab/gdevelop/game.json): abrir en GDevelop de escritorio desde la carpeta local completa.
- [Manual de autor](public/lab/gdevelop/LEEME.md) y [trabajo en la nube](public/lab/gdevelop/NUBE-Y-REGRESO.md).
- [Índice documental](docs/INDICE.md): punto de entrada a decisiones, currículo, arte y aventuras.
- [Diseño general vigente](docs/DISENO-GENERAL.md).
- [Plan de reorganización y estado](docs/REORGANIZACION.md).

## Proyectos conservados

| Proyecto | Ruta | Estado |
|---|---|---|
| GDevelop | public/lab/gdevelop/game.json | Principal de autoría; no equivale a migración completa de Phaser |
| Kenney | public/lab/gdevelop/kenney-5-niveles.json | Laboratorio |
| Plantillas GDevelop | public/lab/gdevelop/plantilla-plataformas.json | Laboratorio |
| Phaser | package.json, src/, public/ | Implementación anterior conservada |
| Godot | public/lab/godot/project.godot | Experimental |

## Herramientas de mantenimiento

En Windows, con Node.js instalado: Auditar-Recursos.cmd, Preparar-Biblioteca.cmd y Verificar-Proyectos.cmd. Son herramientas de lectura y preparación; no eliminan recursos ni sobrescriben escenas. La biblioteca generada es de revisión, no una migración final.

La documentación anterior de Phaser queda preservada en [README-PHASER-HISTORICO.md](README-PHASER-HISTORICO.md). No sustituir el proyecto local/Cloud del autor por un JSON antiguo.
