# Mundos y caverna Kenney integrados

## Archivo único para jugar y editar

Abrir `propuesta-platon-parallax.json` con `Abrir-editor-GDevelop.cmd`. Empieza en la Tierra; toca la nave, elige Platón y espera el vuelo y aterrizaje. En la superficie puedes conversar con Platón y tocar la cueva para entrar al escenario A aprobado. No se han reemplazado sus materiales, geometría, luz, animaciones ni parallax.

Las superficies y los viajes conservan su controlador compartido existente. Las cinco habitaciones utilizan eventos nativos de GDevelop; el pequeño puente de guardado reutiliza la misma partida del controlador de mundos, no crea otra partida paralela.

## Recorrido

- A: caída inicial, recogida de linterna y paso caminando a B. El portal permite regresar al planeta.
- B: tocar al prisionero hace que Sofía se acerque y converse. Todavía no lo libera sin la llave.
- C: conversar con el encapuchado explica la proyección de sombras. Al terminar comienza el combate. F dispara, ↓/S agacha y ↑/Espacio salta. El custodio dispara, hay impactos y daño; al vencerlo se obtiene la llave.
- B al regresar con la llave: la conversación ofrece salir o esperar. La decisión de salir marca la liberación y habilita al compañero.
- D y E: se conserva el ascenso diseñado. El primer diálogo con Platón invita a regresar; al volver a B se decide quedarse o salir de nuevo. El cierre posterior con Platón registra la misión y el pergamino en el inventario compartido.
- Los portales de A y E vuelven a la superficie, desde donde puede usarse la nave. Los pasos entre habitaciones siguen siendo caminando y bidireccionales. Se mantienen sin restricciones nuevas de recorrido.

La tecla O ya no modifica el zoom de los interiores. Se retiraron los botones de saltar de un nivel de prueba a otro. La cámara mantiene el encuadre de juego y no sigue las caídas accidentales al vacío.

## Editar los textos

En los eventos de B, C o E abrir el grupo **HISTORIA · diálogos Yarn e interacción NPC**. La acción de carga usa **`dialogues/caverna-kenney.yarn.json`**: abrir su lápiz en GDevelop para editar los nodos y ramas en Yarn. No es YAML. Cada turno es una línea con el nombre del personaje; las opciones enlazan nodos.

Los resultados `rescate`, `decision` y `combate` están conectados a eventos nativos. Conservar sus nombres si solo se cambian textos. Un nuevo resultado exige conectar su condición y acción; no basta con escribir un nombre. Enter avanza una línea; las decisiones se eligen con clic, 1/2 o Tab y Enter. El cuadro conserva un tamaño fijo, sin scroll ni botones auxiliares.

## Biblioteca Kenney

Abrir **`biblioteca-kenney/catalogo.html`**. Tiene filtros de tipo, temática y paquete, búsqueda, medidas y miniaturas que abren el archivo original. También están los índices JSON/CSV para Codex. Las 48.192 imágenes están verificadas como archivos existentes. La clasificación es por nombre y paquete: los archivos numerados se marcan para revisión visual. No se movieron ni duplicaron los originales de `tile/kenney-main`.

## Seguridad del trabajo del autor

La base visual anterior a esta integración se conserva en `archivo/base-aprobada-antes-de-integrar.json` (respaldo técnico; restaurar en la raíz si se necesita abrirlo con las rutas de assets). No volver a ejecutar `integrar-aventura.py` después de editar la aventura sin revisar y respaldar, porque recompone desde esa base. Las futuras ediciones se hacen sobre el archivo integrado. Los demás proyectos quedan como ejemplos o archivo, no como versiones que haya que sincronizar.

`Probar-GDevelop.cmd` abre la exportación HTML5 local. Después de editar en GDevelop hay que volver a exportar para actualizarla. La publicación web prepara los datos del archivo principal antes de compilar.

## Validación de esta integración

Se conserva la geometría de las cinco habitaciones por comparación de suelos, repisas, rampas y pinchos con la base aprobada. Las rutas locales de recursos y las conexiones literales de escenas son válidas. Exportación nativa de GDevelop y compilación TypeScript/Vite correctas.

El catálogo se verificó desde archivo local sin servidor: búsqueda, filtros y carga de miniaturas originales. `pruebas/catalogo-validacion.json` registra el resultado.

La prueba móvil es toque emulado a 932×430, no un teléfono físico. Para el portal E se usa una vista previa de esa escena después del rescate; no equivale a haber jugado de nuevo todo el ascenso D. Los informes del recorrido de escritorio y de las mecánicas por toque están en `pruebas/integracion/`.

**Resultado final:** recorrido real Tierra → vuelo/aterrizaje en Platón → entrada A → recogida de linterna → B → C → conversación, disparos, daño, esquiva y llave → regreso a B y liberación mediante decisión explícita. Portal de E comprobado con una vista previa de esa escena, caminando hasta el portal y volviendo a la superficie con el progreso conservado. Sin errores de ejecución. Las mismas mecánicas de rescate se verificaron con toque emulado. No se repitió todo el recorrido de plataformas de D: su geometría se conserva y se comparó con la base aprobada.

## Monedas y conversaciones — 30 de noviembre de 2026

Esta mejora está en las cinco escenas originales `Propuesta_Platon_*`, dentro de la carpeta **02 · Caverna Kenney aprobada**, en `propuesta-platon-parallax.json`. La escena aparte de pisos no sustituye a estas habitaciones.

Hay 21 monedas Kenney: A=4, B=3, C=3, D=6 y E=5. Se recogen al tocarlas con Sofía, con contador y un aviso de 2,5 segundos. El inventario de la superficie reúne el total bajo «Monedas de la caverna». Cambiar de habitación o recargar conserva las monedas recogidas usando la partida existente.

Para añadir otra: duplicar `MonedaKenney`, colocarla sobre una zona alcanzable y editar sus variables de instancia: `Id` debe ser único, `Valor` indica cuánto suma y `BaseY` debe coincidir con su nueva Y (el suave movimiento usa esa referencia). Un ID repetido representa la misma moneda guardada. La lógica compartida está en los eventos externos **MonedasCaverna**; no copiar otro sistema de guardado.

Tocar al prisionero principal o a los otros tres prisioneros inicia el acercamiento y su diálogo. El custodio y Platón conservan las ramas existentes. Enter y E permiten iniciar estando cerca del prisionero principal, el custodio o Platón y avanzar los textos; clic/toque en el cuadro también avanza. Las decisiones mantienen sus opciones explícitas. Los textos están en `dialogues/caverna-kenney.yarn.json`, editable desde la acción de carga de Yarn en GDevelop.

Después de cambios externos: conservar primero cualquier edición sin guardar con «Guardar como», cerrar y reabrir el JSON principal. Una vista previa antigua debe cerrarse y volver a iniciarse; actualizar el archivo no actualiza una vista previa ya abierta.

Validación de escritorio en `pruebas/monedas-dialogos/validacion.json`. Incluye conversaciones por clic, custodio con E, Platón en E, contador, inventario, persistencia tras cambiar de habitación y recargar. Las pruebas usan un perfil de navegador aislado, sin modificar la partida del autor.

La misma validación pasó con toque emulado a 932×430 (`pruebas/monedas-dialogos/toque/validacion.json`), sin errores de ejecución. No se probó en un teléfono físico.
