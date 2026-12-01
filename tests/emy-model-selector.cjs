const assert=require('node:assert/strict');
(async()=>{
 const {createHouse}=await import('../src/lab/world.js');
 const {geometry,pickupGeometry}=await import('../src/lab/renderer.js');
 const {poseEmy}=await import('../src/lab/emy-cat.js');
 const {loadEmyVariant,replaceEmyVisuals}=await import('../src/lab/emy-model-selector.js');
 const {regradePixel,bakeFaceMask,decodeCoatPNG}=await import('../src/lab/emy-variants/polish/emy-coat-refine.js');
 const fs=require('node:fs'),path=require('node:path');
 const png=fs.readFileSync(path.join(__dirname,'../src/lab/emy-variants/polish/assets/emy/neural-coat.png'));
 const decoded=await decodeCoatPNG(png.buffer.slice(png.byteOffset,png.byteOffset+png.byteLength));
 assert(decoded.data.length===decoded.width*decoded.height*4);
 assert(decoded.data.some((v,i)=>i%4===3&&v<250),'Source eye aperture is retained');
 const {EMY_NEURAL,EMY_REST}=await import('../src/lab/emy-variants/polish/assets/emy/neural-bind.js');
 const unpack=(s,Type)=>{const b=Buffer.from(s,'base64');return new Type(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
 const uv=bakeFaceMask(unpack(EMY_NEURAL.attributes,Float32Array),unpack(EMY_NEURAL.skinReference,Float32Array),unpack(EMY_NEURAL.indices,Uint16Array),EMY_REST,128);
 assert(uv.mask.every(Number.isFinite));assert(uv.mask.some((v,i)=>i%3===0&&v>.5),'Real atlas includes front face paint');
 const warm=[161,132,89,255],body=regradePixel(...warm,125,.1,0,0),face=regradePixel(...warm,125,1,1,0);
 assert(Math.max(...body.slice(0,3))-Math.min(...body.slice(0,3))<25,'Remove yellow/brown chroma');
 assert(face[0]>body[0],'Facial details remain readable');
 assert.deepEqual(regradePixel(161,132,89,180,125,1,1,1),[161,132,89,180],'Eye mask untouched');
 const world=createHouse(),cat=world.emy,grey=world.greyCat,original=cat.parts;
 const position=[cat.x,cat.y,cat.z],oldBoxes=world.boxes.slice();
 const dynamicVertices=()=>geometry([...world.boxes.filter(b=>(!b.hiddenGeometry||b.emySpec)&&(!b.source?.taken||b.dynamic)),...pickupGeometry(world.objects)].filter(b=>b.dynamic)).vertices.length/16;
 const baselineCount=dynamicVertices();
 assert(baselineCount<=65530);
 // The real sequence must fit with pickups included, not only isolated swaps
 // followed by undo; the dormant original finale actor must stay dormant.
 for(const id of ['polish','corrected','original','corrected','polish','original']){
  replaceEmyVisuals(world,await loadEmyVariant(id));
  assert.equal(world.emy,cat);
  const count=dynamicVertices();
  assert(count<=65530,id+' complete house budget: '+count);
  if(id==='original')assert.equal(count,baselineCount,'original return restores the exact baseline dynamic budget');
  console.log('PASS sequential full-house model',id,count);
 }
 const sequentialParts=cat.parts, sequentialBoxes=world.boxes.slice();
 for(const id of ['polish','corrected','original','polish','original']){
  const variant=await loadEmyVariant(id),undo=replaceEmyVisuals(world,variant);
  assert.equal(world.emy,cat);assert.equal(world.greyCat,grey);assert.deepEqual([cat.x,cat.y,cat.z],position);
  assert.equal(cat.parts[0].box.emySpec.neural||false,id!=='original');
  assert(grey.parts.every(p=>p.box.hiddenGeometry));
  assert(cat.parts.some(p=>p.id==='philtrum'),'key attachment preserved');
  for(const mode of ['idle','walk','sit','sleep','groom','stretch','crouch','jump','alert','purr']){
   poseEmy(cat,{mode,phase:.7,walking:mode==='walk',blend:1});
   const mesh=geometry(cat.parts.map(p=>p.box));assert(mesh.indices.length>0);
   assert(mesh.vertices.every(Number.isFinite),id+' '+mode+' finite mesh');
   const tag=id==='corrected'?20.35:20.25;
   if(id!=='original')assert(mesh.vertices.some((v,i)=>i%16===11&&Math.abs(v-tag)<.01));
  }
  assert(dynamicVertices()<=65530,id+' WebGL1 budget including pickups');
  undo();assert.equal(cat.parts,sequentialParts);assert.deepEqual(world.boxes,sequentialBoxes);
 }
 await assert.rejects(loadEmyVariant('bogus'));
 console.log('Emy model selector: actor identity, all model poses, rollback, WebGL1 budget OK');
})().catch(e=>{console.error(e);process.exit(1);});
