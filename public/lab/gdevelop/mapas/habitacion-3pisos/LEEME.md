# Tu Habitación de tres pisos, integrada

El mapa está cargado en **Laboratorio_Mapas_Universal**, carpeta **04 · Laboratorio de mapas**, dentro del proyecto `../../propuesta-platon-parallax.json`.

## Qué archivo abrir

- **En GDevelop:** abrir el proyecto principal y ejecutar Vista previa de esa escena. La vista previa del proyecto completo sigue empezando en la Tierra.
- **En Tiled, opción directa recomendada:** abrir `habitacion-3pisos.json`. Es tu mapa convertido, con un atlas único y clases de colisión. Guardar ese JSON conserva la conexión con GDevelop. No es necesario pintar encima del PNG.
- **Tu TMX original:** está conservado en `originales/Habitación_3Pisos.tmx`, con todos los TSX e imágenes que necesita. El archivo del Escritorio no se modificó.
- `referencia.png` conserva la imagen que adjuntaste; no se usa como terreno jugable.

El mapa tiene **60×48 tiles de 64 píxeles: 3840×3072**. El empaquetado conserva las 2880 celdas, posiciones y giros del TMX. Los 13 tiles utilizados se empaquetaron en `habitacion-3pisos-atlas.png` para importarlos en GDevelop. No se aplanó el escenario a una imagen.

## Colisiones y recorrido

Piedra y paredes usan la clase `suelo`; plataformas flotantes, `plataforma`; pinchos, `peligro`. Las dos piezas inclinadas tienen polígonos que siguen su pendiente; se conservan los giros horizontales. Los pinchos del techo conservan su giro de 180 grados.

Sofía empieza en **X=352, Y=32**, cae por el hueco izquierdo y aterriza en **Y=2880**. La cámara sigue esa caída inicial y mantiene los pies cerca de Y=560 en pantalla al caminar. El recorrido de prueba sube a las plataformas de **Y=2624 y Y=2368**. La repisa pequeña de Y=2048 se conserva; no se verificó un recorrido completo hasta ella.

La rampa original empieza con un escalón de **32 píxeles**: entra con un salto. No se añadieron tiles para cambiar ese diseño. El salto ahora se configura en las variables globales **FisicaSofia**, compartidas por los interiores nativos. La altura inicial es 300 píxeles y el tiempo en el aire 0,8 segundos. Ver `../../FISICA-SOFIA.md`; no ajustar el comportamiento por habitación.

Este mapa no trae escaleras. Las flechas arriba/abajo siguen disponibles en la plantilla, pero necesitas tiles de clase `escalera` si después quieres usarlas aquí.

Se colocaron algunos recogibles, dos checkpoints y dos NPC de prueba en GDevelop, sobre el mapa. Puedes moverlos o eliminarlos desde ese editor. No provienen de una capa de objetos del TMX. La llave se conserva como recogible de prueba; tu mapa no incluye una puerta que la necesite.

Los suelos manuales anteriores del laboratorio estaban interfiriendo con la caída. Se apartaron de esta escena y se conservaron en `solidos-anteriores-del-laboratorio.json` y en el respaldo `../../archivo/antes-importar-habitacion3pisos.json`. No se borraron otras escenas ni recursos.

## Si prefieres seguir editando tu TMX

Desde la carpeta `sofia_gdevelop`, ejecutar:

```powershell
python herramientas/importar-habitacion3pisos.py --source "mapas/habitacion-3pisos/originales/Habitación_3Pisos.tmx"
```

O bien pasar la ruta de tu TMX del Escritorio. La herramienta actualiza el atlas y JSON del mapa. Cuando ya está vinculado, conserva las posiciones de los NPC, los objetos y las demás ediciones de GDevelop. Guarda primero tus cambios del editor. Si editas directamente el JSON convertido, no reimportes un TMX antiguo encima de él.

La clasificación inicial corresponde a los tiles usados en este mapa; si incorporas otros tipos de tiles, revisa sus clases y máscaras en Tiled. Las clases y polígonos se pueden editar directamente en el JSON convertido desde la interfaz de Tiled.

## Prueba

A/D: mover. Espacio: saltar. S: agacharse. E/Enter o Hablar cerca de un NPC: conversar. F2 o Colisiones: mostrar las máscaras reales. En celular están los botones táctiles equivalentes.

Cerrar una vista previa antigua y volver a iniciarla tras actualizar el mapa. Si el proyecto estaba abierto mientras se incorporaban cambios externos, conservar cualquier edición pendiente con Guardar como y reabrir el proyecto principal.

Los checkpoints e inventario del laboratorio son temporales; no escriben tu partida de Platón. Los informes están en `../../pruebas/habitacion3pisos/`. Las pruebas táctiles son emuladas, no realizadas en un teléfono físico.
