# Integración maestra vltmtnhstlpcctw

Base de producción: fdb11001a2c063adaaa99cab90bb97f76d1fe21b. No publicación desde esta rama.

## Ramas históricas

- `correccion-emy`: `92273e1e8fbc11368a60615e5538bdfb67175bfe`
- `feature/emy-animation-polish`: `5cbab1395a6c36a9362250352de98e3f218492b4`
- `feature/emy-face-ruff-v2`: `8c8457c8c0820332b86c39fbf3d6391e7d26b6a6`
- `feature/emy-model-gallery`: `62572d8c0c4818349cb6e1664d7ab1ba4ee2e998`
- `feature/prologo-coherente-casa-frontal-finales`: `60e3a56926ee9f77f7b1c49bfa76d8c0d11a4099`
- `fix/danger-prioritario-bocina-rc-campo-visual`: `4a6ffa83d49a87063ff64001b0a9834742499fa6`

Sus historiales quedan conservados como ancestros; no se reinstalan implementaciones antiguas sobre la casa actual. PR 37 y 38 ya estaban integrados en main. La galería actual reemplaza la anterior. Las variantes polish y corrected conservan sus blobs de malla GLB, bind, atlas, rig, sculpt y surface. Se mantienen los cambios posteriores de beber, olfatear y ronronear, y se recuperan orientación de cara, mirada, giro, apoyos de escalera, alineación de llave y posturas de salto según el rig activo. Original sigue predeterminado. Los laboratorios, capturas, pruebas y exportaciones experimentales se conservan recuperables desde los ancestros, no se reactivan en producción. No se introduce la antigua modificación de cadencia de seguimiento: se preserva navegación actual con hotfix de llave.

## Integraciones

- Mega Emi y warentina: PR 62.
- Pruebas iOS: PR 65 (selectores antiguos requieren revisión).
- Navegación y WebKit: merge 2918c8b.
- Audio avanzado: merge f755db2, conservando pruebas modernas y protección de nivel finito.

## Validación

No declarar estabilidad hasta que CI rápida, modelos, tacto/mando, entorno y checkpoints pasen sobre el SHA final. No publicar Firebase ni fusionar a main sin autorización.
