# Documentación de Sofía — índice único

## Diseño y contenido (independiente del motor)

| Documento | Uso |
|---|---|
| [Diseño general](DISENO-GENERAL.md) | Reglas vigentes, prioridades y decisiones posteriores |
| [Currículo maestro](CURRICULO-MAESTRO-FILOSOFIA-INEVAL-2026.md) | 57 temas de referencia |
| [Filósofos y aventuras](PLAN-MAESTRO-FILOSOFOS-Y-AVENTURAS.md) | Ejes, escenas, actividades y pergaminos |
| [Atlas de planetas](ATLAS-DISENO-PLANETAS-FILOSOFICOS.md) | 93 identidades visuales y fundamento filosófico |
| [Estándar de habitaciones y tiles](ESTANDAR-DIMENSIONES-Y-TILEMAPS.md) | Dimensiones, capas y plantillas |
| [Framework de diálogos y misiones](ARQUITECTURA-AUTORIA-DIALOGOS-MISIONES-I18N.md) | Autoría, flujo, simulador, acciones y formatos |
| [Framework de preguntas](https://github.com/luchitoflores/framework-preguntas/blob/main/README.md) | Banco externo de actividades |
| [Platón](mundos/PLATON.md) / [Expansión](mundos/PLATON-PLAN-DE-EXPANSION.md) | Detalle de aventuras, subordinado a decisiones posteriores |
| [Sartre](SARTRE-DISENO.md) | Detalle de aventuras |

## GDevelop — principal

Abrir `public/lab/gdevelop/propuesta-platon-parallax.json`. Preparar las rutas derivadas antes de abrirlo en esta rama. Las instrucciones específicas de [AGENTS](../public/lab/gdevelop/AGENTS.md) prevalecen para editar ese proyecto.

| Guía | Uso |
|---|---|
| [LEEME](../public/lab/gdevelop/LEEME.md) | Proyecto correcto y navegación |
| [Aventura integrada](../public/lab/gdevelop/AVENTURA-INTEGRADA.md) | Tierra, vuelo, caverna, Yarn, combate y guardado |
| [Objetos y puertas](../public/lab/gdevelop/COMO-CREAR-OBJETOS-Y-PUERTAS.md) | Autoría autónoma |
| [Física de Sofía](../public/lab/gdevelop/FISICA-SOFIA.md) | Perfil de salto compartido |
| [Laboratorio Tiled](../public/lab/gdevelop/LABORATORIO-MAPAS-TILED.md) | Mapa y colisiones |
| [Plantilla por pisos](../public/lab/gdevelop/PLANTILLA-POR-PISOS.md) | Habitaciones nativas |
| [Kenney](../public/lab/gdevelop/GUIA-KENNEY.md) | Recursos y muestras |
| [Yarn](../public/lab/gdevelop/GUIA-YARN.md) | Referencia del prototipo; la aventura integrada usa caverna-kenney.yarn.json |
| [Nube y PC](../public/lab/gdevelop/NUBE-Y-REGRESO.md) | Sincronización manual, no automática |

## Otros motores y mantenimiento

- [Estudio de historias](ESTUDIO-DE-HISTORIAS.md) y [motor y rutas](MOTOR-Y-RUTAS.md): implementación Phaser conservada.
- [README histórico Phaser](https://github.com/luchitoflores/los-viajes-de-sofia/blob/619397ac92ca9704e711837b2a6da289fcd5526e/README-PHASER-HISTORICO.md): cómo ejecutar y editar la versión anterior.
- Godot: proyecto experimental en `public/lab/godot/project.godot`.
- [Laboratorio parallax](ESTANDAR-DIMENSIONES-Y-TILEMAPS.md#laboratorio-parallax-independiente): composición y prueba de fondos por capas.
- [Framework Tiled y taller de mapas](../frameworks/tiled/README.md): importación, generación Kenney y copias con rampas.
- [Publicación](GITHUB-PAGES.md), [biblioteca común](../recursos/README.md), [reorganización](REORGANIZACION.md).
- [Archivo documental](ARCHIVO-HISTORICO.md): todos los Markdown archivados, recuperables desde el commit original.

Las notas de recursos, licencias y el original Tiled permanecen junto a sus archivos. No abrir varios proyectos como si se sincronizaran entre sí. No dar por implementado lo que solo figura en una propuesta.
