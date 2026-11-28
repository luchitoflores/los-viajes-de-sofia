# Escalada integrada · Sofía

Los seis PNG climb-00 a climb-05 están extraídos y alineados a lienzos de 280 × 314, origen (140,304), altura visible de 240 px como Idle. Se conserva la máscara física de Idle/Walk en todos los fotogramas. La hoja original permanece intacta.

La animación Climb se incorpora a los tres laboratorios. El comportamiento nativo PlatformerObject decide cuándo está en una escalera. El fotograma depende de mod(floor(abs(Sofia.Y())/16),6): se detiene al detenerse y recorre las poses al revés al bajar. No hay eventos JavaScript. Fuera de escalera se recuperan Idle/Walk. La escala de la instancia no cambia.

Ajusta el divisor 16 en el último evento del grupo Movimiento nativo y controles para cambiar la cadencia por distancia. alignment.json registra recortes, lienzo y anclaje. La hoja original y atlas.json se conservan como fuente.

Arte original generado mediante image_gen con assets/sofia-0.png como referencia: seis poses consecutivas subiendo una escalera vertical, traje crema y verde azulado, mochila y pañuelo naranja, estilo ilustrado y fondo transparente. Hoja de tres columnas y dos filas sin escalera ni decoraciones. El procesado posterior solo recorta, escala y alinea los fotogramas.
