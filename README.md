# Turbo Loop Legends

Videojuego 2D de coches para navegador, pensado primero para tablet y niños de 4 a 6 años. Incluye ocho circuitos con gravedad, agarre, suspensión, rampas, precipicios, saltadores y obstáculos de capacidad, además de seis coches con tamaños, ruedas y comportamientos diferentes.

## Jugar

- Tablet o móvil: usa los botones grandes. El izquierdo frena o da marcha atrás, el derecho acelera y el botón central activa el turbo. En el aire también inclinan el coche.
- Ordenador: `→`/`D` acelera, `←`/`A` frena y da marcha atrás, `Shift`/`Espacio` activa el turbo, `R` vuelve al checkpoint y `Esc` pausa.
- Las ayudas opcionales corrigen suavemente el coche y lo recuperan si queda volcado o cae.
- El botón `⌂` vuelve al menú del propio juego sin salir. El catálogo de juegos está dentro de Adultos. Para cambiar de coche o circuito durante una carrera, pulsa pausa y después Garaje; también sigue disponible al terminar.
- Al cruzar la meta puedes iniciar inmediatamente el siguiente circuito. Las rocas y pilas de neumáticos se saltan; las cajas y barreras se rompen con suficiente velocidad.
- Cada circuito incluye un megasalto amarillo marcado `⚡ TURBO`: su precipicio está calculado para que la velocidad normal no alcance el otro lado.
- El megasalto es el único punto que exige turbo. Las demás rampas llevan flechas amarillas de impulso que garantizan la velocidad de despegue, de modo que mantener solo el acelerador basta para terminar el resto del circuito.
- Los saltadores lanzan el coche por un arco diseñado: todos los coches aterrizan en el mismo punto seguro, sea un salto corto o un vuelo completo sobre el siguiente barranco.
- Cada circuito tiene su propio relieve de colinas, badenes y hondonadas, y estrellas ⭐ en crestas, vuelos y loopings. El contador aparece bajo la velocidad y la mejor marca de cada pista se guarda en el dispositivo.
- Los loopings conservan el impulso real del coche: acelerador, gravedad y rozamiento modifican su velocidad, puede desprenderse si pierde contacto y puede volver a recorrerlos marcha atrás.
- Cada apertura exige un reto de los tipos seleccionados en el perfil de la tablet desde Games: suma, resta sin resultados negativos, trazo guiado o lectura. Se puede elegir cualquier combinación, con al menos un tipo activo; sin perfil válido se mantienen los retos predeterminados. Los operandos y resultados son menores de 10. Se repite cada diez minutos desde la resolución, también de noche y contando el tiempo en otras aplicaciones. El coche, los temporizadores y el sonido se pausan; una pausa manual no se cancela al resolver el reto.

Los seis coches y las ocho pistas están disponibles desde el inicio. El juego conserva los ajustes, el coche, la pista elegida y el progreso anterior únicamente en el dispositivo. Después de la primera carga puede funcionar sin conexión.
Música y efectos de sonido comienzan desactivados en **cada carga**, incluso con una preferencia anterior. Se pueden habilitar durante esa apertura desde Adultos.

## Rendimiento en tablets antiguas

El ajuste ⚡ **Modo ligero** de Adultos reduce la resolución interna y desactiva
polvo y algunos efectos decorativos. Conserva el tamaño de los controles, la
cámara, las pistas, las colisiones y el progreso. Se guarda en cada dispositivo;
el modo ligero es el valor inicial cuando no existe una elección guardada.
Una elección explícita de calidad normal o ligera se conserva, al igual que el progreso.

Cada carrera empieza a la resolución del modo elegido. Si el promedio de dos
segundos de carrera baja de 28 FPS, se reduce la resolución interna un nivel
(100 %, 90 %, 80 % por eje). Se recupera un nivel tras tres ventanas seguidas
de al menos 50 FPS. Las pausas, los cambios de tamaño y los saltos de más de
250 ms descartan la muestra. El ajuste no se guarda ni modifica el área de
juego, los controles ni el paso de la física.

La física avanza a pasos de 1/60 s independientemente del renderizado: las pruebas
comparan trayectorias, aceleración, marcha atrás y recuperación entre 10 y 120 FPS.
La recuperación de un bloqueo prolongado está limitada a 250 ms por fotograma
(15 pasos), sin simular el tiempo pasado en pausa. Las ruedas reutilizan texturas
pequeñas y las piezas de pista fuera de cámara no se dibujan. El renderizado se
detiene detrás del garaje, las pausas y los retos; con sonido desactivado no se
crea el motor de audio.

`make test-performance` ejecuta las regresiones de reloj, cámara, resolución,
pausas y reutilización de texturas. La suite de navegador comprueba también
rotaciones y reanudación desde la recomendación de vehículo. Sus contadores de
render son mediciones de escritorio, no una certificación de FPS en Android 5.

## Instalar en una tablet

- Android/Chrome: pulsa `⬇ INSTALAR` cuando aparezca en Adultos.
- iPad/Safari: pulsa `⬇ INSTALAR` para recordar la ruta `Compartir → Añadir a pantalla de inicio`.

Una vez instalada, la app se abre en horizontal, sin la interfaz del navegador, y funciona offline después de su primera carga completa.

Cada despliegue incorpora su versión en los nombres de JavaScript, CSS, manifiesto e imágenes públicas. La PWA activa el nuevo service worker y recarga una pestaña existente una sola vez para evitar que mezcle archivos de versiones distintas.

## Desarrollo

Requisitos: Node.js 20 o superior y npm.

```bash
make install
make dev
```

Comandos disponibles:

```bash
make physics-poc  # Simulación completa hasta meta, sin render
make typecheck
make test
make install-e2e
make test-e2e
make test-performance
make build
make check
make verify-chrome95
make verify-learning-gate
make preview
```

Para ejecutar también las pruebas de interfaz en un Chromium 95 instalado, configura `CHROME95_PATH` con la ruta a su ejecutable al lanzar `make test-e2e`. La comprobación estática `verify-chrome95` no sustituye esta ejecución ni la prueba física en Android.

## Arquitectura

- Phaser 4.2.1: renderizado, cámara, escenas, partículas y escalado.
- Planck 1.4.2: chasis, ruedas, suspensión, motor, colisiones y reaparición. Tracción a las cuatro ruedas, ruedas físicas del mismo tamaño que las dibujadas y un estabilizador que sigue la pendiente en el suelo y la trayectoria en el aire.
- Vite + TypeScript: aplicación web estática.
- PWA: caché offline e instalación en pantalla de inicio.
- Compatibilidad: bundle dirigido a Chrome 95 para tablets Android antiguas, compartido con navegadores modernos.
- Retos educativos: copia autónoma de `home/learning-gate/gate.js` en `public/learning-gate.js`, versionada y precargada por la PWA. El módulo histórico `src/game/mathGate.ts` y sus pruebas se conservan como referencia, pero ya no se usan en la aplicación; su sesión anterior no desbloquea el nuevo sistema.
- Vitest + Playwright: geometría, física, persistencia y pruebas responsive.
- Arte original: ilustraciones SVG autónomas para el garaje, carrocerías vectoriales y versiones PNG transparentes optimizadas para Phaser. Las ruedas, suspensiones y el fuego del turbo se sincronizan con la física durante la carrera.

Las ocho pistas viven en `src/game/track.ts` como definiciones declarativas de rectas, arcos, checkpoints, aspecto y comportamiento físico. Cada una combina radios de looping, aberturas, perfiles de rampa y distancias de salto diferentes; el selector muestra un minimapa de su geometría real. Los loopings usan una guía circular arcade derivada de cada diseño para evitar colisiones fantasma y conservar una experiencia predecible en pantallas táctiles.
El relieve (`relief`), las flechas de impulso (`boostPads`) y las estrellas (`stars`) se derivan de la misma definición: las colinas solo se admiten en tramos llanos y nunca en los últimos metros antes de una rampa.
Las rampas, zonas sin suelo y plataformas impulsoras también se parametrizan en esa definición. La altura de cada saltador se deriva de la superficie real de su pista y aplica impulso vertical y horizontal al vehículo articulado completo, mientras los checkpoints admiten cruces a gran velocidad sin guardar caídas dentro de un precipicio.

La comparativa y decisión técnica están en [`docs/TECHNICAL_DECISION.md`](docs/TECHNICAL_DECISION.md). La investigación de referencias y sus límites de originalidad están en [`docs/VISUAL_DIRECTION.md`](docs/VISUAL_DIRECTION.md).

## Publicación

Cada push a `main` ejecuta los checks y publica `dist/` en GitHub Pages mediante `.github/workflows/pages.yml`.

## Licencia

MIT. Consulta [`LICENSE`](LICENSE).

## Pulsación larga

La UI del juego bloquea los menús táctiles, callouts y selección; los campos editables conservan selección y edición. La protección de contexto solo actúa con un evento táctil o durante los dos segundos posteriores, sin cancelar globalmente los gestos. Vite mantiene su versionado por hash.

`make test-e2e` incluye `tests/e2e/touch.spec.ts` y `tools/touch-check.cjs`: teclado, edición y pulsación táctil de 800 ms con liberación en Chromium. Admite `CHROME95_PATH`. La emulación no sustituye comprobar el menú nativo en una tablet física.

Los controles reservan las flechas durante la conducción, no al escribir o seleccionar en un campo editable (incluido el diálogo adulto). La regresión de edición comprueba selección de rango, escritura y borrado.

## Versión 2.0.0

- Shell familiar clásico autónomo en `public/family-v2/`, copiado del kit compartido: tipografía local Playwrite ES, tema sistema/día/noche y altura del viewport visible.
- La barra superior conserva inicio, tema, puntos y Adultos también durante la carrera. Adultos exige una multiplicación y mueve los controles originales mediante slots, sin sustituir nodos ni eventos. Los controles infantiles de conducción no cambian.
- Puntos: 1 por checkpoint y 1 por meta, con identificadores únicos por carrera y deduplicación del kit. La sesión expira tras una hora sin actividad; no hay servidor ni clasificación global.
- La pausa familiar es independiente del reto educativo y de la pausa manual. Conserva pistas, identidades de vehículos y guardas educativas; corrige el turbo de coches pesados y la reaparición tras el looping roto.
- La PWA precarga también CSS, script, TTF y licencia OFL del kit. Se espera `FamilyV2.fontReady` antes de crear los textos Phaser.

Consulta [las notas y los límites de validación de V2](docs/RELEASE_2.0.0.md).

## Modalidades

Junto a **JUGAR** se elige la modalidad. La carrera clásica sigue siendo la inicial. No hace falta conexión tras completar la primera carga.

- **Campeonato:** ocho etapas ordenadas por dificultad. Si la siguiente exige otro coche, se vuelve al garaje indicando los compatibles. Cambiar de coche no reinicia la etapa. Cambiar de modalidad o recargar inicia una copa nueva.
- **Contrarreloj:** se mide el tiempo de simulación, sin contar pausas. La mejor marca de cada pista se guarda localmente junto al progreso anterior.
- **Cazatesoros:** encuentra al menos ocho gemas y cruza la meta. No sustituye tus récords de estrellas.
- **Conducción libre:** practica en el circuito elegido sin barreras, reloj ni puntos. Conserva los saltos, el turbo y la recuperación en los puntos de control.
- **Ruta de las letras, Rally de palabras, Carrera matemática y Memoria Turbo:** tres paradas educativas por circuito. Tras los puntos 1, 3 y 5, el juego espera contacto con el suelo, fuera de un looping, y pausa el coche. Completa la palabra letra a letra, identifica el dibujo, elige el resultado o repite la secuencia. Puedes equivocarte y reintentar sin perder la carrera. Pulsa **Seguir** para volver a conducir. Los retos de entrada y de diez minutos son independientes.

Fácil, Medio y Difícil presentan dos, tres o cuatro opciones. Las palabras tienen hasta tres, cuatro o al menos cinco letras respectivamente; las secuencias crecen de dos a cuatro señales. Las sumas llegan a cinco o nueve; en Difícil también hay restas sin negativos. [Pictogramas y licencia](public/READING_ASSETS.md).
