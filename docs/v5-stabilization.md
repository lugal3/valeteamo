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