# Emy 2D — producción de 64 fotogramas

Estado: diseño iniciado, ningún cambio en runtime. Rama exclusiva fix/v5-final-regression-audit. No merge/deploy.

## Contrato
64 celdas de 64×64 px, RGBA transparente, atlas final 512×512 (8×8), un único personaje con silueta/patrón de pelaje/paleta constantes. Vista lateral tres cuartos, mirando a la izquierda de forma predeterminada (verificar contra flipX actual antes de activar). Ojos miel, nariz rosa, pecho y orejas blancos, tabby gris, cola esponjosa. Contorno selectivo gris oscuro, sombreado por clústeres, sin texto ni sombra de fondo. Ancla visual de patas coherente: comparar con la textura de 64×48 y origen .5,.9 en iso-game.ts; conservar huella visual en el mundo ajustando padding/escala si es necesario. No tocar el modelo 3D ni el panel de Churu de primer plano sin validar su ancla de boca.

| Fase | Animación | IDs inclusivos | FPS propuesto | Repetición |
|---|---|---|---|---|
| 1 | idle | 0–7 | 5 | sí |
| 2 | walk | 8–15 | 9 | sí |
| 2 | run | 16–23 | 12 | sí |
| 3 | sit | 24–29 | 5 | sí |
| 3 | groom | 30–35 | 7 | sí |
| 4 | love | 36–41 | 7 | sí |
| 4 | eat | 42–49 | 9 | sí |
| 4 | love-walk | 50–55 | 9 | sí |
| 5 | alert | 56–59 | 8 | no / sostener último |
| 5 | fear | 60–63 | 8 | no / sostener último |

Cada fase usa el mismo diseño de referencia, no reinventar rasgos. Validar transparencia, límites, ancla, número de celdas, diferencias reales entre frames, continuidad de silueta y ciclo, legibilidad a escala efectiva de juego. El PNG de referencia generado es arte provisional hasta normalizarlo; no sustituir assets actuales por una hoja sin recortar.

## Protocolo de continuación
Un punto del usuario inicia la próxima fase pendiente, revisando primero el resultado anterior y recuperando el diseño aprobado. No interpretar como permiso de merge. Los diseños se pueden corregir antes de integrar. Registrar estado y artefactos reales; no marcar fases aprobadas sin inspección.

## Fase 6: empaquetado
Normalizar a 64×64, crear atlas PNG y metadatos con rangos, FPS y loop; prueba que confirme 64 frames distintos/visibles, transparencia y márgenes. Contact sheet y animación de inspección. Mantener compatibilidad con las claves greyCatTexture actuales (idle/eat/walk/love/love-walk), sustituir módulo 4 por longitud de animación solo donde corresponde, usar temporización por estado y reduced motion. No cambiar fases de historia, alimentación, NPC fauna ni Corazones clásico. No introducir nuevos comportamientos de historia por el mero hecho de disponer de un sprite.
## Fase 7: integración y QA
Probar encuentro 2D, Churu, despedida, picnic/epílogo, movimiento y orientaciones, animales opcionales, Chromium/WebKit y móvil. No forzar nuevos estados en escenas que no los usan. Conservar fallback hasta validar. Mostrar capturas y resultados al usuario. No merge ni Firebase sin autorización.

## Evidencia de partida
Main ad01dbd: rescue-intro-art.ts contiene 20 texturas procedurales de 64×48 (cinco poses de cuatro frames). docs/v5-stabilization.md identifica e2b3811 como redibujo. rescue-ecology-render.ts e iso-game.ts implementan interacción contextual de fauna, ocho clases según documentación. Verificar visualmente en juego en QA; no confundir existencia de código con experiencia aprobada.
