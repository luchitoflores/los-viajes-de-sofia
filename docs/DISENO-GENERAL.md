# Diseño general y prioridades de autoría

## Dirección vigente acordada con el autor

- GDevelop es la implementación principal para nuevas ediciones: `public/lab/gdevelop/propuesta-platon-parallax.json` conforme al catálogo y a las instrucciones de autoría de esa carpeta; Phaser conserva su funcionalidad previa y Godot queda experimental. No ejecutar generadores sobre proyectos modificados por el autor.
- Un videojuego, cuatro galaxias históricas, sistemas/corrientes, un planeta por filósofo y Tierra como hogar de Sofía.
- Planetas con silueta circular transitable; PNG transparente sin puertas ni edificios incorporados; las entradas son objetos independientes. Consultar el Atlas para los 93 diseños.
- Interiores laterales diseñados con tiles de 64 × 64; suelo de tres tiles (192 px); adaptar plantillas al recorrido, sin imponer escaleras ni plataformas donde no hagan falta. Tiled sirve para diseño; el laboratorio integrado usa `MapaTiled` y máscaras por clases `suelo`, `plataforma`, `escalera`, `peligro`. La extensión a cada aventura sigue requiriendo pruebas. Consultar `public/lab/gdevelop/LABORATORIO-MAPAS-TILED.md` y `FISICA-SOFIA.md`. La física global vigente usa altura de salto 300, tiempo en aire 0,8 y velocidad máxima de caída 1800.
- Metodología ERCA; diálogos originales, ramificados, con feedback positivo y reorientación con explicación según el filósofo, reintento y convergencia; minijuegos reutilizables; un pergamino por filósofo con folios desbloqueados por evidencias.
- Platón: cinco aventuras (caverna, templo de las Ideas, laberinto del conocimiento, secretos del alma, ciudad ideal). **Corrección explícita del autor del 1-dic-2026:** recoger y encender linterna dentro de la caverna y continuar directamente a los prisioneros; NO regresar temprano a Platón para pedir permiso. Conservar regreso obligatorio después del primer ascenso y segundo ascenso, llave y rescate, cierre pedagógico. Esta corrección de diseño prevalece sobre referencias antiguas; no implica que ya esté implementada.
- Sartre: consultar su diseño y el plan maestro; no declarar nuevas misiones jugables sin pruebas.
- Mantener por separado guiones, contenido curricular, mapas, recursos y adaptadores de cada motor.
- No reemplazar ni publicar la copia del autor sin recuperar primero su versión local/Cloud actual. GitHub y GDevelop Cloud no se sincronizan automáticamente.

## Fuentes y precedencia

Este documento es una síntesis de dirección de trabajo, no reemplaza especificaciones detalladas. Consultar [índice](INDICE.md). Si una instrucción histórica contradice una corrección explícita posterior, prevalece esta última. Las propuestas técnicas no son implementaciones. Validar cada modificación en los motores afectados.
