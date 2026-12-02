# ValeTeAmo V5 — lista de aceptación del candidato

Estado: preparación de M7, **no autorizado para publicar**. Rama `fix/v5-release-stabilization`. Base main comprobada el 2 dic 2026: `186a194de5905ca2036d43fdb8ddaae62431432b`. No fusionar ni desplegar antes de aprobación. La lista no representa pruebas físicas ya realizadas.

## 1. Probar una copia aislada

Desde la copia local o Codespaces:

```bash
git fetch origin
git switch fix/v5-release-stabilization
git pull --ff-only origin fix/v5-release-stabilization
git rev-parse HEAD
npm ci
npm run build
npm run preview
```

Si no existe todavía una rama local, usar `git switch --track origin/fix/v5-release-stabilization`. No sobrescribir cambios locales: revisar `git status` primero. Abrir la URL local que muestra Vite; para iPhone en la misma red, usar la IP local del equipo y `npm run preview -- --host 0.0.0.0`. En Codespaces, usar el puerto reenviado de preview con permisos adecuados, no publicar un enlace privado con el contenido de regalo. Mantener Firebase intacto. Usar un perfil de navegador/slot nuevo o exportar respaldo antes de probar. No probar sobre la partida real de Vale.

## 2. Pruebas manuales prioritarias

Anotar SHA, dispositivo/navegador, calidad gráfica, paso, resultado y captura si falla. No marcar PASS por haber pasado un test automatizado equivalente.

| Orden | Prueba | Aceptación | Estado físico |
|---|---|---|---|
| P0-1 | PC, flujo integral desde administración | Contador y galaxia; animación completa; cartas, selección de slot, 2D y secuestro; ventana y casa; avance sin bloqueo | Pendiente |
| P0-2 | 3D, llave/caja/piano/escondite | Interacciones visibles y alcanzables, fase de ocultación conserva cuenta de 10s, no pérdida de controles; Emy encuentra refugio propio o comparte si es seguro | Pendiente |
| P0-3 | Louis y RC | Liberación y recorrido completo hasta detrás de la barra; kit disponible; tres recuperaciones seguidas tras impactos; no duplicación ni pérdida; trampa automática, cierre único, salida y final bueno | Pendiente |
| P0-4 | Guardado | Recargar tras hitos y durante peligro; último checkpoint durable; 3 slots aislados, álbum, backup/import; LP no altera campaña | Pendiente |
| P0-5 | Derrota y modo fácil | Vidas, respawn y final malo desbloqueado; álbum y retorno; Emy rescata según dificultad elegida, sin bloqueo | Pendiente |
| P1-1 | iPhone 14 horizontal | Joystick+mirada, arrastre sobre botones sin activarlos, tap posterior una vez, TV real, rotación y cambio de app sin controles pegados | Pendiente |
| P1-2 | DualShock 4 | Cuadrado interactuar, X salto, sensibilidad, piano y caja; teléfono/Emy con sticks/cruceta; desconexión/reconexión sin acción espuria; vibración y opción de apagarla | Pendiente |
| P1-3 | Matcha | Colores en mano (polvo/agua/leche); receta correcta; beber mirando arriba y bajar vista sin cancelar; 420s activos, múltiples golpes, caída y recuperación; nueva receta tras expirar | Pendiente |
| P1-4 | Luz y Emy | Brillo 100/135/175, default 135 en perfil limpio, apagón/sótano/espejo; A05→A02; Mega Emi RGB por defecto, otras tres skins; escaleras, cama, refugio y salida | Pendiente |
| P1-5 | Entorno | Muebles y libros, props, agua, grifo y vaso; restauración de posición válida; ningún objeto importante inaccesible | Pendiente |
| P1-6 | Audio | Exploración a volumen reducido, silencio al llegar/esconderse, peligro por cercanía; música antes/después del secuestro; galaxia, agua, purr, pasos, golpes, mute/pausa/reentrada; no duplicaciones | Pendiente |
| P1-7 | Precarga | Antes de viernes 4 18:00 no anticipa; después solo técnica, sin abrir regalo; 5 dic 00:00 abre normal; retorno a galaxia conserva animación. Comparar con `?no-preload` en mismo build y condiciones | Pendiente |

En PC probar primero el recorrido P0 y en iPhone/mando las entradas críticas. Si hay un P0, registrar y arreglar antes de priorizar detalles estéticos. Exterior inicial deliberadamente explorable: no tratarlo como fuga si no bloquea historia.

## 3. Ejecución automatizada

```bash
npm test
npm run test:perf
npm run build
npx playwright install --with-deps chromium webkit
node tests/preload-build.cjs
node tests/house-quick-smoke.cjs
node tests/house-touch-hud-browser.cjs
node tests/house-checkpoint-browser.cjs
node tests/house-furniture-browser.cjs
node tests/house-gamepad-browser.cjs
node tests/rc-browser.cjs
node tests/matcha-browser.cjs
node tests/v5-lab-browser.cjs
node tests/prologue-browser.cjs
node tests/cosmos-public-flow.cjs
node tests/admin-panel-browser.cjs
node tests/ios-production-smoke.cjs
npm run test:browser
```

No usar `SMOKE_URL` de Firebase público. Los tests de navegador antiguos con reloj real deberán ejecutarse antes del desbloqueo o fijar el reloj solo dentro de la prueba si fallan por la fecha, sin alterar reloj del juego.

Para las suites Emy, usar Chromium/WebKit según los jobs existentes y sus variables `EMY_MODEL_ENGINE` / `EMY_QA_ENGINE`. Para benchmarks de producción: `node .github/qa/preload-production.cjs` tras build, `PRELOAD_QA_ENGINE`, `PRELOAD_QA_REPEATS=3`. Audio real: `node .github/qa/audio-codecs.cjs`, `AUDIO_QA_ENGINE`. No usar los scripts QA como código de producción.

Evidencia al preparar este documento:
- Unit/build/perf y multitouch: [46958668423](https://github.com/lugal3/valeteamo/actions/runs/46958668423), SHA 477d52e. Chromium CDP nativo, WebKit eventos sintéticos/tap nativo, no hardware físico.
- Matcha, mando/piano y brillo anteriores: [46955727883](https://github.com/lugal3/valeteamo/actions/runs/46955727883), SHA 46c15097. Deben reconfirmarse al candidato.
- Precarga: [46958741254](https://github.com/lugal3/valeteamo/actions/runs/46958741254). Primer benchmark no completó anticipación: no atribuir mejora de FPS.
- Audio real: [46959479590](https://github.com/lugal3/valeteamo/actions/runs/46959479590). Chromium confirmado 66/66 variantes, 55/55 jobs, 0 fallos, pico 2; alerta grabada ausente, fallback vigente; WebKit pendiente al redactar.
- Cobertura adicional: [46959657700](https://github.com/lugal3/valeteamo/actions/runs/46959657700). Pendiente.

## 4. Entrega/rollback

Cuando exista SHA candidato final, registrar los jobs de ese SHA o equivalencia exacta de árbol de producción y pruebas (documentar si solo difiere documentación). No reutilizar evidencia de una versión con código distinto sin reevaluar. Propuesta de PR: `V5: estabilización de experiencia, controles, precarga y QA`, con cambios agrupados, resultados reales, riesgos y lista física anterior. No crear merge ni desplegar automáticamente.

Si falla el candidato, abandonar rama de prueba o volver a la base main confirmada para diagnóstico; no resetear main, borrar ramas, force-push ni modificar Firebase. Si main cambia, registrar nueva base antes de preparar PR. La alerta sonora sintetizada requiere aceptación si se entrega sin grabación; no descargar audio no autorizado.

Cierre: cero P0 confirmados abiertos, P1 corregidos o explícitamente aceptados, recorrido físico aprobado por el usuario y CI de release conforme. M7 no se declara completo con pruebas pendientes.
