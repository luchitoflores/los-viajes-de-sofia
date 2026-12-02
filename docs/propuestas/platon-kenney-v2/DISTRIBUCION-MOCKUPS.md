# Distribución según los cinco bocetos del autor

Esta revisión solo redistribuye la propuesta nativa `propuesta-platon-parallax.json`. Conserva el archivo canónico, los controles, las interacciones y los PNG aprobados del templo y los cristales. No genera arte nuevo.

| Boceto | Distribución aplicada |
| --- | --- |
| 1 · Caída | Pozo abierto a la izquierda, techo irregular, tres apoyos separados en el fondo, trampa central y repisas superiores; la linterna queda en la repisa alta. |
| 2 · Prisioneros | Piso horizontal despejado; cuatro prisioneros agrupados bajo las sombras de caballo, vasija y soldado. El fuego no está en esta habitación. |
| 3 · Proyecciones | Caballo, vasija y soldado ordenados sobre pedestales; sombras grandes detrás; fuego y NPC a la derecha. Se retira la pasarela elevada que confundía la composición. |
| 4 · Ascenso | Repisas suspendidas en varios niveles, dos apoyos secundarios y grupos de pinchos sobre el piso inferior. Se retiran las columnas macizas bajo las plataformas. El apoyo final conserva la salida a la derecha. |
| 5 · Exterior | Entrada a la izquierda a la misma cota que D, árboles en el recorrido, montañas al fondo y una rampa corta hacia la terraza plana. Platón y el templo se sitúan a la derecha. |

El templo usa la misma imagen completa en mármol crema; los grupos de cristales usan el PNG aprobado, sin modificarlo. Las montañas y los pinos son recursos Kenney ya disponibles localmente (`Background Elements/Flat/pointy_mountains.png` y `Background Elements Remastered/treePine.png`), no imágenes nuevas generadas.

La conexión D–E sigue en Y=448 a ambos lados. Solo después de entrar en E aparece una rampa visible que sube 64 unidades hasta la terraza Y=384; se puede caminar por ella. El regreso a D se hace por el mismo borde izquierdo, sin buscar un acceso fuera de pantalla.

Las repisas del ascenso mantienen saltos de 128 unidades de desnivel y huecos de 128 unidades. La cámara conserva el zoom cercano y su anclaje al suelo. Los IDs de las cinco escenas se mantienen.

B y C usan un ancho de 1280 para que las figuras, las sombras y los personajes se lean juntos en una pantalla, como en los dibujos. Sus pasos derechos se actualizan al mismo ancho, conservando el avance caminando. A, D y E conservan su espacio de desplazamiento y la cámara cercana.

Validación: el recorrido de A con recogida mediante Enter, los siete saltos de D, la ida y vuelta D–E y la rampa exterior pasaron con teclado real en Chrome. Tras ajustar el encuadre de B/C se verificaron de nuevo sus pasos caminando. Resultados y capturas nativas en `mockups-autor/`. No es una prueba en teléfono físico.

Aplicación reproducible: `scripts/apply_plato_hand_mockups.py`. Guarda una copia anterior en `artifacts/propuesta-before-hand-mockups.json` y comprueba que la aventura canónica y los dos PNG aprobados no hayan cambiado.

## Cámara al cambiar de habitación

La entrada de cada escena inicializa la cámara directamente sobre la posición real de llegada antes del primer fotograma. El regreso de E a D resuelve primero la posición junto a la salida y después el encuadre. Así no se interpola desde el centro predeterminado de la escena ni se barre verticalmente la habitación. El seguimiento suave se conserva para los cambios de piso durante la exploración y para la caída inicial de A.

Corrección reproducible: `scripts/fix_proposal_camera_entry.py`. Prueba: `tests/browser_gdevelop_camera_entry.py`, que registra los primeros doce fotogramas de las entradas y del regreso D–E.
