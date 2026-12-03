# ValeTeAmo — Arte 2D consolidado

Subir la carpeta `src` del ZIP desde la raíz de la rama `feature/2d-art-renewal`. Los archivos se ubican en `src/demo/assets/world-2d/`; no reemplazan a Emy ni activan nada automáticamente. No subir a main.

`world-manifest.json` contiene los nombres, atlas, ciclos, FPS, anclajes, variantes de suelo y presupuestos propuestos por mapa. Los atlas planos `terrain-uv64` y `water-uv64` son alternativos; no cargarlos junto con los ISO. `interior-optional` es opcional. Las claves Phaser deben ser `world2d:<atlas>` para evitar colisiones de nombres. Usar el origen de cada secuencia y un reloj de escena. Algunos nombres comparten rectángulos con píxeles idénticos: conservar la secuencia y verificar el alias en Phaser.

El terreno, la corriente y la espuma isométricos son 82×40. Mantener las colisiones existentes, utilizar la misma fase de agua por superficie y adaptar visuales a las rutas actuales. En la fiesta usar las posiciones de mechas del manifiesto para la llama y el humo independientes; no alterar el disparador de apagar velas. Mantener la casa narrativa original, Emy personalizada, el 3D, el modo clásico y los checkpoints.

Fase 7: validación offline aprobada. Fase 8: pendiente de subida e integración real, pruebas Chromium/WebKit y revisión visual/física. `qa-offline.json` registra los resultados y las limitaciones.
