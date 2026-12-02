# Plantilla de caverna con pisos uniformes

## Abrir y duplicar

1. Guardar tus cambios actuales en GDevelop antes de cerrar el proyecto; si hay cambios externos y locales a la vez, conservar primero tu versión con Guardar como para compararlas.
2. Volver a abrir **propuesta-platon-parallax.json**.
3. En la lista de escenas, abrir la carpeta **03 · Plantilla editable por pisos**.
4. Abrir **Plantilla_Caverna_Por_Pisos** y utilizar Vista previa de esa escena. La vista previa del proyecto completo sigue empezando en la Tierra.
5. Para crear otro escenario: clic derecho en esta escena → Duplicar → darle otro nombre y editar la copia.

La nueva base usa los materiales Kenney, el parallax y los controles de la caverna aprobada. Los escenarios ya guardados del juego no fueron recolocados: se conservan sus plataformas y su progreso. Esta escena es el punto de partida uniforme para tus próximos diseños.

## Parámetros que debes editar

Abrir **Propiedades de la escena → Variables** y buscar los nombres que empiezan por **Pisos**:

| Variable | Valor inicial | Uso |
| --- | --- | --- |
| `PisosCantidad` | `3` | Elegir 1, 2, 3 o 4 pisos. Para el escenario normal de un piso, poner 1. |
| `PisosAltura` | `720` | Separación vertical entre pisos. Mantener 720 en esta plantilla; otra separación requiere ajustar también los tramos de escalera y la rejilla. |
| `PisosSueloLocal` | `560` | Altura de los pies dentro de la vista de 1280×720. |
| `PisosCaidaInicial` | `1` | 1: Sofía cae por el hueco izquierdo hasta el piso inferior. 0: empieza apoyada en el inferior. |

Los otros campos controlan el funcionamiento. Dejar `PisosOrigenY` en 0 y no editar los campos internos `PisosListos`, cámara o reaparición para cambiar el número de pisos.

**Y aumenta hacia abajo. X es horizontal.** Con los valores estándar:

| Piso, contado desde arriba | Y del suelo |
| --- | --- |
| 1 | 560 |
| 2 | 1280 |
| 3 | 2000 |
| 4 | 2720 |

Fórmula: **Y = 560 + (número de piso − 1) × 720**. Son coordenadas del mapa. Al caminar en cualquiera de esos pisos, la cámara coloca los pies cerca de Y=560 **en pantalla**.

## Cámara y movimiento

En un salto normal la cámara vertical conserva su altura. Al subir por la escalera acompaña a Sofía suavemente, y al caminar en el siguiente piso recupera el mismo encuadre. La caída inicial mantiene su seguimiento; una caída accidental al vacío no arrastra la cámara hacia abajo. No hay zoom automático para mostrar todo el nivel.

A/D o el control táctil mueven a Sofía; Espacio salta. Sobre la escalera, flechas arriba/abajo suben o bajan. Se reutilizan los fotogramas de escalada existentes.

## Editar pisos, plataformas y huecos

- **SueloPiso:** son piezas reales con colisión. Duplicar una pieza del piso que quieras ampliar y moverla horizontalmente. Su variable de instancia `PisoNumero` decide a qué piso pertenece. Su Y se calcula al probar: no arrastrar estas piezas verticalmente para cambiar de piso; cambiar `PisoNumero`.
- Mantener `Desnivel=0` en los suelos principales para conservar la altura uniforme. Para obstáculos, saltos y plataformas intermedias, reutilizar las repisas y objetos de la biblioteca y colocarlos libremente; no todo escalón tiene que ser un piso completo.
- La franja izquierda es el hueco de la caída. `SoloPisoInferior=1` permite que ciertas piezas cierren ese hueco únicamente en el piso más bajo.
- **EscaleraPiso:** sus tramos enlazan pisos. `Conexion=1` une los pisos 1 y 2; 2 une 2 y 3; 3 une 3 y 4. Los tramos que no corresponden a la cantidad elegida se desactivan, incluyendo su colisión.
- La capa **GuiasPisosEditor** y la rejilla de 720 muestran las referencias del diseño estándar. Sus etiquetas no aparecen al jugar. Si cambias la separación estándar, ajustar también la rejilla del editor; la posición física durante la prueba sí usa `PisosAltura`.

Las filas disponibles cubren hasta cuatro pisos. Las piezas de pisos adicionales se ocultan y desactivan en la prueba cuando se elige una cantidad menor. No quedan plataformas invisibles haciendo colisión.

Esta base no escribe misiones, inventario ni decisiones de la partida. Para añadir historia después de duplicarla, vincular sus eventos explícitamente; el número de piso no completa una misión por sí solo. Reiniciar utiliza el nombre de la escena actual, por lo que una copia no debe regresar a la plantilla original.

## Guardado

Guardar el proyecto desde GDevelop conserva la cantidad de pisos, sus parámetros y el diseño. Abrir el archivo desde esta ruta y trabajar siempre sobre esa copia. Para compartir los cambios, guardar el JSON y sus recursos; para actualizar una prueba web, volver a exportar. No ejecutar el generador técnico sobre escenas ya editadas.

## Validación

Exportación HTML5 nativa de GDevelop y compilación TypeScript/Vite correctas. Pruebas de 1, 3 y 4 pisos: altura del suelo, encuadre de pies en Y=560, cámara estable durante el salto y subida/bajada completas por escalera. El ensayo automatizado centra a Sofía sobre la escalera para aislar la mecánica. Los escenarios anteriores se compararon con la copia previa y permanecen intactos. Informes en `pruebas/pisos/`.

Toque emulado en horizontal 932×430: subida, bajada, encuadre de pies, reinicio de esta misma escena y ausencia de escritura de progreso verificados. No se probó en un teléfono físico. Resultado: `pruebas/pisos/toque.json`.
