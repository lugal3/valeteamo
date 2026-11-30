import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const folder=new URL('../../src/lab/assets/emy/',import.meta.url);
const file=readFileSync(new URL('emy-neural-20k.glb',folder));
const buffer=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
 const header = new DataView(buffer);
 if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2 ||
     header.getUint32(8, true) !== buffer.byteLength || header.getUint32(16, true) !== 0x4e4f534a) {
  throw new Error('El archivo de Emy no es un GLB 2 válido.');
 }
 const jsonLength = header.getUint32(12, true);
 const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)));
 const binary = 28 + jsonLength;
 if (header.getUint32(binary - 4, true) !== 0x004e4942) throw new Error('El GLB de Emy no contiene geometría.');
 const binaryLength = header.getUint32(binary - 8, true);
 const view = (id, bytes, offset = 0) => {
  const entry = doc.bufferViews[id];
  const at = (entry.byteOffset ?? 0) + offset;
  if (entry.buffer !== 0 || entry.byteStride || offset + bytes > entry.byteLength || at + bytes > binaryLength) {
   throw new Error('El GLB de Emy usa una disposición de datos no compatible.');
  }
  return binary + at;
 };
 const attribute = (id, Type, components, glType) => {
  const a = doc.accessors[id];
  if (a.componentType !== glType || a.sparse || a.type !== (components === 1 ? 'SCALAR' : `VEC${components}`)) {
   throw new Error('El GLB de Emy usa un atributo no compatible.');
  }
  const length = a.count * components;
  return new Type(buffer, view(a.bufferView, length * Type.BYTES_PER_ELEMENT, a.byteOffset), length);
 };
 const [mesh] = doc.meshes;
 const [prim] = mesh.primitives;
 if (doc.meshes.length !== 1 || mesh.primitives.length !== 1 || (prim.mode ?? 4) !== 4) {
  throw new Error('El GLB de Emy debe contener una sola malla triangulada.');
 }
 const pos = attribute(prim.attributes.POSITION, Float32Array, 3, 5126);
 const normal = attribute(prim.attributes.NORMAL, Float32Array, 3, 5126);
 const uv = attribute(prim.attributes.TEXCOORD_0, Float32Array, 2, 5126);
 const indices = attribute(prim.indices, Uint16Array, 1, 5123);
 const count = pos.length / 3;
 if (count > 65530 || normal.length !== pos.length || uv.length !== count * 2 ||
     indices.length % 3 !== 0 || indices.some(index => index >= count)) {
  throw new Error('La malla excede los límites del renderizador WebGL1.');
 }
// Both coordinates are authored in the GLB. Exporting again must not
// rotate the corrected mesh or reassign weights against the new silhouette.
if (prim.attributes._SKIN_REFERENCE == null) {
 throw new Error('Falta _SKIN_REFERENCE en el GLB de Emy.');
}
const original = attribute(prim.attributes._SKIN_REFERENCE, Float32Array, 3, 5126);
if (original.length !== pos.length) throw new Error('La referencia de pesos no coincide con la malla.');
const skinReference=original.slice();
const attributes=new Float32Array(count*8);
for(let i=0;i<count;i++){
 const at=i*3;
 skinReference[at+2]*=-1;
 // Reflect depth to the house basis and use the same bottom-origin UVs
 // as the rest of the house's texture uploader.
 attributes.set([pos[at],pos[at+1],-pos[at+2],normal[at],normal[at+1],-normal[at+2],uv[i*2],1-uv[i*2+1]],i*8);
}
const encode=array=>Buffer.from(array.buffer,array.byteOffset,array.byteLength).toString('base64');
const anchors=doc.asset.extras?.emy;
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
if(anchors?.version!==1||sha256(original)!==anchors.sourcePositionSHA256){
 throw new Error('La referencia de pesos no coincide con el contrato de Emy.');
}
const image=doc.images[doc.textures[doc.materials[prim.material].pbrMetallicRoughness.baseColorTexture.index].source];
const bytes=doc.bufferViews[image.bufferView].byteLength;
const atlas=Buffer.from(buffer,view(image.bufferView,bytes),bytes);
if(image.mimeType!=='image/png'||atlas.readUInt32BE(16)!==1024||atlas.readUInt32BE(20)!==1024||atlas[24]!==8||atlas[25]!==6){
 throw new Error('El atlas requiere un PNG RGBA8 de 1024 × 1024.');
}
const generated=Buffer.from(`// Generated from emy-neural-20k.glb: position, normal, UV and unsigned 16-bit triangles.
export const EMY_REST=${JSON.stringify(anchors)};
export const EMY_NEURAL={
 attributes:'${encode(attributes)}',
 skinReference:'${encode(skinReference)}',
 indices:'${encode(indices)}'
};
`);
const manifest=JSON.stringify({version:anchors.version,vertices:count,triangles:indices.length/3,
 sourcePositions:sha256(original),glb:sha256(file),bind:sha256(generated),atlasRGBA:sha256(atlas)},null,2)+'\n';
for(const [name,output] of [['neural-bind.js',generated],['neural-coat.png',atlas],['neural-contract.json',Buffer.from(manifest)]]){
 const destination=new URL(name,folder);
 if(process.argv.includes('--check')){
  if(!readFileSync(destination).equals(output))throw Error('Reexportar Emy: '+name);
 }else writeFileSync(destination,output);
}
