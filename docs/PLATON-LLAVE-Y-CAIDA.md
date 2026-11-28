# Platón: encapuchado, llave y entrada por caída

Actualización implementada el 28 de noviembre de 2026 en Phaser. No modifica la plantilla GDevelop.

## Recorrido actual

1. Entrar desde la superficie a A muestra a Sofía cayendo unos 400 px hasta su suelo. Se usa la animación existente de caída y la gravedad compartida. Se bloquea el movimiento hasta aterrizar. El pensamiento de llegada espera al aterrizaje. No se aplica al cargar una partida dentro de A, regresar de B o probar el editor.
2. El fondo nuevo elimina la antigua entrada lateral y muestra un pozo alto sin escalera. El portal independiente de A permite volver a Platón para conservar la misión existente de la linterna; no simula escalar el pozo. La búsqueda de linterna y el permiso de Platón siguen funcionando.
3. En C se toca al encapuchado. Pasar cerca no inicia el diálogo. E/Enter cerca sirven de alternativa. La conversación explica que fuego y figuras producen las proyecciones y que el encapuchado quiere mantener a los prisioneros encadenados para conservar su poder. Es ficción didáctica, no una cita ni una figura atribuida al mito original.
4. Completar la conversación inicia el combate existente. F/Pulso o el control móvil mantienen su funcionamiento. La victoria concede llave_caverna_obtenida y el objeto llave-caverna en Inventario; hablar o perder no da la llave.
5. Volver a B, conversar para obtener consentimiento y tocar las cadenas. Exigen tanto prisionero_acepta como llave_caverna_obtenida. El prisionero se incorpora y continúa el recorrido anterior. Los ascensos, regreso obligatorio, decisiones, cierre y premios posteriores se conservan.

Los puntos examinables de fuego, caballo, vasija, figura y muro, más el pergamino provisional sin comportamiento, se retiran de la sala C. Sus ilustraciones siguen en el fondo. Los textos/acciones antiguos se conservan como compatibilidad, sin formar parte de la ruta nueva.

## Datos y compatibilidad

Contenido en public/worlds/plato.json. public/worlds/plato-combat.json incluye el parche para borradores anteriores; src/worlds/plato-rescue.ts aplica una sola vez los cambios conocidos y conserva geometría, combates personalizados y conversaciones ajenas al tramo sustituido. Los guardados con victoria anterior o avance posterior a la liberación reciben su llave. Haber comprendido las sombras en el diálogo nuevo no equivale a haber ganado el combate.

El motor añade dos propiedades reutilizables: Interior.entryFall.height y Reward.items. La caída solo se activa al entrar desde superficie mediante una interacción nueva; no altera la aparición apoyada de los datos ni el guardado. CombatEncounter.trigger=interact exige una interacción explícita; el valor ausente mantiene la compatibilidad de los encuentros anteriores. La llave persiste con el inventario compartido existente.

## Arte

public/assets/cave-entry-shaft.png, editado con image_gen a partir del fondo anterior, que se conserva. Instrucción: conservar el estilo y suelo continuo a la misma altura, columnas, ánforas y pasillo derecho; sustituir completamente la puerta exterior izquierda por roca infranqueable; añadir un pozo vertical que continúa fuera de imagen arriba con luz cenital; sin personaje, texto, escalera ni salientes para volver a subir. El fondo mantiene backgroundGround=420 (rejilla de referencia 540) para apoyar el suelo en Y=560.

## Validación

Pruebas de datos, recompensa real y restauración, consentimiento, migración y caída: tests/plato-rescue.test.mjs. Recorrido real con clic/toque, conversación, combate, llave, liberación y recarga: tests/browser_plato_rescue.py. Entrada real desde el planeta, aterrizaje, muro sin salida y portal: tests/browser_plato_fall.py. Los navegadores usan perfiles aislados, sin tocar la partida del autor; móvil es emulación, no teléfono físico.

Resultado comprobado: 141 pruebas automatizadas correctas; compilación TypeScript/Vite correcta (aviso habitual de tamaño de bundle). Recorrido y caída pasaron en Chrome de escritorio y viewport móvil con toque emulado. Evidencia: VALIDACION-PLATON-LLAVE-CAIDA.json y capturas docs/images/plato-entrada-caida.png, plato-llave-rescate.png. No se probó en teléfono físico.
