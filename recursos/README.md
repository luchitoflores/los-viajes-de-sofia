# Biblioteca común: recursos compartidos

Prueba de consolidación sobre 619397ac92ca9704e711837b2a6da289fcd5526e. El [catálogo](catalogo-compartido.json) identifica 63 grupos de recursos idénticos, con 85 copias redundantes (57.692.911 bytes). Las fuentes canónicas se prefieren en assets de GDevelop para preservar el trabajo de autoría; todavía no se renombran ni trasladan todos los recursos únicos a una carpeta nueva. Los originales Tiled, archivos de arte y licencias quedan intactos. No se usa similitud de nombres para deduplicar.

## Uso obligatorio en esta rama

- Después de clonar/cambiar de rama, ejecutar `Preparar-Recursos-Compartidos.cmd` o `npm run recursos:preparar` ANTES de abrir GDevelop, Godot o Tiled. npm dev/test/build prepara automáticamente las rutas.
- Las rutas anteriores se regeneran como copias locales ignoradas por Git, no como enlaces simbólicos. Los proyectos conservan exactamente las referencias existentes. La exportación y el tamaño local siguen requiriendo esas copias. El ahorro es de archivos versionados y del trabajo de mantenimiento, no necesariamente de almacenamiento de objetos Git.
- Editar la fuente canónica indicada en el catálogo, nunca deliberadamente una ruta derivada. Si GDevelop escribe una ruta derivada diferente, la preparación detecta el cambio y se detiene sin sobreescribirlo: comparar y promover manualmente el recurso al original o registrar una nueva fuente. Si el archivo derivado es idéntico al original anterior conocido, se puede actualizar de forma automática.
- `npm run recursos:verificar` verifica todas las rutas y los hashes después de preparar; `node herramientas/recursos-compartidos.mjs list` muestra el catálogo.
- Las rutas derivadas no estarán disponibles en la vista cruda de GitHub hasta que sean preparadas localmente o publicadas mediante build. No confundirlas con archivos perdidos. No publicar una copia incompleta en Cloud. No mezclar esta rama con main sin probar las exportaciones.
- Antes de fusionar, ejecutar la preparación en una copia limpia, pruebas npm, compilación, exportación GDevelop/Godot, carga Tiled y prueba del recorrido. Probar en Windows y revisar cualquier edición del autor. No se ha probado GDevelop Cloud ni el juego en teléfono físico.
