# Sofía · Versión integrada

**Base para nuevos escenarios:** escena `Plantilla_Caverna_Por_Pisos`, carpeta 03 del mismo proyecto. [Guía para configurar 1–4 pisos](PLANTILLA-POR-PISOS.md).

[Cómo añadir recogibles, mensajes y puertas bloqueadas](COMO-CREAR-OBJETOS-Y-PUERTAS.md). Superficies distribuidas con apoyo de pies corregido.

**Abrir `propuesta-platon-parallax.json`**, o ejecutar `Abrir-editor-GDevelop.cmd`. Conserva la caverna de cinco habitaciones Kenney aprobada y ahora incluye los mundos/vuelos, el acceso desde la superficie, los diálogos Yarn y el combate con el custodio. Empieza en la Tierra. O ya no aleja la cámara de las habitaciones.

[Guía del recorrido y edición](AVENTURA-INTEGRADA.md) · [Biblioteca visual Kenney](biblioteca-kenney/catalogo.html)

---

# Sofía · GDevelop

## Abre esta versión

**`propuesta-platon-parallax.json`** — cinco habitaciones de Platón con Kenney y parallax. Es la versión visual aprobada y la base para seguir trabajando. No se han sustituido sus habitaciones ni materiales. Conserva la cámara corregida al caer al vacío.

Doble clic en **`Abrir-editor-GDevelop.cmd`** abre ese archivo. **`Probar-GDevelop.cmd`** abre la exportación local comprobada; después de editar debes volver a exportar desde GDevelop para actualizar esa prueba.

## Qué conservar

| Archivo o carpeta | Para qué sirve |
| --- | --- |
| `propuesta-platon-parallax.json` | **Proyecto principal: seguir diseñando aquí.** A entrada, B prisioneros, C fuego, D ascenso y E exterior. |
| `assets/` y `dialogues/` | Imágenes, animaciones y textos compartidos. No borrar. |
| `plantilla-sofia.json` | Apoyo: mundos, vuelos, Yarn, combate y escaleras existentes, accesibles desde una central. No sustituye el diseño aprobado. |
| `muestras-kenney.json` | Solo las nueve muestras de ambientes Kenney. |
| `archivo/autonomia/` | Todo lo que antes estaba en la carpeta separada `sofia_gdevelop_autonomia`, incluyendo sus backups y pruebas. |
| `archivo/prototipo-inicial/` | El contenido anterior de esta carpeta, guardado antes de reunir los proyectos. |
| `documentacion/propuestas/` | Mockups, capturas, decisiones e informes de la caverna. |
| `pruebas/exportaciones/` | Exportaciones HTML5 locales, incluidas las pruebas antiguas. Son resultados generados, no el proyecto que debes editar. |

`game.json`, `plantilla-plataformas.json`, `kenney-5-niveles.json` y su autosave se conservan como fuentes de compatibilidad para scripts/pruebas. No son alternativas recomendadas ni se sincronizan con la versión principal. No se borraron partidas, imágenes, diálogos ni el trabajo de autonomía.

Todo el material de proyecto de GDevelop está físicamente dentro de esta carpeta. La antigua ruta `sofia_phaser_v1/public/lab/gdevelop` apunta a `publicacion/`, una preparación automática para web; no es un proyecto para editar. `assets/` y los otros recursos se enlazan a los originales, sin duplicar imágenes. La compilación prepara los JSON vigentes antes de publicar. La documentación antigua de propuestas también apunta aquí. Los adaptadores compartidos de comparación y las pruebas de integración con Phaser conservan su ubicación técnica, pero leen estos archivos.

No hay sincronización automática con GDevelop Cloud ni se ha publicado esta reorganización. Guarda y edita el JSON principal desde esta ubicación.

## Mapas creados en Tiled

Abrir la escena **Laboratorio_Mapas_Universal**, carpeta **04 · Laboratorio de mapas**, dentro del mismo `propuesta-platon-parallax.json`. Guía: [LABORATORIO-MAPAS-TILED.md](LABORATORIO-MAPAS-TILED.md). El ejemplo editable de Tiled está en `mapas/laboratorio.json`. No sustituir el proyecto de GDevelop por el JSON del mapa.
