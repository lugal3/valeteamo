// Lightweight, deterministic props. Their small render batch stays separate from the full WebGL1 dynamic scene.
import {blocked,groundHeight,segmentHitsBox,lineBlocked} from './world.js';
import {impactResponse,surfaceMaterial,throwSpeed,THROWABLE_MATERIALS,propMaterial} from './noise-materials.js';
import {floorOverlay,floorSurface} from './floor-sounds.js';
import {settleInitialProps} from './prop-settlement.js';
import {propGrip} from './prop-grip.js';
import {isDrinkVessel,resetDrinkGesture} from './held-interactions.js';
import {installRoomProps} from './room-props.js';
import {installShelfBooks} from './shelf-books.js';
import {propExtent,sweepProp,contactPosition,reflectVelocity,safeReleaseOrigin,fitCarriedPose,propPoseBlocked,sweepActor} from './prop-collision.js';
const SPECS=[
 ['glass-living','Vaso',2.29,.995,8.81,0,'glass'],
 ['plate-living','Plato',2.20,.95,9.43,0,'plate'],
 ['glass-kitchen','Vaso',13.60,1.10,2.64,0,'glass'],
 ['plate-kitchen','Plato',10.97,1.13,3.66,0,'plate'],
 ['cup-study','Taza',3.10,.965,4.04,0,'cup'],
 ['cup-reading','Taza',1.72,4.13,8.11,3.15,'cup'],
 ['can-kitchen','Lata',13.38,1.10,2.64,0,'metal'],
 ['cup-kitchen','Taza',11.03,1.194,2.65,0,'cup']
];
// Fixed shelf slots have enough clearance for upright kitchen objects.
const FRIDGE_SLOTS=[.0665,.5315,.884].flatMap((surface,row)=>
 [13.02,13.29,13.56].flatMap((x,col)=>[.43,.76].map((z,depth)=>({id:row+'-'+col+'-'+depth,x,z,surface,clearance:[.44,.30,.30][row]}))));
// Small accessory meshes are baked with the main prop batch and inherit its pose.
function foodPart(prop,name,offset,size,shape,color,extra={}){
 const [dx,dy,dz]=offset,[w,h,d]=size;
 return {local:offset,box:{id:prop.id+'-'+name,x:prop.x+dx,y:prop.y+dy,z:prop.z+dz,w,h,d,shape,color,mat:'cream',segments:8,rings:4,solid:false,dynamic:true,...extra}};
}
function decorateFood(prop,id){
 const p=prop.box,parts=[];
 const add=(...args)=>parts.push(foodPart(prop,...args));
 const upright=(profile)=>{p.shape='upright-lathe';p.profile=profile;};
 if(id==='apple'||id==='pear'){
  // Close the top with a gently recessed crown rather than a reversed
  // profile segment; scale accessories to each actual fruit.
  upright(id==='pear'?[[-.5,0],[-.46,.48],[-.24,.96],[.02,1],[.22,.72],[.43,.38],[.5,.18],[.5,0]]:[[-.5,0],[-.46,.55],[-.27,.91],[.04,1],[.32,.94],[.48,.57],[.49,.24],[.49,0]]);
  const top=p.h*(id==='pear'?.5:.49),stemH=p.h*.24;
  add('stem',[0,top+stemH*.35,0],[p.w*.14,stemH,p.d*.12],'rounded-box',[.36,.23,.17],{mat:'stem'});
  add('leaf',[p.w*.17,top+stemH*.55,0],[p.w*.38,p.h*.09,p.d*.22],'round',[.23,.54,.29],{mat:'foliage'});
 }else if(id==='orange'){
  add('calyx',[0,p.h*.49,0],[p.w*.20,p.h*.07,p.d*.20],'round',[.34,.46,.24]);
 }else if(id==='bottle'){
  p.surface='paint';
  upright([[-.5,0],[-.5,.85],[-.44,1],[.17,1],[.35,.45],[.45,.42],[.5,.42],[.5,0]]);
  add('cap',[0,.136,0],[.045,.020,.045],'upright-cylinder',[.30,.44,.70]);
  add('label',[0,-.027,0],[.097,.073,.097],'upright-cylinder',[.84,.89,.94],{mat:'paper'});
  add('label-mark',[0,-.026,.049],[.046,.037,.004],'rounded-box',[.39,.67,.81]);
 }else if(id==='milk'){
  p.mat='paper';
  add('gable',[0,.103,0],[.105,.032,.085],'gable',[.93,.94,.89]);
  add('fold',[0,.122,0],[.096,.010,.023],'box',[.77,.85,.87]);
  add('label',[0,-.025,.043],[.085,.12,.004],'box',[.37,.64,.74],{mat:'paper'});
  add('milk-mark',[0,-.021,.046],[.035,.046,.004],'round',[.93,.94,.88]);
  add('cap-neck',[.025,.119,0],[.029,.018,.029],'upright-lathe',[.87,.91,.88],{segments:12,profile:[[-.5,0],[-.5,1],[.5,1],[.5,.64],[-.32,.64],[-.32,0]]});
  add('cap',[.025,.132,0],[.035,.014,.035],'upright-cylinder',[.32,.57,.68],{segments:16});
  parts[parts.length-1].pourCap=true;
  add('label-stripe',[0,-.073,.046],[.075,.012,.004],'rounded-box',[.84,.91,.88]);
 }else if(id==='yogurt'){
  p.surface='paint';
  upright([[-.5,0],[-.5,.65],[-.4,.72],[.44,1],[.5,1],[.5,0]]);
  add('lid',[0,.048,0],[.104,.008,.104],'upright-cylinder',[.92,.87,.82],{mat:'torchmetal'});
  add('label',[0,0,.045],[.051,.035,.004],'rounded-box',[.96,.91,.85]);
 }else if(id==='cheese'){
  p.shape='gable';add('rind',[0,-.026,0],[.163,.015,.111],'box',[.80,.47,.16]);
  add('hole-a',[-.033,-.009,.052],[.024,.018,.004],'round',[.73,.52,.20]);
  add('hole-b',[.027,-.015,.054],[.017,.015,.004],'round',[.73,.52,.20]);
 }else if(id==='meal'){
  p.surface='paint';
  add('lid',[0,.038,0],[.197,.018,.143],'rounded-box',[.81,.85,.72],{roundness:.18,surface:'paint'});
  add('clip',[0,.012,.072],[.038,.028,.012],'rounded-box',[.35,.57,.45]);
 }else if(id==='soda'){
  upright([[-.5,0],[-.5,.90],[-.42,1],[.42,1],[.5,.90],[.5,0]]);
  for(const y of [-.063,.063])add('rim-'+y,[0,y,0],[.080,.009,.080],'upright-cylinder',[.63,.67,.69],{mat:'torchmetal'});
  add('pull',[.013,.070,0],[.025,.006,.016],'round',[.77,.80,.81],{mat:'torchmetal'});
  add('label',[0,0,.04],[.041,.063,.004],'rounded-box',[.89,.71,.82],{surface:'paint'});
 }
 prop.parts=parts;
}
function syncFoodParts(prop){
 if(!prop.parts?.length)return;
 const b=prop.box,r=b.roll||0,p=b.pitch||0,y=b.yaw||0;
 const last=prop.partsPose??={};
 if(last.x===b.x&&last.y===b.y&&last.z===b.z&&last.roll===r&&last.pitch===p&&last.yaw===y&&
    last.held===prop.held&&last.broken===prop.broken&&last.hidden===prop.carryHidden&&last.concealed===prop.concealed&&last.pouring===!!prop.matchaPouring)return;
 Object.assign(last,{x:b.x,y:b.y,z:b.z,roll:r,pitch:p,yaw:y,held:prop.held,broken:prop.broken,hidden:prop.carryHidden,concealed:prop.concealed,pouring:!!prop.matchaPouring});
 const cr=Math.cos(r),sr=Math.sin(r),cp=Math.cos(p),sp=Math.sin(p),cy=Math.cos(y),sy=Math.sin(y);
 for(const part of prop.parts){
  const [x,yy,z]=part.local,rx=x*cr-yy*sr,ry=x*sr+yy*cr,py=ry*cp-z*sp,pz=ry*sp+z*cp;
  Object.assign(part.box,{x:b.x+rx*cy-pz*sy,y:prop.broken?-100:b.y+py,z:b.z+rx*sy+pz*cy,roll:r,pitch:p,yaw:y});
  part.held=prop.held;part.broken=prop.broken;part.carryHidden=!!prop.carryHidden;part.concealed=!!prop.concealed||!!(part.pourCap&&prop.matchaPouring);
 }
}
const FOODS=[
 ['apple','Manzana',6,'fruit',[.115,.106,.115],'round',[.77,.18,.22]],
 ['orange','Naranja',8,'fruit',[.112,.11,.112],'round',[.94,.47,.13]],
 ['bottle','Botella de agua',0,'plastic',[.095,.27,.095],'rounded-box',[.47,.72,.83]],
 ['milk','Cartón de leche',2,'carton',[.105,.23,.085],'box',[.91,.91,.81]],
 ['yogurt','Yogur',12,'plastic',[.095,.09,.095],'rounded-box',[.89,.46,.60]],
 ['cheese','Queso',14,'food',[.16,.065,.11],'rounded-box',[.91,.72,.26]],
 ['egg','Huevo',16,'egg',[.067,.09,.067],'round',[.96,.89,.73],1.8],
 ['meal','Recipiente de comida',4,'plastic',[.19,.085,.135],'rounded-box',[.51,.73,.59]],
 ['soda','Lata de bebida',10,'metal',[.08,.13,.08],'rounded-box',[.61,.31,.62]]
];
function fridgeDoor(world){return world.objects.find(o=>o.id==='fridge');}
function fridgeOpen(world){const door=fridgeDoor(world);return !!door?.open&&door.amount>=.98&&!door.motion;}
function makePropShards(prop){
 const material=propMaterial(prop.form),glass=material==='glass',egg=material==='egg';
 return prop.fragile?Array.from({length:7},(_,i)=>{
  const box={id:prop.id+'-shard-'+i,x:0,y:-100,z:0,mat:prop.box.mat,color:prop.box.color,solid:false,dynamic:true,yaw:0,roll:0,pitch:0,shape:'gable'};
  if(glass)Object.assign(box,{w:.014+(i%3)*.011,h:.004+(i%2)*.002,d:.028+(i%4)*.011,liquidStyle:114,color:[.84+i%3*.035,.92,.97]});
  else if(egg)Object.assign(box,{w:.016+(i%3)*.009,h:.005,d:.019+(i%4)*.006,color:[.96,.88-(i%2)*.07,.73]});
  else Object.assign(box,{w:.027+(i%3)*.014,h:.008,d:.025+(i%4)*.012,surface:'porcelain'});
  return {box,active:false};
 }):[];
}
export function fridgePlacement(world,prop,camera){
 if(!prop?.held||!fridgeOpen(world)||prop.box.w>.22||prop.box.d>.24||camera.z<1.10||Math.abs(camera.x-13.29)>1.4)return null;
 const dx=Math.sin(camera.yaw)*Math.cos(camera.pitch),dy=Math.sin(camera.pitch),dz=Math.cos(camera.yaw)*Math.cos(camera.pitch);
 if(dz>-.12)return null;
 let best=null,score=Infinity;
 for(const slot of FRIDGE_SLOTS){
  if(prop.box.h>slot.clearance-.025||(world.noiseProps||[]).some(p=>{
   if(p===prop||p.broken||p.held)return false;
   // A flying object may need its last stable slot if a checkpoint is
   // captured before landing. Do not reserve it after the flight ends.
   if(p.flight&&p.environmentRest?.fridgeSlot===slot.id)return true;
   const at=p.placementMotion?.to||p;
   return p.fridgeSlot===slot.id||
    Math.abs(at.x-slot.x)<(p.box.w+prop.box.w)/2+.015&&
    Math.abs(at.z-slot.z)<(p.box.d+prop.box.d)/2+.015&&
    Math.abs(at.y-(slot.surface+prop.box.h/2+.003))<(p.box.h+prop.box.h)/2+.025;
  }))continue;
  const t=(slot.z-camera.z)/dz;if(t<.28||t>1.9)continue;
  const e=Math.hypot(camera.x+dx*t-slot.x,camera.y+dy*t-(slot.surface+prop.box.h/2));
  if(e<.24&&e<score&&!lineBlocked(world.boxes,camera,{x:slot.x,y:slot.surface+prop.box.h/2+.003,z:slot.z})){best=slot;score=e;}
 }
 return best;
}
// Keep target occupied during the short put-down animation. The same
// animation serves shelves, counters and the sink; mounts retain their own.
export function animatePropPlacement(prop,from,reduced=false){
 const to={x:prop.x,y:prop.y,z:prop.z,yaw:prop.box.yaw||0,roll:prop.box.roll||0,pitch:prop.box.pitch||0};
 prop.carryHidden=false;prop.carryObstructed=false;
 prop.pickupLift=null;prop.mountLift=null;prop.frameLift=null;
 if(reduced){prop.placementMotion=null;return;}
 from={...to,...Object.fromEntries(Object.entries(from).filter(([,v])=>Number.isFinite(v)))};
 prop.placementMotion={from,to,age:0};prop.interactable=false;
 Object.assign(prop,{x:from.x,y:from.y,z:from.z});Object.assign(prop.box,from);
}
function advancePropPlacement(prop,dt){
 const m=prop.placementMotion;if(!m)return false;
 const t=Math.min(1,(m.age+=Math.max(0,dt))/.32),e=t*t*(3-2*t);
 const at={};
 for(const k of ['x','y','z','roll','pitch'])at[k]=m.from[k]+(m.to[k]-m.from[k])*e;
 at.y+=Math.sin(Math.PI*t)*Math.min(.055,Math.hypot(m.from.x-m.to.x,m.from.z-m.to.z)*.035);
 at.yaw=m.from.yaw+Math.atan2(Math.sin(m.to.yaw-m.from.yaw),Math.cos(m.to.yaw-m.from.yaw))*e;
 Object.assign(prop,{x:at.x,y:at.y,z:at.z});Object.assign(prop.box,at);
 if(t>=1){prop.placementMotion=null;prop.interactable=true;}
 return true;
}
export function storeNoiseProp(world,prop,camera){
 const slot=fridgePlacement(world,prop,camera);if(!slot)return false;
 prop.held=false;prop.flight=null;prop.interactable=true;prop.pickupLift=null;prop.mountLift=null;prop.fridgeSlot=slot.id;prop.floor=0;
 Object.assign(prop,{x:slot.x,y:slot.surface+prop.box.h/2+.003,z:slot.z});
 Object.assign(prop.box,{x:prop.x,y:prop.y,z:prop.z,roll:0,pitch:0,yaw:0});return true;
}
// Contextual support placement for a controlled drop onto real furniture.
// No snapping through furniture, overlapping props, or reusing occupied fridge slots.
// Non-solid decorative meshes still occupy space for a placement preview.
// They must not become player or AI collision geometry.
export function placementOccupied(world,prop,pose,supportId=''){
 const obstacles=[];
 for(const b of world.boxes){
  const matchaObstacle=/^matcha-tin-(body|lid)$/.test(b.id);
  if(b.id===supportId||b.hiddenGeometry||b.solid||(b.dynamic&&!matchaObstacle))continue;
  if(!matchaObstacle&&!/^(v2-|v3-|living-magazine|cup-coffee|cup-saucer|study-papers|study-lamp|reading-light|bedroom-writing-book|prep-recipe|island-towel|island-fruit-dish|island-fruit-rim|record-deck|record-player|record-arm|pantry-jar|pantry-lid)/.test(b.id))continue;
  if(Math.abs(b.x-pose.x)>1||Math.abs(b.z-pose.z)>1||Math.abs(b.y-pose.y)>1)continue;
  obstacles.push({...b,solid:true});
 }
 for(const p of world.noiseProps||[]){
  if(p===prop||p.held||p.broken||p.concealed)continue;
  // An airborne prop returns to its last support on reload. Keep that space free until it lands.
  const pos=p.flight?p.environmentRest:p.placementMotion?.to||p.box;
  if(!pos)continue;
  if(Math.abs(pos.x-pose.x)>1.3||Math.abs(pos.z-pose.z)>1.3||Math.abs(pos.y-pose.y)>1.3)continue;
  obstacles.push({...p.box,...pos,solid:true});
 }
 return propPoseBlocked(obstacles,prop,pose);
}
export function surfacePlacement(world,prop,camera,boardAssist=false){
 if(!prop?.held)return null;
 const dx=Math.sin(camera.yaw)*Math.cos(camera.pitch),dy=Math.sin(camera.pitch),dz=Math.cos(camera.yaw)*Math.cos(camera.pitch);
 const w=prop.box.w,h=prop.portableFrame?prop.box.d:prop.box.h,d=prop.portableFrame?prop.box.h:prop.box.d;
 if(dy>-.12)return null;
 let best=null,bestT=Infinity;
 for(const b of world.boxes){
  if((!b.solid&&b.id!=='table-runner')||b.dynamic||b.h>.25||b.id.startsWith('fridge-')||b.w<w||b.d<d)continue;
  if(!/table|desk|counter|shelf|cabinet|console|dresser|nightstand|bar-top|prep-top|drawer-top|bedside/.test(b.id))continue;
  const y=b.y+b.h/2+h/2+.003,t=(y-camera.y)/dy;
  const board=boardAssist&&b.id==='matcha-board-counter'&&isDrinkVessel(prop);
  const bx=b.x-camera.x,by=y-camera.y,bz=b.z-camera.z,bd=Math.hypot(bx,by,bz);
  const snap=board&&bd>=.25&&bd<=1.65&&(bx*dx+by*dy+bz*dz)/bd>=.85;
  if(!snap&&(t<.25||t>1.6||t>=bestT))continue;
  const aimX=snap?b.x:camera.x+dx*t,aimZ=snap?b.z:camera.z+dz*t,c=Math.cos(b.yaw||0),ss=Math.sin(b.yaw||0);
  const localX=(aimX-b.x)*c+(aimZ-b.z)*ss,localZ=-(aimX-b.x)*ss+(aimZ-b.z)*c;
  // Allow a small edge correction only when the entire footprint fits.
  // The final pose still passes line-of-sight, obstacle and puzzle checks.
  const limitX=b.w/2-w/2-.006,limitZ=b.d/2-d/2-.006;
  if(limitX<0||limitZ<0)continue;
  const fitX=Math.max(-limitX,Math.min(limitX,localX)),fitZ=Math.max(-limitZ,Math.min(limitZ,localZ));
  if(Math.hypot(localX-fitX,localZ-fitZ)>.065)continue;
  const x=b.x+fitX*c-fitZ*ss,z=b.z+fitX*ss+fitZ*c;
  const at={x,y,z,pitch:prop.portableFrame?-Math.PI/2:0,yaw:b.yaw||0};
  if(lineBlocked(world.boxes,camera,at,b.id)||propPoseBlocked(world.boxes,prop,at,b))continue;
  if(placementOccupied(world,prop,{...at,roll:0},b.id))continue;
  // Leave story pickups and the controls of existing puzzles unobstructed.
  if(world.objects.some(o=>o!==prop&&!o.taken&&!o.concealed&&['note','key','battery','flashlight','screwdriver','piano','safe','television','rc-car','gift'].includes(o.kind)&&Math.abs(o.y-y)<h/2+.10&&Math.hypot(o.x-x,o.z-z)<Math.max(w,d)/2+.11))continue;
  if(snap)return at;
  best=at;bestT=t;
 }
 return best;
}
// A downward contextual drop is a deliberate placement, not a falling throw.
export function floorGlassPlacement(world,prop,camera){
 if(!prop?.held||!isDrinkVessel(prop)||prop.broken||camera.pitch>-.55)return null;
 const dx=Math.sin(camera.yaw)*Math.cos(camera.pitch),dy=Math.sin(camera.pitch),dz=Math.cos(camera.yaw)*Math.cos(camera.pitch);
 const floor=prop.floor,half=prop.box.h/2,t=(floor+half+.003-camera.y)/dy;
 if(t<.30||t>2.5)return null;
 const x=camera.x+dx*t,z=camera.z+dz*t,r=prop.box.w/2;
 const overlay=floorOverlay({x,y:floor,z},world),top=overlay?overlay.y+overlay.h/2:floor;
 if(top-floor>.035)return null; // Do not balance drinking glasses on the hatch cover.
 const y=Math.max(floor,top)+half+.003;
 const ground=groundHeight(x,z,floor,world.hatch?.amount>.92);
 if(!Number.isFinite(ground)||Math.abs(ground-floor)>.035||Math.hypot(x-camera.x,z-camera.z)<.35)return null;
 if(blocked(world.boxes,x,y-half,z,r+.025,prop.box.h)||lineBlocked(world.boxes,camera,{x,y,z}))return null;
 if(placementOccupied(world,prop,{x,y,z,yaw:camera.yaw,pitch:0,roll:0}))return null;
 return {x,y,z,floor,yaw:camera.yaw,roll:0,pitch:0};
}
export function placeGlassOnFloor(world,prop,camera){
 const at=floorGlassPlacement(world,prop,camera);if(!at)return false;
 Object.assign(prop,at,{held:false,flight:null,interactable:true,fridgeSlot:null,carefulWater:prop.waterAmount>.12});
 Object.assign(prop.box,at);prop.pickupLift=null;prop.mountLift=null;prop.frameLift=null;syncFoodParts(prop);return true;
}
export function placeOnSurface(world,prop,camera,boardAssist=false){
 const at=surfacePlacement(world,prop,camera,boardAssist);if(!at)return false;
 Object.assign(prop,at,{held:false,flight:null,interactable:true,fridgeSlot:null});
 prop.floor=groundHeight(at.x,at.z,camera.y-1.2,world.hatch?.amount>.92);
 Object.assign(prop.box,at,{roll:0});prop.frameLift=null;prop.pickupLift=null;prop.mountLift=null;syncFoodParts(prop);return true;
}
export function installNoiseProps(world){
 const props=[];
 for(const [id,label,x,oldY,z,floor,form] of SPECS){
  const size=form==='plate'?[.22,.027,.22]:form==='glass'?[.105,.18,.105]:[.13,.12,.13];
  const supportId=id==='cup-kitchen'?'matcha-board-counter':id.endsWith('-living')?'coffee-table':id==='plate-kitchen'?'kitchen-bar-top':id.endsWith('-kitchen')?'kitchen-prep-top':id.endsWith('-study')?'study-desk':'reading-table';
  const support=world.boxes.find(b=>b.id===supportId);
  const runner=id.endsWith('-living')?world.boxes.find(b=>b.id==='table-runner'):null;
  const base=runner&&Math.abs(x-runner.x)+size[0]/2<=runner.w/2&&Math.abs(z-runner.z)+size[2]/2<=runner.d/2?runner:support;
  const y=base?base.y+base.h/2+size[1]/2+.0015:oldY;
  const box={id:'noise-'+id,x,y,z,w:size[0],h:size[1],d:size[2],mat:form==='glass'?'glass':form==='metal'?'torchmetal':'cream',solid:false,dynamic:true,
   shape:form==='plate'?'upright-lathe':form==='metal'?'upright-cylinder':'upright-lathe',segments:20,surface:form==='cup'||form==='plate'?'porcelain':undefined,color:form==='glass'?[.89,.94,.97]:form==='metal'?[.62,.66,.68]:[.91,.87,.83]};
  if(form==='plate')box.profile=[[-.5,0],[-.5,.53],[-.37,.60],[.18,.87],[.38,.98],[.49,1],[.5,.96],[.3,.85],[-.10,.57],[-.14,0]];
  if(form==='cup'){box.segments=28;box.profile=[[-.5,0],[-.5,.62],[-.46,.72],[-.35,.78],[.12,.91],[.43,1],[.49,.99],[.5,.94],[.48,.86],[.39,.85],[-.30,.65],[-.36,.52],[-.36,0]];}
  // Do not insert these meshes into world.boxes: the existing Emy/Lois rig
  // almost exhausts the single 16-bit dynamic index buffer on iPhone.
  const prop={id:'noise-'+id,kind:'noise-prop',label:'Recoger '+label.toLowerCase(),x,y,z,floor,box,form,held:false,flight:null,spent:false,fragile:form==='glass'||form==='plate'||form==='cup',broken:false,breakThreshold:form==='glass'?3.8:5.2,spawnSupport:supportId};
  prop.shards=makePropShards(prop);
  if(form==='cup')prop.parts=[foodPart(prop,'handle',[.077,0,0],[.082,.082,.018],'upright-torus',box.color,{majorRadius:.032,tubeRadius:.009,segments:16,tubeSegments:6,surface:'porcelain'})];
  world.objects.push(prop);props.push(prop);
 }
 if(fridgeDoor(world))for(const [id,label,slotIndex,form,size,shape,color,breakThreshold] of FOODS){
  const slot=FRIDGE_SLOTS[slotIndex+1],x=slot.x,y=slot.surface+size[1]/2+.003,z=slot.z;
  const box={id:'noise-food-'+id,x,y,z,w:size[0],h:size[1],d:size[2],mat:form==='metal'?'torchmetal':'cream',shape,segments:10,rings:7,roundness:shape==='rounded-box'?.23:undefined,color,solid:false,dynamic:true};
  const prop={id:box.id,kind:'noise-prop',label:'Recoger '+label.toLowerCase(),x,y,z,floor:0,box,form,held:false,flight:null,spent:false,fragile:!!breakThreshold,broken:false,breakThreshold:breakThreshold||Infinity,fridgeSlot:slot.id,concealed:true,interactable:false,spawnSupport:slot.id[0]==='0'?'fridge-shelf-0.045':slot.id[0]==='1'?'fridge-shelf-0.51':'fridge-shelf-middle'};
  prop.shards=makePropShards(prop);
  decorateFood(prop,id);world.objects.push(prop);props.push(prop);
 }
 installRoomProps(world,props);
 installShelfBooks(world,props);
 // Promote the three existing fruit decorations into genuine manipulable props.
 for(const b of world.boxes.filter(b=>/^island-fruit-\d$/.test(b.id))){
  const id='noise-'+b.id,index=Number(b.id.at(-1)),label=['Manzana','Naranja','Pera'][index];
  const p={id,kind:'noise-prop',form:'fruit',label:'Recoger '+label.toLowerCase(),x:b.x,y:b.y,z:b.z,floor:0,held:false,flight:null,broken:false,spent:false,fragile:false,breakThreshold:Infinity,interactable:true,spawnSupport:'island-fruit-dish',parts:[],shards:[],box:{...b,id,mat:'cream',dynamic:true,solid:false}};
  decorateFood(p,['apple','orange','pear'][index]||'apple');world.objects.push(p);props.push(p);world.boxes.splice(world.boxes.indexOf(b),1);
 }
 settleInitialProps(world,props);
 for(const p of props)syncFoodParts(p);
 world.noiseProps=props;
 return props;
}
export function grabNoiseProp(prop){
 if(!prop||prop.broken||prop.spent||prop.flight||prop.held||prop.interactable===false||prop.placementMotion)return false;
 if(prop.portableFrame){
  prop.frameLift={age:0,from:{x:prop.x,y:prop.y,z:prop.z,yaw:prop.box.yaw||0,roll:prop.box.roll||0,pitch:prop.box.pitch||0},hung:!!prop.hung};
  prop.hung=false;prop.label='Recoger cuadro';
 }
 if(prop.holidayMount){
  prop.mountLift={age:0,from:{x:prop.x,y:prop.y,z:prop.z,yaw:prop.box.yaw||0,roll:prop.box.roll||0,pitch:prop.box.pitch||0},mounted:!!prop.mounted};
  prop.mounted=false;if(prop.holidayMount.kind==='ornament')prop.label='Recoger adorno';
 }
 if(!prop.portableFrame&&!prop.holidayMount)prop.pickupLift={age:0,from:{x:prop.x,y:prop.y,z:prop.z,yaw:prop.box.yaw||0,roll:prop.box.roll||0,pitch:prop.box.pitch||0}};
 prop.held=true;prop.specialCarry=false;resetDrinkGesture(prop);prop.carryCamera=null;prop.carryLag=null;prop.carryObstructed=false;prop.carryHidden=false;prop.carefulWater=false;prop.fridgeSlot=null;prop.frameSecretOf=null;prop.concealed=false;prop.interactable=false;return true;
}
function applyCarry(prop,camera,goal,dt,reduced,world,lifting){
 const mass=THROWABLE_MATERIALS[propMaterial(prop.form)]?.mass||.5;
 const prev=prop.carryCamera;
 if(prev&&!lifting&&!reduced&&dt>0){
  const k=1-Math.exp(-dt*12),limit=v=>Math.max(-.065,Math.min(.065,v));
  prop.carryLag??={x:0,y:0,z:0};
  for(const axis of ['x','y','z'])prop.carryLag[axis]+=(limit((prev[axis]-camera[axis])*(2+mass))-prop.carryLag[axis])*k;
  for(const axis of ['x','y','z'])goal[axis]+=prop.carryLag[axis];
 }else prop.carryLag={x:0,y:0,z:0};
 prop.carryCamera={x:camera.x,y:camera.y,z:camera.z};
 const fitted=fitCarriedPose(world,prop,camera,goal);
 prop.carryObstructed=!fitted;
 prop.carryHidden=!fitted&&!!world&&(Math.hypot(prop.x-camera.x,prop.y-camera.y,prop.z-camera.z)>1.35||propPoseBlocked(world.boxes,prop,prop.box)||lineBlocked(world.boxes,camera,prop));
 if(fitted){Object.assign(prop,{x:fitted.x,y:fitted.y,z:fitted.z});Object.assign(prop.box,fitted);}
 syncFoodParts(prop);
}
export function holdNoiseProp(prop,camera,charge=0,dt=.016,reduced=false,world=null,specialPose=null){
 if(!prop?.held)return;
 if(specialPose){
  prop.pickupLift=null;const {blend=1,...goal}=specialPose;
  const k=reduced?1:Math.max(.025,Math.min(1,1-Math.exp(-Math.max(0,dt)*19))),a=reduced?1:Math.max(.10,Math.min(1,blend));
  for(const axis of ['x','y','z','pitch','roll'])if(Number.isFinite(prop.box[axis]))goal[axis]=prop.box[axis]+(goal[axis]-prop.box[axis])*k*a;
  if(Number.isFinite(prop.box.yaw))goal.yaw=prop.box.yaw+Math.atan2(Math.sin(goal.yaw-prop.box.yaw),Math.cos(goal.yaw-prop.box.yaw))*k*a;
  applyCarry(prop,camera,goal,dt,reduced,world,true);prop.specialCarry=true;return;
 }
 const yaw=camera.yaw||0,pitch=camera.pitch||0,cp=Math.cos(pitch);
 const forward={x:Math.sin(yaw)*cp,y:Math.sin(pitch),z:Math.cos(yaw)*cp};
 // The prop follows the gaze but stays offset to Kitty's right hand.
 const c=Math.max(0,Math.min(1,charge)),ease=c*c*(3-2*c),grip=propGrip(prop),wide=grip.wide;
 const reach=grip.reach-.16*ease,side=grip.side+(wide?.06:.12)*ease;
 if(prop.portableFrame){
  const goal={x:camera.x+forward.x*reach+Math.cos(yaw)*side,y:camera.y+forward.y*reach-.29,z:camera.z+forward.z*reach-Math.sin(yaw)*side,yaw:Math.PI-yaw,roll:.035,pitch:.10};
  const lift=prop.frameLift;
  if(lift){
   lift.age+=reduced?1:dt;
   const t=Math.min(1,lift.age/.42),e=t*t*(3-2*t);
   for(const k of ['x','y','z','roll','pitch'])goal[k]=lift.from[k]+(goal[k]-lift.from[k])*e;
   goal.y+=lift.hung?Math.sin(t*Math.PI)*.105:0;
   goal.yaw=lift.from.yaw+Math.atan2(Math.sin(goal.yaw-lift.from.yaw),Math.cos(goal.yaw-lift.from.yaw))*e;
   if(t>=1)prop.frameLift=null;
  }
  applyCarry(prop,camera,goal,dt,reduced,world,!!lift);return;
 }
 const up={x:-Math.sin(yaw)*Math.sin(pitch),y:cp,z:-Math.cos(yaw)*Math.sin(pitch)},drop=-grip.drop+.09*ease;
 const goal={x:camera.x+forward.x*reach+Math.cos(yaw)*side+up.x*drop,y:camera.y+forward.y*reach+up.y*drop,z:camera.z+forward.z*reach-Math.sin(yaw)*side+up.z*drop,roll:grip.roll-.22*ease,pitch:isDrinkVessel(prop)?Math.max(-1.05,Math.min(.30,grip.pitch-.25*ease+Math.min(0,pitch+.90)*5.0)):grip.pitch-.22*ease,yaw:grip.kind==='handle'?-yaw:Math.PI-yaw};
 if(prop.specialCarry&&!reduced){const k=1-Math.exp(-Math.max(0,dt)*16);let error=0;for(const axis of ['x','y','z','pitch','roll']){const old=prop.box[axis]||0;error+=Math.abs(goal[axis]-old);goal[axis]=old+(goal[axis]-old)*k;}const delta=Math.atan2(Math.sin(goal.yaw-(prop.box.yaw||0)),Math.cos(goal.yaw-(prop.box.yaw||0)));goal.yaw=(prop.box.yaw||0)+delta*k;prop.specialCarry=error+Math.abs(delta)>.025;}else prop.specialCarry=false;
 if(prop.mountLift||prop.pickupLift){
  const m=prop.mountLift||prop.pickupLift;m.age+=reduced?1:dt;
  const t=Math.min(1,m.age/.28),e=t*t*(3-2*t);
  for(const k of ['x','y','z','roll','pitch'])goal[k]=m.from[k]+(goal[k]-m.from[k])*e;
  goal.y+=m.mounted?Math.sin(t*Math.PI)*.048:0;
  goal.yaw=m.from.yaw+Math.atan2(Math.sin(goal.yaw-m.from.yaw),Math.cos(goal.yaw-m.from.yaw))*e;
  if(t>=1){prop.mountLift=null;prop.pickupLift=null;}
 }
 applyCarry(prop,camera,goal,dt,reduced,world,!!(prop.mountLift||prop.pickupLift));
}
const finitePoint=p=>!!p&&[p.x,p.y,p.z].every(Number.isFinite);
const finitePropPose=p=>finitePoint(p)&&Number.isFinite(p.floor)&&finitePoint(p.box);
const finiteFlight=f=>!!f&&[f.vx,f.vy,f.vz,f.ttl].every(Number.isFinite);
export function rememberPropOrigins(props){
 for(const p of props)if(!p.recoveryOrigin&&finitePropPose(p))p.recoveryOrigin={x:p.x,y:p.y,z:p.z,floor:p.floor,yaw:p.box.yaw||0,roll:p.box.roll||0,pitch:p.box.pitch||0};
}
export function releaseNoiseProp(prop,camera,throwing=true,power=1,world=null){
 if(!prop?.held||!finitePropPose(prop)||!Number.isFinite(camera?.yaw)||!Number.isFinite(camera.pitch??0)||!Number.isFinite(power)||(world&&!finitePoint(camera)))return false;
 if(world){const at=safeReleaseOrigin(world,prop,camera);if(!at)return false;Object.assign(prop,{x:at.x,y:at.y,z:at.z});Object.assign(prop.box,at);}
 resetDrinkGesture(prop);
 prop.held=false;prop.carryHidden=false;prop.carryObstructed=false;prop.carefulWater=false;prop.frameLift=null;prop.mountLift=null;prop.pickupLift=null;
 const mass=THROWABLE_MATERIALS[propMaterial(prop.form)]?.mass||.5,speed=throwing?throwSpeed(power)*Math.max(.78,Math.min(1.12,1.07-mass*.13)):0,pitch=camera.pitch||0,cp=Math.cos(pitch);
 prop.interactable=false;
 prop.flight={throwing,impacts:0,vx:Math.sin(camera.yaw)*cp*speed,vy:throwing?Math.sin(pitch)*speed+1.5:0,
  vz:Math.cos(camera.yaw)*cp*speed,ttl:2.2};
 return true;
}
export function canKickNoiseProp(prop){
 if(!prop||prop.held||prop.flight||prop.placementMotion||prop.interactable===false||prop.broken||prop.spent||prop.fridgeSlot||prop.portableFrame||prop.hung||prop.holidayMotion||prop.mountMotion)return false;
 if(prop.holidayMount?.kind==='ornament'&&prop.mounted)return false;
 return Math.abs(prop.y-prop.floor)<=propExtent(prop).half+.055&&Math.max(prop.box.w,prop.box.h,prop.box.d)<.65;
}
export function kickNoiseProp(prop,camera){
 if(!canKickNoiseProp(prop)||!finitePropPose(prop)||!Number.isFinite(camera?.yaw))return false;
 prop.interactable=false;prop.carefulWater=false;if(prop.holidayMount)prop.mounted=false;
 const mass=THROWABLE_MATERIALS[propMaterial(prop.form)].mass,speed=2.8/Math.sqrt(.65+mass);
 prop.flight={vx:Math.sin(camera.yaw)*speed,vy:.65,vz:Math.cos(camera.yaw)*speed,ttl:1.4,throwing:true,impacts:0};
 return true;
}
// Rare recovery only: a stuck projectile searches for a real, clear floor
// on its current level. Never recreate a broken prop or send it through a wall.
export function recoverNoiseProp(world,prop){
 if(!prop.flight||prop.broken||prop.spent)return false;
 const home=prop.environmentRest;
 const yaw=Number.isFinite(prop.box.yaw)?prop.box.yaw:0,pitch=prop.portableFrame?-Math.PI/2:0;
 const half=prop.portableFrame?prop.box.d/2:prop.box.h/2;
 const centers=[prop,home,prop.recoveryOrigin].filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.floor??prop.floor));
 // Recipe vessels and milk must not disappear when their ordinary drop
 // area is blocked. Only these progression objects may use other safe
 // authored room anchors, and never recreate a legitimately broken one.
 if(prop.id==='noise-food-milk'||prop.form==='cup'||prop.form==='glass'){
  for(const a of [world.spawns?.interactions,world.spawns?.ground,world.spawns?.upstairs])if(finitePoint(a))centers.push({...a,floor:a.y});
 }
 for(const center of centers)for(const radius of [0,.18,.35,.60,.9,1.3])for(let i=0;i<(radius?12:1);i++){
  const a=i*Math.PI/6,x=center.x+Math.cos(a)*radius,z=center.z+Math.sin(a)*radius;
  const floor=groundHeight(x,z,center.floor??prop.floor,world.hatch?.amount>.92);
  if(!Number.isFinite(floor)||Math.abs(floor-(center.floor??prop.floor))>.35)continue;
  const overlay=floorOverlay({x,y:floor,z},world),top=Math.max(floor,overlay?overlay.y+overlay.h/2:floor);
  if(top-floor>.04)continue;
  const pose={x,y:top+Math.max(.005,half)+.008,z,yaw,roll:0,pitch};
  if(propPoseBlocked(world.boxes,prop,pose)||placementOccupied(world,prop,pose))continue;
  if(radius){
   const origin={x:center.x,y:floor+.15,z:center.z},target={x,y:floor+.15,z};
   if(lineBlocked(world.boxes,origin,target)){
    // A point already inside a moving collider cannot produce a clear
    // ray. Permit only a tiny escape past that initial obstacle, not a
    // jump across other walls or furniture.
    if(radius>.35)continue;
    const probe={box:{w:.002,h:.002,d:.002}};
    const remaining=world.boxes.filter(b=>!b.solid||!propPoseBlocked([b],probe,origin));
    if(lineBlocked(remaining,origin,target))continue;
   }
  }
  Object.assign(prop,{x,y:pose.y,z,floor,flight:null,interactable:true,carryLag:null,carefulWater:false,concealed:false,fridgeSlot:null,recoveryPending:false,carryHidden:false});
  Object.assign(prop.box,pose);syncFoodParts(prop);return true;
 }
 return false;
}
// Invalid projectiles must not enter the collision solver. If every
// candidate is obstructed, park the existing object out of rendering and
// retry only on a topology change (or after a checkpoint reload).
export function quarantineNoiseProp(world,prop){
 if(prop.broken||prop.spent)return false;
 const anchor=[prop.environmentRest,prop.recoveryOrigin].find(p=>finitePoint(p)&&Number.isFinite(p.floor));
 Object.assign(prop,{x:anchor?.x??0,y:anchor?.y??0,z:anchor?.z??0,floor:anchor?.floor??0,flight:null,interactable:false,concealed:true,recoveryPending:true,recoveryRevision:world.navigationRevision||0,fridgeSlot:null});
 Object.assign(prop.box,{x:prop.x,y:prop.y,z:prop.z,yaw:0,roll:0,pitch:0});syncFoodParts(prop);return true;
}
export function stepNoiseProps(props,dt,world,pursuer,emy){
 const cues=[];if(!Number.isFinite(dt)||dt<0)return cues;
 const open=fridgeOpen(world),door=fridgeDoor(world);
 world.noiseStunCooldown=Math.max(0,(world.noiseStunCooldown||0)-Math.max(0,dt));
 if(door?.interiorLamp){door.interiorLamp.power??={on:false};door.interiorLamp.power.on=door.amount>.07&&world.lights?.power?.on!==false;}
 for(const prop of props){
  if(prop.recoveryPending){
   if(prop.recoveryRevision===(world.navigationRevision||0))continue;
   prop.flight={vx:0,vy:0,vz:0,ttl:0};
   if(!recoverNoiseProp(world,prop))quarantineNoiseProp(world,prop);
   continue;
  }
  if(prop.flight&&(!finitePropPose(prop)||!finiteFlight(prop.flight))){
   if(prop.broken||prop.spent){prop.flight=null;prop.interactable=false;continue;}
   if(!recoverNoiseProp(world,prop))quarantineNoiseProp(world,prop);
   continue;
  }
  advancePropPlacement(prop,dt);
  if(prop.fridgeSlot&&!prop.held&&!prop.flight){prop.concealed=(door?.amount??0)<.07;prop.interactable=open&&!prop.broken&&!prop.placementMotion;}
  for(const shard of prop.shards||[]){
   if(!shard.active)continue;
   const b=shard.box,d=Math.min(.055,Math.max(0,dt));shard.vy-=9.8*d;
   const from={x:b.x,y:b.y,z:b.z},to={x:b.x+shard.vx*d,y:b.y+shard.vy*d,z:b.z+shard.vz*d};
   const radius=Math.max(.004,Math.hypot(b.w,b.d)/2),half=Math.max(.002,b.h/2);
   const hit=sweepProp(world.boxes,from,to,radius,half,true);
   if(hit){Object.assign(b,contactPosition(from,to,hit));if(hit.normal.y>.7){shard.active=false;b.roll=0;b.pitch=0;}else reflectVelocity(shard,hit.normal,.18,.45);}
   else Object.assign(b,to);
   if(shard.active){b.yaw+=shard.spin*d;b.roll+=shard.spin*d*.7;}
   if(b.y<=shard.floor+half+.002){b.y=shard.floor+half+.002;b.roll=0;b.pitch=0;shard.active=false;}
  }
  syncFoodParts(prop);
  if(!prop.flight)continue;
  const f=prop.flight,step=Math.min(.055,Math.max(0,dt));f.impacts??=0;f.ttl-=step;f.age=(f.age||0)+step;
  if(f.age>=6&&(f.recoveryAt??0)<=f.age){f.recoveryAt=f.age+.5;if(recoverNoiseProp(world,prop))continue;if(f.age>=8){quarantineNoiseProp(world,prop);continue;}}
  const prev={x:prop.x,y:prop.y,z:prop.z};
  f.vy-=9.8*step;prop.x+=f.vx*step;prop.y+=f.vy*step;prop.z+=f.vz*step;
  const {radius,half}=propExtent(prop),next={x:prop.x,y:prop.y,z:prop.z};
  const wallHit=sweepProp(world.boxes,prev,next,radius,half,true);
  f.overlaps=wallHit?.penetration?(f.overlaps||0)+1:0;
  if(f.overlaps>=8&&recoverNoiseProp(world,prop))continue;
  const enemyHit=f.throwing&&(pursuer?.available??pursuer?.active)&&!f.hitActor?sweepActor(prev,next,pursuer,radius,half):null;
  const catHit=emy&&!emy.hidden&&!emy.dodge&&!f.dodged?sweepActor(prev,next,emy,radius+.10,half,{width:.65,bottom:0,height:.65}):null;
  let hitEnemy=!!enemyHit&&(!wallHit||enemyHit.t<wallHit.t);
  const nearCat=!!catHit&&(!wallHit||catHit.t<wallHit.t)&&(!hitEnemy||catHit.t<enemyHit.t);
  if(nearCat){
   // Real sideways dodge to an unblocked spot; projectile keeps flying.
   const lateral=Math.atan2(f.vx,f.vz)+Math.PI/2;
   for(const side of [1,-1]){
    const nx=emy.x+Math.sin(lateral)*side*.62,nz=emy.z+Math.cos(lateral)*side*.62;
    const floor=groundHeight(nx,nz,emy.y,world.hatch?.amount>.92);
    if(Number.isFinite(floor)&&Math.abs(floor-emy.y)<.25&&!blocked(world.boxes,nx,floor,nz,.20,.62)){
     // A safe endpoint is not sufficient: sample the whole sidestep to
     // avoid slipping through a cabinet corner or interior partition.
     let clear=true;
     for(let i=1;i<=7;i++){
      const t=i/7,x=emy.x+(nx-emy.x)*t,z=emy.z+(nz-emy.z)*t;
      const h=groundHeight(x,z,emy.y,world.hatch?.amount>.92);
      if(!Number.isFinite(h)||Math.abs(h-emy.y)>.25||blocked(world.boxes,x,h,z,.20,.62)){clear=false;break;}
     }
     if(!clear)continue;
     emy.dodge={from:{x:emy.x,y:emy.y,z:emy.z,yaw:emy.yaw},
      to:{x:nx,y:floor,z:nz,yaw:lateral+side*Math.PI/2},elapsed:0,duration:.44};
     emy.reaction=0;
     f.dodged=true;cues.push({kind:'evade',at:{x:nx,y:floor,z:nz}});break;
    }
   }
  }
  let base=groundHeight(next.x,next.z,prop.floor,world.hatch?.amount>.92);
  const previousBase=groundHeight(prev.x,prev.z,prop.floor,world.hatch?.amount>.92);
  // A true first contact wins over whichever collider happened to be
  // installed first in the room. Treat world bounds as a soft return wall.
  let hit=wallHit;
  if(!Number.isFinite(base)&&!hit){
   const dx=next.x-prev.x,dz=next.z-prev.z,len=Math.hypot(dx,dz)||1;
   hit={t:0,normal:{x:-dx/len,y:0,z:-dz/len},box:null};
   base=Number.isFinite(previousBase)?previousBase:prop.floor;
  }
  if(Number.isFinite(base)&&next.y-half<=base&&prev.y-half>=base-.025&&f.vy<0){
   const t=Math.max(0,Math.min(1,(prev.y-half-base)/(prev.y-next.y||1)));
   if(!hit||t<hit.t)hit={t,normal:{x:0,y:1,z:0},box:null};
  }
  hitEnemy=hitEnemy&&(!hit||enemyHit.t<hit.t);
  if(hitEnemy)hit=null;
  // Expiring flight time is not a physical impact. Slow an expired
  // projectile, then let gravity carry it to a real support.
  if(f.ttl<=0&&!hit&&!hitEnemy){f.vx=0;f.vz=0;f.vy=Math.min(f.vy,-.1);f.ttl=.25;}
  if(hit||hitEnemy){
   if(hit)Object.assign(prop,contactPosition(prev,next,hit));
   else if(hitEnemy){Object.assign(prop,contactPosition(prev,next,enemyHit));f.hitActor=true;}
   if(Number.isFinite(base))prop.floor=base;
   const n=hit?.normal||{x:0,y:hitEnemy?0:1,z:0};
   const incoming=hit?.penetration?0:hitEnemy?Math.hypot(f.vx,f.vy,f.vz):Math.max(0,-(f.vx*n.x+f.vy*n.y+f.vz*n.z));
   const floorPoint={x:prop.x,y:base,z:prop.z};
   const overlay=Number.isFinite(base)&&n.y>.7&&Math.abs(prop.y-half-base)<.12?floorOverlay(floorPoint,world):null;
   const surface=hitEnemy?'soft':surfaceMaterial(overlay?.mat||hit?.box?.mat||floorSurface(floorPoint,world));
   const response=impactResponse(prop.form,surface,incoming);
   const profile=THROWABLE_MATERIALS[propMaterial(prop.form)];
   const restitution=profile.restitution*(surface==='soft'?.35:1);
   const breaks=!!(prop.fragile&&f.throwing&&incoming>=prop.breakThreshold&&surface!=='soft');
   if(breaks){
    prop.broken=true;prop.spent=true;prop.interactable=false;prop.flight=null;
    const floor=Number.isFinite(base)?base:prop.floor;
    for(const [i,shard] of (prop.shards||[]).entries()){
     const material=propMaterial(prop.form),glass=material==='glass',egg=material==='egg';
     const a=i*2.399963+Math.atan2(f.vx,f.vz);
     const energy=Math.min(1.5,Math.max(.65,incoming/prop.breakThreshold));
     const v=(.28+(i%4)*.18)*energy*(egg?.42:glass?1.3:.85);
     const b=shard.box;
     Object.assign(b,{x:prop.x,y:Math.max(floor+.025,prop.y),z:prop.z,yaw:a,roll:a*.3,pitch:0});
     Object.assign(shard,{active:true,floor,vx:Math.sin(a)*v,vz:Math.cos(a)*v,vy:(.45+(i%3)*.24)*(egg?.45:1),spin:(i%2?1:-1)*(3+i)*(glass?1.3:egg?.5:1)});
    }
   }else{
    f.impacts++;
    if(hitEnemy){f.vx*=.12;f.vz*=.12;f.vy=Math.min(f.vy,0);}
    else if(hit)reflectVelocity(f,n,hit.penetration?0:restitution,n.y>.7?.56:.76);
    const horizontal=Math.hypot(f.vx,f.vz);
    // Settle only on an actual upward surface. Wall contacts and expiry
    // in mid-air cannot leave an object hovering or teleport it to a floor.
    const settle=hit&&n.y>.7&&(f.vy<.38&&horizontal<.55||f.impacts>=5||!f.throwing);
    if(settle){prop.flight=null;prop.interactable=true;prop.carryLag=null;}
    else{
     if(f.ttl<=0||f.impacts>=8){f.vx=0;f.vz=0;f.vy=Math.min(f.vy,-.1);f.ttl=.25;}

    }
   }
   const energy=.5*profile.mass*incoming*incoming;
   const stunned=hitEnemy&&energy>=2.2&&world.noiseStunCooldown<=0;
   if(stunned){pursuer.stun(2.0);world.noiseStunCooldown=4.5;}
   if(stunned||breaks||incoming>.65&&(f.impacts<=1||incoming>1.8)){
    if(!stunned)pursuer?.hearNoise({x:prop.x,y:prop.floor,z:prop.z},response.alert);
    cues.push({kind:stunned?'stun':'impact',at:{x:prop.x,y:prop.y,z:prop.z,material:response.material,surface:response.surface,breaking:breaks},level:response.level,material:response.material,surface:response.surface,alert:response.alert});
   }
  }
  // A collider can move onto a flying prop, or a stair transition can
  // leave it below the floor. Resolve genuine floor penetration quietly.
  if(prop.flight&&!hit&&!hitEnemy&&Number.isFinite(base)&&prop.y-half<base&&f.vy<0){
   prop.y=base+half+.003;prop.floor=base;prop.flight=null;prop.interactable=true;
  }
  if(prop.portableFrame&&!prop.flight&&!prop.broken){
   // Preserve the contact height when the tumbling picture settles flat.
   // On a narrow support, retain the contact orientation if flattening
   // would overlap nearby furniture.
   const flat={x:prop.x,y:prop.y-half+Math.max(.005,prop.box.d/2)+.004,z:prop.z,yaw:prop.box.yaw||0,roll:0,pitch:-Math.PI/2};
   if(!propPoseBlocked(world.boxes,prop,flat)){prop.y=flat.y;Object.assign(prop.box,flat);}
   else Object.assign(prop.box,{x:prop.x,y:prop.y,z:prop.z});
  }else Object.assign(prop.box,{x:prop.x,y:prop.y,z:prop.z,roll:prop.broken?0:prop.flight?(prop.box.roll||0)+step*9:0,pitch:prop.flight?(prop.box.pitch||0)+step*8:0});
  syncFoodParts(prop);
 }
 return cues;
}
