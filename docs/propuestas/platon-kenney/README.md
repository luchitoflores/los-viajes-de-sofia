# Propuesta visual: las cinco habitaciones de Platón

**Estado:** maqueta visual de revisión. No sustituye ni modifica los niveles jugables, las conversaciones, la vida ni el combate actuales. Son composiciones estáticas con recursos reales; no capturas de una implementación nueva ni animaciones.

[Ver lámina completa](propuesta-cinco-habitaciones.png). Cada habitación está también en su imagen individual de 1280×720.

## Dirección visual

Se vuelve al **New Platformer Pack** de Kenney que aparece en la referencia aprobada: piezas de 64×64, suelos de piedra con borde oscuro, pared azul de bajo contraste y pocos objetos. Las mismas piezas se usan en las cinco salas. Se conserva el arte existente de Sofía, Platón, el prisionero y la linterna. Los escenarios no usan imágenes nuevas generadas por IA.

La iluminación de las maquetas es una superposición técnica de color; no un fondo pintado nuevo de Kenney. Las figuras proyectadas son las siluetas de los objetos disponibles. Los sprites y sus rutas originales se registran en `fuentes.json`.

| Sala | Propuesta y función | Imagen |
| --- | --- | --- |
| A · Entrada por el pozo | La llegada es por arriba. Cámara inferior despejada, linterna en el recorrido y una repisa secundaria con cristales y pinchos. El mapa del pozo puede prolongarse hacia arriba; esta imagen no define la duración ni la distancia de la caída. | [A.png](A.png) |
| B · Sala de los prisioneros | Espacio horizontal silencioso. Tres prisioneros sentados, encadenados y de espaldas a Sofía. Proyección oscura de caballo, soldado y vasija sobre la pared; el fuego está en C, no en B. | [B.png](B.png) |
| C · Fuego y figuras | Se distinguen el foco de fuego, el pequeño soporte de las figuras y sus sombras ampliadas. La parte derecha queda libre para conversar y combatir con el custodio. | [C.png](C.png) |
| D · Camino del ascenso | Rampa continua construida con las dos piezas originales de pendiente larga, sin escalones flotantes. El recorrido principal se plantea para caminar. El techo cercano y sus pinchos afectan a saltos opcionales, no obligan a saltar. La abertura luminosa anuncia E. | [D.png](D.png) |
| E · Salida a la luz | El mismo suelo de piedra se abre al cielo, nubes y colinas del kit aprobado. Pequeños restos de columnas, Platón y el lugar de entrega del pergamino. | [E.png](E.png) |

## Composición

- La piedra clara delimita lo transitable y la pared azul permanece detrás.
- Los cristales están incrustados en paredes o rincones secundarios; no forman una fila de coleccionables flotantes.
- El suelo principal propuesto está en Y=576 para encajar con la rejilla de 64 de este laboratorio; D cambia de altura con una pendiente de 1:2.
- Se omite el HUD en la lámina para evaluar el escenario. Las barras, controles y diálogos existentes se conservarían al aplicar el diseño.
- La geografía permite el regreso narrativo por las cinco habitaciones. No se propone omitir el primer ascenso, el regreso a B ni el segundo ascenso.

Para reproducir la lámina con los recursos locales: `python scripts/render_platon_proposal.py` (Pillow). El script escribe únicamente estas imágenes y su manifiesto, y verifica que el JSON del proyecto jugable conserve su hash.
