# Reorganización segura de Sofía

## Diagnóstico de referencia

Base Git: bbed084b08fb9e0188d3b66d5b23277e0d25cfeb. Árbol inspeccionado completo: 1.734 archivos versionados, 73 Markdown. Entre imágenes y audio se detectaron 54 grupos de blobs idénticos y 72 copias redundantes (56.395.510 bytes de tamaño lógico). No equivale al ahorro de almacenamiento interno de Git. No se ha inspeccionado el PC ni GDevelop Cloud.

## Actualización de la base

La rama main incorporó el commit a25025b7054e0274e6da2e67a733b41266390257 (364 rutas cambiadas respecto a la base original; 97 Markdown y 2.082 archivos versionados antes de fusionar). Se conserva cada archivo del trabajo reciente y se actualiza la documentación de entrada al proyecto integrado. El inventario inicial de duplicados corresponde a la base anterior; volver a ejecutar la auditoría sobre el nuevo árbol. Los cambios de la rama de organización no modifican escenas ni recursos originales.

## Estructura objetivo

- docs/: índice único, diseño, currículo, aventuras, arte, minijuegos, manual y arquitectura. Historial consultable sin competir con reglas vigentes.
- recursos/: biblioteca canónica, por función (planetas, entradas, fondos, personajes, objetos, tilesets, animaciones, audio, licencias).
- contenido/: guiones Yarn, misiones, actividades, pergaminos.
- mapas/: plantillas y mapas Tiled.
- proyectos/: GDevelop principal, Phaser conservado, Godot experimental.
- herramientas/: inventario, verificación, sincronización y utilidades locales.

**Importante:** estructura objetivo, no rutas ya migradas. Actualmente el motor principal está en public/lab/gdevelop/propuesta-platon-parallax.json y debe conservar sus recursos relativos. Godot usa res://; Phaser usa recursos públicos; Tiled resuelve rutas de imágenes respecto a mapas/tilesets. No cambiar rutas hasta validar consumidores.

## Biblioteca e inventario local

Ejecutar Auditar-Recursos.cmd desde la raíz (requiere Node.js, ya utilizado por Phaser). Lee recursos y genera un inventario con SHA-256, grupos de duplicados y sugerencia de fuente; no borra ni modifica archivos de juego. Los resultados se guardan en .sofia-auditoria/ y se excluyen de Git.

Preparar-Biblioteca.cmd crea una biblioteca de revisión con una copia por contenido distinto y un catálogo de rutas de procedencia. No se vincula a los motores ni sustituye archivos; no es todavía la biblioteca canónica de producción. Los originales gráficos de calidad distinta se conservan. No usar similitud de nombres como prueba de duplicación.

Verificar-Proyectos.cmd comprueba referencias locales de los JSON GDevelop conocidos y existencia de los archivos de proyecto. No verifica jugabilidad, referencias dinámicas, colisiones ni todos los formatos. Revisar advertencias; las rutas remotas y de Godot/Phaser/Tiled requieren inspección adicional.

## Migración pendiente (orden obligatorio)

1. Exportar/guardar como copia completa del GDevelop Cloud actual, con recursos y Yarn. Copiar los proyectos de PC sin sobrescribir el repositorio. Tomar respaldo de cada versión.
2. Comparar la copia del autor con el repositorio; registrar recursos nuevos y conflictos. No asumir que el archivo de GitHub contiene los planetas más recientes.
3. Confirmar qué proyectos conservar, y resolver referencias y licencias de cada recurso. Clasificar originales, derivados, usados y candidatos a retirada.
4. Diseñar rutas canónicas y actualizar manifiestos de cada motor, mapas, código, diálogos y empaquetado. Las copias imprescindibles de exportación serán derivadas reproducibles; no aplicar enlaces simbólicos como solución universal para Windows/Cloud.
5. Ejecutar validaciones locales y pruebas de escena, vuelo, caverna, tiles, exportación y web. Solo entonces retirar copias y consolidar Markdown físicamente, conservando historial y enlaces.
6. Revisar diff y fusionar rama. Evitar automatizar push/overwrite de trabajo no revisado.

Esta rama instala una primera capa de organización sin mover ni eliminar los recursos originales. No declara implementada la sincronización automática entre motores ni GDevelop Cloud.

## Segunda fase (2-dic-2026)

Base actual: 619397ac92ca9704e711837b2a6da289fcd5526e. Propuesta de rama: 63 documentos archivados mediante referencias a su commit íntegro; conservar guías principales, licencias y notas de recursos. Nuevo índice temático, instrucciones raíz simplificadas y sección del framework de diálogos. La [biblioteca](../recursos/README.md) conserva 63 fuentes únicas y prepara 85 rutas derivadas; no altera JSON de GDevelop. Los originales Tiled permanecen. Pendiente comprobar ejecución de herramientas, referencias y exportaciones en rama antes de fusionar.
