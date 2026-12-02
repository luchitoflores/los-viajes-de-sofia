# Pulido visual y recorrido de ida y vuelta

Cambios aplicados a `public/lab/gdevelop/propuesta-platon-parallax.json`.

- El soldado y su sombra usan `assets/caverna-luz-v1/soldado-palo-v2.png`, con el palo unido al cuerpo. La imagen anterior permanece conservada.
- La linterna de A usa `assets/caverna-luz-v1/linterna-v2.png`: reflector ancho, asa superior y botón, sin gatillo ni empuñadura inferior.
- B conserva una oscuridad ambiental suave incluso con la linterna apagada. `OscuridadAmbiente=175` deja aproximadamente un tercio de la luminosidad original. Dos máscaras de foco se ajustan para que encender la linterna no oscurezca más el resto de la sala.
- Linterna y pergamino oscilan cuatro unidades arriba/abajo, con halo y destello Kenney orbitando alrededor. La posición base se captura al iniciar para respetar su colocación en el editor. Ambos efectos se ocultan al recoger el objeto y al regresar a una sala con el objeto ya recogido.
- Se retira `CieloDelUmbral`: el último tramo de D conserva el fondo y el techo de caverna hasta el borde, sin un rectángulo claro superpuesto.

## Navegación temporal sin requisitos narrativos

El recorrido es lineal y bidireccional: **A ↔ B ↔ C ↔ D ↔ E**. Cruzar un borde lleva al borde correspondiente de la habitación contigua. Los controles Anterior/Siguiente usan la misma llegada; no conectan circularmente E con A. Las conexiones no exigen misiones, recogidas ni conversaciones.

La entrada pendiente guarda posición y orientación antes del cambio de escena y se aplica antes de colocar la cámara. Al regresar a A desde B se llega al extremo derecho del suelo; no se repite la caída inicial. El regreso de E coloca a Sofía en el apoyo superior de D. Los obstáculos y desniveles continúan siendo parte del recorrido; no se sustituyen por teletransportes entre plataformas.

Aplicación reproducible, como último paso tras los scripts de distribución e iluminación: `scripts/apply_proposal_polish_and_navigation.py`.

## Recursos y pruebas

Los dos recursos nuevos se crearon con la herramienta integrada `image_gen`; los prompts están en `prompts-pulido.json`. El destello reutiliza `Particle Pack/PNG (Transparent)/star_04.png` de Kenney. No se redibujaron el templo, los cristales, el fuego ni las demás figuras aprobadas.

Prueba de aceptación: `tests/browser_gdevelop_polish_return.py`, con teclado real en Chrome. Comprueba las dos recogidas animadas y que el brillo desaparece; recorre A–E y vuelve por las plataformas de D, C y B hasta el inicio de A. Capturas, GIF e informe en `pulido-y-regreso/`. No es una prueba en teléfono físico.
