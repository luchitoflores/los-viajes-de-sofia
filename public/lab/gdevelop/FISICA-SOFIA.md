# Física común de Sofía

En GDevelop, abrir el proyecto principal `propuesta-platon-parallax.json` y **Variables globales del proyecto → FisicaSofia**.

| Parámetro | Valor | Efecto |
| --- | --- | --- |
| AlturaSalto | 300 | Altura aproximada del salto libre, en píxeles. |
| TiempoEnAire | 0.8 | Segundos aproximados para despegar y regresar al mismo suelo. Menor valor produce un salto y una caída más rápidos. |
| VelocidadCaidaMaxima | 1800 | Límite de velocidad vertical durante una caída larga, en píxeles/segundo. |

Estos parámetros se aplican mediante los eventos externos **FisicaSofia** a Sofía en las cinco habitaciones nativas de Platón y las dos escenas de plantilla/probador. Las superficies radiales y las escenas del controlador histórico se conservan: no se habilitan saltos nuevos en los planetas.

Altura y tiempo se traducen a gravedad y velocidad inicial para el comportamiento PlatformerObject, con trayectoria moderna y sin sostener/repetir el salto al mantener el botón. Para volver a saltar hay que soltar y pulsar otra vez. Los límites de caída se mantienen separados del tiempo del salto.

No hace falta editar cada habitación. Los números iniciales del comportamiento de cada objeto se mantienen coherentes como respaldo; la configuración efectiva la proporciona el perfil global. Las escenas duplicadas que conserven el enlace **FisicaSofia** también lo usarán.

Para probar: **04 · Laboratorio de mapas → Laboratorio_Mapas_Universal → Vista previa de la escena**. Cambiar las variables globales del proyecto, guardar y volver a iniciar la vista previa. No hace falta recorrer todo Platón para comparar la sensación del salto.

## Corrección del diagnóstico

- Se retiraron de B y E las ramas de fin de combate que no pertenecían a esas salas y usaban una variable Combate inexistente.
- Componente_Barras_Vida ahora está asociado a Propuesta_Platon_C_Proyecciones, con el grupo ActoresConVida formado por Sofía y el custodio.
- Se completaron parámetros de las condiciones de recogida y del ajuste de caída exigidos por la versión instalada.
- La validación nativa de parámetros de las siete escenas con plataformas y sus componentes compartidos está en `pruebas/diagnostico-eventos.json`. No equivale a una prueba jugable de todo el proyecto.

Si GDevelop conserva el diagnóstico anterior, guardar cualquier edición pendiente en otra copia y reabrir el JSON principal actualizado. Una pestaña abierta antes del cambio no relee automáticamente el archivo.
