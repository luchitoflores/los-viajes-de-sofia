# Componente reutilizable de barras de vida

Proyecto: `public/lab/gdevelop/kenney-5-niveles.json`. Reabrirlo en GDevelop para cargar los cambios. Sofía tiene barra verde; el custodio y futuros enemigos usan el color configurado por personaje. Se muestran vida actual/máxima, siguen al personaje y se ocultan con vida cero o al ocultar al dueño. Durante diálogos se pausan para evitar superposición.

## Reutilizar con otro enemigo

1. En la escena, duplica un enemigo que ya tenga el perfil o añade a su objeto las variables de la tabla.
2. Añade ese objeto al grupo **ActoresConVida**. Cada aparición puede sobrescribir vida y aspecto en sus variables iniciales.
3. El proyecto ya tiene los objetos globales **VidaFondo**, **VidaRelleno** y **VidaNumero**. Se editan una sola vez en Objetos globales para cambiar su estilo en todas las escenas. La escena necesita la capa **BarrasVida**, que sigue la cámara base. Duplicar una escena del laboratorio ya conserva su configuración.
4. Incluye el evento externo **Componente_Barras_Vida** al final de los eventos de la escena. Existe una sola definición compartida por las catorce escenas. Para otro proyecto, copia estos tres objetos globales y sus recursos `assets/barras-vida/`, el evento externo y la configuración del grupo/capa. Asocia el evento externo a una escena existente del nuevo proyecto.
5. Al recibir daño, resta a la variable de objeto **Vida** del enemigo seleccionado. Para curar o reaparecer, asigna el valor de su **VidaMaxima**. La barra es visual: no inventa por sí sola ataques, recompensas ni reglas de combate.

| Variable del personaje | Uso |
| --- | --- |
| Vida | Vida actual, inicialmente 3 |
| VidaMaxima | Máximo propio, inicialmente 3; debe ser positivo |
| BarraVisible | 1 muestra la barra, 0 la oculta |
| BarraAncho / BarraAlto | Tamaño del relleno; valores iniciales 74 y 8 |
| BarraDesplazamientoY | Distancia desde el apoyo del personaje; inicialmente 116 |
| BarraColor | Color RGB, por ejemplo `70;225;155` |
| BarraMostrarNumero | 1 muestra actual/máxima, 0 solo el gráfico |
| BarraCreada | Estado interno; dejar el valor inicial 0 |
| BarraPausada | Estado interno, inicialmente 0; el laboratorio lo actualiza durante conversaciones |

Al cambiar la vida inicial y el máximo de un enemigo nuevo, configura ambos campos si debe empezar a plena vida. El componente crea tres objetos visuales por aparición y los enlaza mediante vínculos nativos de GDevelop. No se confunden aunque varios enemigos compartan el mismo objeto base. Al eliminar al dueño, se eliminan sus barras huérfanas. La salud se limita visualmente al rango de la barra y el cálculo protege frente a un máximo cero.

## Integración actual

La vida real de Sofía y del custodio está ahora en las variables de sus objetos, para permitir instancias independientes. Las variables antiguas de escena `Vida` y `VidaCustodio` permanecen como espejos de lectura para el HUD y la compatibilidad. No deben utilizarse para aplicar daño nuevo. Se conserva la recuperación a plena vida al reaparecer y el reinicio por habitación que ya tenía la prueba; no se introduce guardado permanente. Los prisioneros y acompañantes no reciben barras de enemigo.

La presentación está separada del combate en un evento externo nativo; no hay JavaScript ni dependencia de una escena concreta dentro del renderizador. Los gráficos derivan del UI Adventure Pack de Kenney, con licencia en `assets/barras-vida/`. La capa conserva el zoom y la posición de la cámara del mundo. Phaser y sus partidas no cambian.

## Verificación

`tests/browser_gdevelop_healthbars.py`: daño real, ancho proporcional y número, esquiva, recuperación y derrota. Exportar antes la sala C a `engine-comparison/build-healthbars`.

`tests/browser_gdevelop_healthbars_instances.py`: genera y exporta una escena de prueba aislada con un segundo enemigo de vida/máximo distintos; comprueba independencia, curación, ocultación y limpieza al eliminar al dueño. No modifica el proyecto jugable.
