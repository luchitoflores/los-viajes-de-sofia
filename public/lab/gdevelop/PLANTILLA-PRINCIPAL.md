# Proyecto de apoyo: mundos y mecánicas

**Aclaración del autor:** el archivo de trabajo visual es `propuesta-platon-parallax.json`. `plantilla-sofia.json` reúne lo conservado como apoyo; no reemplaza las cinco habitaciones aprobadas. Ver [LEEME](LEEME.md).

---

# Plantilla principal de Sofía

Abrir **plantilla-sofia.json** en GDevelop. Conservar `assets/` y `dialogues/` junto al proyecto. Esta es la versión de trabajo desde el 30 de noviembre de 2026.

La pantalla Central ofrece seis entradas. **F1** regresa a ella desde cualquier escena, sin reiniciar las variables de la sesión.

| Carpeta del editor | Contenido |
| --- | --- |
| 01 · Aventura aprobada | Las cinco habitaciones del autor, parallax, linterna, recogibles, pinchos afilados, derrota y recorrido de ida/regreso. Duplicar estas escenas para crear nuevos niveles con este acabado. |
| 02 · Mundos y vuelos conservados | Tierra, Platón, Sartre y los demás mundos del prototipo; superficies, interiores y vuelos existentes. No se ha cambiado su arte ni reescrito su controlador de compatibilidad. |
| 03 · Mecánicas reutilizables | Yarn, decisiones, combate, inventario, misiones, actividades, rescate y laboratorio con seis fotogramas de escalada. |
| 04 · Nueve muestras Kenney | Bosque, río, desierto, caverna, lava, medieval, industrial, nieve y volcán. Se conservan como ejemplos. |
| Archivo · Laboratorios anteriores | Experimentos de texturas/pintura retenidos por sus recursos y conexiones. No son versiones recomendadas para diseñar la aventura. |

## Cámara al caer

Durante un salto o caída accidental se conserva la altura de cámara del último suelo. Al aterrizar en otro piso se adapta suavemente. No sigue a Sofía dentro del vacío. La primera caída de entrada en A sigue teniendo seguimiento intencional hasta el primer aterrizaje. El regreso a A no vuelve a ejecutar ese descenso.

## Probar y reutilizar lo existente

- **Diálogos Yarn:** abrir `Plantilla_Plataformas_Nativas`, grupo `03 · Diálogo Yarn y misión`. La carga del recurso está en el grupo de inicio: `assets/plantilla-dialogos.json`. Abrir su lápiz para editar con el editor Yarn de GDevelop. `game.json` también aportó los recursos de `dialogues/`, conservados en los mundos originales. Yarn es el sistema de diálogos, no YAML.
- **Combate con NPC:** previsualizar `Platon_Kenney_C_Sombras`, dentro de la carpeta 03. Conserva diálogo previo, NPC que dispara, proyectiles, agacharse para esquivarlos, impactos, daño, barras de vida y recompensa. ↑/Espacio salta, ↓/S agacha, F dispara y Enter conversa. Es un laboratorio anterior de combate, con su geometría original; no reemplaza la habitación visual C aprobada.
- **Escalar:** previsualizar `Laboratorio_Mundo_Sombras`. Se conservan escalera con comportamiento Ladder y la animación `Climb` de seis fotogramas de Sofía. Subir/bajar utiliza las direcciones verticales y la animación se detiene cuando Sofía se para. Copiar juntos el objeto escalera, la animación y los eventos de escalada al escenario donde se necesiten. No se añadieron escaleras a las cinco habitaciones aprobadas.
- **Rescate reutilizable:** hoja externa `Mecanica_Rescate_Celda` y sus instancias con clave; copiar la clave vinculada de mecanismo, cadenas y prisionero.
- **Barras de vida:** hoja externa `Componente_Barras_Vida`; conserva las variables de vida del componente existente.

La integración reúne las mecánicas en un proyecto editable. No convierte automáticamente cada NPC en conversador ni conecta el combate del laboratorio con la historia nueva. Las habitaciones aprobadas conservan su exploración libre; la secuencia narrativa completa sigue en las versiones conservadas. No se ha migrado todo el código de los mundos a eventos visuales.

## Qué se apartó y qué se conserva

`CATALOGO-PROYECTOS.json` identifica la versión principal y las fuentes históricas. Los cuatro JSON anteriores se conservan **solo como fuentes de compatibilidad y recuperación**: hay scripts, pruebas, documentación y autosaves que aún los referencian. No se borraron imágenes, diálogos, licencias, guardados ni el proyecto Phaser/Godot. No volver a editar esas cuatro versiones esperando que los cambios aparezcan en la principal: **no hay sincronización automática entre proyectos**.

Las pruebas visuales antiguas quedan en la carpeta Archivo del editor. Puedes plegarla y trabajar únicamente en las carpetas 01–04. Este aislamiento evita una eliminación irreversible de material que todavía tiene dependencias.

Guardar las próximas ediciones en `plantilla-sofia.json`. El script técnico `scripts/consolidate_gdevelop_template.py` fue utilizado para esta consolidación; **no ejecutarlo después de editar la principal**, porque volvería a componerla desde las fuentes históricas. Exportar/publicar debe leer directamente el proyecto principal. La acción de GitHub Pages se ha configurado para ello; no se ha publicado esta modificación todavía.

La central se prueba con clic y toque emulado; las pruebas de navegador no equivalen a una prueba en teléfono físico. El informe de esta consolidación se guarda en `docs/propuestas/platon-kenney-v2/consolidacion/validacion.json`.

## Validación realizada

- Exportación HTML5 con el exportador nativo de GDevelop: correcta.
- TypeScript y Vite: compilación correcta; aviso habitual de tamaño de los paquetes.
- 12 pruebas estructurales automatizadas: correctas (10 de las plantillas conservadas y 2 de la consolidación).
- Chrome, clic y toque emulado: central, cinco accesos probados, regreso F1, mundos y muestras, caída inicial, cámara fija en el vacío, derrota/reaparición, diálogo Yarn y escalada nativa con animación. Sin errores de ejecución. No probado en teléfono físico.
- Combate del custodio dentro del proyecto principal: saltar, agacharse, disparar, recibir daño, esquivar proyectiles y conseguir la llave al vencer. Sin errores. Informe: `docs/propuestas/platon-kenney-v2/consolidacion/combate.json`.
