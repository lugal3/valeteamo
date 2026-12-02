# VALETEAMO — CIERRE TÉCNICO V5 / PROMPT MAESTRO PARA CODEX

## 0. Encargo y forma de ejecución

Actúa como ingeniero sénior responsable de la estabilización de ValeTeAmo. No estás comenzando un proyecto nuevo. Una auditoría previa ya identificó los archivos, riesgos y pruebas de esta versión. Lee este documento completo, verifica únicamente la base actualizada de origin/main según la sección 1 y empieza a IMPLEMENTAR, no a repetir la auditoría entera. La entrega es el sábado 5 de diciembre de 2026 (Chile). Miércoles 2: diagnóstico y preparación; jueves 3: correcciones e integración; viernes 4: QA y release candidate; sábado 5: solo emergencias.

Repositorio: `lugal3/valeteamo` (https://github.com/lugal3/valeteamo). Hosting: Firebase proyecto `valefc`. Vite, React, TypeScript, JavaScript, Phaser y renderizador propio WebGL; hay componentes Three.js. Node 22 en CI. La arquitectura existente se conserva.

**No hagas merge a main, no despliegues Firebase, no borres ramas y no alteres secretos.** El permiso es para crear una rama independiente de estabilización, modificarla, ejecutar pruebas y subir commits. Comprueba `git status` y el HEAD remoto antes de modificar o integrar. Si el usuario está trabajando en otra rama, no sobrescribas sus cambios. No fuerces pushes. No introduzcas dependencias nuevas salvo necesidad demostrada.

Trabaja por los bloques 01–07 de este documento, en orden salvo dependencia explícita. El protocolo de aprobación por puntos de la sección 0.1 es obligatorio y prevalece sobre cualquier instrucción posterior o anterior que parezca permitir pasar a otro bloque sin aprobación. Nunca entregues solo propuestas cuando tengas acceso a código y pruebas. Cada bloque debe dejar commits coherentes, pruebas enfocadas y un registro de traspaso. Si falta un recurso, marca el caso con evidencia, no inventes un resultado. No bloquees tareas independientes del mismo bloque por una hipótesis no confirmada.

## 0.1. PROTOCOLO OBLIGATORIO: el usuario solo enviará un punto (.)

Este archivo contiene TODO el contexto necesario para implementar y continuar ValeTeAmo. No solicites los prompts por separado ni le pidas al usuario repetir la auditoría, pegar código o recordar qué fase seguía. El usuario enviará un único carácter `.` para aprobar el avance presentado y autorizar la continuación. Interpreta ese mensaje como una orden de ejecución real, no como una consulta ni una petición de otro plan.

- Primer mensaje con este archivo: lee el documento completo, verifica el repo y comienza BLOQUE 01 inmediatamente. No esperes un punto inicial para arrancar.
- Si el bloque anterior está completo y su entrega está guardada y subida, un `.` aprueba ese avance para continuar al siguiente bloque pendiente. La aprobación no transforma pruebas pendientes en PASS ni elimina los riesgos documentados.
- Si el bloque anterior quedó a medias por límite de contexto, cuota, tiempo de sesión, entorno o un fallo recuperable, un `.` autoriza RETOMAR EL MISMO BLOQUE desde el último checkpoint remoto. No saltar a una fase nueva por haber recibido otro punto. Una vez concluido el bloque, entrega su cierre y espera el próximo punto.
- Si el bloque necesita una decisión sustantiva del usuario (por ejemplo, aceptar una alerta provisional, abandonar una función requerida, o aprobar un riesgo P1 que impida la entrega), explica la decisión y conserva el trabajo; no tomes un `.` como aceptación de riesgos no explicados ni como permiso para cambios destructivos. No preguntes decisiones menores que puedas resolver técnicamente. Si una limitación externa impide terminar, deja evidencia, realiza lo demás que sea independiente y señala claramente si procede continuar o si se necesita una decisión concreta.
- Aprovecha al máximo cada turno dentro del bloque: modifica código, reproduce, corrige, ejecuta pruebas pertinentes, revisa diff y publica los avances. Agrupa subfases coherentes; no te detengas después de una búsqueda, una edición trivial o una sola prueba para exigir otro punto. Tampoco sacrifiques calidad para marcar un bloque completo.
- Si el usuario pide cambios específicos durante un bloque, conserva lo hecho, incorpora los cambios autorizados al plan y al registro, y reanuda sin perder el contexto. No inventes autorización para features fuera del alcance congelado.
- Un `.` jamás autoriza merge a `main`, publicación Firebase, borrado de ramas, force-push, cambios de secretos ni aceptar una entrega como validada en hardware que no se probó. Estas acciones quedan fuera del permiso de ejecución. Tras BLOQUE 07, entrega SHA candidato y espera autorización explícita para cualquier publicación. No abras fases ficticias.

## 0.2. Persistencia y commits incrementales: requisito crítico, no opcional

La cuota de Codex puede agotarse sin aviso. El usuario debe poder volver a ChatGPT u otro agente y terminar el trabajo leyendo únicamente GitHub. No dependas de la memoria de la sesión, del historial del chat, de un diff no publicado ni de un entorno local efímero.

1. Crea `fix/v5-release-stabilization` exclusivamente desde el `origin/main` actualizado después del merge realizado por el usuario, o continúa esa misma rama si ya existe con trabajo de estabilización. Si ya existe, inspecciona su HEAD y registro; no la recrees ni la resetees. Configura upstream y sube la rama desde el primer checkpoint (solo a esta rama de trabajo). No modifiques `main` ni las ramas de referencia que aún existan. No dependas de que el usuario conserve V5 o haptics después de fusionarlas.
2. En el primer checkpoint crea `docs/v5-stabilization.md` y conserva una copia íntegra de ESTE archivo como `docs/v5-stabilization-prompt.md` (texto Markdown). Así cualquier agente con acceso al repo puede recuperar el contexto completo sin solicitar otra vez el archivo. No incluyas credenciales, tokens, secretos, rutas personales ni archivos privados en los commits o el registro.
3. Guarda los cambios en archivos reales conforme trabajas. Después de cada corrección o subfase coherente (no solo al final del bloque), revisa `git diff`, ejecuta la comprobación enfocada que corresponda, actualiza el registro, haz un commit descriptivo y ejecuta `git push origin HEAD:refs/heads/fix/v5-release-stabilization`. Verifica que el SHA remoto sea el del último checkpoint. No acumules todo en una sola edición gigante ni esperes al agotamiento de cuota para subir. No uses `git add -A` a ciegas: añade únicamente tus archivos pertinentes y el registro. No incluyas builds, node_modules, logs masivos, capturas innecesarias, secretos ni modificaciones ajenas.
4. Si una corrección aún no está lista, conserva un punto de trabajo recuperable en esa rama: cambios parciales aislados con mensaje `wip(<área>): ...` y estado EN CURSO o NO VERIFICADO, con los fallos/limitaciones reales anotados. Prioriza checkpoints sintácticamente válidos; si no puedes terminar una edición insegura, preserva el diff parcial como parche documentado en la rama en vez de dejar código inválido integrado. No escondas fallos, no declares WIP como candidato a entrega. No pierdas progreso por evitar un commit hasta terminar toda una fase.
5. Antes de terminar cualquier turno o presentar una fase, verifica estado local/remoto, publica todos los avances recuperables y deja la siguiente acción concreta. Si no puedes hacer push, informa con precisión del SHA local, archivos y error; intenta conservar un parche o artefacto accesible si el entorno lo permite. No afirmes que otro agente podrá recuperar cambios que no están en remoto. Nunca prometas que seguirás trabajando cuando la sesión termine.
6. Si ocurre un conflicto o el remoto avanza, inspecciona los nuevos commits y coordina la continuación. No fuerces push, no borres ramas ni sobrescribas modificaciones de otro agente. No repliques cambios que ya están publicados. Una sola rama de estabilización activa; ramas auxiliares solo cuando haya una necesidad técnica justificada y se registren con su SHA y propósito.

### Registro persistente mínimo (`docs/v5-stabilization.md`)

Mantén este archivo actualizado en cada checkpoint, en el mismo commit que los cambios cuando sea posible. Debe contener:

- Base auditada, base de implementación, nombre y enlace de rama, fecha, último checkpoint de código verificable por `git log`, bloque y subtarea activos.
- Tabla de TODOS los bloques 01–07 e IDs de hallazgo con estado: PENDIENTE / EN CURSO / VERIFICADO / BLOQUEADO / DIFERIDO. Distingue diagnóstico de corrección y aprobación del usuario de resultado de pruebas. Registra qué bloque se presentó al usuario y si el siguiente punto ya autorizó continuar.
- Por cada corrección: qué cambió, por qué, archivos y funciones, evidencia de reproducción, alternativas descartadas relevantes, commit(s) de código o referencia a su mensaje y padre, pruebas ejecutadas con comando y resultado real (PASS/FAIL/SKIP), logs/artefactos/enlaces, riesgos y pendientes. No intentes escribir dentro de un commit su propio SHA aún no generado: registra el SHA de código previo cuando corresponda, y en la entrega confirma el SHA final con `git rev-parse HEAD` y el remoto.
- Si hay trabajo a medias: instrucciones exactas para recuperarlo (archivo, símbolo, problema, qué funciona, qué falta, comando de prueba y próximo cambio). Incluye si la causa está confirmada o sigue siendo hipótesis y qué dato falta para resolverla.
- Próxima acción ejecutable, dependencias y condiciones para cerrar el bloque. Mantén checklist de EMY-H01–H15, pruebas globales y QA físico; no borres resultados previos ni declares PASS pruebas que solo se leyeron. Si cambió el SHA, especifica a qué versión corresponde cada prueba.

### Cierre de cada turno o bloque (visible al usuario)

Entrega un resumen breve y verificable con: rama y enlace, SHA remoto confirmado, commits de la iteración, cambios reales por ID/archivo, resultados de pruebas, fallos y pendientes, estado del bloque, enlace al registro persistente y siguiente subtarea. Si todavía falta trabajo, indica «BLOQUE EN CURSO — envía . para retomarlo». Si el bloque concluyó, indica «BLOQUE COMPLETO — envía . para aprobar y continuar al siguiente». No digas que una fase terminó si sus criterios esenciales no se cumplieron. Si queda una validación física pendiente, distinguir claramente implementación terminada de QA pendiente. No alargues el informe con planes ya conocidos.

### Recuperación si se agota la cuota

El agente nuevo (incluido ChatGPT) debe buscar la rama `fix/v5-release-stabilization`, verificar su HEAD, leer `docs/v5-stabilization-prompt.md`, `docs/v5-stabilization.md`, los commits recientes y los diffs relevantes, y retomar la subtarea indicada. Si ya existe trabajo local, preservarlo antes de cambiar de rama. Revisar CI de los commits exactos. No repetir bloques aprobados ni volver a auditar todo. Un único `.` en la sesión que retoma basta para autorizar el trabajo pendiente conforme a este protocolo, sin solicitar otra vez instrucciones. Si la rama no existe o el último avance no está remoto, no inventar cambios: explicar el faltante y recuperar solo lo verificable.


## 1. Punto de partida VERIFICADO (2 de diciembre de 2026)

- `main` durante la auditoría (referencia histórica, NO base de implementación): `35842dcb2bfeae8a0db7ff788f84e26809b6b81d`. El usuario realizará el merge de las mejoras pendientes antes de iniciar Codex; utiliza el nuevo SHA de `origin/main`.
- `feature/v5-final-experience`: `140b5cf4d085c49f4aff5ca9f92b58476b1b32c5` (assets de Antigravity). Este es el SHA de los archivos y hallazgos de auditoría que se citan debajo.
- `feature/v5-controller-haptics`: `465f8970f64c7903c37f78961d708df13c05c549`. Está 6 commits por delante y 0 por detrás de V5. Cambia solo `src/adaptive-input.js`, `src/lab/hud-feedback.js`, `src/lab/house.js`, `tests/controller-haptics.cjs` y `package.json`. Añade vibraciones contextuales, secuencias con silencios, intensidad por motor, cancelación y compatibilidad opcional. Se corrigió el último pulso del matcha a 28 ms para preservar su contrato.
- **BASE OBLIGATORIA DE IMPLEMENTACIÓN (instrucción actualizada, prevalece sobre todo el documento):** el HEAD de `origin/main` tras el merge de las mejoras realizado por el usuario, incluyendo V5 y vibraciones autorizadas. Los SHA `140b5cf4...` y `465f897...` son únicamente referencias históricas de la auditoría y de pruebas aprobadas; NO crees una rama desde ellos ni hagas cherry-pick de sus cambios ya fusionados. Verifica de forma mínima que el main remoto contiene las mejoras: si el SHA de haptics está disponible y es ancestro, es suficiente; si el usuario usó squash/rebase o borró la rama, confirma por presencia de `tests/controller-haptics.cjs`, su entrada en `npm test`, `createPadRumble` en `src/adaptive-input.js` y los perfiles/contextos de vibración en `src/lab/hud-feedback.js` y `src/lab/house.js`, además de las mejoras V5 ya auditadas. No repitas comparativas completas ni la auditoría. Si falta una mejora esencial que debía llegar con el merge, señala el bloqueo concreto antes de crear la rama; no fusiones tú, no reconstruyas cambios por duplicado ni utilices un SHA histórico como sustituto. Si ya existe la rama de estabilización con progreso, recupera el registro y continúa sin recrearla; no resetees ni fuerces su historia.
- CI V5 rápida: https://github.com/lugal3/valeteamo/actions/runs/46905958120 — `npm ci`, `npm test`, `npm run build`, `tests/house-quick-smoke.cjs` PASS. Otra rápida, 46919193499, cancelada: no cuenta como aprobada.
- CI integración V5: https://github.com/lugal3/valeteamo/actions/runs/46905957851 — 8/10 jobs aprobados: LP/álbum, selector Emy Chromium y WebKit, habilidades Emy WebKit, universo público/slots, PS4, laboratorio V5, matcha físico. FALLARON Checkpoints (job 143548062034) y Muebles y entorno (job 143548062121). Logs descritos más adelante. No se ha probado un recorrido físico completo.
- CI rápida de vibraciones: https://github.com/lugal3/valeteamo/actions/runs/46919839942 — PASS `npm ci`, `npm test` (incluye prueba nueva), `npm run build` y `tests/house-quick-smoke.cjs`. No confundir con una integración maestra ni con una prueba física del mando. La ejecución anterior falló por cambiar 28 a 70 ms en `matcha-ground`; ya reparado. No revertir esa corrección.
- No hay evidencia de FPS medidos en iPhone 14 ni de una fuga real de memoria. Las pruebas aisladas de la auditoría usaron módulos reales y fixtures sintéticos cuando no había acceso al navegador/checkout; no sustituirlas por declaraciones de PASS de CI. Los únicos PASS oficiales son los enumerados arriba. `npm run test:perf` queda pendiente de confirmación en la base de estabilización.

Arranque obligatorio (bash, desde el repo; si ya existe la rama de estabilización, retómala en vez de recrearla):

```bash
git status --short
git fetch origin --prune
git rev-parse origin/main
# Confirmar que origin/main contiene las mejoras del merge del usuario según el criterio anterior.
# No crear rama si falta el merge o si hay trabajo local que se podría perder.
# Solo para una rama NUEVA, tras confirmar la base y que no existe en local/remoto:
git switch -c fix/v5-release-stabilization origin/main
git rev-parse HEAD
npm ci
```

Registra el SHA exacto de `origin/main` del que nació la rama como base de implementación y referencia de rollback. No hace falta cambiar el main local ni depender de las ramas antiguas. La comprobación inicial es un control de seguridad breve, no una fase de investigación. Si la rama ya existe, recupera su HEAD y documentación y continúa el bloque activo.

Si hay archivos locales no confirmados, consérvalos; no uses reset --hard. Aplica obligatoriamente la sección 0.2: guarda el registro y una copia íntegra de este prompt en la rama, realiza el primer commit de continuidad y publica el checkpoint antes de emprender cambios extensos. Mantén la documentación operativa y concisa; no la conviertas en un proyecto aparte.

## 2. Congelamiento de diseño / requisitos no negociables

Mantener introducción, cuenta regresiva, galaxia, fotos/cartas/recuerdos, 3 slots y aislamiento de LP/replays, Corazones 2 / prólogo 2D, secuestro de Louis, entrada por ventana 3D, casa de dos pisos y sótano, puzzles llaves/caja fuerte/espejo/piano, secuestrador, Emy, teléfono, RC, muebles/libros/agua/vasos/cortinas/cuadros, matcha, rescate, finales y retorno a galaxia. La salida exterior en el inicio es un easter egg deliberado; NO cerrarla por considerarla bug. Furgoneta exterior: baja prioridad, comprobar si existe, no gastar tiempo si no bloquea.

Mega Emi RGB predeterminada y las otras tres variantes seleccionables. No rediseñar rig/texturas/anatomía, no rebajar resolución sin datos. Mantener aspecto del HUD, controles de iPhone 14 y PS4, sensibilidad del mando 1.34 adicional sobre touch, cuadrado interactuar, X saltar, triángulo linterna/teléfono, círculo agacharse, L1/R1 inventario incluyendo mano vacía, R2 lanzamiento; QTE del piano y acciones contextuales del RC. Mantener vibraciones y su ajuste de desactivación; no añadir vibración continua ni depender de que el hardware admita rumble.

Mantener matcha: 1–3 cucharadas, colores agua/matcha/leche distinguibles en mano y escena, leche parcial persistente, gesto mirar hacia arriba, consumo, poder único de 420 segundos y contraataque existente. No cambiar reglas de dificultad, vidas, tiempo de escondite de 10 s, ni lógica de finales. Mantener la notificación de final malo desbloqueado. Los accesos de pruebas deben permanecer protegidos por su puerta de contraseña local (no es autenticación de seguridad), nunca permanentemente visibles al público. Mantener A05 Onírico antes de llegada y cambio inmediato a A02 Terror psicológico al llegar, incluyendo checkpoints. Mantener las cuatro músicas, audio espacial de galaxia y efectos nuevos; no recuperar sonido antiguo de peligro Left 4 Dead.

Única nueva mecánica autorizada pendiente: Emy se esconde durante el peligro (bloque 04). Vibraciones ya implementadas y autorizadas después del prompt original; no reconstruirlas. Ningún otro feature nuevo.

## 3. Criterios de evidencia y economía de cuota

P0 bloquea historia o pierde progreso; P1 estabilidad/perf/compatibilidad importante; P2 perceptible; P3 cosmético. Un P0 potencial NO equivale a P0 real. Categorías de certeza: CI reproducido; fixture reproducido (no casa real); inspección de código; hipótesis; decisión deliberada. Cada caso tiene prioridad provisional que puedes corregir con evidencia. No arregles hipótesis por obligación. Haz pruebas pequeñas antes de refactors. Evita repetir cada suite larga después de cada línea; usa pruebas enfocadas y ejecuta suite completa en puntos de integración. No aumentar timeouts ni eliminar aserciones para esconder fallos; si cambia el contrato de una prueba, documenta la causa y añade aserciones equivalentes o más fuertes.

Los nombres/funciones y líneas citados están referidos a V5 `140b5cf4...`; el archivo `house.js` de haptics tiene desplazamientos pequeños. Usa búsquedas por símbolo. Fuentes directas: `https://github.com/lugal3/valeteamo/blob/140b5cf4d085c49f4aff5ca9f92b58476b1b32c5/<ruta>`.

## BLOQUE 01 — Progresión, guardado y objetos imprescindibles

Objetivo: ninguna pérdida de progreso, recorrido hasta salida desbloqueable, recuperación segura de Louis y RC. P0 potencial primero. Responsabilidad: Codex, con navegador y pruebas reales. Complejidad media/alta; riesgo de cambios narrativos alto, limita alcance.

### LOU-001 — Louis puede quedarse en una ruta bloqueada (P0 potencial, fixture reproducido)

- Archivos `src/lab/louis-escape.js` (`updateLouisEscape`, tramo `climb`/waypoint>=7, `exitRouteActive`, follow; aprox L76–155), `src/lab/house.js` (actualización cerca L2000–2024; cue `hidden` cambia a `rc-setup`). `src/lab/kitchen-hide-layout.js`, `navigation.js`, `world.js` según necesidad. Fixture de auditoría: `navigate` devuelve desplazamiento cero durante 30 s; `climb` permanece en waypoint7 y salida en waypoint0. No se confirmó que la geometría real permita producir esa obstrucción. Durante partes de `climb/hide` Kitty no puede jugar normalmente.
- Reproduce con casa y rutas reales, puerta/mueble y posiciones posibles, no inventes un obstáculo imposible. Instrumenta avance de waypoint, distancia al objetivo, duración sin progreso. Si el tramo puede bloquearse: reutiliza navegación, intenta rutas alternativas / replan con cooldown y recuperación a punto alcanzable coherente con fase, validando suelo, altura, colisiones y trayectoria. Evita teletransporte visible o saltar cue `hidden`. Si es únicamente un problema sintético, añade prueba defensiva y difiere rediseño.
- Aceptación: liberación, subida, escondite cocina, `rc-setup`, salida y reencuentro funcionan; recuperar un bloqueo no duplica a Louis ni deja bloqueado el control de Kitty; no se dispara final antes de completar objetivos; no atravesar paredes ni cerrar narrativa por timeout.
- Pruebas: `node tests/louis-rescue-feel.cjs`, `node tests/kitchen-louis-hide.cjs`, `node tests/luis-choreography.cjs`, `node tests/lois-motion.cjs`, `node tests/house-checkpoint-browser.cjs`, `node tests/rc-browser.cjs`. Añade fixture con bloqueo y recuperación acotada si se confirma.

### SAVE-001 — UI afirma guardado sin confirmar escritura (P1, inspección confirmada)

- `src/lab/house.js`: `saveCheckpoint` ~443–454 asigna `lastSafeCheckpoint` y llama `persistCheckpoint` sin retornar su resultado; `saveForPause` ~1189–1203 devuelve `!!lastSafeCheckpoint`, no persistencia. `src/demo/progression.js` `openRescueHouseSave.write` ~55–60 devuelve false para contenido idéntico, conflicto de escritura y error storage. `src/lab/pause-save.js` política `canSaveOnPause`. Fixture ya mostró escritura bloqueada y guardado idéntico false.
- No interpretes todo false como error: distinguir éxito escrito, sin cambios válido, lease vencido/conflicto, fallo de almacenamiento. Mantener API existente o adaptarla compatiblemente; no degradar protección contra tabs viejas. Verifica persistencia o resultado explícito; el texto de pausa debe reflejar si hay checkpoint durable, incluso si el nuevo no pudo escribirse. Nunca reescribir un slot diferente ni revivir uno borrado. Si no hay punto durable, avisar sin bloquear salida.
- Aceptación: almacenamiento funciona, escritura repetida, cuota/seguridad bloqueada, lease obsoleto, borrado y 3 slots independientes; pausa narrativa no serializa estados parciales; continuar conserva punto seguro; finalizar no resucita checkpoint. Pruebas `node tests/pause-save.cjs`, `node tests/campaign-slots.cjs`, `node tests/slot-management.cjs`, `node tests/epilogue-progress.cjs` y casos nuevos para distinguir estados.

### SAVE-002 — Contrato de recarga vs autoguardado (P1 de QA, fallo CI real; pérdida de progreso NO confirmada)

- Job https://github.com/lugal3/valeteamo/actions/runs/46905957851/job/143548062034. `tests/house-checkpoint-browser.cjs` L96–112 `reloadHouse` captura storage/expected ANTES de navegar; luego `openMenu()` usa `page.goto` y `assert.deepEqual` a L108. L220–231 captura árbol navideño tras `setPose({x:5.65,y:3.15,z:2.8,...,pitch:-.12})`. El registro persistido previo no contiene esa pose, y la salida de página llama `saveForPause()` (`house.js` ~3335/3337), que ejecuta `saveCheckpoint(true)` si estable. Log: Emy cambia de x6.348,z3.779 a x9.8,z9 y aparece pose exacta de la captura `x5.65,y3.15,z2.8,yaw2.6224465,pitch-.12`. Sin errores de consola. Causa probable fuertemente respaldada: autoguardado autorizado modifica campos volátiles; no afirmar pérdida de llave o narrativa.
- Mantén autoguardado real. Separa tres pruebas: (a) guardado de salida actualiza correctamente pose segura y estado permitido; (b) restaurar un snapshot durable explícito desde contexto nuevo conserva campos; (c) recarga durante peligro/animación mantiene último punto seguro. La prueba de captura QA puede restaurar pose o usar un contexto aislado, pero no ocultar bug real. Comprueba si `pagehide` y `visibilitychange` cobran doble o capturan estado distinto, y si snapshots de fixtures más nuevos son protegidos por el lease. Evita modificar checkpoints de campañas al usar LP. No sustituir igualdad por una aserción trivial.
- Reproducir el job con `HOUSE_QA_DIR=artifacts/checkpoints node tests/house-checkpoint-browser.cjs` (ver nombres de env exactos del workflow). Aceptación: completar todas las etapas de esa suite, preservar `picked`, vidas, puzzle, notas, tutoriales, slot, fases/álbum; pose exacta solo cuando permitida y válida. Validar malformados, recuperación y reanudación. Si la causa es exclusivamente contrato de prueba, corregir únicamente prueba y registrar por qué, sin tocar guardado funcional.

### RC-001 — Fallback a un punto bloqueado (P1 potencial; fixture reproducido)

- `src/lab/rc-car.js` `crashRC` L98–106: `choices.find(p=>!blocked(...))||RC_RECOVERY_SPOTS[0]`. Fixture con los cuatro puntos bloqueados produce coche disabled/interactable dentro del punto inválido. `house.js` ~2365–2368 retira inventario, sincroniza teléfono y ordena recuperar el auto.
- Comprueba posiciones realmente alcanzables, nivel y suelo; fallback búsqueda limitada a puntos seguros conectados. Si no hay ninguno, retorno coherente al inventario (coordinar `s.inventory.rc`, objeto taken, equipamiento, tablet/phone, mode, mensaje, checkpoint y `rcTrap`); no añadir una copia. No usar coordenadas arbitrarias sin validar. Conserva penalización y recuperación normal. Caso RC destruido con todas las posiciones bloqueadas: nunca perder posibilidad de finalizar.
- Pruebas `node tests/rc-car.cjs`, `node tests/rc-game-feel.cjs`, `node tests/rc-danger-feedback.cjs`, `node tests/rc-browser.cjs`. Añade caso de fallback, persistencia y única instancia. No cambiar bocina de 8s ni cámara/proyección.

**Cierre bloque 01:** correcciones/diagnósticos diferenciados; no dejar P0 confirmado abierto. Ejecutar pruebas unitarias enfocadas y suite checkpoints si el navegador está disponible. Si no pasa, no declarar bloque cerrado; registrar log exacto y continuar solo tareas independientes.

## BLOQUE 02 — Controles, haptics y CI de compatibilidad

Objetivo: corregir el fallo táctil real, conservar arrastre sobre HUD y garantizar regresiones del mando. Codex con Playwright Chromium/WebKit y logs; riesgo medio/alto de cambios a controles. No tocar estética.

### CTRL-002 — Toque contextual no enciende tele (P1, CI reproducido; raíz pendiente)

- Job https://github.com/lugal3/valeteamo/actions/runs/46905957851/job/143548062121. `tests/house-furniture-browser.cjs` L75–83: `interactWith('television',false)`, botón visible "Encender tele", CDP `touchStart` y `touchEnd` en centro del rect, luego espera `tv.on && tv.duration===2 && tv.frame>1`; timeout 90000 ms. Diagnóstico: `target:'television'`, `paused:false`, `power:true`, `tv.on:false`, `readyState:4`, `duration:2`, `paused:true`, sin error de medio, x2.99,z9.07. Pasaron arranque, piano y batería. No prueba un defecto del decoder.
- `src/lab/house.js`: `beginTouchLook` ~3096, `moveLook`, `endLook` ~3129, `dragClick` ~3163–3164, listeners pointerup/cancel/lostpointercapture/touchend y delegación click ~3192. `src/lab/movement-input.js` umbral 8 px y `hasControlTouch`. `src/adaptive-input.js` cambio de modo pointer/keyboard. `src/lab/house.css` `#lab-interact`, layout touch vs keyboard, `pointer-events:none` si disabled. `interact()` ~817, TV ~997; `HouseTelevision.sync` en `src/lab/television.js`. `interactWith(id,false)` prepara pose pero no activa el objeto.
- Instrumenta temporalmente eventos ordenados con `pointerId`, target real, hit-test `elementFromPoint`, capture, modo, disabled/visibility, `lookGesture`, cancelaciones, click detail, `runAction`, debouncing, `tv.power.on`. La UI puede cambiar cuando el input pasa de keyboard a touch; no asumir que sea la causa sin reproducción. Revisar fallback `touchend` que puede terminar un gesto sin el tipo pointerup y suprimir el click nativo; es una hipótesis, no un diagnóstico probado. Preserva toque secundario, arrastre sobre botón, click único, joystick simultáneo, capture fallback, liberación fuera de HUD. Evita modificar el reproductor mientras `tv.on` sigue false. Si falla solo en harness CDP, demostrar la discrepancia con un toque nativo y fortalecer la prueba sin desactivar la condición real.
- Pruebas: `node tests/house-touch-hud-browser.cjs` (Chromium y WebKit; synthetic pointer + native tap y CDP multitouch), `node tests/house-furniture-browser.cjs` (todo el recorrido), `node tests/camera-controls.cjs`, `node tests/adaptive-input.cjs`. Instalar browsers con `npx playwright install --with-deps chromium webkit` si corresponde. Aceptación: toque de TV funciona y reproduce frame real; movimiento+vista, arrastre sobre botones no activa, tap secundario activa una vez, botón contextual en matcha/puertas, salida de escondite, cancelación/rotación/blur sin controles pegados. No confundir Playwright con iPhone físico.

### CTRL-001 — Reconexión y cambio de mando (P2, fixture reproducido)

- `src/adaptive-input.js` `createInputSession.poll`: al cambiar índice, `previous=[]`; al desconectar, desbloquea. Fixture muestra botón cuadrado mantenido en otro índice/reconexión crea `pressed[2]=true`. Distinguir conexión inicial deliberada para iniciar modo de una reconexión tras pérdida de foco/dispositivo. Evita romper selección de mando cuando usuario pulsa por primera vez.
- Exigir neutralidad para acciones de flanco tras reconexión/cambio no inicial, liberar axes/botones anteriores; contemplar mismo índice con ID diferente. Rumble cancelado al desconectar, cambiar modo y foco. Pruebas `node tests/adaptive-input.cjs`, `node tests/controller-haptics.cjs`, `node tests/house-gamepad-browser.cjs`; añadir fixture de reconexión y que el primer uso normal todavía funcione.

### HAPT-001 — Integración de vibraciones ya implementada (regresión corregida, base PASS)

- No reimplementar. `src/adaptive-input.js` `createPadRumble`, `rumble`; `src/lab/hud-feedback.js` `createHaptics`, profiles y prioridades; `house.js` eventos. Conserva `matcha-hit [50]`, `matcha-wall [38,24,25]`, `matcha-ground [28]`. Prueba existente y nueva PASS en CI rápida. Mantener límite de 650 ms por secuencia, timers cancelables, fallback a actuador legacy y no-op sin soporte. Validar casos de pérdida de foco, orientación, cambio de modo, contexto, salida, desactivar ajuste. Las intensidades todavía son propuestas sin calibración de hardware; si mando alternativo no expone API, no simular éxito. No añadir polling pesado ni vibración que revele enemigo fuera de su señal narrativa. Pruebas `node tests/controller-haptics.cjs`, `node tests/matcha-recipe.cjs`, `node tests/hud-game-feel.cjs`, `node tests/house-gamepad-browser.cjs`.

### QA-001/002 — Cobertura de workflows (P1, inspección confirmada)

- `.github/workflows/integration-qa.yml` push/job limitados a `vltmtnhstlpcctw` y `feature/v5-final-experience`; `.github/workflows/warentina-final-qa.yml` solo `warentina` (multitouch, RC, perf); `.github/workflows/ios-production-smoke.yml` solo `fix/ios-scene-loading`, incluye comprobación URL publicada. La rápida funciona también en haptics; no decir que no hay CI. Adapta workflows existentes a `fix/v5-release-stabilization` o dispatch explícito según configuración actual. No ejecutar deploy. No disparar pruebas contra Firebase público por defecto; producción local build/preview para smoke. Evita duplicar matrices o activar todas por cada microcommit: conserva rápida y ejecución completa en puntos de integración. Revisa límites de jobs y cancel-in-progress; guarda artefactos de fallos. Asegura que las pruebas de touch/RC/perf corran en release candidate y que se puedan consultar logs.
- `node tests/ios-production-smoke.cjs`: inspecciona sus argumentos/env antes de ejecutar, usar build local; no asumir iPhone físico. No deshabilitar tests para conseguir green.

**Cierre bloque 02:** suites táctiles y PS4, regresiones haptics aprobadas; CI de estabilización habilitada; prueba física posterior. Si raíz de CTRL-002 no se reproduce, conserva instrumentación solo de QA, evidencia del job anterior y marca pendiente hasta CI verde, no arreglos especulativos.

## BLOQUE 03 — Recuperación de actores, físicas y navegación

Objetivo: evitar estados irrecuperables sin reemplazar motor. Codex, complejidad media; alto cuidado con fases narrativas y cachés. Agrupar cambios de navegación compartidos con Emy.

### AI-001/002 — Watchdog existente incompleto (P1 potencial, fixture + código)

`src/lab/pursuer.js`: `RECOVERY_MODES` ~19 no incluye `to-bed`/`to-entry`; `recoverPosition` ~189–234 valida candidato, suelo, dos salidas, navegación y distancia del jugador; `recoveryTick` ~236–265 omite perfiles de navegación y modos no listados, detección estacionaria principalmente `matcha-retreat`. `plan` ~599–626 tiene reintentos pero tareas pueden impedir fallback. Fixture NaN en `to-bed` no recupera; estacionario `to-entry` sin watchdog tras 12s; `search` en mundo abierto sí recupera. `available` excluye cuarentena y no finitos. No crear un segundo sistema paralelo.

Reproducir tareas de puerta/cama, matcha y persecución real con bloqueos; mantener intención, destino, fase narrativa y señales `at-entry`/`sleep`. Extender recuperación solo a modos necesarios con condición de movimiento esperado, cooldown, último punto válido y comprobación de trayecto. No confundir espera intencional, animación KO, dormir o atrapado con stuck. Evita mandar a cooldown genérico si debe cerrar la puerta/ir a cama. Si sin candidato, cuarentena con reintento limitado y recuperación coherente; no actor invisible que bloquee final. Validar RC-chase y matcha ragdoll existentes.

Pruebas `node tests/pursuer-perception.cjs`, `node tests/pursuer-plan-cache.cjs`, `node tests/house-navigation.cjs`, `node tests/rc-danger-feedback.cjs`, `node tests/matcha-recipe.cjs`, `node tests/rc-browser.cjs`. Añadir casos tarea bloqueada, no finitos y recuperación sin cambiar objetivos.

### PERF-002 — Caché de navegación no incluye cambio de estantería (P1, fixture reproducido)

`src/lab/pursuer.js` ~342–345 caché de topología dependiente de escotilla; ~378 filtra ocupación viva pero no restituye nodos inicialmente excluidos. `src/lab/shelf-books.js` `poseShelf` ~68–76 cambia proxies y `walkSurface`; caída/fallback ~94–110. `src/lab/emy-companion.js` ~386–393 usa dos planificadores Pursuer. Fixture: ruta bloqueada por pared, marcar walkSurface, `plan` sigue false; invalidar `nodes` manualmente produce true. No probado en mapa completo.

Introducir revisión de topología o invalidación explícita de todos los planificadores relevantes en transiciones estables (inicio/fin/reversión/restore de estanterías según cambios reales de passability). No invalidar por cada frame de animación ni variar orden de rutas originales. Mantener filtrado de ocupación actual y paridad. Pruebas `node tests/pursuer-plan-cache.cjs`, `node tests/shelf-books.cjs`, `node tests/emy-companion.cjs`, `node tests/house-furniture-browser.cjs`, `npm run test:perf`. Añadir caso real o fixture reproducible de mueble que libera paso; comparar rebuild count, rutas, coste antes/después en mismo escenario.

### PHY-001/002/003 — Datos físicos inválidos y recuperación (P1 potencial/P2)

`src/lab/noise-props.js` `releaseNoiseProp` ~359, `kickNoiseProp`, `recoverNoiseProp` ~389–413, `stepNoiseProps` ~415–553. Fixture yaw NaN se acepta, velocidad NaN; posición inválida con `environmentRest` válido recupera; sin referencia no recupera. `src/lab/environment-checkpoint.js` `restoreEnvironment` valida finitud y límites, no toda la ocupación real: fixture acepta prop dentro de sólido y sin flight. `src/lab/prop-collision.js` utilidades existentes. `house.js` restaura ambiente ~575, luego pose exacta segura ~583; el spawn fallback pudo ser elegido antes de restaurar colliders (hipótesis, verificar).

Validar inputs antes de liberar; recuperar de estado inválido desde referencia segura y origen canónico validado, sin recrear roto/spent, sin sacar props de su posición legítima (cajón, marco, nevera, vaso apoyado) por falsa colisión. Recuperación acotada y no bucles. Solo objeto imprescindible requiere fallback explícito; no reponer mágicamente todo objeto decorativo. Validar pose de Kitty tras ambiente restaurado también si exacta no válida. Evitar duplicación de notas/objetos/puzzles. Añadir tests malformed, all-blocked y persistencia. Pruebas `node tests/environment-interactions.cjs`, `node tests/noise-materials.cjs`, `node tests/held-interactions.cjs`, `node tests/matcha-recipe.cjs`, `node tests/drink-appearance.cjs`, `node tests/shelf-books.cjs`, browser furniture/matcha/checkpoint. Muebles/libros y colores matcha ya pasaron fixtures; no rediseñar.

### AUD-002 + RC-002 — Actores no disponibles tratados como activos (P2 reproducidos en fixtures)

`src/lab/threat-audio.js` L3 `foe.available||foe.active` permite heartbeat de actor quarantined aunque `available=false`; `src/lab/rc-car.js` `canTrapPursuer` ~159 usa `active`, acepta actor quarantined dentro de rango. `house.js` `doorActors` ~1979 y `emy-rescue.js` sentidos también usan active: auditar solo callers relacionados. Distinguir `available` explícito false vs ausencia de propiedad en fixtures (`available ?? active` si semántica compatible). No eliminar estados narrativos legítimos de audio/RC; evitar heartbeat/trampa/colisión con no finitos o actor no utilizable. Validar trampa real, mismos pisos, dormido/retirada/KO, final y Emy. Añadir fixtures de cuarentena y actor con disponibilidad ausente. No cambiar límites de trampa ni música por esta corrección.

**Cierre bloque 03:** pruebas de navegación y físicas, sin P0/P1 reproducidos pendientes por cambios nuevos. Comparar test:perf y reportar diferencias.

## BLOQUE 04 — Emy: última mecánica autorizada, refugio durante peligro

Objetivo: reaccionar de manera natural a la llegada del secuestrador, proteger la autonomía de Kitty y mantener compatibilidad con tareas, modelos, checkpoints y habilidades. Prioridad funcional alta por petición expresa aunque los defectos actuales se clasifiquen P2. Responsable: Codex, complejidad media/alta, riesgo alto si altera estados narrativos. Trabajar sobre lo existente, no una nueva IA.

### Evidencia de auditoría EMY-001–006

- `src/lab/emy-companion.js`: `updateEmyCompanion` ~561; `hide=enteringHide||player?.hidden` ~701. `scriptedHide` solo interviene en la elección compartida cuando Kitty ya entra/se oculta. El gato no busca cobertura de manera proactiva al activarse la llegada y cuenta regresiva (EMY-001, inspección). `house.js` ~2485 pasa `scriptedHide:events.phase==='hide'&&events.remaining>1.1`; último segundo puede quedar sin ruta apropiada (EMY-004, pendiente caso real). `optionalBusy` incluye hide.
- ~630–646: `stay` retorna temprano y borra ruta (EMY-005, fixture). `distract` completa 25 s antes de considerar hold. No cancelar automáticamente objetivos importantes: mantener semántica explícita de distracción, vent y entrega; si se interrumpe por peligro, emitir señal correcta y reconciliar `pursuer.endEmyDistraction()`/cooldowns/tarea. No perder llave u objeto.
- ~469–489 `findEmyRefuge`: busca puntos locales, filtra obstáculos, nivel, habitación, oclusión y `clearPassage`; ~491 `beginIndependentCover` y `updateIndependentCover` limitan movimiento a 3s, fallback crouch/hold. Reutilizar. Ya existe comportamiento independiente remoto entre pisos (fixture PASS).
- ~722 `hold` y ~743 `hiding` reanudan cuando `!hide` sin comprobar amenaza (EMY-002, reproducido en fixtures con chase y Kitty saliendo). En `sharedBed` se inicia `bed-exit` cuando Kitty sale incluso con peligro. `emy-rescue.js` `updateEmySenses` limita stages activos y pone alarm/earTurn a cero en `hiding`: adaptar animación discreta, no dar información omnisciente. `enemy.active` vs `available` relacionado con bloque 03.
- `house.js` ~2492–2495 abre armario mediante `poseFurniture` después de entrada de Kitty para Emy y vuelve a cerrarlo. EMY-003 P1 potencial: riesgo de revelar refugio o interferir con puerta, no reproducido en casa. `beginHiding`/`updateHiding` ~664–715 y `safeBedroomHide` ~2387–2391 ya son independientes: conservar. `field-arrival.js` refugios válidos `wardrobe` y `underbed`. No modificar qué refugio cuenta para Kitty.
- `snapshotEmyCompanion` ~337–345 guarda sharedBed como `hiding` en `from`; `restoreEmyCompanion` ~346–357 borra sharedBed y oculta geometría en `hiding` (EMY-006, fixture). No afirmar que el usuario puede guardar realmente en estado compartido, porque el guardado puede prohibirlo. Reconstruir estado coherente desde fase y posición, no persistir más datos de lo necesario.
- `tests/emy-hide-independence.cjs` ya verifica no esperar al gato, otra planta, ruta, distracción de 25s, refugio bajo mesa, hatch/trunk y reanudación. Parte del test espera retorno inmediato al dejar Kitty de esconderse en una situación sin peligro narrativo. Mantener ese comportamiento para escondites normales seguros; añadir casos con peligro real. No borrar aserciones antiguas indiscriminadamente.

### Diseño de implementación obligatorio

1. Deriva una señal de peligro de la fase narrativa (llegada/car-preview/hide y amenaza posterior relevante) y amenaza real local, con estado independiente de `player.hidden`. Evita leer omniscientemente posición del perseguidor: aprovecha sentidos existentes. La señal debe funcionar desde el inicio de la llegada, incluso si Kitty no se ha escondido. Temporizador narrativo sigue exactamente 10 s. Emy interrumpe comportamiento ambiental seguro, se alerta, orienta orejas/mirada, eriza pelo, reutiliza poses existentes.
2. Si Kitty entra al armario y Emy está suficientemente cerca, intenta compartir refugio **solo si existe espacio y acceso real**. No reabrir armario cerrado automáticamente ni esperar a que entre; si cierre ya ocurrió o trayecto inválido, refugio independiente. Debajo de cama: espacio y altura adecuados, sin clipping con Kitty/cama/suelo, comprobar trayectoria. Animación de entrada/salida discreta, mantener estado visual estable, no desaparecer cuando el diseño requiere presencia visible.
3. Emy lejos/otra planta/en actividad: no obligarla a cruzar casa. Selección local determinista, misma planta, evita peligro inmediato, conserva objetivo mientras sea válido. Usa `findEmyRefuge`/navegación existentes; si ruta falla, alternativa acotada o crouch/hold seguro. Evita bucles, coste per-frame y teletransporte visible. No atraviesa paredes/puertas/muebles ni bloquea actores.
4. Independencia de Kitty absoluta. No modificar condición `safeBedroomHide`, countdown, controles, cámara, poseTransition ni puerta para esperar a Emy. Si Kitty se esconde en último frame o Emy está en sótano, resultado debe ser idéntico al caso sin Emy. No poner actor del gato como bloqueo físico de ruta de Kitty.
5. Mientras peligro persista, Emy permanece en refugio aunque Kitty salga antes. Respiración y movimientos pequeños, no maullidos fuertes, no distracción/escaneo involuntarios. Si enemigo cerca, reacción de orejas y pelo discreta; silencio no debe crear ruido de IA. Cuando seguro, salir de manera coherente, seguir a Kitty, restaurar tareas/órdenes previas cuando aplicable. No permanecer escondida indefinidamente. Diferenciar refugio por peligro de escondite normal sin peligro.
6. Reset/vida/checkpoint/galaxia/WebGL/cambio variante: coherencia de fase, una sola instancia, no pérdida de tareas de vent/fetch, no error con hatch/trunk. No introducir estados persistentes innecesarios ni cambiar formato global sin migración. Mantener Mega Emi RGB y las otras variantes. No HUD nuevo.

### Matriz obligatoria de aceptación (registrar resultado de cada caso)

| ID | Escenario | Resultado exigido |
|---|---|---|
| EMY-H01 | Juntas al comenzar llegada | alerta y busca refugio antes de esperar a Kitty |
| EMY-H02 | Armario compartido | acceso real, postura válida, sin abrir puerta cerrada |
| EMY-H03 | Debajo de cama | espacio libre junto a Kitty, sin clipping |
| EMY-H04 | Otra habitación | refugio local estable |
| EMY-H05 | Otra planta | no cruza toda casa ni retrasa a Kitty |
| EMY-H06 | Distracción activa | tarea/estado de perseguidor coherentes y recuperables |
| EMY-H07 | Kitty entra en últimos segundos | temporizador y éxito idénticos sin esperar al gato |
| EMY-H08 | Kitty cierra armario primero | no reabrir, elegir refugio alternativo |
| EMY-H09 | Ruta bloqueada | fallback acotado, sin teletransporte visible ni bucle |
| EMY-H10 | Kitty sale mientras sigue peligro | Emy permanece segura |
| EMY-H11 | Peligro termina | reanuda seguimiento/órdenes pertinentes |
| EMY-H12 | Reinicio/vida/checkpoint | fase y gato coherentes, sin duplicados |
| EMY-H13 | Mega Emi RGB y otras variantes | mismo comportamiento, sin regresión visual |
| EMY-H14 | Rendimiento y navegación | sin caída relevante de FPS ni recalcular rutas cada frame |
| EMY-H15 | Independencia de Kitty | controles, armario y éxito jamás dependen de Emy |

Pruebas enfocadas: `node tests/emy-hide-independence.cjs`, `node tests/emy-companion.cjs`, `node tests/emy-autonomy.cjs`, `node tests/emy-abilities-noise.cjs`, `node tests/study-vent-motion.cjs`, `node tests/pursuer-plan-cache.cjs`, `node tests/capture-lives.cjs`, `node tests/house-checkpoint-browser.cjs`; usa los scripts de selector y habilidades de WebKit indicados en `integration-qa.yml` (verifica nombre exacto antes de ejecutar). Añade nuevos fixtures y un escenario de navegador de llegada real, sin depender de esperar 10s en tiempo real cuando un reloj controlado puede validar exactamente el mismo contrato. Prueba movimiento real y bloqueo de ruta. Reporta H01–H15 por separado, cuáles son automáticos, cuáles visuales/manuales, cuáles pendientes. No presentar fixture como captura de juego.

**Cierre bloque 04:** H07/H08/H15 son requisitos duros; si un diseño impide cumplirlos, descártalo, no sacrifiques jugabilidad. Si no hay tiempo para compartir un armario con seguridad, prioriza refugio independiente coherente antes que ruta que bloquea a Kitty. No eliminar capacidad existente legítima de compartir refugio sin explicar evidencia.

## BLOQUE 05 — Optimización medible (CPU/GPU/memoria/audio)

Objetivo: reducir costes de inicio y asegurar fluidez sin degradar visuales. Responsabilidad: Codex con profiling reproducible. PERF-001 prioridad alta tras estabilidad; PERF-003 facilita medir. No inventar benchmarks ni hacer refactors por intuición.

### PERF-001 — Decodificación simultánea y latencia de audio (P1 provisional, fixture reproducido)

- `src/lab/recorded-audio.js` `load()` ~73–110 `Promise.all` para legacy, 27 custom (excluye galaxia) y sprite. En fixture mock de fetch/decode se observaron 52 solicitudes de decodificación pendientes a la vez (24 base +27 custom +1 sprite). No equivale a 52 decodes simultáneos del navegador ni a consumo medido. `measurePCM` (`src/lab/audio-mastering.js`) recorre samples y ordena bloques RMS; `sound.js` ~59 aplica settings y setMood al resolver la carga entera. Riesgo móvil de pico de memoria, CPU y demora musical.
- Medir tiempo de primer sonido/música, pico de requests/decodes, memoria heap/PCM aproximada y tiempo de calibración en mismo build/viewport. Proponer cola acotada (p.ej. 4, ajustable según medición), priorizar música y señales esenciales, mantener sonido inicial y fallback inmediato, reproducir música cuando lista sin esperar efectos secundarios. Evitar latencia peor, duplicación de buffers y reintentos infinitos. Conservar fallback Ogg/Opus → M4A/AAC, legacy si falta, limpieza/abort al desmontar; no aplicar resultados tardíos a contexto destruido. No recortar audio sin evidencia ni eliminar assets aprobados.
- Aceptación: concurrencia acotada demostrada; no demora perceptible nueva en alerta/entrada; las cuatro pistas cargan, cambios de fase conservados; mute, pausa, salida/reentrada, errores de fetch/decode y abort. Métricas comparables antes/después; si cola empeora mucho el inicio sin beneficio, ajustar o revertir ese enfoque. `node tests/audio-mastering.cjs`, `node tests/audio.cjs`, `node tests/user-audio.cjs`, `node tests/rc-danger-feedback.cjs`, smoke local y perfiles de navegador. Añade test de cola y cancelación.

### PERF-003 — Medición de frame incompleta (P2, inspección)

- `house.js` sampler CPU empieza después de parte de resize/pad/syncPortrait (~2433) y termina ~3054; early returns pueden omitir trabajo. No es tiempo GPU. `src/lab/frame-budget.js`, `frame-sampler.js` ya separan pausa/cadencia y adaptación; fixtures PASS (5/15/30/60 caps, degradación sostenida, fixed mode, p95/hitches). No eliminar adaptación: medium scale 1/.85/.70 → low; evitar tratar pausas/cinemáticas como GPU load.
- Si ayuda a medir, instrumentar inicio/fin de frame, diferenciar simulación/render submit/RAF interval y early returns; no llamar gl.finish cada frame ni forzar GPU stalls. Medir escenarios idénticos (inicio, exploración, persecución, espejo, 4 modelos Emy, RC, matcha, postproc A05/A02). Registrar FPS mediano, frame p50/p95/p99, hitches, CPU submission, draw calls/triángulos si disponible, memoria y tamaño/resolución. Identificar hardware/browser/quality/viewport; SwiftShader no representa iPhone 14. No fijar un número de FPS inventado. `node tests/frame-sampler.cjs`, `node tests/adaptive-quality.cjs`, `npm run test:perf`.

### PERF-004 — Memoria temporal de Emy y ciclo de vida (P3/hipótesis, no fuga confirmada)

- `src/lab/emy-texture.js` cache refinements global; `src/lab/emy-model-selector.js` 4 modelos; `src/lab/emy-variants/mega/emy-coat.js` decodifica PNG y copia filas. PNG 1024x1024 RGBA8 ≈4 MiB sin mipmaps, ≈5.33 MiB GPU con mipmaps, no es medición de heap. No hay evidencia de fuga acumulada. Renderer ya tiene static/dynamic split, mirror gating, caché de contactos, dispose explícito; `house.js.stop` aborta listeners/RAF/timers/audio/renderer; `phone-ui.js.destroy` limpia viewer/observer/timers. Evita reescribir estos sistemas.
- Medir ciclos repetidos galaxia → casa → teléfono Emy → cambio de modelo → salir (p.ej. 5–10 ciclos); cuenta contexts/canvas, buffers/audio nodes/listeners cuando observable; comparar heap tras GC solo en entorno controlado y distinguir caché acotada. Si fuga real, reparar recurso exacto. No cambiar RGB, textura, rig ni resolución por sospecha. Tests `node tests/emy-surface-parity.cjs`, `node tests/png-repack.cjs`, suites selector y `node tests/house-gamepad-browser.cjs`.

### Otros candidatos no prioritarios

HUD `updateControls` consulta targets/placement múltiples veces, pero DOM/text ya se actualiza idempotente; optimizar solo si perfil real señala coste. Contact shadows usan cache; validar después de topología de estantes si hay evidencia. No introducir batch/refactor general de render ni tocar presets visuales. Revisar tamaño de build y descargas después de audio nuevo. Preservar `npm run test:perf` y paridad rutas.

**Cierre bloque 05:** reporta números y metodología real. Si el entorno no permite mediciones físicas, deja datos de navegador claramente identificados y checklist manual. No afirmar mejora porcentual basada en código. Mantén ajustes conservadores y commits reversibles.

## BLOQUE 06 — Audiovisual y assets finales

Objetivo: confirmar integración y eliminar pendientes audibles reales, no generar nuevos temas. Codex o ChatGPT puede verificar manifest/logs; reproducción real requiere navegador/hardware.

### AUD-001 — Grabación de alerta nueva ausente (P1 de requisito, inspección 404 en SHA V5)

- Commit `140b5cf4` añade 64 assets (32 IDs x 2 formatos): 4 pistas (`2d-antes-secuestro`, `2d-despues-secuestro`, `3d-exploracion`, `3d-peligro` bajo `src/lab/audio/music/`), 28 custom (`galaxy-space`, `heartbeat`, `emy-meow`, `emy-purr`, `kitty-step-1..6`, `pursuer-step-1..6`, `object-fall-1..4`, `matcha-bonus`, `matcha-punch`, `matcha-sip`, `matcha-stir`, `clock-tick`, `drawer-motion`, `faucet-water`, `fridge-motor`). Todos con Ogg y M4A; códecs y decodificación reales todavía deben verificarse.
- `src/lab/audio/custom/danger-alert.ogg` y `.m4a` no existen en SHA auditado (404 exactos). `src/lab/sound.js` `playDangerAlert` ~83–116 duck música/ambiente, playback `custom:danger-alert` no posicional, fallback sintetizado, cooldown 1.5s. `tests/rc-danger-feedback.cjs` valida llamado mock a asset, no presencia real. No recuperar Left 4 Dead ni descargar audio no autorizado. Verificar árbol actual, archivos locales de Antigravity y `audios.zip` si está disponible (raíz 404 en auditoría). Si hay grabación autorizada, incorporar variantes optimizadas y probar. Si no, conservar fallback funcional y marcar explícitamente que falta la grabación; no inventar asset o afirmar que se integró. Decisión de aceptar fallback para entrega corresponde al usuario.
- Si se encuentra la grabación, verificar codec/duración/peak/active RMS, volumen no posicional, mixer/mute y fallback. La calibración en `audio-mastering.js` usa prefijos; evaluar `custom:` con datos reales antes de cambiar, no clasificar como bug confirmado. Limiter existente debe preservarse. Asegurar que cues genéricas `alert` no llamen al audio antiguo; buscar referencias reales sin borrar archivos usados por otras funciones.

### Validación de música/espacio/mezcla

- `src/demo/GardenPrologue.tsx` ~30–32 import glob `PROLOGUE_SCORE` before/after; `src/experience/CosmosExperience.tsx` ~29/47–90 audio galaxia, fallback sintetizado y abort/close; `src/lab/recorded-audio.js` ~31–37 music/custom globs, `setMood` ~143–148 crossfade y offsets; `src/lab/sound.js` mezcla, `effect` ~348–369 selección custom + oclusión, `sampleLoop`, `setHideQuiet` ~608–618; `house.js` ~2990–2994 heartbeat, fridge, stir. `src/lab/threat-audio.js` AUD-002 en bloque 03. Fixtures previos PASS latido same room/floor, pausa, reducción ambiental, lowpass, reverb, atenuación y limitador; cuarentena FAIL. No equivalen a playback audible.
- Verifica las cuatro pistas en las fases correctas, Ogg/Opus y AAC M4A compatibles con los navegadores objetivo, primer gesto desbloquea sonido, ausencia de duplicación al regresar, pausa/blur/WebGL/galaxia, offsets y recuperación de checkpoint. Verifica volumen y silencio progresivo al ocultarse; no quitar toda señal esencial de amenaza ni superponer respiración innecesaria si música ya la trae. Emy purr/meow, pasos por material, objetos, reloj, grifo, frigorífico, cajones y matcha. Heartbeat solamente misma habitación/piso con actor disponible, no después de amenaza. Prueba estéreo y oclusión; efectos de sonido no cambian la IA salvo cues existentes.
- `src/lab/postprocessing/campaign-look.js`: `campaignPresetForPhase` explore→A05, resto→A02 según implementación existente; `house.js` llegada ~2324 y restore ~627 sincronizan. Verificar transición inmediata y restore sin modificar look aprobado. `node tests/campaign-look.cjs`, `node tests/postprocessing-config.cjs`, `node tests/audio.cjs`, `node tests/audio-mastering.cjs`, `node tests/user-audio.cjs`, `node tests/rc-danger-feedback.cjs`. Build/preview local y revisión de manifest/requests 200; no desplegar. Prueba física Safari/PC pendiente si no disponible.

**Cierre bloque 06:** manifest de assets y reproducción efectiva, problemas de grabación explicados sin ocultarlos. Si falta archivo original, no bloquear arreglos independientes; entregar alternativa y estado al usuario.

## BLOQUE 07 — Integración y release candidate (RC)

Objetivo: terminar con una versión candidata identificable y rollback, no con mera lista de modificaciones. Solo correcciones de regresiones. No merge/deploy sin autorización explícita. Antes de empezar revisa registro y `git status`, branch/HEAD y remoto, no sobrescribir trabajo concurrente.

Ejecuta en entorno limpio Node 22, dependencias y browsers reales:

```bash
npm ci
npm test
npm run test:perf
npm run build
npx playwright install --with-deps chromium webkit
node tests/house-quick-smoke.cjs
node tests/house-checkpoint-browser.cjs
node tests/house-furniture-browser.cjs
node tests/house-touch-hud-browser.cjs
node tests/house-gamepad-browser.cjs
node tests/rc-browser.cjs
node tests/cosmos-public-flow.cjs
```

Además ejecutar matriz completa de `integration-qa.yml` (selector modelos Chromium y WebKit, habilidades WebKit, LP/álbum, universo slots, matcha y V5) con sus comandos/variables exactos; reutilizar workflows adaptados y artefactos. No duplicar innecesariamente una suite que ya corrió exactamente en el SHA candidato. Ejecutar iOS production smoke sobre build local, verificar argumentos/env de script y nunca sobre Firebase público sin permiso. `npm run test:browser` según su alcance. Registrar comando, SHA, fecha y estado PASS/FAIL/SKIP, logs y artefactos, no solo un número de checks. Si suite larga falla, conservar log y repetir solo caso tras arreglo, después suite completa correspondiente. No elevar timeout sin demostrar que espera trabajo real. Capturas/perf no son equivalentes a prueba de hardware.

### QA manual (si no hay dispositivo, entregar lista al usuario; nunca marcar PASS inventado)

- PC: partida nueva desde countdown/galaxia, 2D y secuestro, ventana, Emy, llave/caja fuerte/espejo/piano, llegada y esconderse (10s), persecución, sueño y cacería, matcha, sótano y liberar Louis, RC/trampa, salida, final y regreso. Verificar final malo y desbloqueo de álbum, retorno/reintento, 3 slots, backup/import, recarga tras hitos, LP/replays aislados y acceso público sin panel LP. Exterior inicial sigue deliberadamente explorable.
- iPhone 14 Safari: horizontal, botones seguros y HUD visible, joystick y cámara simultáneos, drag sobre botón sin disparo, tap secundario una vez, rotate durante contador, cambio de aplicación, reanudación audio, matcha y colores en mano, RC y escaleras, Emy H01–H15, foto/galaxia y retorno. Medir temperatura/fluidez razonable con FPS opcional sin confundir perfil de laboratorio. No activar pantalla completa si navegador no la admite; no romper audio por autoplay.
- DualShock 4 Bluetooth (alternativo): calibración si mapping no estándar, controles y sensibilidad, selector Emy/teléfono/menús, mano vacía, lanzamiento, piano, RC, desconectar/reconectar, vibraciones diferenciadas de pickup/captura/alerta/matcha/RC/mueble, desactivación, pérdida de foco, ningún motor pegado. Si el dispositivo no ofrece vibración, juego sigue operativo y se registra como limitación, no fallo de historia.

### Criterio de salida

1. Ningún P0 confirmado abierto; todos los P1 corregidos o evaluados explícitamente con riesgo/mitigación y aprobación del usuario si bloquean. No ocultar fallos CI. P2/P3 solo si beneficio justifica riesgo.
2. Historia completable, guardado durable, Mega Emi RGB default, 4 variantes, Emy H01–H15 sin bloquear a Kitty, controles, audio y estética congelados. Sin errores críticos en consola ni pérdidas/duplicación de actores/objetos. Peso build documentado y perfiles de rendimiento comparables, limitaciones físicas claras.
3. Rama y SHA candidato, commits, pruebas/artefactos, lista de incidencias conocidas con prioridades, instrucciones exactas de checkout/preview, rollback al SHA registrado de `origin/main` fusionado que sirvió de base si falla la nueva rama. No reset/force-push ni despliegue. Preparar propuesta de PR sin fusionar; si crear PR no está autorizado, entregar título/cuerpo sugerido solamente.
4. Entregar informe corto, indicar qué realmente se ejecutó, qué falta, qué debe probar el usuario y por qué. Conservar el SHA de la base fusionada y las referencias históricas de V5 y vibraciones; no depender de ramas antiguas que el usuario pueda borrar.

## 4. Protocolo de continuidad y ownership

Después de cada subfase coherente y al cierre de cada bloque actualiza `docs/v5-stabilization.md` con IDs y estados; realiza commits y pushes incrementales según sección 0.2, con mensaje descriptivo (ej. `fix(save): distinguish durable checkpoint outcomes`). Antes de siguiente bloque, revisa HEAD y status, no reapliques cambios ya presentes. Evita dos agentes editando los mismos módulos: una sola rama de implementación activa; si otro agente trabaja en paralelo, usa otra rama con archivos disjuntos y coordina antes de integrar. ChatGPT puede revisar logs, evidencia, cambios acotados y preparar traspaso; Codex prioriza código difícil, profiling y Playwright. El usuario valida hardware y autoriza merge/deploy. No ejecutar acciones futuras de forma ficticia: trabaja hasta límite actual y entrega traspaso reproducible si te quedas sin cuota.

**Instrucción inmediata:** verifica el HEAD y crea `fix/v5-release-stabilization` desde el `origin/main` fusionado confirmado o continúa la rama existente; guarda y sube el registro y el prompt completo. Inicia BLOQUE 01 o retoma el bloque activo si ya existe progreso. Ejecuta el máximo trabajo útil dentro de ese bloque, con commits y pushes durante la implementación. Cuando cierres el bloque, presenta evidencias y espera un único punto para continuar. Si queda incompleto, deja checkpoint remoto y tarea siguiente para que el punto reanude el mismo bloque. No me preguntes decisiones menores ni me devuelvas este plan sin implementar. Mantén los resultados de pruebas fieles. Si una fase se bloquea por un recurso ausente, registra la limitación y continúa tareas independientes del bloque. No modificar main ni Firebase.

---

# ANEXO A — Referencias internas para continuar cada bloque (no son archivos adicionales)

Estas instrucciones de continuación están incluidas aquí para que el usuario no tenga que copiar ningún prompt adicional. El agente las consulta internamente cuando recibe `.` según sección 0.1. C00 sirve para recuperar una sesión y C01–C07 sintetizan el bloque correspondiente sin reemplazar sus requisitos completos. La aprobación por punto y los checkpoints remotos de las secciones 0.1–0.2 prevalecen sobre este anexo.

## C00 — Retomar sin repetir trabajo (recomendado para cada cambio de sesión)

Continúa ValeTeAmo, repo `lugal3/valeteamo`. Lee `docs/v5-stabilization.md` y `docs/v5-stabilization-prompt.md` de la rama `fix/v5-release-stabilization`. Base V5 auditada `140b5cf4d085c49f4aff5ca9f92b58476b1b32c5`; referencia histórica de vibraciones aprobadas `465f8970f64c7903c37f78961d708df13c05c549`. La base efectiva es el SHA de origin/main fusionado registrado al crear la rama; no recrear desde los SHA históricos. Comprueba `git status`, HEAD remoto y commits posteriores. No reinicies fases ya verificadas, no sobrescribas cambios locales, no reimplementes vibraciones. Reanuda el bloque activo según evidencia, o el siguiente si ya fue aprobado con un punto. Completa tanto trabajo útil como permita la sesión DENTRO de ese bloque. Guarda estado y pruebas reales en el registro, commits y pushes incrementales conforme a 0.2; al cerrar espera el punto siguiente. No merge main ni Firebase, ni nuevas features excepto Emy refugio. Si una hipótesis no se confirma, documenta y sigue. No pidas decisiones menores ni devuelvas solo planificación.

## C01 — Progresión y guardado

Trabaja el BLOQUE 01 del maestro. Prioriza LOU-001 (P0 potencial, ruta de Louis bloqueada solo en fixture: `src/lab/louis-escape.js`, `house.js` cue hidden→rc-setup). Reproduce con geometría real antes de modificar. Recuperación conserva intención, no teletransporte visible ni bloqueo de Kitty. SAVE-001: `saveForPause`, `saveCheckpoint`, `persistCheckpoint` en `house.js`, `openRescueHouseSave` en `src/demo/progression.js`; distinguir escritura, snapshot idéntico, conflicto y fallo storage; mantener leases y slots. SAVE-002: job 143548062034 del run 46905957851 falla al comparar antes/después de navegar, la pose del árbol `5.65,3.15,2.8` aparece por autoguardado probable; separar restauración de snapshot y guardado de salida, no eliminar autoguardado ni afirmar pérdida no probada. RC-001 `crashRC` en `rc-car.js` no puede volver a posición bloqueada si todos los puntos fallan; fallback seguro sin duplicación. Ejecuta unitarias `pause-save`, `campaign-slots`, `slot-management`, `louis-rescue-feel`, `kitchen-louis-hide`, `rc-car` y suites `house-checkpoint-browser.cjs`, `rc-browser.cjs` según cambios. Añade regresiones y registro. Si un fallo de CI es del contrato, demuestra equivalencia antes de ajustar prueba. No cambies historia, matcha, tiempo de escondite, dificultad ni main/Firebase.

## C02 — Compatibilidad, controles y CI

BLOQUE 02. Reproduce CTRL-002 del job 143548062121/run 46905957851: `tests/house-furniture-browser.cjs:83`, TV no enciende tras CDP touchStart/end; target television, paused false, power true, tv.on false, readyState4 sin error. Inspecciona `house.js` beginTouchLook/endLook/dragClick/click routing, `adaptive-input.js`, `movement-input.js`, `house.css`; instrumenta punteros/target/capture/modo/disabled/click antes de tocar. No rediseñar reproductor por defecto. Mantener drag sobre HUD sin activar, tap secundario una vez, joystick independiente, cancelar blur/rotate. CTRL-001 reconexión no inicial con botón mantenido exige neutralidad; preserva primer uso. Haptics ya PASS en 465f897, conserva matcha [50], [38,24,25], [28]; cancelación y fallback, no simulación hardware. QA-001/002 adapta workflows existentes limitados a ramas antiguas a estabilización; build local, no deploy. Ejecuta `node tests/house-touch-hud-browser.cjs` (Chromium/WebKit), `house-furniture-browser.cjs`, `house-gamepad-browser.cjs`, `adaptive-input.cjs`, `camera-controls.cjs`, `controller-haptics.cjs`, `matcha-recipe.cjs` según cambios. No desactivar tests ni subir timeout arbitrariamente. Registra raíz real y casos pendientes.

## C03 — IA, físicas y navegación

BLOQUE 03. AI-001/002: `pursuer.js` recoverPosition/recoveryTick/RECOVERY_MODES/plan, to-bed/to-entry sin watchdog; reproducir bloqueo real, preservar tareas, no cooldown genérico ni reescribir IA. PERF-002: cache de nodos por hatch no incluye cambios walkSurface de `shelf-books.js`; reproducido false→false→true al invalidar manualmente. Invalidar topología solo en transiciones estables y también Emy planners; medir paridad y rebuilds. PHY-001/002/003: validar finitos en `noise-props.js`, recuperar desde environmentRest/origen válido, `environment-checkpoint.js` restore no acepta props realmente atrapados pero conserva soportes legítimos; no duplicar rotos/spent. AUD-002/RC-002: disponibilidad explícita false debe excluir heartbeat y cierre trampa, `threat-audio.js`, `rc-car.js`; revisar callers relacionados, preservar fixtures. Ejecuta `pursuer-perception`, `pursuer-plan-cache`, `house-navigation`, `environment-interactions`, `shelf-books`, `held-interactions`, `drink-appearance`, `matcha-recipe`, `rc-danger-feedback` y `npm run test:perf`, browsers afectados. No cambiar motor ni rediseñar muebles o matcha. Registra evidencia fixture vs mapa real.

## C04 — Emy se esconde (última mecánica autorizada)

BLOQUE 04, matriz EMY-H01–H15 del maestro. `emy-companion.js` updateEmyCompanion/findEmyRefuge/beginIndependentCover/hold/hiding/snapshot/restore, `emy-rescue.js` sentidos, `house.js` scriptedHide y puerta, `field-arrival.js`. Reaccionar desde llegada y no esperar player.hidden; alerta orejas/pelo, refugio local. Compartir cama/armario solo si espacio y acceso seguro, nunca reabrir puerta que Kitty cerró ni retrasar controles, countdown de 10s ni éxito. Si lejos/otra planta/ruta bloqueada, elegir refugio independiente estable. Mantener refugio mientras peligro continúa aunque Kitty salga; silencio y animaciones discretas, salida segura, reanudar órdenes/tareas/habilidades. Mantener distracción 25s y reconcile correctamente si debe interrumpirse, conservar vent/fetch/llave/hatch/trunk. Reset/vida/checkpoint/WebGL/model switch coherentes, Mega Emi RGB default, sin HUD nuevo ni rediseño. Ejecuta `emy-hide-independence`, `emy-companion`, `emy-autonomy`, `emy-abilities-noise`, `study-vent-motion`, `capture-lives`, `house-checkpoint-browser` y suites selector/habilidades WebKit de workflow. Añade browser de llegada real y todos los casos H01–H15, marca físicos pendientes. H07/H08/H15 son condiciones duras: Kitty jamás espera al gato. Si compartir no es seguro, refugio independiente, no sacrificar progreso.

## C05 — Rendimiento

BLOQUE 05. PERF-001: `recorded-audio.js.load` 52 decodes pendientes en mock (24 base +27 custom +sprite), `measurePCM`, `sound.js` setMood tras carga total. Mide inicio/PCM/latencia; cola limitada (p.ej. 4 ajustable), esenciales prioritarios, abort/dispose, no perder primer cue ni duplicar audio. PERF-003: sampler de frame CPU omite trabajo temprano/early returns; distinguir submit de GPU, mantener frame budget adaptativo. PERF-004: cache Mega RGB 1024x1024 no fuga demostrada; medir ciclos de salida/entrada/modelo/phone y arreglar solo recurso fugado. No rebajar texturas, cambiar shader/rig ni presets, no refactor general por intuición. `npm run test:perf`, `frame-sampler`, `adaptive-quality`, `audio-mastering`, `audio`, `user-audio`, `emy-surface-parity`, `png-repack` y smoke. Informar antes/después con mismo browser, calidad, viewport, escenario, p95, tiempo carga, draw calls/memoria si disponible; no inventar FPS de iPhone. Si no hay mejora medible, revertir cambio riesgoso. Registrar limitaciones.

## C06 — Audiovisual

BLOQUE 06. Base V5 añade 4 músicas y 28 efectos x Ogg/M4A. `danger-alert.ogg`/`.m4a` faltan en SHA auditado; busca grabación autorizada en fuentes Antigravity locales/audios.zip, no recuperar Left 4 Dead ni inventar asset. Si ausente conservar fallback sintetizado e informar. `sound.js.playDangerAlert`, `recorded-audio.js`, `audio-mastering.js`, `threat-audio.js`, `src/demo/GardenPrologue.tsx`, `src/experience/CosmosExperience.tsx`, `postprocessing/campaign-look.js`. Prueba cuatro pistas, galaxia, heartbeat misma habitación/piso y actor disponible, pasos/ronroneo/matcha/interacciones, oclusión, silencio de escondite, mezcla/mute/pausa y recursos al reentrar. Mantener A05→A02 inmediato, restore y estética. Confirma build local asset requests y playback real Chromium/WebKit. `node tests/audio.cjs`, `audio-mastering.cjs`, `user-audio.cjs`, `rc-danger-feedback.cjs`, `campaign-look.cjs`, `postprocessing-config.cjs`. No afirmar audio oído si solo se verificó manifest. No deploy.

## C07 — Release candidate y traspaso

BLOQUE 07. Verifica HEAD y registro. Ejecuta `npm ci`, `npm test`, `npm run test:perf`, `npm run build`; matriz `integration-qa.yml` y touch/furniture/checkpoints/PS4/RC/slots/iOS smoke local. Reutiliza runs aprobados solo del mismo SHA. Si falla, log exacto, fix focalizado, no debilitar tests. Revisar historia completa y finales/álbum/slots; Emy H01–H15; Mega RGB; consola, build size, memoria/rendimiento y activos de audio. Pruebas manuales PC/iPhone 14/PS4 claramente pendientes si no hay hardware. Entregar SHA candidato, pruebas PASS/FAIL/SKIP, incidencias P0–P3, link a rama, estrategia rollback (SHA de origin/main fusionado registrado al crear la rama), cómo probar y propuesta PR. Ningún P0 confirmado abierto; P1 evaluados explícitamente. NO merge ni Firebase hasta aprobación. No nuevas funcionalidades ni cambios cosméticos.

---

# ORDEN FINAL PARA CODEX

No respondas únicamente con este plan ni con una promesa. Empieza a trabajar ahora. Mantén el avance recuperable en GitHub durante toda la ejecución. A partir de este momento el usuario enviará `.` para aprobar y continuar, sin necesidad de otros prompts. Si Codex agota la cuota, otro agente debe poder asumir el trabajo desde el último commit remoto y el registro, sin depender de información que solo exista en esta sesión.