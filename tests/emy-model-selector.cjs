const assert=require('node:assert/strict');
(async()=>{
 const {createHouse}=await import('../src/lab/world.js');
 const {geometry,pickupGeometry}=await import('../src/lab/renderer.js');
 const {poseEmy}=await import('../src/lab/emy-cat.js');
 const {loadEmyVariant,replaceEmyVisuals}=await import('../src/lab/emy-model-selector.js');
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
