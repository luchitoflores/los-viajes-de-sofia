# Proyecto GDevelop vigente

- Trabajar en `propuesta-platon-parallax.json`: mundos y cinco habitaciones Kenney aprobadas integrados. Preservar escenas, geometría, animaciones, luz y parallax. No sustituirlo por las fuentes históricas ni por `plantilla-sofia.json`.
- Ver `AVENTURA-INTEGRADA.md` antes de modificar el flujo. Los textos nuevos de la caverna están en `dialogues/caverna-kenney.yarn.json`, con efectos en eventos nativos.
- Para arte Kenney: consultar `biblioteca-kenney/resumen.json`, los índices `tipos/` y `temas/`, y buscar en `catalogo.csv`. Abrir miniaturas en `catalogo.html` y verificar la imagen antes de elegirla. No adivinar el contenido de `tile_0000`; esos casos requieren revisión visual. Las rutas fuente están bajo `../tile/kenney-main/`; no mover los originales.
- No reejecutar `herramientas/integrar-aventura.py` o los generadores históricos sobre ediciones del autor sin respaldar y comparar: son recetas técnicas de integración inicial.
- Usar el guardado compartido existente; no añadir otro estado paralelo para los mismos resultados. La vista general O está deshabilitada en interiores.
- Exportar para probar y preparar publicación con `node herramientas/preparar-publicacion.cjs`. No editar los archivos generados de `publicacion/` ni las exportaciones de `pruebas/`.

- Superficies: conservar pivote de rotación coincidente con el origen en los pies. La posición del editor determina el ángulo; no añadir AnguloSuperficie por defecto a duplicados. Recogibles sencillos usan Recogible/Nombre/Descripcion/Id/Otorga/UnaVez; puertas usan Requiere/Bloqueo/Destino. Consultar COMO-CREAR-OBJETOS-Y-PUERTAS.md. La validación está en pruebas/superficies/validacion.json.

- Base de niveles nuevos: Plantilla_Caverna_Por_Pisos, en el mismo JSON. PisosAltura=720, PisosSueloLocal=560, PisosCantidad=1–4. Preservar el recorrido de las salas aprobadas. Ver PLANTILLA-POR-PISOS.md. No ejecutar crear-plantilla-pisos.py sobre una escena existente; editar/duplicar desde GDevelop.

- Laboratorio universal: `Laboratorio_Mapas_Universal`, carpeta 04, dentro del mismo proyecto. El autor crea/importa el terreno desde Tiled: usar `MapaTiled` y máscaras nativas por clases `suelo`, `plataforma`, `escalera`, `peligro`; no imponer la geometría de `Plantilla_Caverna_Por_Pisos`. Guía vigente: `LABORATORIO-MAPAS-TILED.md`. Componentes comunes en eventos externos `LaboratorioMapas`; pruebas sin guardar progreso. Las recetas crear-laboratorio-mapas.py y adaptar-laboratorio-tiled.py son históricas de una ejecución, no regenerar sobre ediciones del autor.

- Mapa vigente del laboratorio: `mapas/habitacion-3pisos/habitacion-3pisos.json`, importado del TMX del autor; ver su LEEME. No restaurar el mapa de muestra encima. El original y TSX están en `mapas/habitacion-3pisos/originales/`. `importar-habitacion3pisos.py --source ...` permite refrescar ese mapa sin recolocar objetos de GDevelop cuando ya está vinculado. Los siete interiores/probadores nativos comparten el perfil global FisicaSofia; ver FISICA-SOFIA.md.

- Física de salto vigente: variables globales `FisicaSofia.AlturaSalto=300`, `TiempoEnAire=0.8`, `VelocidadCaidaMaxima=1800`, eventos externos `FisicaSofia`. No volver a ajustar gravedad/salto por habitación. Mantener `useRepeatedJump=false` y trayectoria moderna. Probar cambios de sensación en Laboratorio_Mapas_Universal; las superficies radiales conservan su controlador sin saltos.
