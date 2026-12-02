# Estabilización V5 de ValeTeAmo

Rama [fix/v5-release-stabilization](https://github.com/lugal3/valeteamo/tree/fix/v5-release-stabilization). Inicio 2 de diciembre de 2026, Chile. Base de implementación y rollback `186a194de5905ca2036d43fdb8ddaae62431432b`, merge #67. Base auditada V5 `140b5cf4d085c49f4aff5ca9f92b58476b1b32c5`. GitHub confirmó que haptics `465f8970f64c7903c37f78961d708df13c05c549` es ancestro de la base y que contiene tests/controller-haptics.cjs.

| Bloque | Alcance / hallazgos | Estado |
|---|---|---|
| 01 | LOU-001, SAVE-001, SAVE-002, RC-001 | EN CURSO |
| 02 | CTRL-001/002, HAPT-001, QA-001/002 | PENDIENTE |
| 03 | AI-001/002, PERF-002, PHY-001/002/003, AUD-002, RC-002 | PENDIENTE |
| 04 | EMY-001–006, aceptación EMY-H01–H15 | PENDIENTE |
| 05 | PERF-001/003/004 | PENDIENTE |
| 06 | Audio y presets de campaña | PENDIENTE |
| 07 | Matriz global, RC y QA físico PC/iPhone 14/DualShock 4 | PENDIENTE |

Primer checkpoint de continuidad. Aún no se ha cerrado ni aprobado ningún bloque. Sin pruebas de ejecución en este checkpoint. Próxima acción: reproducir la ruta de Louis y ejecutar las regresiones de guardado y RC. Criterios y comandos completos en [el prompt](v5-stabilization-prompt.md). Recuperar el SHA de cada checkpoint mediante el historial de esta rama.

### SAVE-001 · corrección y prueba enfocada

El guardado de la casa devuelve el resultado de la escritura. Pausa distingue snapshot escrito o idéntico, punto previo conservado tras un fallo, ausencia de punto y conflicto de sesión. La consulta usa el mismo lease y la misma clave del slot. La API booleana de save/finish se conserva para los demás consumidores. El cambio compartido en progression.js se limita a openRescueHouseSave, sin cambiar reglas de progreso 2D.

Reproducción: el código anterior devolvía true desde la pausa al tener lastSafeCheckpoint en memoria, aunque setItem fallara. En la nueva prueba se simulan cuota agotada antes y después de un guardado, contenido idéntico, error de lectura, final y borrado concurrente. PASS `node tests/pause-save.cjs` y `node --check src/lab/house.js` sobre los archivos del cambio (Node 24.18.0). Pruebas de slots y navegación pendientes de ejecución integrada. Siguiente: RC-001 y comparación del contrato de recarga SAVE-002.

### LOU-001 · bloqueo confirmado y corregido en la geometría real

Con createHouse y el cajón kitchen-drawer completamente extendido por poseFurniture, Louis seguía en climb, waypoint 10, x=10.690/z=1.460 después de 50 segundos simulados. Faltaban arrived y hidden, que habilita rc-setup. Abrir solo la puerta o el frigorífico permitió el recorrido anterior. El cajón ocupa el antiguo tramo norte en z=1.46. Se ajustaron tres puntos a z=1.65 dentro de la franja transitable común; la ruta inversa usa esos mismos puntos. Se conservan navigate, colisiones, velocidad, animación y señales originales.

PASS `node tests/kitchen-louis-hide.cjs` (incluye cajón a media y total extensión junto a la puerta y frigorífico abiertos, ida/regreso). Comprobación adicional en cinco configuraciones de la casa: untied, arrived y hidden exactamente una vez y los siete puntos de salida completos. El primer checkpoint de guardado es `3375b330e426fad5b2b3796618ea9013c0fd4d46`. El navegador y los otros casos del bloque siguen pendientes.

### RC-001 · recuperación cuando los cuatro puntos están bloqueados

crashRC comprueba suelo, espacio y una aproximación corta transitable para Kitty en cada posición predefinida. Si ninguna sirve, empaqueta la misma instancia. La casa actualiza inventario/teléfono, quita la tablet, detiene la señal y conserva rcOwned en el último punto seguro de rc-setup, sin capturar una persecución parcial. Cuando hay posición válida continúa la penalización habitual de ir a recogerlo. La trampa conserva su estado.

PASS `node tests/rc-car.cjs`: reubicación normal, cuatro puntos bloqueados, inventario único, pérdida de señal, redeploy, persistencia mediante captureHouseCheckpoint/restoreHouseCheckpoint sobre otra casa, trampa armada y ruta real del perseguidor. Siguiente: prueba integrada de checkpoints y final RC.

### SAVE-002 · contrato de recarga corregido; verificación de navegador en curso

En tests/house-checkpoint-browser.cjs la primera salida usa una pose segura explícita tanto con capturas como sin ellas. Compara el progreso y el inventario, valida la pose guardada al navegar y reabre el registro completo desde un contexto nuevo. Las recargas posteriores conservan la comparación exacta. Durante el peligro la prueba realiza una navegación real y exige que el último punto durable se mantenga. No se alteró el autoguardado de salida para acomodar la prueba.

PASS local con Node 24.18.0: pause-save, campaign-slots, slot-management, epilogue-progress, louis-rescue-feel, kitchen-louis-hide, luis-choreography, lois-motion, rc-car, rc-game-feel y rc-danger-feedback (cada uno con node tests/<nombre>.cjs). npm ci --offline PASS desde lockfile. Pendiente registrar resultado de Chromium y build. El primer intento de esbuild encontró acceso denegado al enumerar un directorio ancestro de Windows; se reintenta desde una unidad temporal de la misma copia.

### QA en Chromium · verificación parcial

Código del bloque publicado en f21bde07e7f145571a244bfe124d57e5642e40d8; el contenido de los ocho archivos modificados en la copia de pruebas coincidió con los blobs remotos. PASS npm test y npm run build (Node 24.18.0, Chromium 158, Vite 6.4.5); FFmpeg no disponible, se conservaron los WAV originales según la lógica existente. La primera suite de navegador se detuvo en hito-1 al esperar la estabilidad del botón de cierre de Emy durante 60 s. La captura mostraba el menú y el botón. Se reutiliza el clic físico del propio test, con comprobación de hit-test y cierre real. CHECKPOINT_QA_SECTION=campaign o trials permite reproducir las dos partes independientes; el valor predeterminado sigue ejecutando ambas. Sin aumentar timeouts. Resultados completos aún pendientes; no hay aprobación del bloque siguiente.


## Megaprompt vigente M1–M7 · 2 dic 2026

Reemplaza el orden histórico 01–07, sin invalidar sus resultados. Documento actualizado en d18511e7380d710bbee19f531f0480b4e60229cc. HEAD inicial 6f58e244d9c706a5bb5b5f802246d077f23d60dd y main 186a194de5905ca2036d43fdb8ddaae62431432b comprobados por conector. No se ha desplegado ni fusionado.

| Bloque | IDs principales | Estado | Próximo paso |
|---|---|---|---|
| M1 | G-RC01/02, RC-001/002, G-LIGHT01, G-DIFF01, G-PIANO01, G-SAFE01, G-MATCHA01, G-CONT01, LOU-001, SAVE-001/002 | EN CURSO | RC automático y recuperación repetida; validar QA histórica |
| M2 | G-AUD01/02/03, CTRL-001/002, HAPT-001, QA-001/002, AUD-001/002 | PENDIENTE | Audio y controles |
| M3 | EMY-001–006, EMY-H01–H15, AI-001/002, PERF-002, PHY-001/002/003 | PENDIENTE | Refugios y actores |
| M4 | 2D-PATH01, 2D-HUD01, 2D-ANIM01 | PENDIENTE | Gameplay 2D |
| M5 | PRE-01–04, PERF-01, PERF-001/003/004 | PENDIENTE | Precarga y métricas |
| M6 | AUD-001 y deudas de M1–M5 | PENDIENTE | Cierre de regresiones |
| M7 | Matriz de T7, QA físico | PENDIENTE | Release candidate sin merge |

Pruebas de este agente: SKIP de Node/Chromium por falta de checkout ejecutable confirmado; resultados locales anteriores siguen siendo los de Codex, no validaciones nuevas. Próximo cambio: distinguir actor no disponible y captura efectiva en el túnel, conservar transición manual como fallback. No repetir SAVE/LOU/RC-001 salvo regresión.


### M1 · checkpoint de implementación (2 dic, continuación en chat)

Estado EN CURSO, no candidato de publicación. Cambios remotos:
- G-RC01/RC-002: f759e1f (guardas), 64eb06b (transición común closeRCTrap; rc-hit antes de crashRC; la animación existente termina el cierre, sonido y transición escape; cierre manual conservado como fallback; Kitty fuera del túnel). Guardas de actor disponible, posiciones finitas, cue real, fase rc-setup, trampa armada, ambos dentro del túnel. 9e8be4d y eac7a92 añaden casos y exigen cierre automático en navegador. IMPLEMENTADO, no verificado integrado.
- G-RC02: mensaje de habitación/planta en vez de coordenadas y casos de recuperación repetida en rc-car.cjs; se conserva RC-001 de Codex. EN CURSO: aún no se ha reproducido el segundo golpe perdido en partida real ni demostrado ruta global al pickup. No marcar resuelto por el fallback.
- G-DIFF01: de1eb6a, chase normal 3.75 -> 2.8125 (-25%), Kitty walk 2.60 / run 4.28; sin cambio de patrulla, dificultad Historia/Fácil/Tensión o RC chase. IMPLEMENTADO, calibración de partida real pendiente.
- G-SAFE01: 0aa1d28, estilo específico data-pad-selected de caja fuerte; sin cambiar navegación ni código. IMPLEMENTADO, contraste/foco físico pendiente.
- G-PIANO01: fbb1c8a, af0a875 y 1fb502e, reloj QTE mando factor .65 (intervalos y ventanas 1/.65), partitura intacta; al cambiar modo se reinicia frase parcialmente avanzada para evitar conservar progreso con un reloj distinto. Prueba añadida. IMPLEMENTADO, Playwright/mando pendiente.

PASS aislado en JavaScript sobre blobs remotos de af0a875e6bd3f61a8ed539a3b65811a530847646: QTE (7 notas, reloj 0.65, rechazo temprano/tardío, paridad de progreso), valores dificultad y velocidades Kitty, guardas RC (hit válido, cuarentena, fuera/parcial, coche fuera, desarmada, cerrada, fase inválida, mero step, escotilla en movimiento), geometría basementGround/DriveLane real y fallback de groundHeight simulado. Esto no ejecuta Node suite completa, navegación real, renderer, DOM ni audio. No afirmar PASS de tests nuevos en CI. Terminal Node 22.16.0, git ls-remote falló por DNS (Could not resolve host: github.com); no checkout ejecutable. Push CI no encontrado en eac7a929. SKIP npm test/build/Playwright/checkpoints/QA física en este checkpoint. Inspeccionar CI al reanudar, no desplegar.

Pendiente inmediato: G-LIGHT01 y G-MATCHA01 (sin editar), completar recuperación de RC segunda/tercera en mapa real y G-CONT01; revisar cambios en animación/colisiones y cierre una sola vez, ejecutar rc-car, rc-danger-feedback, rc-game-feel, rc-browser, piano-qte, house-gamepad-browser, pursuer-perception y checkpoints campaign/trials. Continuar M1, no saltar a M2. Main y Firebase no modificados.

### M1 · brillo predeterminado elevado y matcha reutilizable (2 dic)

- G-LIGHT01 IMPLEMENTADO, pendiente validación visual: 3f04220/c05197b/94408c8/fbf90a8/9cfd273. Por petición expresa, brillo base 135%, ajuste de 100–175% en pasos de 5, normalización de datos inválidos y almacenamiento por dispositivo en camera-settings V4 (sin modificar slots). Valores antiguos sin ajuste adoptan 135%. El shader eleva el piso de relleno ambiental de habitaciones/sótano, sin multiplicar las lámparas ni la linterna ni cambiar A05/A02 o el diagnóstico RGB de Mega Emi. Uniforme de mundo en ambas calidades y reflejos; se restaura al recuperar contexto. El porcentaje es un factor de luz ambiental, no una medición de luminancia final. Slider compartido con pausa; el botón de ajustes abre la pantalla real del teléfono en vez de un details oculto y vuelve a pausa si la interacción no permite abrir el teléfono.
- G-MATCHA01 IMPLEMENTADO en código, pendiente prueba física y navegador: 1dbadfd/b4c358d/260b2a3/a7c1a3a. El código anterior declaraba explícitamente premio de un único uso por campaña (state.used bloqueaba incluso después de expirar). Para cumplir la nueva receta repetible, se conserva una carga de 420 s por receta completa válida, sin acumulación ni renovación mientras está activa; se debita tras un golpe KO exitoso y se guarda el débito sobre el checkpoint seguro previo, conservando el guardado de KO existente al caer. Una receta nueva puede activarla una vez gastada/agotada; los llamadores antiguos sin señal de receta nueva conservan su regla de activación única. Guía se reanuda al agotarse. Limpieza de estado de receta y caché de color; contacto del agarre de taza desplazado a arco exterior/inferior del asa, sin modificar las otras herramientas. No se ha comprobado visualmente el pulgar ni la legibilidad final con postprocesado.
- Pruebas de regresión añadidas 0af88ee y e341f49 (camera-controls y matcha-recipe). PASS aislado sobre código remoto e341f497accf1bf278888c15ffcf0f45d7368b1f: normalización, default 135, rango, persistencia y otras preferencias; tres ciclos con funciones reales addScoop/addMilk/advanceDrinkGesture/clearMatcha, mirada baja después de inicio, carga no acumulable, consumo único, restore débito, expiración y reactivación, contacto inferior/exterior de taza. Parser JS de house.js y renderer.js tras eliminar declaraciones de módulo: PASS (no equivale a build, GLSL ni WebGL). Pruebas npm/Playwright/CI no ejecutadas por este agente; no se validó integración DOM/guardado real, sombras, color ni capturas.

M1 sigue EN CURSO: no se ha reproducido el RC perdido tras segunda/tercera captura en escenario real, ni completado G-CONT01 (checkpoints campaign/trials). Prioridad siguiente: obtener entorno ejecutable/CI sin despliegue, validar G-RC01/02 y G-CONT01; comprobar brillo en A05/A02, apagón, sótano, espejo y mínimo/default/máximo; comprobar matcha repetido y taza en mano con navegador y mando. El workflow integration-qa actual no incluye esta rama; adaptar cobertura según QA-001/002 cuando se pueda comprobar CI. No mover a M2 hasta registrar bloqueo/resultado de estas validaciones. No merge ni Firebase.


### M1 · recuperación global RC y habilitación QA (2 dic)

- G-RC02: b7cddbf, d71095e, e867ceb. En cada golpe se valida suelo y altura reales, visibilidad desde los ojos de Kitty, acercamiento local con navigate, y ruta completa desde la posición actual de Kitty. Se usa un planificador independiente con dimensiones PLAYER_RADIUS/PLAYER_HEIGHT; sus nodos solo se reutilizan durante la selección de una ubicación en ese golpe, no alteran la IA del secuestrador ni se calculan por frame. Si todas las ubicaciones quedan desconectadas (por pared, puertas selladas, obstáculos, posición inválida), se devuelve el único kit al inventario. Se sincroniza rc.object.mode al recuperar y se conserva propiedad del RC en el último checkpoint seguro de rc-setup tanto si quedó físicamente como si volvió a mochila. La recarga retorna el kit empaquetado, no guarda persecución o posición remota transitoria.
- Regresiones a4b29f6 y 800e26e: tres recuperaciones en la casa real (pendiente de ejecutar con Node), más una partición controlada que atraviesa todo el dominio del grafo. PASS aislado sobre SHA 4bf88b85678e657ec48bae5b1195e6e642474c15 usando funciones reales groundHeight, blocked, lineBlocked, navigate, indexNavigationColliders, Pursuer.plan/createRCRecoveryProbe y crashRC/recoverRC; en fixture de dos compartimentos se rechazó el otro lado y hubo tres recuperaciones físicas consecutivas en la mitad conectada, además del fallback a mochila cuando el predicado rechazaba todos los candidatos. El fixture no tiene la geometría completa de la casa ni mueble animado (sweepClear stub); no equivale a partida real ni mide coste en móvil. Primer fixture con pared insuficientemente larga permitía rodearla; se corrigió el escenario de prueba, no se ocultó el resultado.
- QA-001 parcial adelantado para desbloquear M1: workflow nuevo .github/workflows/stabilization-qa.yml, 4bf88b8 y 143e34d. Exclusivo de fix/v5-release-stabilization; Node 22, npm ci/test/test:perf/build y matriz de Chromium RC, matcha, mando/piano, V5 brillo y golpe, checkpoints campaign y trials; artefactos; sin credenciales, Firebase ni deploy. No modifica workflows históricos. f15ac16 actualiza regresión V5: una carga consumida tras golpe, controles de brillo 100/135/175, persistencia y capturas A05/A02. No se ejecutó el navegador. Consulta de workflow push para 800e26e9e431c8aa425f5866b3165d66ed0874e6: sin ejecuciones devueltas por GitHub; no inventar PASS o estado en cola. Terminal sigue sin resolver github.com. Para confirmar, revisar Actions/ejecuciones y habilitación del workflow; el conector no ofrece disparo manual. El workflow no se activa con cambios solo en docs; SHA de pruebas más reciente 800e26e9e431c8aa425f5866b3165d66ed0874e6.
- G-CONT01: revisado contrato de guardado/recarga rc-setup, escape y aislamiento LP. Las suites campaign/trials quedan en CI, pero NO se declaran validadas. El P0 observado de segundo RC perdido aún requiere recorrido del mapa completo/partida; no afirmar resolución definitiva. M1 implementado en código, validación integrada BLOQUEADA; M2 pendiente. Continuar comprobando CI, y si no hay entorno ejecutable mantener bloqueo explícito y abordar M2 sin afirmar cierre de M1. Main y Firebase intactos.


### M2 · primera iteración (2 dic) — audio, entrada y diagnóstico táctil

M1 sigue implementado con QA integrada BLOQUEADA. Consulta del SHA 800e26e no devuelve runs; no se afirma que se ejecutó. Se avanza en M2 manteniendo el bloqueo explícito.
- G-AUD01/AUD-002: dcfaa9b, 7c9f227, d0900f7, 867dd9e. Política narrativa separada de amenaza: explore permite exploración; ganancia grabada .20 -> .10 y fallback sintetizado al 50%. Llegada, hide, sleep, lockdown, escape/ending sin música automática de exploración ni fallback de calma. En patrol/hunt/evaded/rc-setup/resting, peligro solo con actor disponible, estado pertinente, misma planta, entrada <3.8 m y salida <5 m (histéresis). Restauración por fase, no por amenaza anterior. Los loops grabados existentes reducen su gain a cero con transición .35 s; no vuelven a arrancar exploración si falta el buffer de peligro. Se conserva atmosférico/lluvia, buses ambiente y FX, duck, alerta no posicional y limiter, y A05/A02. AUD-002 corrige available??active en latido y peligro (false de cuarentena manda); se conserva prueba same-room/floor de heartbeat. Las pistas grabadas previamente aprobadas no se sustituyen.
- G-AUD02: c0e4e9e, b90d5d7, 19f5091. Primer gesto disponible de entrada si navigator.userActivation.isActive; al cerrar manual/continuar, pointer down/up y teclas de movimiento/interacción válidas se intenta desbloquear sin modificar mute explícito, ni iniciar desde un gesto artificial. Notice si falla; una sola instancia Sound y timer; se inicializa mix narrativo antes de start. La resolución tardía de resume no reanima escena pausada/destruida. Tests de lifecycle ampliados af83c87; falta ejecutar TypeScript y navegador. El arranque al entrar desde galaxia en Safari depende de activación real, no confirmado.
- G-AUD03: 7446ba3 + house. Grifo: gain anterior .085–.11 y cap .14 -> .26–.30 con cap .40 y calibración del clip; se conserva atenuación/estéreo/impacto/filtrado, cierre y pausa. Si el clip se decodifica después de abrir, se cambia con fade desde ruido de fallback. Caricia: level .60 -> 1, clip custom gain 1.45, fallback de ruido grave modulado en vez de tono genérico; cooldown existente. Pendiente audio real de ambos grifos, purr y assets; 2–3 variantes de animación se harán con M3. Danger-alert sigue sin nuevo asset autorizado; se conserva fallback generado.
- CTRL-001: 83080c1. Primer uso deliberado sigue aceptado; después de desconexión, índice nuevo, ID/mapping diferente o evento de reconexión, exige neutralidad de botones y sticks; cancela rumble; no cambia mapeos, haptic patterns ni interfaz. 11f312b agrega regresiones, 7749617 las incorpora a npm test.
- CTRL-002: d035f4d. Instrumentación SOLO en tests/house-furniture-browser.cjs sobre toque CDP real: orden de pointer/touch/click/capture, hit-test, rect y modo HUD, cancelaciones y tv.on antes/después; conserva condición tv.on && frame real y ningún bypass. No se ha reproducido el fallo aquí, por lo que NO se altera TV ni se da por resuelto. QA-002: 41e2f57 agrega TV/muebles y HUD Chromium/WebKit a workflow exclusivo de rama; sin deploy; máximo de paralelo de matriz 2, cancelación por nuevo push. La ejecución de CI no está confirmada.
- PASS aislado sobre 11f312be86cb9cd7e647c2c76adfe9e1b73ce82f: se ejecutó el test publicado de política de música, histéresis, actor en cuarentena, y sesión de entrada real con EventTarget/browser fakes. Primer uso, reconexión mismo índice, ID distinto, otro índice, evento entre polls, neutralidad de sticks y botones. PASS sobre 41e2f57: métodos reales RecordedAudio.setMood y HouseSound.setStoryPhase/setThreat/faucet con nodos WebAudio simulados: .10/.27, llegada y calma sin fallback de exploración, amenaza solo en fase, cambio de sample tardío y cap .40/cierre grifo. Parser JS de recorded-audio.js, sound.js, house.js, adaptive-input.js y ambos tests: PASS tras eliminar imports/export (no equivale a build). No reproducción de audio, iPhone/PS4 físicos, ni navegador. Tests TypeScript modificados al final NO ejecutados. Terminal repetida: node v22.16.0, git ls-remote falla DNS github.com. Push CI de af83c877a487033c999340af32c1cc971ea7012f: sin ejecuciones devueltas. 
- Próxima iteración: verificar CI o conseguir checkout autorizado; usar trace real para corregir CTRL-002 solo si evidencia causa; pruebas 2D primer gesto/pausa/mute/carga tardía y audio real/faucet/purr. Mantener M1 bloqueado en matriz. M2 sigue EN CURSO; no confundir implementación con QA. Main y Firebase sin modificación.


### M3 · refugio proactivo de Emy y caricias (2 dic)

Al reanudar se verificó HEAD 24bb779d6e5db28d90f0dd73f63b2e67cef28004, que ya contenía los cambios M2 anteriores registrados arriba. Se preservó ese trabajo. M1 y M2 continúan con QA integrada BLOQUEADA; no se ha reproducido CTRL-002 ni oído el audio. No declarar esos bloques cerrados.

- 07b42f4/491bc62/86bdaeb: Emy toma refugio local desde arrival y durante hide antes de que Kitty entre al escondite, incluso si el enemigo aún no existe como actor activo. Fuera de esos dos estados, utiliza amenaza disponible, misma planta aproximada, entrada 3.4 m / salida 5 m, modos coherentes y excluye cuarentena/KO/retreat/sleep. Mantiene el refugio aunque Kitty salga si sigue peligro. Búsqueda local existente una vez por entrada al estado, máximo 3 s de desplazamiento, fallback crouch visible en sitio; sin búsqueda global durante refugio. La orden stay se suspende y restaura, incluso en snapshot estable; la distracción explícita se mantiene durante patrulla ordinaria, pero llegada/hide la interrumpe con cue distract-cover, house.endEmyDistraction y sin reiniciar cooldown. Misiones de llave/vent y retirada al baúl conservan prioridad; no se ha validado físicamente una llegada durante fetch. Ninguna espera o cambio al reloj de Kitty. El código anterior podía volver a abrir el armario cerrado para Emy: se retiró esa escritura de las hojas. Solo entrada opcional ordinaria si hay paso real, puerta abierta >.85 y ventana suficiente >=.80 s (eadc68d/3bb383f), con comprobación de trayectoria; si no, refugio local. Compartir armario/cama durante llegada queda pendiente de una solución físicamente validada, se prioriza el refugio independiente.
- 475f052/b27e1ef/4fd4beb/ffda695/4c7ae94: tres variantes de caricia (levantar mentón, frotar mejilla, inclinar cabeza relajada) alternan en la reacción purr existente, misma duración 3.4 s, ángulos locales acotados y entrada/salida suave, sin desplazamiento de raíz, sin modificar mesh, esqueleto, texturas ni modo RGB; aplicadas a Original/Polish/Corrected/Mega. Reduce Motion omite overlay. Se bloquea una nueva caricia mientras reaction sigue activa y la llegada cancela reacción. No se ha visto render ni oído purr real.
- Regresiones publicadas: 3bb0e21/e3112e5/0bf4394/2b58bb3. Se modifica test antiguo que exigía atravesar armario sin abrirlo: ahora exige refugio físico y propiedad de las hojas por Kitty; no equivale a confirmar compartido. df242dc añade H01 a recorrido de llegada real de campaña; conserva 10 s y fallo/éxito. 1b348c7 agrega selector Chromium/WebKit y habilidades WebKit a workflow exclusivo de rama, sin deploy; npm test ya incluye emy-companion y emy-hide-independence.
- PASS aislado sobre 0bf439449b6b0ece8390e19e5d7d705410d060be: funciones reales del controlador de Emy, groundHeight/blocked/lineBlocked y basement en recinto sintético con mesa, roomAt fijo y poseEmy stub que registra modo; no mesh ni mapa completo ni A*. Llegada -> hold, movimiento local y crouch, conservar hold si Kitty sale, enemigo cerca y cuarentena, suspender/restaurar stay y snapshot, interrupción decoy una vez, armario no modificado. PASS aislado de selector de caricia, 3 gestos, ángulos, reset de overlay, ciclo y reduced motion sobre 2b58bb3, renderer de variante simulado. Parser JS tras retirar declaraciones módulo: PASS de house, companion, original y tres variantes sobre 2b58bb3. No npm build/test, WebGL/Playwright ni QA física ejecutados.
- Consulta de runs push para 24bb779d y 1b348c7: [[],[]]. Sin confirmación de ejecución si vacío. No deducir PASS ni workflow en cola.

| Caso T4 | Resultado actual |
|---|---|
| H01 | PASS fixture controlador; navegador campaña añadido, pendiente |
| H02 | Guardia de apertura/tiempo/ruta implementada; compartido real pendiente |
| H03 | Refugio independiente prioritario; compartir cama durante llegada pendiente |
| H04 | PASS fixture local mesa; otra habitación del mapa real pendiente |
| H05 | No navegación global en hold; fixture histórico de otra planta no reejecutado |
| H06 | PASS fixture cue de interrupción; reconciliación real y fetch pendiente |
| H07 | Temporizador no modificado; prueba campaña existente pendiente |
| H08 | PASS fixture hojas intactas; prueba real pendiente |
| H09 | Fallback acotado existente; bloqueo real/ruta dinámica pendiente |
| H10 | PASS fixture salida de Kitty durante peligro |
| H11 | PASS fixture retorno stay/follow y cuarentena |
| H12 | PASS fixture snapshot stay; recarga campaña y vida pendiente |
| H13 | Gestos conectados a cuatro rigs; capturas RGB y otras skins pendientes |
| H14 | Sin A* nuevo por frame en hold; coste y FPS físicos pendientes |
| H15 | Sin dependencia de Emy en updateHiding; prueba real pendiente |

M3 EN CURSO: faltan AI-001/002, PERF-002, PHY-001/002/003, pruebas de compartir refugio seguro, restauración y mediciones, según prompt. No repetir M2 ni modificar main. Conservar todos los pendientes de validación.

### M1 · corrección de persistencia matcha durante M2/M3 (2 dic)

- 5bed104, eed8706, e87d7ec: se detectó al revisar la nueva carga única que matchaSaveBucket=0 tras el golpe impedía guardar el aterrizaje al dejar el timer en cero. Ahora el aterrizaje estable tiene su propio flag por golpe y solo actualiza actor de la fase narrativa coincidente, después de MATCHA_LAND y con actor disponible. Si la receta termina cuando saveCheckpoint rechaza la pose, checkpointConsumedMatcha vacía únicamente la taza del entorno seguro anterior y persiste carga y débito juntos, sin copiar pose inestable de Kitty ni otros objetos. La carga sigue siendo única y renovable mediante receta nueva. 
- PASS aislado: se ejecutaron las nuevas aserciones publicadas en tests/matcha-recipe.cjs sobre funciones reales de matcha-power.js en e87d7ecd1bfe0746129b7ab7f9e7ae40ac5ea22f: taza vacía, preservación pose/entorno ajeno, débito 0, rechazo de actor en vuelo/cuarentena/fase diferente, guardado de KO aterrizado con timer 0 y reactivación con receta nueva. Parser JS de house.js PASS sin declaraciones de módulo; no equivale a build. No ejecutado npm ni navegador. CI rápida para 800e26e: run 46940269797 cancelado; push de e87d7ec sin runs devueltos al consultar. 
- Se preservaron commits concurrentes de M2 y M3; siguiente trabajo en sus pendientes documentados, sin declarar M1/M2 cerrados. 
