# Controles y disparos del laboratorio GDevelop

Proyecto activo: `public/lab/gdevelop/kenney-5-niveles.json`. Reabrir el proyecto si estaba cargado en GDevelop. No modifica Phaser. El perfil se aplica a las nueve pruebas y a las cinco habitaciones de Platón.

| Acción | Teclado | Toque |
| --- | --- | --- |
| Moverse | A/D o flechas laterales | Controles existentes; en la aventura, tocar terreno |
| Saltar | Flecha arriba o Espacio | Saltar |
| Agacharse | Mantener flecha abajo o S | Mantener Agacharse |
| Disparar | F, mantenida para repetir | Disparar |
| Conversar/avanzar | Enter | Personaje y panel de diálogo |

En una escalera, la flecha arriba conserva Subir y no fuerza un salto. Espacio sigue disponible como salto nativo. Agacharse utiliza las poses existentes con el mismo tamaño y pies; cambia su máscara de colisión, reduce la velocidad y comprueba el espacio sobre la cabeza antes de recuperar la postura. No aplasta ni estira el sprite.

El disparo visual se puede probar fuera del duelo; los prisioneros no reciben daño. Durante las conversaciones los controles y disparos se bloquean. El daño al custodio y sus disparos solo están activos en combate, después de conversar. Los disparos rápidos y mantener F funcionan con la misma cadencia de 0,28 s. Enter se reserva para los diálogos; Espacio para saltar.

Pulsos azules para Sofía y ámbar para enemigos, con fotogramas de brillo, destello de salida e impacto breve. Chocan con el escenario. El custodio utiliza una pose nativa Kenney al disparar. Sofía conserva su arte: los efectos acompañan su mano/postura, sin prometer una nueva animación corporal de disparo.

El grupo **CONTROLES - salto, postura y disparo reutilizable** contiene la configuración nativa de cada escena; no hay JavaScript. `Agachada`, `CabezaBloqueada`, `SensorCabeza` y `SolidosParaCabeza` controlan postura y espacio disponible. Los objetos Rayo, Boca e Impacto contienen las apariencias, fotogramas y vida del efecto; los eventos definen cadencia, velocidad y daño. Los efectos proceden de Kenney Particle Pack, con licencia y fuentes en `assets/combate-sofia/`.

Prueba de navegador: `tests/browser_gdevelop_combat_controls.py`; requiere exportar C a `engine-comparison/build-combat-controls`. Verifica ambos saltos, postura sin mover los pies, disparo de práctica, daño de pie, esquiva agachada y llave al vencer.
