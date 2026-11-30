// Lightweight, deterministic props. Their small render batch stays separate from the full WebGL1 dynamic scene.
import {blocked,groundHeight,segmentHitsBox,lineBlocked} from './world.js';
import {impactResponse,surfaceMaterial,throwSpeed,THROWABLE_MATERIALS,propMaterial} from './noise-materials.js';
import {installRoomProps} from './room-props.js';
const SPECS=[
 ['glass-living','Vaso',2.45,.995,8.79,0,'glass'],
 ['plate-living','Plato',2.48,.95,9.43,0,'plate'],
 ['glass-kitchen','Vaso',13.60,1.10,2.64,0,'glass'],
 ['plate-kitchen','Plato',10.97,1.13,3.66,0,'plate'],
 ['cup-study','Taza',3.10,.965,4.14,0,'cup'],
 ['cup-reading','Taza',2.15,4.13,7.92,3.15,'cup'],
 ['can-kitchen','Lata',13.38,1.10,2.64,0,'metal']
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
 if(id==='apple'){
  add('stem',[0,.054,0],[.016,.026,.014],'rounded-box',[.36,.23,.17]);
  add('leaf',[.020,.059,0],[.044,.010,.025],'round',[.23,.54,.29]);
 }else if(id==='orange'){
  add('calyx',[0,.055,0],[.023,.008,.023],'round',[.34,.46,.24]);
 }else if(id==='bottle'){
  upright([[-.5,0],[-.5,.85],[-.44,1],[.17,1],[.35,.45],[.45,.42],[.5,.42],[.5,0]]);
  add('cap',[0,.136,0],[.045,.020,.045],'upright-cylinder',[.30,.44,.70]);
  add('label',[0,-.027,0],[.097,.073,.097],'upright-cylinder',[.84,.89,.94]);
  add('label-mark',[0,-.026,.049],[.046,.037,.004],'rounded-box',[.39,.67,.81]);
 }else if(id==='milk'){
  add('gable',[0,.103,0],[.105,.032,.085],'gable',[.93,.94,.89]);
  add('fold',[0,.122,0],[.096,.010,.023],'box',[.77,.85,.87]);
  add('label',[0,-.025,.043],[.085,.12,.004],'box',[.37,.64,.74]);
  add('milk-mark',[0,-.021,.046],[.035,.046,.004],'round',[.93,.94,.88]);
 }else if(id==='yogurt'){
  upright([[-.5,0],[-.5,.65],[-.4,.72],[.44,1],[.5,1],[.5,0]]);
  add('lid',[0,.048,0],[.104,.008,.104],'upright-cylinder',[.92,.87,.82]);
  add('label',[0,0,.045],[.051,.035,.004],'rounded-box',[.96,.91,.85]);
 }else if(id==='cheese'){
  p.shape='gable';add('rind',[0,-.026,0],[.163,.015,.111],'box',[.80,.47,.16]);
  add('hole-a',[-.033,-.009,.052],[.024,.018,.004],'round',[.73,.52,.20]);
  add('hole-b',[.027,-.015,.054],[.017,.015,.004],'round',[.73,.52,.20]);
 }else if(id==='meal'){
  add('lid',[0,.038,0],[.197,.018,.143],'rounded-box',[.81,.85,.72],{roundness:.18});
  add('clip',[0,.012,.072],[.038,.028,.012],'rounded-box',[.35,.57,.45]);
 }else if(id==='soda'){
  upright([[-.5,0],[-.5,.90],[-.42,1],[.42,1],[.5,.90],[.5,0]]);
  for(const y of [-.063,.063])add('rim-'+y,[0,y,0],[.080,.009,.080],'upright-cylinder',[.63,.67,.69]);
  add('pull',[.013,.070,0],[.025,.006,.016],'round',[.77,.80,.81]);
  add('label',[0,0,.04],[.041,.063,.004],'rounded-box',[.89,.71,.82]);
 }
 prop.parts=parts;
}
function syncFoodParts(prop){
 if(!prop.parts?.length)return;
 const b=prop.box,r=b.roll||0,p=b.pitch||0,y=b.yaw||0,cr=Math.cos(r),sr=Math.sin(r),cp=Math.cos(p),sp=Math.sin(p),cy=Math.cos(y),sy=Math.sin(y);
 for(const part of prop.parts){
  const [x,yy,z]=part.local,rx=x*cr-yy*sr,ry=x*sr+yy*cr,py=ry*cp-z*sp,pz=ry*sp+z*cp;
  Object.assign(part.box,{x:b.x+rx*cy-pz*sy,y:prop.broken?-100:b.y+py,z:b.z+rx*sy+pz*cy,roll:r,pitch:p,yaw:y});
  part.held=prop.held;part.broken=prop.broken;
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
export function fridgePlacement(world,prop,camera){
 if(!prop?.held||!fridgeOpen(world)||prop.box.w>.22||prop.box.d>.24||camera.z<1.10||Math.abs(camera.x-13.29)>1.4)return null;
 const dx=Math.sin(camera.yaw)*Math.cos(camera.pitch),dy=Math.sin(camera.pitch),dz=Math.cos(camera.yaw)*Math.cos(camera.pitch);
 if(dz>-.12)return null;
 let best=null,score=Infinity;
 for(const slot of FRIDGE_SLOTS){
  if(prop.box.h>slot.clearance-.025||world.noiseProps.some(p=>p!==prop&&!p.broken&&
   (p.fridgeSlot===slot.id||Math.abs(p.x-slot.x)<(p.box.w+prop.box.w)/2+.015&&Math.abs(p.z-slot.z)<(p.box.d+prop.box.d)/2+.015&&Math.abs(p.y-(slot.surface+prop.box.h/2))<(p.box.h+prop.box.h)/2+.025)))continue;
  const t=(slot.z-camera.z)/dz;if(t<.28||t>1.9)continue;
  const e=Math.hypot(camera.x+dx*t-slot.x,camera.y+dy*t-(slot.surface+prop.box.h/2));
  if(e<.24&&e<score){best=slot;score=e;}
 }
 return best;
}
export function storeNoiseProp(world,prop,camera){
 const slot=fridgePlacement(world,prop,camera);if(!slot)return false;
 prop.held=false;prop.flight=null;prop.interactable=true;prop.fridgeSlot=slot.id;prop.floor=0;
 Object.assign(prop,{x:slot.x,y:slot.surface+prop.box.h/2+.003,z:slot.z});
 Object.assign(prop.box,{x:prop.x,y:prop.y,z:prop.z,roll:0,pitch:0,yaw:0});return true;
}
// Contextual support placement for a controlled drop onto real furniture.
// No snapping through furniture, overlapping props, or reusing occupied fridge slots.
export function surfacePlacement(world,prop,camera){
 if(!prop?.held)return null;
 const dx=Math.sin(camera.yaw)*Math.cos(camera.pitch),dy=Math.sin(camera.pitch),dz=Math.cos(camera.yaw)*Math.cos(camera.pitch);
 const w=prop.box.w,h=prop.portableFrame?prop.box.d:prop.box.h,d=prop.portableFrame?prop.box.h:prop.box.d;
 if(dy>-.12)return null;
 let best=null,bestT=Infinity;
 for(const b of world.boxes){
  if(!b.solid||b.dynamic||b.h>.25||b.id.startsWith('fridge-')||b.w<w||b.d<d)continue;
  if(!/table|desk|counter|shelf|cabinet|console|dresser|nightstand|bar-top/.test(b.id))continue;
  const y=b.y+b.h/2+h/2+.003,t=(y-camera.y)/dy;
  if(t<.25||t>1.6||t>=bestT)continue;
  const x=camera.x+dx*t,z=camera.z+dz*t,c=Math.cos(b.yaw||0),ss=Math.sin(b.yaw||0);
  if(Math.abs((x-b.x)*c+(z-b.z)*ss)>b.w/2-w/2||Math.abs(-(x-b.x)*ss+(z-b.z)*c)>b.d/2-d/2)continue;
  const at={x,y,z,pitch:prop.portableFrame?-Math.PI/2:0,yaw:b.yaw||0};
  if(lineBlocked(world.boxes,camera,at,b.id)||blocked(world.boxes,x,y-h/2,z,Math.min(w,d)/2,h))continue;
  if(world.noiseProps.some(p=>p!==prop&&!p.held&&!p.broken&&Math.abs(x-p.x)<(p.box.w+w)/2+.012&&Math.abs(z-p.z)<(p.box.d+d)/2+.012&&Math.abs(y-p.y)<(p.box.h+h)/2+.012))continue;
  best=at;bestT=t;
 }
 return best;
}
export function placeOnSurface(world,prop,camera){
 const at=surfacePlacement(world,prop,camera);if(!at)return false;
 Object.assign(prop,at,{held:false,flight:null,interactable:true,fridgeSlot:null});
 prop.floor=groundHeight(at.x,at.z,camera.y-1.2,world.hatch?.amount>.92);
 Object.assign(prop.box,at,{roll:0});prop.frameLift=null;syncFoodParts(prop);return true;
}
export function installNoiseProps(world){
 const props=[];
 for(const [id,label,x,y,z,floor,form] of SPECS){
  const size=form==='plate'?[.22,.027,.22]:form==='glass'?[.105,.18,.105]:[.13,.12,.13];
  const box={id:'noise-'+id,x,y,z,w:size[0],h:size[1],d:size[2],mat:form==='glass'?'glass':form==='metal'?'metal':'cream',solid:false,dynamic:true,
   shape:form==='plate'?'round':'lathe',segments:12,color:form==='glass'?[.70,.87,.93]:[.94,.86,.79]};
  // Do not insert these meshes into world.boxes: the existing Emy/Lois rig
  // almost exhausts the single 16-bit dynamic index buffer on iPhone.
  const prop={id:'noise-'+id,kind:'noise-prop',label:'Recoger '+label.toLowerCase(),x,y,z,floor,box,form,held:false,flight:null,spent:false,fragile:form==='glass'||form==='plate'||form==='cup',broken:false,breakThreshold:form==='glass'?3.8:5.2};
  prop.shards=prop.fragile?Array.from({length:7},(_,i)=>({box:{id:prop.id+'-shard-'+i,x:0,y:-100,z:0,w:.028+(i%3)*.012,h:.008,d:.055-(i%3)*.008,mat:box.mat,color:box.color,solid:false,dynamic:true,yaw:0,roll:0,pitch:0},active:false})):[];
  world.objects.push(prop);props.push(prop);
 }
 if(fridgeDoor(world))for(const [id,label,slotIndex,form,size,shape,color,breakThreshold] of FOODS){
  const slot=FRIDGE_SLOTS[slotIndex],x=slot.x,y=slot.surface+size[1]/2+.003,z=slot.z;
  const box={id:'noise-food-'+id,x,y,z,w:size[0],h:size[1],d:size[2],mat:form==='metal'?'torchmetal':'cream',shape,segments:10,rings:7,roundness:shape==='rounded-box'?.23:undefined,color,solid:false,dynamic:true};
  const prop={id:box.id,kind:'noise-prop',label:'Recoger '+label.toLowerCase(),x,y,z,floor:0,box,form,held:false,flight:null,spent:false,fragile:!!breakThreshold,broken:false,breakThreshold:breakThreshold||Infinity,fridgeSlot:slot.id,concealed:true,interactable:false};
  prop.shards=prop.fragile?Array.from({length:7},(_,i)=>({box:{id:prop.id+'-shard-'+i,x:0,y:-100,z:0,w:.018,h:.006,d:.025,mat:box.mat,color,solid:false,dynamic:true},active:false})):[]; 
  decorateFood(prop,id);world.objects.push(prop);props.push(prop);
 }
 installRoomProps(world,props);
 world.noiseProps=props;
 return props;
}
export function grabNoiseProp(prop){
 if(!prop||prop.broken||prop.spent||prop.flight||prop.held)return false;
 if(prop.portableFrame){
  prop.frameLift={age:0,from:{x:prop.x,y:prop.y,z:prop.z,yaw:prop.box.yaw||0,roll:prop.box.roll||0,pitch:prop.box.pitch||0},hung:!!prop.hung};
  prop.hung=false;prop.label='Recoger cuadro';
 }
 if(prop.holidayMount){
  prop.mountLift={age:0,from:{x:prop.x,y:prop.y,z:prop.z,yaw:prop.box.yaw||0,roll:prop.box.roll||0,pitch:prop.box.pitch||0},mounted:!!prop.mounted};
  prop.mounted=false;if(prop.holidayMount.kind==='ornament')prop.label='Recoger adorno';
 }
 prop.held=true;prop.fridgeSlot=null;prop.frameSecretOf=null;prop.concealed=false;prop.interactable=false;return true;
}
export function holdNoiseProp(prop,camera,charge=0,dt=.016,reduced=false){
 if(!prop?.held)return;
 const yaw=camera.yaw||0,pitch=camera.pitch||0,cp=Math.cos(pitch);
 const forward={x:Math.sin(yaw)*cp,y:Math.sin(pitch),z:Math.cos(yaw)*cp};
 // The prop follows the gaze but stays offset to Kitty's right hand.
 const c=Math.max(0,Math.min(1,charge)),ease=c*c*(3-2*c),reach=(prop.portableFrame?1.03:.72)-.22*ease,side=prop.portableFrame?.09:.20+.12*ease;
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
  Object.assign(prop,{x:goal.x,y:goal.y,z:goal.z});Object.assign(prop.box,goal);syncFoodParts(prop);return;
 }
 const goal={x:camera.x+forward.x*reach+Math.cos(yaw)*side,y:camera.y+forward.y*reach-.22+.09*ease,z:camera.z+forward.z*reach-Math.sin(yaw)*side,roll:.22-.34*ease,pitch:.05-.28*ease};
 if(prop.holidayMount)goal.yaw=Math.PI-yaw;
 if(prop.mountLift){
  const m=prop.mountLift;m.age+=reduced?1:dt;
  const t=Math.min(1,m.age/.28),e=t*t*(3-2*t);
  for(const k of ['x','y','z','roll','pitch'])goal[k]=m.from[k]+(goal[k]-m.from[k])*e;
  goal.y+=m.mounted?Math.sin(t*Math.PI)*.048:0;
  goal.yaw=m.from.yaw+Math.atan2(Math.sin(goal.yaw-m.from.yaw),Math.cos(goal.yaw-m.from.yaw))*e;
  if(t>=1)prop.mountLift=null;
 }
 Object.assign(prop,{x:goal.x,y:goal.y,z:goal.z});Object.assign(prop.box,goal);
}
export function releaseNoiseProp(prop,camera,throwing=true,power=1){
 if(!prop?.held)return false;
 prop.held=false;prop.frameLift=null;prop.mountLift=null;
 const mass=THROWABLE_MATERIALS[propMaterial(prop.form)]?.mass||.5,speed=throwing?throwSpeed(power)*Math.max(.78,Math.min(1.12,1.07-mass*.13)):0,pitch=camera.pitch||0,cp=Math.cos(pitch);
 prop.interactable=false;
 prop.flight={throwing,impacts:0,vx:Math.sin(camera.yaw)*cp*speed,vy:throwing?Math.sin(pitch)*speed+1.5:0,
  vz:Math.cos(camera.yaw)*cp*speed,ttl:2.2};
 return true;
}
export function kickNoiseProp(prop,camera){
 if(!prop||prop.held||prop.flight||prop.broken||prop.spent||prop.fridgeSlot||prop.portableFrame||Math.abs(prop.y-prop.floor)>.28)return false;
 prop.interactable=false;if(prop.holidayMount)prop.mounted=false;
 prop.flight={vx:Math.sin(camera.yaw)*2.8,vy:.65,vz:Math.cos(camera.yaw)*2.8,ttl:1.4,throwing:true,impacts:0};
 return true;
}
export function stepNoiseProps(props,dt,world,pursuer,emy){
 const cues=[],open=fridgeOpen(world),door=fridgeDoor(world);
 world.noiseStunCooldown=Math.max(0,(world.noiseStunCooldown||0)-Math.max(0,dt));
 if(door?.interiorLamp){door.interiorLamp.power??={on:false};door.interiorLamp.power.on=door.amount>.07&&world.lights?.power?.on!==false;}
 for(const prop of props){
  if(prop.fridgeSlot&&!prop.held&&!prop.flight){prop.concealed=!open;prop.interactable=open&&!prop.broken;}
  for(const shard of prop.shards||[]){
   if(!shard.active)continue;
   const b=shard.box,d=Math.min(.055,Math.max(0,dt));shard.vy-=9.8*d;
   const nx=b.x+shard.vx*d,nz=b.z+shard.vz*d;
   if(!blocked(world.boxes,nx,shard.floor,nz,.025,.035)){b.x=nx;b.z=nz;}else{shard.vx*=-.25;shard.vz*=-.25;}
   b.y+=shard.vy*d;b.yaw+=shard.spin*d;b.roll+=shard.spin*d*.7;
   if(b.y<=shard.floor+.012){b.y=shard.floor+.012;b.roll=0;b.pitch=0;shard.active=false;}
  }
  syncFoodParts(prop);
  if(!prop.flight)continue;
  const f=prop.flight,step=Math.min(.055,Math.max(0,dt));f.ttl-=step;
  const prev={x:prop.x,y:prop.y,z:prop.z};
  f.vy-=9.8*step;prop.x+=f.vx*step;prop.y+=f.vy*step;prop.z+=f.vz*step;
  let hitEnemy=f.throwing&&pursuer?.active&&Math.abs(pursuer.x-prop.x)<.5&&Math.abs(pursuer.z-prop.z)<.5&&
   prop.y>pursuer.y+.2&&prop.y<pursuer.y+2;
  const nearCat=emy&&!emy.hidden&&!emy.dodge&&!f.dodged&&Math.abs(emy.x-prop.x)<.48&&Math.abs(emy.z-prop.z)<.48&&Math.abs(emy.y+.35-prop.y)<.60;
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
  const base=groundHeight(prop.x,prop.z,prop.floor,world.hatch?.amount>.92);
  // Swept segment against solid furniture and walls: objects no longer pass
  // through tabletops or barriers simply because the floor is lower.
  const half=(prop.portableFrame?prop.box.d:prop.box.h)/2,radius=Math.max(.025,Math.min(prop.box.w,prop.box.d)/2);
  // A downward crossing of a solid top settles at the correct object height,
  // rather than snapping from a counter or shelf down to the floor.
  let support=null,supportTop=-Infinity;
  if(f.vy<=0)for(const b of world.boxes){
   if(!b.solid)continue;
   const top=b.y+b.h/2,dx=prop.x-b.x,dz=prop.z-b.z,c=Math.cos(b.yaw||0),ss=Math.sin(b.yaw||0);
   if(Math.abs(dx*c+dz*ss)>b.w/2+radius*.25||Math.abs(-dx*ss+dz*c)>b.d/2+radius*.25)continue;
   if(prev.y-half>=top-.012&&prop.y-half<=top&&top>supportTop){support=b;supportTop=top;}
  }
  const struck=support||world.boxes.find(box=>box.solid&&
   Math.abs(box.x-(prev.x+prop.x)*.5)<box.w/2+.6&&
   Math.abs(box.z-(prev.z+prop.z)*.5)<box.d/2+.6&&
   Math.abs(box.y-(prev.y+prop.y)*.5)<box.h/2+.6&&
   segmentHitsBox(prev,prop,box,Math.min(radius,.06)));
  const hitSurface=Boolean(struck);
  // A wall impact wins over an enemy overlap behind the wall.
  hitEnemy=hitEnemy&&!hitSurface;
  const landed=!Number.isFinite(base)||prop.y<=base+half||hitSurface||f.ttl<=0||hitEnemy;
  if(landed){
   prop.x=hitSurface&&!support?prev.x:prop.x;prop.z=hitSurface&&!support?prev.z:prop.z;
   prop.y=support?supportTop+half+.003:hitSurface?prev.y:Number.isFinite(base)?Math.max(base+half,hitEnemy?prev.y:base+half):prev.y;
   const impactSpeed=Math.hypot(f.vx,f.vy,f.vz);
   const floorSurface=world.boxes.find(box=>!box.solid&&
    Math.abs(box.x-prop.x)<box.w/2&&Math.abs(box.z-prop.z)<box.d/2&&
    Math.abs(box.y-base)<.09&&['carpet','velvet'].includes(box.mat));
   const surface=hitEnemy?'soft':surfaceMaterial(struck?.mat||floorSurface?.mat||'tile');
   const response=impactResponse(prop.form,surface,impactSpeed);
   const restitution=THROWABLE_MATERIALS[propMaterial(prop.form)]?.restitution??.15;
   prop.flight=null;
   const breaks=prop.fragile&&f.throwing&&impactSpeed>=prop.breakThreshold&&surface!=='soft';
   prop.broken=breaks;prop.spent=breaks;prop.interactable=!breaks;
   if(breaks){
    const floor=Number.isFinite(base)?base:prop.floor;
    for(const [i,shard] of prop.shards.entries()){
     const a=i*2.399963+Math.atan2(f.vx,f.vz),v=.35+(i%4)*.23;
     Object.assign(shard.box,{x:prop.x+Math.sin(a)*.025,y:Math.max(floor+.04,prop.y),z:prop.z+Math.cos(a)*.025,yaw:a,roll:a*.3});
     Object.assign(shard,{active:true,floor,vx:Math.sin(a)*v,vz:Math.cos(a)*v,vy:.7+(i%3)*.35,spin:(i%2?1:-1)*(3+i)});
    }
    prop.floor=floor;
   }
   else if(hitSurface&&!support&&!hitEnemy&&f.ttl>0&&f.impacts<3){
    prop.flight={vx:-f.vx*restitution,vy:Math.min(0,f.vy)*.35,vz:-f.vz*restitution,ttl:Math.min(.85,f.ttl),impacts:f.impacts+1,throwing:f.throwing,dodged:f.dodged};
    prop.interactable=false;
   }
   if(!prop.flight&&Number.isFinite(base)){
    prop.floor=base;
    if(!breaks&&!support&&hitSurface){
     // Continue falling after a lateral collision, with horizontal motion stopped.
     if(prop.y>base+half+.035&&!hitEnemy&&f.ttl>0){prop.flight={vx:0,vy:Math.min(0,f.vy),vz:0,ttl:f.ttl,impacts:4,throwing:f.throwing,dodged:f.dodged};prop.interactable=false;}
     else prop.y=base+half;
    }
   }
   const stunned=hitEnemy&&impactSpeed>=2.5&&world.noiseStunCooldown<=0;
   if(stunned){pursuer.stun(2.0);world.noiseStunCooldown=4.5;}
   else pursuer?.hearNoise({x:prop.x,y:Number.isFinite(base)?base:prop.floor,z:prop.z},response.alert);
   cues.push({kind:stunned?'stun':'impact',
    at:{x:prop.x,y:prop.y,z:prop.z,material:response.material,surface:response.surface},
    level:response.level,material:response.material,surface:response.surface,alert:response.alert});
  }
  Object.assign(prop.box,{x:prop.x,y:prop.y,z:prop.z,roll:prop.broken?0:prop.flight?(prop.box.roll||0)+step*9:0,pitch:prop.flight?(prop.box.pitch||0)+step*8:prop.portableFrame?-Math.PI/2:0});syncFoodParts(prop);
 }
 return cues;
}
