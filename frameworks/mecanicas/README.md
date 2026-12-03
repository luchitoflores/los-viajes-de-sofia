# Mecánicas independientes del motor

Código compartido en `src/`: locomoción, salto, equipamiento, condiciones, combate, proyectiles, conexiones y orientación. No importa Phaser ni modifica guardados. Los adaptadores gráficos permanecen en `../../src/gameplay/phaser/`. Las rutas anteriores reexportan este código para conservar consumidores. Pruebas existentes: `npm test`; probador: `../../playground.html`. No es aún un SDK publicado ni sustituye los eventos nativos de GDevelop.
