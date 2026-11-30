const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),ts=require('typescript');
(async()=>{
 const ctx={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/demo/emy-feeding-state.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,ctx);
 const {advanceEmyFeeding:feed,EMY_MOUTH:m}=ctx.exports;
 assert.equal(feed(20,.1,false,m.x,m.y),20);assert.equal(feed(20,.1,true,0,0),20);
 assert.equal(feed(20,NaN,true,m.x,m.y),20);assert.equal(feed(20,-4,true,m.x,m.y),20);
 assert(feed(20,20,true,m.x,m.y)<22,'resuming a hidden tab cannot instantly finish');
 for(const hz of [30,60,120]){let p=0;for(let i=0;i<hz*8;i++)p=feed(p,1/hz,true,m.x,m.y);assert.equal(p,100);assert.equal(feed(p,1,true,m.x,m.y),100);}
 const {createHouse,blocked}=await import('../src/lab/world.js'),{updateUpstairsEmy,petEmy}=await import('../src/lab/emy-cat.js');
 const {geometry}=await import('../src/lab/renderer.js');
 const {emySurface}=await import('../src/lab/emy-surface.js');
 const {emyLandmarks,poseEmy}=await import('../src/lab/emy-cat.js');
 const {EMY_SCULPT}=await import('../src/lab/assets/emy/sculpt.js');
 // The face/ears and torso/limbs must each be a connected sculpt, not an
 // assortment of intersecting spheres hidden by a material.
 for(const [name,mesh] of Object.entries(EMY_SCULPT)){
  const count=mesh.vertices.length/6,parent=Array.from({length:count},(_,i)=>i);
  const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
  for(let i=0;i<mesh.indices.length;i+=3){const [a,b,c]=mesh.indices.slice(i,i+3);parent[root(a)]=root(b);parent[root(c)]=root(b);}
  assert.equal(new Set(parent.map((_,i)=>root(i))).size,1,name+' has one connected surface');
 }
 const walk=emyLandmarks('walk',.5,true),sit=emyLandmarks('sit'),groom=emyLandmarks('groom',.7),stretch=emyLandmarks('stretch'),sleep=emyLandmarks('sleep');
 assert(sit.head[1]>walk.head[1]+.05,'sitting raises the neck and head');
 assert(groom.legs['front-1'].paw[1]>.4,'grooming raises a paw to the muzzle');
 assert(stretch.head[1]<walk.head[1]-.20&&stretch.legs.front1.paw[2]>.45,'stretch lowers chest and reaches front paws');
 assert(sleep.body[1]<walk.body[1]-.1&&sleep.head[1]<.23,'sleeping curls the entire body close to the floor');
 const review=createHouse().emy;
 assert(review.parts[0].box.emySpec.neural,'normal house entry loads the new rig');
 assert(createHouse().greyCat.parts[0].box.emySpec.neural,'finale uses the same rig');
 for(const part of review.parts){
  const skin=emySurface(part.box).skin;
  if(skin)for(let i=0;i<skin.length;i+=8)assert(Math.abs(skin[i+1]+skin[i+3]+skin[i+5]+skin[i+7]-1)<.00001,'skin weights preserve position at rest');
 }
 for(const part of createHouse('ground',{neuralEmy:false}).emy.parts){
  if(part.box.emySpec.form==='fuzz')continue;
  const mesh=part.box.emyTailMesh||emySurface(part.box),v=mesh.vertices;
  for(let i=0;i<(mesh.baseIndexCount||mesh.indices.length);i+=3){
   const [a,b,c]=mesh.indices.slice(i,i+3).map(n=>n*16),x=[v[b]-v[a],v[b+1]-v[a+1],v[b+2]-v[a+2]],y=[v[c]-v[a],v[c+1]-v[a+1],v[c+2]-v[a+2]];
   const dot=(x[1]*y[2]-x[2]*y[1])*v[a+6]+(x[2]*y[0]-x[0]*y[2])*v[a+7]+(x[0]*y[1]-x[1]*y[0])*v[a+8];
   assert(dot<1e-8,part.id+' outward smooth normals agree with WebGL clockwise winding');
  }
 }
 const coat=review.parts[0].box,{vertices:rest,indices}=emySurface(coat);
 let area=0,opposed=0;
 for(let i=0;i<indices.length;i+=3){
  const [a,b,c]=Array.from(indices.slice(i,i+3),n=>n*16);
  const ab=[rest[b]-rest[a],rest[b+1]-rest[a+1],rest[b+2]-rest[a+2]];
  const ac=[rest[c]-rest[a],rest[c+1]-rest[a+1],rest[c+2]-rest[a+2]];
  const cross=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
  const size=Math.hypot(...cross);
  assert(size>0,'neural mesh has no zero-area triangles');
  area+=size;
  if(cross.reduce((dot,n,k)=>dot+n*(rest[a+6+k]+rest[b+6+k]+rest[c+6+k]),0)>0)opposed+=size;
 }
 assert(opposed/area<.015,'the texture-seamed neural mesh agrees with the clockwise WebGL convention');
 // The rig's neutral surface must match the textured GLB, including the nape.
 const {EMY_NEURAL}=await import('../src/lab/assets/emy/neural-bind.js');
 const source=new Float32Array(Uint8Array.from(Buffer.from(EMY_NEURAL.attributes,'base64')).buffer);
 for(let i=0;i<source.length/8;i++)for(let k=0;k<3;k++)assert.equal(rest[i*16+k],source[i*8+k]);
 assert.deepEqual(coat.emyPose.scale,[1.13,1.13,1.13],'13% uniform scale around the floor root');
 review.x=review.y=review.z=review.yaw=0;
 for(const mode of ['walk','sit','groom','stretch','sleep','purr']){
  review.age=.7;poseEmy(review,{mode,phase:.7,walking:mode==='walk'});
  const mesh=geometry(review.parts.map(p=>p.box));
  assert(mesh.indices.length/3<50000,'bounded sculpt and fine fur triangle count');
  for(let i=0;i<mesh.vertices.length;i+=16){
   assert([...mesh.vertices.slice(i,i+16)].every(Number.isFinite),mode+' finite posed mesh');
   assert(mesh.vertices[i+1]>-.025,mode+' paws and coat remain above the floor');
   assert(Math.abs(Math.hypot(...mesh.vertices.slice(i+6,i+9))-1)<.002,mode+' unit normals after nonuniform skin scale');
  }
 }
 const {EMY_NEURAL_BIND}=await import('../src/lab/emy-neural-rig.js');
 const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(const mode of ['sit','groom','sleep']){
  poseEmy(review,{mode,phase:.7});
  for(const key of ['hind-1','hind1']){
   const leg=review.landmarks.legs[key],bind=EMY_NEURAL_BIND.legs[key];
   assert(Math.abs(length(leg.knee,leg.paw)-1.13*length(bind.knee,bind.paw))<1e-5,'folded hocks retain the original segment length');
  }
 }
 poseEmy(review);
 const muzzle=()=>review.parts.find(part=>part.id==='philtrum').box.emyPose.pos;
 const level=muzzle()[1];
 poseEmy(review,{lookUp:.75});
 assert(muzzle()[1]>level+.032&&muzzle()[1]<level+.05,'looking up raises the muzzle within an anatomical range');
 // Grooming keeps the lifted paw in the same position relative to the
 // character's own animated mouth, even with a different bind stance.
 const legacy=createHouse('ground',{neuralEmy:false}).emy;
 legacy.x=legacy.y=legacy.z=legacy.yaw=0;
 for(const phase of [.25,.7,1.05]){
  poseEmy(legacy,{mode:'groom',phase});
  poseEmy(review,{mode:'groom',phase});
  const offset=cat=>{
   const mouth=cat.parts.find(part=>part.id==='philtrum').box.emyPose.pos;
   return cat.landmarks.legs['front-1'].paw.map((v,i)=>v-mouth[i]);
  };
  assert(offset(review).every((v,i)=>Math.abs(v-1.13*offset(legacy)[i])<.00001),'grooming paw stays at the mouth');
 }
 const readCoat=()=>geometry([coat]).vertices;
 review.age=0;poseEmy(review);
 const neutral=readCoat();
 const weightReference=new Float32Array(Uint8Array.from(Buffer.from(EMY_NEURAL.skinReference,'base64')).buffer);
 const moved=(mesh,select,baseline=neutral)=>{
  let sum=0,count=0;
  for(let i=0;i<mesh.length;i+=16)if(select(rest[i],rest[i+1],rest[i+2],i/16)){
   sum+=Math.hypot(mesh[i]-baseline[i],mesh[i+1]-baseline[i+1],mesh[i+2]-baseline[i+2]);count++;
  }
  assert(count>10);return sum/count;
 };
 poseEmy(review,{headYaw:.55});
 assert(moved(readCoat(),(x,y,z)=>y>.43&&z>.24)>.035,'look target moves the new face');
 assert(moved(readCoat(),(x,y,z)=>y<.07&&z>.20)<.001,'look target leaves the feet planted');
 poseEmy(review);
 for(let i=0;i<24;i++)poseEmy(review,{headYaw:Math.PI-.03,dt:1/60,blend:.15});
 const lookingBack=readCoat();
 assert(moved(lookingBack,(x,y,z)=>y>.43&&z>.24)<.012,'a target behind Emy leaves the head near neutral');
 poseEmy(review,{headYaw:-Math.PI+.03,dt:1/60,blend:.15});
 assert(moved(readCoat(),(x,y,z)=>y>.43&&z>.24,lookingBack)<.005,'gaze crosses the rear seam smoothly');
 poseEmy(review,{mode:'sit',phase:1});
 assert(moved(readCoat(),(x,y,z)=>z<-.35)>.10,'the textured plume curls with the sit pose');
 const seated=readCoat();
 review.z=.017;
 poseEmy(review,{mode:'walk',walking:true,dt:1/60,blend:.15});
 assert(moved(readCoat(),(x,y,z)=>y<.07&&z<.07,seated)<.06,'paws ease from the seated pose into the first stride');
 review.z=0;
 poseEmy(review,{mode:'alert'});const alert=readCoat();
 review.earFlatten=.85;poseEmy(review,{mode:'alert'});
 // Select the same source ear tips across authored rest heights.
 assert(moved(readCoat(),(_x,_y,_z,index)=>weightReference[index*3+1]>.53,alert)>.016,'ear controls reach the reconstructed ear tips');
 review.earFlatten=0;review.age=4.51;review.darkEyes=true;poseEmy(review);
 assert.equal(coat.emyClosed,1);
 assert.equal(readCoat()[4],1,'blink reaches the coat material channel');
 review.age=0;poseEmy(review);
 assert.equal(readCoat()[4],0);
 assert.equal(readCoat()[5],1,'power-outage eye glow reaches the coat material channel');
 review.darkEyes=false;
 // Exercise the actual GPU writer against fresh geometry after every pose.
 const {HouseRenderer}=await import('../src/lab/renderer.js'),boxes=review.parts.map(p=>p.box),bind=geometry(boxes);
 const renderer=Object.assign(Object.create(HouseRenderer.prototype),{gl:{ARRAY_BUFFER:0,bindBuffer(){},bufferSubData(){}},dynamicBoxes:boxes,dynamicVisible:boxes.map(()=>true),dynamicRanges:bind.ranges,dynamicTemplate:bind.vertices,dynamicVertices:new Float32Array(bind.vertices),dynamicPositions:new Float32Array(boxes.length*6),dynamicOrigins:boxes.map(b=>[b.x,b.y,b.z,0,0,0]),fixtures:[],dirtyLampShadows:new Set()});
 for(const mode of ['walk','groom','stretch','sleep','sit','purr']){
  poseEmy(review,{mode,phase:1.1,walking:mode==='walk'});renderer.updateDynamic(1.1,{});
  const fresh=geometry(boxes).vertices;
  for(let i=0;i<fresh.length;i++)assert(Math.abs(fresh[i]-renderer.dynamicVertices[i])<.00001,mode+' actual renderer matches reference surface');
 }
 const full=createHouse();const all=geometry([...full.boxes,...(await import('../src/lab/renderer.js')).pickupGeometry(full.objects)].filter(b=>b.dynamic));
 assert(all.vertices.length/16<=65530,'complete house including both Emy actors fits WebGL1 index buffers: '+all.vertices.length/16);
 console.log('PASS WEBGL1 DYNAMIC BUDGET',all.vertices.length/16);
 for(const hz of [30,60]){
  const world=createHouse(),cat=world.emy,phases=new Set();
  const mesh=geometry(cat.parts.map(x=>x.box));assert(mesh.vertices.length/16<32000,'detailed Emy stays within the WebGL1 scene budget');
  assert(cat.parts.every(p=>!p.box.solid),'Emy cannot block stairs or trap the player');
  for(let i=0;i<hz*150;i++){
   updateUpstairsEmy(cat,1/hz,{blocked:(...args)=>blocked(world.boxes,...args)});phases.add(cat.phase);
   assert(!blocked(world.boxes,cat.x,cat.y,cat.z,.24,.72),'Emy stays on clear upstairs floor');
   assert.equal(cat.y,3.15);assert(cat.x>4.8&&cat.x<7.2&&cat.z>2&&cat.z<9);
   assert(cat.parts.every(p=>[p.box.x,p.box.y,p.box.z,p.box.yaw,p.box.pitch,p.box.roll].every(Number.isFinite)));
  }
  for(const phase of ['walk','sit','groom','stretch','sleep'])assert(phases.has(phase),'observed '+phase);
  assert(petEmy(cat));updateUpstairsEmy(cat,.1);assert.equal(cat.phase,'purr');
  updateUpstairsEmy(cat,.1,{hidden:true});assert(cat.parts.every(p=>p.box.hiddenGeometry),'only one Emy is visible during the escape finale');
 }
 console.log('PASS Emy: held treat proximity, 30/60/120Hz feeding, upstairs route/collisions, five behaviors, pet reaction, bounded rig and finale visibility.');
})().catch(e=>{console.error(e);process.exitCode=1});
