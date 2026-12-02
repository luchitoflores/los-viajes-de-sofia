# Añadir recogibles y puertas desde GDevelop

Abrir `propuesta-platon-parallax.json`. Estas instrucciones corresponden a las **superficies de los planetas** del motor compartido. La caverna Kenney conserva sus eventos nativos específicos de linterna, llave, rescate y conversaciones; estas variables no añaden por sí solas una interacción nueva a una escena nativa que no use ese controlador.

## Distribuir objetos

Abrir la escena `plato` y arrastrar los elementos alrededor del planeta. Al probar, el motor obtiene su ángulo desde esa posición, los orienta y apoya sus pies/base en el radio del suelo. `AlturaSuperficie = 0` los deja apoyados; un valor positivo los eleva. El círculo físico usa las variables de escena `CentroX`, `CentroY` y `Radio`, coherentes con la imagen.

Sofía y los personajes ahora rotan alrededor del apoyo de los pies. El planeta es más amplio, la decoración más pequeña y los puntos importantes están más separados. La altura visible de Sofía y los NPC se conserva proporcionalmente.

## Crear un objeto que se recoge

1. En la escena `plato`, buscar **Mapa_scroll** en el panel de objetos. Clic derecho → **Duplicar** y nombrar el nuevo objeto, por ejemplo **LlaveTemplo**.
2. Arrastrarlo desde el panel a la escena, junto a la superficie. Puedes cambiar su imagen con el editor de animación de GDevelop. Si cambias de imagen, revisar en sus puntos que **origen y centro de rotación** estén juntos en el apoyo inferior.
3. Abrir **Variables** del objeto o de su instancia y configurar:

| Variable exacta | Valor de ejemplo | Para qué sirve |
| --- | --- | --- |
| `Id` | `llave_templo_01` | Identificador estable y único. Dar otro Id a cada recogible distinto, también si duplicas instancias del mismo objeto. |
| `Tipo` | `objeto` | Se conserva al duplicar el pergamino. |
| `Nombre` | `Llave del templo` | Nombre que aparecerá al recoger y en el inventario. |
| `Descripcion` | `Abre la puerta del templo.` | Explicación que verá el jugador. |
| `Recogible` | verdadero | Activa la recogida. |
| `UnaVez` | verdadero | Desaparece después de recogerlo y se conserva en el guardado. |
| `Otorga` | `llave_templo` | Marca de progreso que entrega. Una puerta puede exigirla. |
| `AlturaSuperficie` | `0` | Base apoyada en el planeta. |

No necesitas editar el JSON de `Acciones` para esta recogida sencilla. Toca el objeto: Sofía se acerca, lo recoge, aparece **«Recogiste Llave del templo. Abre la puerta del templo.»** y el aviso se oculta después. **I / Inventario** permite consultar lo recogido.

Para probar sin modificar la aventura, duplicar primero la escena. Los cambios de variables durante una vista previa no escriben el diseño del proyecto.

## Crear una puerta bloqueada

1. Duplicar un acceso existente como **Mapa_temple**, darle un nombre y un `Id` propios y colocarlo en la superficie.
2. En sus variables, conservar `Tipo = entrada`.
3. Configurar los siguientes campos:

| Variable exacta | Ejemplo |
| --- | --- |
| `Nombre` | `Puerta del templo` |
| `Destino` | `plato__agora` |
| `Requiere` | `llave_templo` |
| `Bloqueo` | `La puerta está cerrada. Busca la llave del templo.` |
| `LlegadaX` | `120` |

`Destino` debe coincidir con el nombre real de una escena del proyecto. `Requiere` debe coincidir **exactamente** con `Otorga` de la llave. Antes de recogerla se muestra el mensaje de bloqueo y Sofía permanece en el planeta; después permite entrar. Dejar `Requiere` vacío crea un acceso libre.

No se han bloqueado las puertas canónicas para demostrarlo: se verificó con una configuración temporal en vista previa. La prueba recorrió la superficie, recogió un pergamino, intentó abrir un acceso bloqueado, recogió una llave y entró. Se comprobó con clic y toque emulado, no en teléfono físico. Informe: `pruebas/superficies/validacion.json`.

## Guardar

Guardar el proyecto en GDevelop conserva objetos, posiciones, variables e imágenes. El botón Guardar durante el juego conserva el progreso del jugador. Son dos guardados distintos. Volver a exportar HTML5 para actualizar `Probar-GDevelop.cmd` después de cambiar el diseño.
