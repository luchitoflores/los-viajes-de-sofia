# Derrota y reaparición de Sofía

Implementada en las cinco habitaciones de `public/lab/gdevelop/propuesta-platon-parallax.json`.

## Presentación

Animación nativa **Derrota**, con seis poses: sorpresa, rodillas que ceden, arrodillada, caída lateral, tumbada y reposo. No es una imagen girada ni una escala que aplasta al personaje. Se reproduce una vez, mantiene brevemente la última pose y se desvanece antes de reaparecer.

Recursos en `public/lab/gdevelop/assets/sofia-derrota/`: hoja original `hoja-derrota-v1.png`, seis fotogramas `derrota-00.png` a `derrota-05.png` y medidas en `alineacion.json`. Arte generado con la herramienta integrada `image_gen`, usando `assets/sofia-0.png` como referencia. La extracción y alineación técnica usan una escala común para todas las poses y el mismo anclaje de suelo Y=304 que los sprites existentes. El tamaño del personaje vivo se restaura al reaparecer.

## Comportamiento reutilizable

- Pinchos, caída fuera del escenario o `Sofia.Vida <= 0` inician el estado `EstadoDerrota=1`.
- Se desactiva temporalmente el controlador de plataformas y se bloquean los controles, cambios de sala y recogidas durante la derrota. La iluminación y el escenario siguen animados.
- `DuracionDerrota=1.15` determina la espera total. La animación avanza cada 0,12 segundos y no se repite.
- `RespawnX` / `RespawnY` conservan los puntos seguros anteriores de cada habitación. Al terminar se restaura vida, tamaño y control, con 0,65 segundos de gracia.
- La cámara se coloca en el punto seguro sin recorrer verticalmente la habitación. Los objetos recogidos y las banderas globales no se reinician; no se recarga la escena.

Los eventos aparecen como grupos **SOFIA - derrota por vida** y **SOFIA - derrota y reaparicion**. Se pueden ajustar desde GDevelop, sin JavaScript. Aplicación reproducible: `scripts/apply_sofia_defeat.py`, como último paso después de los scripts de distribución, iluminación y navegación.

Prueba: `tests/browser_gdevelop_sofia_defeat.py`. Comprueba contacto real con pinchos, caída real fuera de A, un caso controlado de vida cero, avance de fotogramas, bloqueo de movimiento, reaparición, recuperación de tamaño/vida y conservación de la linterna recogida. Los fotogramas se registran en el callback nativo del motor para evitar que la codificación de capturas ralentice la animación. Informe y captura de reaparición en `derrota-sofia/`.

La vista previa `assets/sofia-derrota/derrota-vista-previa.gif` reproduce los seis archivos que usa la animación; es una vista previa de recursos, no una grabación de pantalla. `tests/browser_gdevelop_defeat_pointer.py` verifica además clic y toque emulado después de reaparecer; no sustituye una prueba en teléfono físico.

## Árboles del exterior

Los pinos activos de E (`PinoMockup`) son `treePine.png`, de **Kenney / Background Elements Remastered**, copiado a `assets/propuesta-platon-v2/treePine.png`. El templo y los cristales son recursos generados para el proyecto; no se atribuyen al paquete Kenney.
