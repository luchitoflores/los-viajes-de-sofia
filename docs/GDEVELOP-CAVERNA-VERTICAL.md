# Demo: caverna vertical y caída

Abrir `public/lab/gdevelop/plantilla-plataformas.json` en GDevelop. En el gestor del proyecto: **02 Laboratorios de diseño → Laboratorio_Caverna_Vertical → Vista previa**. También está disponible desde el planeta con **Probar caída y caverna vertical**.

Sofía entra cayendo por un pozo hasta la sala inferior. Camina hacia la derecha, alinéate con la escalera y mantén ↑ para subir. En la galería superior camina hacia la derecha hasta el portal y pulsa E / Enter / Usar para volver al planeta. En pantalla táctil están disponibles mover, subir, bajar y usar.

El mapa mide 2400 × 2160; no es una secuencia de imágenes. Suelos, plataformas y una escalera conectan las alturas dentro de una misma escena. La gravedad y las colisiones son comportamientos nativos. La cámara sigue X e Y con límites y las capas del fondo se desplazan a velocidades diferentes. No hay eventos JavaScript ni un motor nuevo.

Para editar: mueve o redimensiona SueloRoca, PlataformaAncha y EscaleraPintada en el lienzo. Las variables AnchoMundo y AltoMundo delimitan la cámara. El grupo de eventos de cámara define los factores de parallax. Los fondos ilustrados son decoración: no generan colisiones por sí solos.

La caída no causa daño; hay suelo continuo abajo, límites laterales y recuperación de seguridad si se cae fuera del mapa. Se reutilizan Idle/Walk existentes: no se ha creado una animación específica de caída ni de escalada. La escena original de sombras sigue intacta. Esta demo no modifica las misiones ni partidas de Phaser.

La escalera tiene una zona física continua y tramos visuales repetidos para no estirar el dibujo. Edita EscaleraPintada para la colisión y TramoEscaleraVisual para el aspecto. Las pruebas de navegador usan teclado para recorrer el mapa y toque emulado para Usar; no equivalen a una prueba en teléfono físico.

Validación: 138 pruebas automatizadas y compilación TypeScript/Vite correctas. Recorrido con teclado verificado en Chrome: caída, aterrizaje, ascenso y regreso por Enter. No existe aún animación propia para escalada o caída.

También pasó el recorrido con teclado en viewport móvil horizontal y el regreso con toque emulado sobre Usar, sin errores JavaScript. Evidencia: public/lab/gdevelop/VALIDACION-CAVERNA-VERTICAL.json. No se probó en un teléfono físico.
