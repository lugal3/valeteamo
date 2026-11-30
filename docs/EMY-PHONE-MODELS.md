# Emi — selector de modelos
- Original: `c5db1355001b97ee1a26241e090a7ef5e87523d0`, sigue siendo el predeterminado al iniciar la casa.
- Emy V4: `5cbab1395a6c36a9362250352de98e3f218492b4`.
- Emy corregida: `92273e1e8fbc11368a60615e5538bdfb67175bfe`.
Los módulos y archivos binarios alternativos se conservan separados por versión. La app se encuentra en la segunda página del teléfono. Solo se cambia la representación del actor existente (incluido el actor del final); el controlador de juego y los checkpoints siguen siendo los de main. Los dos rigs alternativos usan el controlador común, no sus propias versiones de la IA. La elección se mantiene durante la sesión, no en almacenamiento persistente. Se prepara el atlas antes del cambio; si la reconstrucción falla se restaura la representación anterior.
No se debe publicar hasta pasar las pruebas de lógica, compilación, WebGL1 y cambio de modelo en navegador, incluidas las habilidades de Emy y la entrega de llave.
