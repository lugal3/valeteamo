# Estado de Emy 3D (rama `feature/emy-animation-polish`)

## Lo que quedó resuelto en este commit

1. **Hendidura en el costado izquierdo (malla y torsión del cuello):**
   - Se restauraron `src/lab/assets/emy/emy-neural-20k.glb`, `src/lab/assets/emy/neural-bind.js` y `src/lab/emy-neural-rig.js` a la versión previa al commit `ceabb4c` (donde la reorientación manual había colapsado el hombro/costado izquierdo).
   - Se limitó `headYaw` a `±0.42 rad` para el modelo neuronal tanto en `companionIdle` (`src/lab/emy-companion.js`) como en `updateUpstairsEmy` (`src/lab/emy-cat.js`) para evitar que al acercarse Kitty el cuello gire demasiado y pliegue triángulos sobre el hombro.

2. **Punteado oscuro / shadow acne bajo la linterna:**
   - En `src/lab/material-shaders.js` (`visibility()`), se aumentó el sesgo de receptor de sombra para `neuralEmy()` (`z -= .22`), eliminando los puntos negros sobre el pelaje al alumbrar con la linterna (`shadowSpots: 0` en pruebas).

3. **Diagnóstico de textura y shader (`neuralEmy()`):**
   - Se comprobó que `src/lab/assets/emy/neural-coat.png` (1024×1024 RGBA) sí se carga íntegro en `TEXTURE7` / `uEmyCoat` (no se queda en el texel gris 1×1), y que el aspecto plano/grisáceo venía de que la textura fuente tiene baja saturación (casi gris monocromo) y zonas planas en un ojo (`a < 250` solo en 654 píxeles, mínimo `a = 89/255`).
   - Se añadió gradación tonal en `src/lab/material-shaders.js` (`neuralEmy()`), rim light Fresnel y scatter de pelaje.

---

## Lo que falta por hacer

1. **Ojos felinos reales (pupila vertical, no horizontal):**
   - En `src/lab/material-shaders.js`, la máscara actual mapea `coat.a` directamente a la pupila/iris. Como `coat.a` en `neural-coat.png` mide distancia al pliegue horizontal del párpado, el resultado visual en `emy-neural-review.html` muestra una rendija **horizontal** sobre amarillo plano en lugar de una pupila felina vertical como la referencia de Tripo AI.
   - Falta dibujar/proyectar correctamente los ojos en `neural-coat.png` (o calcular coordenadas locales de ojo 2D alrededor de ambos ojos en `emy-neural-rig.js` / shader) para obtener iris ámbar-dorado suave con pupila **vertical** y contorno natural de párpados.

2. **Textura `neural-coat.png` fiel a la referencia de Tripo AI:**
   - El shader por sí solo re-colorea la luminancia gris existente de `neural-coat.png`; en el visor (`emy-neural-review.html`) el pelaje sigue viéndose más blanco/gris lavado que el modelo de referencia (champagne cálido / atigrado marrón suave, pecho blanco limpio, interior de orejas rosado y mechones con mayor definición).
   - Falta exportar o re-proyectar la textura albedo cálida original desde el asset de Tripo AI hacia `src/lab/assets/emy/neural-coat.png` conservando el atlas UV de `emy-neural-20k.glb` (sin deformar la malla).

3. **Verificación en escena oscura del juego y caché del navegador:**
   - Al probar en `http://localhost:5173/`, usar recarga forzada (`Ctrl+Shift+R`) para que el navegador no sirva copias cacheadas del `.glb` o `.png`.
   - Capturar a Emy iluminada con la linterna dentro del dormitorio del juego (`src/lab/house.js`) tras completar los puntos 1 y 2 para validar el resultado final en gameplay.
