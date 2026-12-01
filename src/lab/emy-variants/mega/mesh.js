let mesh,pending;

// Packed at authoring time. Both house actors and the phone preview reuse
// these immutable bind arrays; bone transforms stay on the individual actor.
function unpack(buffer){
 const file=new DataView(buffer),count=file.getUint32(8,true),n=file.getUint32(12,true);
 const header=16,stride=48,indexAt=header+count*stride;
 if(file.getUint32(0)!==0x4d454d49||file.getUint32(4,true)!==1||!count||count>65535||indexAt+2*n!==buffer.byteLength)
  throw Error('Geometría de Mega Emi incompatible');
 const vertices=new Float32Array(count*16),eye=new Float32Array(count*2),skin=new Float32Array(count*8);
 for(let i=0;i<count;i++){
  const at=header+stride*i,v=16*i;
  for(let k=0;k<3;k++){vertices[v+k]=file.getFloat32(at+4*k,true);vertices[v+6+k]=file.getInt16(at+12+2*k,true)/32767;}
  vertices[v+3]=file.getInt16(at+42,true)/8192;
  vertices[v+9]=file.getFloat32(at+20,true);vertices[v+10]=file.getFloat32(at+24,true);
  vertices[v+11]=20.45;vertices[v+12]=64;
  eye[i*2]=file.getUint16(at+18,true)/65535;eye[i*2+1]=file.getInt16(at+40,true)/8192;
  for(let k=0;k<4;k++){
   skin[i*8+2*k]=file.getUint8(at+28+k);
   skin[i*8+2*k+1]=file.getUint16(at+32+2*k,true)/65535;
  }
  let x=file.getInt16(at+44,true)/32767,y=file.getInt16(at+46,true)/32767;
  const z=1-Math.abs(x)-Math.abs(y);
  if(z<0){const old=x;x=(1-Math.abs(y))*(Math.sign(x)||1);y=(1-Math.abs(old))*(Math.sign(y)||1);}
  const norm=Math.hypot(x,y,z)||1;
  vertices[v+13]=x/norm;vertices[v+14]=y/norm;vertices[v+15]=z/norm;
 }
 // Own just the index region after unpacking so the transport buffer can be collected.
 const indices=new Uint16Array(buffer.slice(indexAt));
 return {vertices,indices,skin,eye,baseCount:count,baseIndexCount:n};
}
export function prepareMegaMesh(){
 if(!pending)pending=fetch(new URL('./assets/emy/mega-mesh.bin',import.meta.url))
  .then(response=>{if(!response.ok)throw Error('No se pudo cargar Mega Emi');return response.arrayBuffer();})
  .then(buffer=>{mesh=unpack(buffer);return mesh;})
  .catch(error=>{pending=null;throw error;});
 return pending;
}
export function emyNeuralSurface(){
 if(!mesh)throw Error('La malla de Mega Emi aún no está preparada');
 return mesh;
}
