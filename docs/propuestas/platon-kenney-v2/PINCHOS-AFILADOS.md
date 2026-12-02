# Pinchos más afilados de Kenney

Se encontraron alternativas locales en **Abstract Platformer**, **Jumper Pack** y **Platformer Pack Remastered**. Se eligió `Platformer Pack Remastered/Tiles/spikes.png`: tres puntas triangulares de metal con caras claras/oscuras que combinan con la piedra existente. No fue necesario generar arte nuevo.

Recurso instalado, sin repintar: `public/lab/gdevelop/assets/kenney-trampas/pinchos-metal-puntiagudos.png`. Procedencia en el archivo `fuente.json` de esa carpeta.

La imagen original mide 128×128 y sus puntas ocupan la mitad inferior. Antes se estiraba una tira redondeada a 96/128 de ancho por solo 32 de alto, dejando unos 16 de altura visible. Ahora la escala es uniforme: 48 de altura visible en A y 64 en D. Se conservan la anchura de cada trampa y su apoyo sobre el suelo.

La colisión utiliza tres polígonos triangulares, ligeramente interiores a las cuchillas visibles. La mitad transparente superior no causa daño. Se mantienen los mismos eventos de derrota y los puntos seguros de reaparición.

Aplicación reproducible: `scripts/apply_sharp_kenney_spikes.py`, después de los scripts de distribución y pulido. La prueba existente `tests/browser_gdevelop_sofia_defeat.py` sigue cubriendo contacto con pinchos, animación y recuperación.
