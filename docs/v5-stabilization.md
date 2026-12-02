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
