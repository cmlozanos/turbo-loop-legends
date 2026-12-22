# Dirección visual

Referencias consultadas el 3 de agosto de 2026:

- [Hot Wheels Unleashed 2](https://hotwheelsunleashed.com/): energía, diagonales, color y presentación de juguete premium.
- [Hill Climb Racing 2](https://www.fingersoft.com/games/hill-climb-racing-2/): siluetas muy legibles y vehículos reconocibles incluso a tamaño pequeño.
- [Beach Buggy Racing 2](https://www.vectorunit.com/beach-buggy-racing-2): volumen caricaturizado, fondos cálidos y composición de portada centrada en la acción.

La implementación toma principios generales, no diseños ni marcas: silueta lateral limpia, ruedas grandes, reflejos de alto contraste, una identidad distinta por coche y una home con pista, looping y líneas de velocidad. Todo el arte del proyecto es original.

## Pase de sala de exposición (23 de noviembre de 2026)

Objetivo: aspecto de render de motor moderno sin coste en tablets antiguas. Toda la
iluminación va precalculada en los sprites y en dibujo estático; no hay sombreadores,
filtros en tiempo de ejecución ni texturas descargadas.

- Coches: `tools/build-car-art.py` genera carrocerías con pintura metalizada, reflejo de
  cielo y suelo, oclusión en los pasos de rueda, cristales tintados y faros con halo. Los
  seis sprites comparten lienzo (640×300) y escala; antes tres de ellos estaban a media
  resolución y se dibujaban a la mitad de tamaño.
- Garaje: escenario oscuro con foco para el coche elegido y ficha con sus cinco capacidades;
  tarjetas, botones y modales con borde iluminado y sombra de profundidad.
- Carrera: rayos y halo de sol, bruma de horizonte, suelo en degradado, viñeta (desactivada
  en modo ligero), llama de turbo por capas y HUD de cristal oscuro con barra de velocidad.
- Se conservan la tipografía escolar común, los tokens día/noche y la barra del kit familiar.

## Galería y escenarios de Turbo Loop

Cada `TrackId` tiene una lámina SVG local en `src/game/posters.ts`. La misma lámina se usa en la tarjeta y en la pared del garaje. El perfil superpuesto sigue calculándose a partir de los puntos de colisión. El modo compacto conserva los mandos y el texto antes de ampliar el arte. En carrera, `src/game/scenery.ts` dibuja tres planos con variantes de día y noche; no añade cuerpos físicos ni imágenes de red. Para revisar cambios, recorrer las ocho selecciones (`gallery.spec.ts`), rotar (`layout-fit.spec.ts`), cambiar aspecto durante la carrera (`refinement.spec.ts`) y medir geometría y reutilización de texturas (`performance.spec.ts`). No equiparar carga WebGL en emulación con FPS de la tablet.

## Vehículos y modos

Las siluetas y las llantas de Cometa, Lince, Titán, Chispa, Gecko y Mamut se generan con `tools/build-car-art.py` (ver instrucciones en su cabecera). Conservar los centros de rueda y exportar los cuerpos transparentes a 640×300. En modo ligero, Phaser prepara una sola copia suavizada de 256×120 por coche, compensando su escala sin cambiar las colisiones. Los motivos del suelo comparten la visibilidad por tramos con los objetos del paisaje. Probar `tests/e2e/road-effects.spec.ts`, `performance.spec.ts` y `gallery.spec.ts` además de revisar las seis vistas en carrera y garaje.

`src/game/modes.ts` define la copa y las actividades. `pitStop.ts` mantiene la secuencia fuera del bucle físico; la pausa no necesita temporizadores. Comprobar `tests/modes.test.ts` y `tests/e2e/modes.spec.ts`, incluidos error, reto periódico, reanudación, récord tras recarga y transición de etapa. La marca se basa en pasos físicos de 1/60 s, no en fotogramas dibujados.

## Ajuste de controles y nitidez

El selector de modo y JUGAR comparten altura, igual que los tres pedales. Comprobar la barra familiar junto a pausa, reinicio y velocímetro, no solo las colisiones entre botones. En meta, la acción de siguiente pista ocupa una fila propia. Las tarjetas dimensionan la ilustración dentro del espacio disponible sin ampliar su caja por transformación. En paradas cortas el dibujo comparte fila con el reto. Ejecutar `tests/e2e/alignment.spec.ts` junto con `layout-fit`, `visible-viewport` y los casos de paradas de `modes.spec.ts` sobre el paquete candidato. Las ruedas se dibujan a doble resolución una vez por modelo y se reducen al radio físico; verificar reutilización y presupuesto al cambiar la decoración del paisaje.
