# Recursos terminados y paso natural D–E

Actualización de la propuesta independiente `public/lab/gdevelop/propuesta-platon-parallax.json`.

## Decisión vigente

El autor pide objetos decorativos completos, no edificios montados con bloques. El templo se genera como un recurso único con acabado inspirado en Kenney: mármol crema, mampostería, tejas terracota y mosaico azul/ocre. Los grupos de cristales aprobados son también un recurso único, con varias puntas sobre una base de roca. Se colocan como objetos decorativos sin colisión. No son recursos oficiales de Kenney: son imágenes generadas para esta propuesta.

- `assets/propuesta-platon-v2/templo-atenea-marmol-v2.png`: templo completo cálido, versión activa.
- `assets/propuesta-platon-v2/cristales-grupo-v1.png`: grupo de cristales aprobado.
- El templo gris anterior se conserva como variante, sin colocarlo en la escena.
- Los PNG originales se conservan sin recortar ni repintar. El apoyo sobre el suelo se calcula con su canal alfa.

## Conexión corregida

D termina a la derecha sobre suelo Y=448; cruzar X>2520 abre E en X=96, Y=448. E tiene una terraza plana desde su borde izquierdo, a la misma cota. Caminar hacia la izquierda hasta X<32 regresa a D en X=2480, Y=448, mirando a la izquierda. Ese punto queda fuera del umbral de salida, evitando un bucle inmediato.

No hay que retroceder hasta X=1640, bajar escaleras ocultas ni buscar otro portal. El letrero «← Caverna» señala el propio borde de regreso. La aventura canónica permanece en su archivo separado.

## Herramienta y prompts

Generación con la herramienta integrada `image_gen`, fondo transparente. La primera imagen del templo se utilizó como referencia para su segunda versión.

### Templo final

Revise this temple game prop. Keep it as ONE finished cohesive standalone building with the same six-column frontal composition, straight flat foundation, small Athena owl relief, and genuine transparent background. Replace the cold gray monochrome material with warm IVORY AND CREAM MARBLE, pale golden sandstone accents, visible tidy masonry block joints around door and plinth, subtle beige rectangular stone patches like Kenney platformer stone tiles. Roof: distinct overlapping terracotta-orange cartoon roof tiles along the pitched roof, clearly legible individual tiles. Add a restrained Greek geometric blue-and-ochre MOSAIC frieze below pediment and simple blue mosaic triangular accents around the owl. Cream marble columns with minimal warm two-tone shading. Style: crisp friendly clean cartoon vector game art matching Kenney platformer materials: simple solid colors, chunky smooth shapes, consistent medium dark warm outline, not photorealistic, not painterly, not 3D. This is a finished object, NOT assembled square tiles, NOT Minecraft, not a sheet of parts. NO gray monochrome, NO glow/halo/shadow outside building, NO scenery, no stairs, no people, no labels. All background fully transparent.

### Grupo de cristales aprobado

One finished standalone decorative CLUSTER of five blue cyan diamonds/crystal points growing naturally together from a small cool gray rock base, for a side view 2D platform game. Complete single cohesive object ready to place in a level, NOT a sprite sheet, NOT separate scattered gems, NOT building blocks. Match Kenney New Platformer Pack: clean flat cartoon vector shapes, thick charcoal gray outline, simple two tone faceted shading, chunky friendly proportions. The five crystals have differing heights and point angles, integrated into one gray rocky base. Crisp solid silhouettes. Genuine transparent background with NO glow, no shadow halo, no background, no floor outside the rock base, no text. Whole object visible and centered with transparent margins. Wide small landscape game prop.

## Pruebas

Exportación HTML5 con el SDK nativo de GDevelop. `tests/browser_gdevelop_propuesta_passage.py` comprueba tres idas y vueltas caminando, la igualdad de cota y la ausencia de bucles. El resultado de esta revisión se guarda en `validacion-paso-natural.json`; las validaciones anteriores describen versiones anteriores.

