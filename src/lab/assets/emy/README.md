# Emy · esculpido y pelaje

`sculpt.js` es la salida reproducible de `scripts/emy/build-sculpt.py` (Blender 4.3). La cabeza y las orejas forman una superficie conectada; el torso, cuello y cuatro patas forman otra. Se fusionan los volúmenes antes de suavizar y reducir la malla. No se montan mejillas, hocicos ni articulaciones como esferas visibles. La variante `Low` se usa en la gata distante del final para conservar el límite de índices del renderer WebGL1.

`coat-v2.jpg` es una textura generada con la herramienta integrada de imágenes, a partir del pixel art aprobado y las fotografías de Emy como referencias visuales. **No contiene las fotografías originales.** El atlas de 1024 × 1024 tiene cuatro zonas: patrón frontal tabby sin ojos ni nariz, flancos grises, melena plateada y cola. Es albedo; la iluminación se calcula por separado. Se carga una sola vez, con mipmaps, en la unidad 7.

Brief utilizado: atlas opaco de cuatro regiones iguales, pelo gris plateado largo con hebras finas, M oscura frontal, mejillas claras, melena y cola tupidas; iluminación neutra, sin sombras horneadas, ojos, nariz, boca, textos ni escena fotográfica. El rostro conserva geometría para córnea almendrada, pupila vertical, párpados, nariz triangular y bigotes.

Las fibras finas se generan de forma determinista sobre la malla y comparten sus pesos de articulación. Los colores se desaturan en el shader para conservar el gris de Emy. Las fotografías privadas y el arte 2D se mantienen fuera de este directorio.

Regeneración:

```sh
blender --background --threads 6 --python scripts/emy/build-sculpt.py
node scripts/emy/export-review.mjs
blender --background --threads 6 --python scripts/emy/render-review.py
```

La revisión de Blender usa exactamente los vértices e índices exportados del juego, con iluminación de estudio y un material que aproxima la transmisión del pelo fino. No es una captura dentro de la casa ni una imagen conceptual generada.

## Malla neuronal articulada de Emy

`emy-neural-20k.glb` es la reconstrucción de TripoSR a partir de las referencias
de arte. Conserva la geometría del cuerpo y ajusta el rostro y las orejas a
la referencia de Tripo. La textura proyectada recoge su color, marcas y
dirección del pelo en las zonas visibles, con una mezcla en las zonas ocultas.
El GLB contiene 20.324 triángulos, incluidos los bigotes, índices de 16 bits
y un atlas integrado de 1024 × 1024.

La casa 3D y la gata del final comparten esta geometría. El adaptador
`emy-neural-rig.js` vincula cada vértice a un máximo de cuatro articulaciones.
Usa las 17 articulaciones del tronco y las patas, la pose de cabeza, la
curva de la cola y los controles de orejas de `poseEmy`. El punto de la
boca conserva el anclaje de la llave. `neural-coat.png` lleva el color del
GLB y una máscara en alfa para el parpadeo y los ojos en la oscuridad.

Abre `/emy-neural-review.html` con `npm run dev` para probar las poses y
girar la malla con el ratón, el toque o las flechas. El GLB es el archivo
fuente. `node scripts/emy/export-neural-bind.mjs` regenera los atributos
de la malla en el formato del motor. La calibración de articulaciones y
la máscara de ojos corresponden a la forma y UV de este GLB.

El GLB guarda el reposo de la superficie y sus anclajes en `asset.extras.emy`.
Los ojos y los pesos se identifican en las posiciones históricas de
`_SKIN_REFERENCE`; el hocico y las bisagras siguen el marco facial de reposo.
El atlas RGBA integrado es opaco en glTF. La casa utiliza su alfa como
máscara facial. El exportador copia el mismo PNG al juego y registra las
huellas de las fuentes y productos en `neural-contract.json`.
Ejecuta `node scripts/emy/export-neural-bind.mjs --check` para verificar
la exportación sin escribir. El GLB es de reposo, la casa articula el bind.
