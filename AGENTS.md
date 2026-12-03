# Instrucciones de mantenimiento — Sofía

- Consultar primero [índice](docs/INDICE.md), [diseño general](docs/DISENO-GENERAL.md), [plan maestro](docs/PLAN-MAESTRO-FILOSOFOS-Y-AVENTURAS.md), [atlas](docs/ATLAS-DISENO-PLANETAS-FILOSOFICOS.md) y [reorganización](docs/REORGANIZACION.md).
- GDevelop es el entorno principal: `public/lab/gdevelop/propuesta-platon-parallax.json`. Respetar [AGENTS específico](public/lab/gdevelop/AGENTS.md), física compartida, escena Tiled, geometría y arte aprobados. Phaser y Godot se conservan; no reescribirlos sin petición.
- Priorizar el framework de diálogos independiente. Validar en una prueba aislada antes de conectarlo a la historia. No confundir propuesta con implementación.
- No regenerar escenas sobre ediciones del autor. Recuperar y respaldar la última versión local/Cloud. GitHub no sincroniza por sí solo GDevelop Cloud.
- Preparar recursos compartidos antes de ejecutar proyectos. Editar sus fuentes canónicas; no sobreescribir cambios no reconocidos en copias derivadas. Revisar licencias y rutas; no eliminar imágenes por nombre parecido.
- Actualizar una fuente temática existente, registrar cambios y pruebas. Mantener IDs de guardado y condiciones. No crear un documento nuevo por cada corrección.
- Las instrucciones previas completas se conservan [aquí](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/AGENTS.md); consultar si se modifica Phaser, un componente anterior o una decisión histórica no resumida. Ante contradicción, prevalece la decisión explícita posterior del autor; no inferir vigencia solo de la fecha de un informe.
