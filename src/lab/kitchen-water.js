import {liquidGeometry,vesselInterior,vesselLocalOffset} from './liquid-geometry.js';
import {lineBlocked} from './world.js';
import {floorOverlay} from './floor-sounds.js';
import {isDrinkVessel} from './held-interactions.js';
import {matchaWaterLimit,drinkAppearance,clearMatcha,scoopsOf,milkFraction} from './matcha-recipe.js';
// Water simulation uses the existing small prop batch. No emitter allocation per frame.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hidden=-100;
const TAP_BOTTOM=.905;
function part(id,x,z,w,h,d,shape,style,color){
 return {box:{id,x,y:hidden,z,w,h,d,shape,segments:9,rings:5,color,mat:'glass',liquidStyle:style,solid:false,dynamic:true,scaleX:1,scaleY:1,scaleZ:1},held:false};
}
function flowTarget(tap){return tap.flowOrigin||{x:tap.water?.x??tap.x,y:1.115,z:tap.water?.z??tap.z};}
function basin(tap){return tap.basinY??TAP_BOTTOM;}
export function installKitchenWater(world,props){
 const extras=[];
 world.kitchenTaps=world.objects.filter(o=>o.kind==='tap');
 props.waterGlasses=props.filter(isDrinkVessel);
 for(const tap of world.kitchenTaps){
  const origin=flowTarget(tap);tap.flow={origin,amount:0,time:0,handleAmount:0,impact:'basin'};
  if(tap.water)tap.water.y=hidden;
  tap.flow.stream=part(tap.id+'-stream',origin.x,origin.z,.025,1,.025,'upright-cylinder',113,[.61,.83,.94]);
  tap.flow.drops=Array.from({length:5},(_,i)=>part(tap.id+'-drop-'+i,origin.x,origin.z,.014,.021,.014,'round',113,[.76,.90,.96]));
  const lever=world.boxes.find(b=>b.id===(tap.id==='kitchen-tap'?'tap-lever':tap.id+'-lever'));
  if(lever){world.boxes.splice(world.boxes.indexOf(lever),1);tap.flow.handle={box:{...lever,dynamic:true},held:false};tap.flow.handleHome={x:lever.x,y:lever.y,z:lever.z};extras.push(tap.flow.handle);}
  extras.push(tap.flow.stream,...tap.flow.drops);
 }
 for(const prop of props.waterGlasses){
  prop.waterAmount=0;
  if(prop.form==='glass'){
  prop.box.shape='upright-lathe';prop.box.liquidStyle=114;
  // Closed base, gently tapered walls, rounded lip and a true hollow interior.
  prop.box.segments=24;prop.box.color=[.89,.94,.97];prop.box.liquidGroup=prop.id;
  prop.box.profile=[[-.5,0],[-.5,.72],[-.485,.79],[-.45,.82],[.46,.98],[.49,1],[.5,.97],[.5,.91],[.485,.88],[.455,.88],[-.36,.70],[-.385,.65],[-.385,0]];
  }
  prop.waterVisual=part(prop.id+'-water',prop.x,prop.z,prop.box.w*.69,prop.box.h*.79,prop.box.d*.69,'liquid-clipped',113,[.73,.87,.91]);
  prop.waterVisual.box.liquidGroup=prop.id;
  prop.waterVisual.box.meshCapacity=240;
  // Meniscus is independent from the volume, so a nearly empty glass has a readable surface.
  prop.meniscus=part(prop.id+'-meniscus',prop.x,prop.z,prop.box.w*.70,.002,prop.box.d*.70,'liquid-clipped',115,[.85,.94,.96]);
  prop.meniscus.box.liquidGroup=prop.id;prop.meniscus.box.meshCapacity=96;
  prop.spillVisual=part(prop.id+'-spill',0,0,.22,.001,.18,'prop-contact',117,[.48,.65,.71]);
  // Three pooled puddles per glass. Existing puddles stay where water landed.
  prop.spillPool=[prop.spillVisual,...[1,2].map(i=>part(prop.id+'-spill-'+i,0,0,.22,.001,.18,'prop-contact',117,[.48,.65,.71]))];
  for(const puddle of prop.spillPool){puddle.life=0;puddle.volume=0;}
  prop.dryMatcha=part(prop.id+'-powder',prop.x,prop.z,prop.box.w*(prop.form==='cup'?.51:.62),.014,prop.box.d*(prop.form==='cup'?.51:.62),'round',0,[.47,.65,.19]);
  Object.assign(prop.dryMatcha.box,{mat:'cream',segments:16,rings:6});
  prop.spillTime=0;prop.spillVolume=0;extras.push(prop.waterVisual,prop.meniscus,prop.dryMatcha,...prop.spillPool);
 }
 props.renderExtras=[...(props.renderExtras||[]),...extras];
}
export function faucetPlacement(world,prop,camera){
 if(!prop?.held||!isDrinkVessel(prop))return null;
 const dx=Math.sin(camera.yaw)*Math.cos(camera.pitch),dy=Math.sin(camera.pitch),dz=Math.cos(camera.yaw)*Math.cos(camera.pitch);
 let best=null,score=Infinity;
 for(const tap of world.kitchenTaps??world.objects.filter(o=>o.kind==='tap'&&o.flow)){
  const origin=tap.flow.origin,y=basin(tap)+prop.box.h/2;
  const vx=origin.x-camera.x,vy=y-camera.y,vz=origin.z-camera.z;
  const t=vx*dx+vy*dy+vz*dz;if(t<.25||t>1.65)continue;
  const e=Math.hypot(vx-dx*t,vy-dy*t,vz-dz*t);if(e>.25||e>=score||lineBlocked(world.boxes,camera,{x:origin.x,y,z:origin.z}))continue;
  if(world.noiseProps.some(p=>{
   if(p===prop||p.held||p.broken)return false;
   const at=p.placementMotion?.to||(p.flight?p.environmentRest:p);
   return at&&Math.hypot(at.x-origin.x,at.z-origin.z)<.12&&Math.abs(at.y-y)<.18;
  }))continue;
  best=tap;score=e;
 }
 return best;
}
// More forgiving gaze target for filling a vessel in Kitty's hand.
export function heldFaucetTarget(world,prop,camera){
 if(!isDrinkVessel(prop)||!prop.held||prop.broken)return null;
 const cp=Math.cos(camera.pitch),dx=Math.sin(camera.yaw)*cp,dy=Math.sin(camera.pitch),dz=Math.cos(camera.yaw)*cp;
 let best=null,score=Infinity;
 for(const tap of world.kitchenTaps??world.objects.filter(o=>o.kind==='tap'&&o.flow)){
  const o=tap.flow?.origin;if(!o)continue;
  const x=o.x-camera.x,z=o.z-camera.z;
  // Accept gaze at the spout OR the basin; the same resolver powers HUD and filling.
  const targets=[o.y,(o.y+basin(tap))*.5,basin(tap)+prop.box.h*.5];
  let rank=Infinity;
  for(const height of targets){const y=height-camera.y,distance=Math.hypot(x,y,z),along=x*dx+y*dy+z*dz;
   if(distance>=.30&&distance<=1.85&&along/distance>=.85)rank=Math.min(rank,distance-along*.75);
  }
  if(!Number.isFinite(rank))continue;
  if(lineBlocked(world.boxes,camera,{x:o.x,y:o.y,z:o.z}))continue;
  if((world.noiseProps||[]).some(p=>p!==prop&&!p.held&&!p.broken&&Math.hypot(p.x-o.x,p.z-o.z)<.14&&Math.abs(p.y-basin(tap))<.3))continue;
  if(rank<score){best=tap;score=rank;}
 }
 return best;
}
export function heldFaucetPose(tap,prop,camera){
 const o=tap.flow.origin;
 return {x:o.x,y:Math.max(basin(tap)+prop.box.h/2+.018,o.y-prop.box.h*.5-.035),z:o.z,yaw:prop.form==='cup'?-camera.yaw:Math.PI-camera.yaw,roll:0,pitch:0};
}
export function placeGlassAtTap(world,prop,camera){
 const tap=faucetPlacement(world,prop,camera);if(!tap)return false;
 const o=tap.flow.origin;
 Object.assign(prop,{held:false,flight:null,interactable:true,x:o.x,y:basin(tap)+prop.box.h/2+.003,z:o.z,floor:0});
 Object.assign(prop.box,{x:prop.x,y:prop.y,z:prop.z,roll:0,pitch:0,yaw:0});return true;
}
function underTap(prop,tap){
 if(prop.broken||prop.flight||prop.placementMotion||prop.concealed||prop.carryHidden||prop.drinking||prop.drinkLower>0)return false;
 const o=tap.flow.origin,b=prop.box,r=b.roll||0,p=b.pitch||0,y=b.yaw||0;
 const cr=Math.cos(r),sr=Math.sin(r),cp=Math.cos(p),sp=Math.sin(p),cy=Math.cos(y),sy=Math.sin(y);
 // Same rotation order and inner rim dimensions as liquidGeometry.
 const nx=-sr*cy-cr*sp*sy,ny=cr*cp,nz=-sr*sy+cr*sp*cy;
 if(ny<.75)return false;
 const interior=vesselInterior(b),rim=b.h*interior.rimY,dx=o.x-prop.x-rim*nx,dz=o.z-prop.z-rim*nz;
 const top=prop.y+rim*ny-(nx*dx+nz*dz)/ny;
 if(top>o.y+.012||top<basin(tap)+.045)return false;
 const dy=top-prop.y-rim*ny;
 const localX=dx*(cr*cy-sr*sp*sy)+dy*sr*cp+dz*(cr*sy+sr*sp*cy);
 const localZ=dx*(-cp*sy)-dy*sp+dz*cp*cy;
 return (localX/(b.w*interior.rimRadius))**2+(localZ/(b.d*interior.rimRadius))**2<=1;
}
function spill(prop,amount,world,overflow=false){
 if(amount<=0)return;
 if(!overflow)prop.waterAmount=clamp(prop.waterAmount-amount,0,1);
 // Pick the uppermost real support under the spill, or the current floor.
 const overlay=floorOverlay({x:prop.x,y:prop.floor,z:prop.z},world);
 let y=Math.max(prop.floor,overlay?overlay.y+overlay.h/2:prop.floor)+.003;prop.spillSurface=overlay?.mat||'hard';
 for(const b of world.boxes){
  if(!b.solid)continue;
  const c=Math.cos(b.yaw||0),s=Math.sin(b.yaw||0),dx=prop.x-b.x,dz=prop.z-b.z;
  if(Math.abs(dx*c+dz*s)>b.w/2||Math.abs(-dx*s+dz*c)>b.d/2)continue;
  const top=b.y+b.h/2;if(top<prop.y&&top>y){y=top+.008;prop.spillSurface=b.mat;}
 }
 const pool=prop.spillPool;
 const near=pool.find(p=>p.life>0&&Math.abs(p.box.y-y)<.06&&Math.hypot(p.box.x-prop.x,p.box.z-prop.z)<.17);
 const puddle=near||pool.find(p=>p.life<=0)||pool.reduce((a,b)=>a.life<=b.life?a:b);
 if(!near){puddle.volume=0;Object.assign(puddle.box,{x:prop.x,y,z:prop.z});}
 puddle.volume=clamp(puddle.volume+amount,0,1);puddle.life=8;
 const p=puddle.box;Object.assign(p,{scaleX:.30+Math.sqrt(puddle.volume)*1.45,scaleZ:.25+Math.sqrt(puddle.volume)*1.25});
 prop.spillVisual=puddle;prop.spillTime=puddle.life;prop.spillVolume=puddle.volume;
 if(overflow)prop.overflowLoss=(prop.overflowLoss||0)+amount;
}
function refreshLiquid(prop,slosh){
 const box=prop.box,amount=prop.waterAmount;
 const a=Math.round(amount*250),r=Math.round((box.roll||0)*150),p=Math.round((box.pitch||0)*150),y=Math.round((box.yaw||0)*120),x=Math.round(slosh.x*100),z=Math.round(slosh.z*100);
 const key=prop.liquidKey??=new Float64Array(6).fill(NaN);
 if(!prop.liquidFill||key[0]!==a||key[1]!==r||key[2]!==p||key[3]!==y||key[4]!==x||key[5]!==z){
  prop.liquidFill=liquidGeometry(box,amount,slosh.x,slosh.z);
  key[0]=a;key[1]=r;key[2]=p;key[3]=y;key[4]=x;key[5]=z;
 }
}
export function advanceKitchenWater(world,props,dt,reduced=false){
 const d=Number.isFinite(dt)?clamp(dt,0,.055):0,taps=world.kitchenTaps??world.objects.filter(o=>o.kind==='tap'&&o.flow);
 const glasses=props.waterGlasses??props.filter(isDrinkVessel);
 let spillCues=null;
 for(const tap of taps){
  const f=tap.flow;if(!f)continue;
  if(!tap.on&&f.amount===0&&f.handleAmount===0)continue;
  const o=f.origin;f.amount+=(Number(tap.on)-f.amount)*Math.min(1,d*10);f.time+=d;
  if(!tap.on&&f.amount<.005)f.amount=0;
  f.handleAmount=reduced?Number(tap.on):f.handleAmount+(Number(tap.on)-f.handleAmount)*Math.min(1,d*13);
  if(Math.abs(f.handleAmount-Number(tap.on))<.005)f.handleAmount=Number(tap.on);
  if(f.handle){const home=f.handleHome,a=f.handleAmount*Math.PI*.47;Object.assign(f.handle.box,{x:tap.x+(home.x-tap.x)*Math.cos(a)-(home.z-(tap.id==='kitchen-tap'?.215:4.57))*Math.sin(a),z:(tap.id==='kitchen-tap'?.215:4.57)+(home.x-tap.x)*Math.sin(a)+(home.z-(tap.id==='kitchen-tap'?.215:4.57))*Math.cos(a),y:home.y,yaw:a});}
  const cup=glasses.find(p=>underTap(p,tap));f.impact=cup?'glass':'basin';f.fill=cup?clamp(cup.waterAmount||0,0,1):0;
  const interior=cup?vesselInterior(cup.box):null;
  const bottom=cup?cup.y+(cup.waterAmount>.004?(cup.liquidLevel??(cup.box.h*(interior.bottomY+(interior.rimY-interior.bottomY)*cup.waterAmount))):cup.box.h*interior.bottomY):basin(tap),length=Math.max(.01,o.y-bottom);
  Object.assign(f.stream.box,{y:f.amount>.012?o.y-length*f.amount/2:hidden,scaleY:length*f.amount,scaleX:(.55+.45*Math.sqrt(f.amount))*(reduced?1:.94+.06*Math.sin(f.time*12)),scaleZ:(.55+.45*Math.sqrt(f.amount))*(reduced?1:.94+.06*Math.cos(f.time*11))});
  for(const [i,drop] of f.drops.entries()){
   const a=(i*2.399+f.time*2),phase=(f.time*2.1+i*.21)%1;
   Object.assign(drop.box,{x:o.x+Math.sin(a)*phase*(cup?.028:.065),z:o.z+Math.cos(a)*phase*(cup?.028:.065),y:f.amount>.2&&!reduced?bottom+Math.sin(phase*Math.PI)*(cup?.017:.035):hidden});
  }
  if(cup&&f.amount>.012){const incoming=d*.46*f.amount,next=cup.waterAmount+incoming,limit=Math.max(cup.waterAmount,matchaWaterLimit(cup));
   if(milkFraction(cup)>0){spill(cup,incoming,world,true);}
   else{cup.waterAmount=clamp(next,0,limit);if(next>limit)spill(cup,next-limit,world,true);}
  }
 }
 for(const prop of glasses){
  const box=prop.box,amount=prop.waterAmount;
  prop.spillSoundCooldown=Math.max(0,(prop.spillSoundCooldown||0)-d);
  const slosh=prop.waterSlosh??={x:0,z:0,vx:0,vz:0};
  const previous=prop.waterPrevious;
  if(d>0&&previous&&prop.held&&!reduced&&!prop.placementMotion){
   const vx=clamp((prop.x-previous.x)/d,-4,4),vz=clamp((prop.z-previous.z)/d,-4,4);
   for(const [axis,v] of [['x',vx],['z',vz]]){const k='v'+axis,acc=clamp((v-slosh[k])/Math.max(d,.016),-12,12);slosh[axis]=clamp(slosh[axis]*Math.exp(-d*4.5)+acc*d*.065,-.085,.085);slosh[k]+=(v-slosh[k])*Math.min(1,d*12);}
  }else {slosh.x*=Math.exp(-d*10);slosh.z*=Math.exp(-d*10);slosh.vx=slosh.vz=0;}
  if(reduced){slosh.x=slosh.z=0;}
  const position=prop.waterPrevious??={x:prop.x,z:prop.z};position.x=prop.x;position.z=prop.z;
  if(amount>0&&!prop.broken)refreshLiquid(prop,slosh);
  if(amount>0){
   const capacity=prop.liquidFill?.capacity??1;
   if(prop.broken)spill(prop,amount,world);
   else if(!prop.drinking&&!prop.placementMotion&&(prop.flight||amount>capacity+.008)){
    const loss=prop.flight?Math.min(amount,d*2.5):Math.min(amount-capacity,d*(.4+Math.max(0,amount-capacity)*3));
    spill(prop,loss,world);
   }
  }
  const lost=Math.max(0,amount-prop.waterAmount)+(prop.overflowLoss||0);prop.overflowLoss=0;
  if(d>0&&lost>0){
   prop.spillSoundPending=(prop.spillSoundPending||0)+lost;
   if(!prop.spillSoundCooldown&&prop.spillSoundPending>=.025){
    const b=prop.spillVisual.box;(spillCues??=[]).push({x:b.x,y:b.y,z:b.z,surface:prop.spillSurface,level:Math.min(.8,.18+prop.spillSoundPending*1.5)});
    prop.spillSoundPending=0;prop.spillSoundCooldown=.28;
   }
  }else if(!prop.spillSoundCooldown)prop.spillSoundPending=0;
  for(const puddle of prop.spillPool){if(puddle.life<=0)continue;
   puddle.life=Math.max(0,puddle.life-d);const b=puddle.box;
   if(!puddle.life){b.y=hidden;puddle.volume=0;}
   else if(puddle.life<3){const scale=Math.sqrt(puddle.life/3);b.scaleX=(.30+Math.sqrt(puddle.volume)*1.45)*scale;b.scaleZ=(.25+Math.sqrt(puddle.volume)*1.25)*scale;}
  }
  prop.spillTime=prop.spillVisual.life;prop.spillVolume=prop.spillVisual.volume;
  // A spill changes the actual volume: refresh before submitting the mesh.
  if(prop.waterAmount!==amount&&prop.waterAmount>=.004&&!prop.broken)refreshLiquid(prop,slosh);
  if(prop.broken||prop.waterAmount<.004&&(amount>.004||milkFraction(prop)>0))clearMatcha(prop);
  const w=prop.waterVisual.box,m=prop.meniscus.box,fill=prop.liquidFill;
  const appearance=drinkAppearance(prop),toneKey=[...appearance.body,...appearance.surface,appearance.bodyStyle,appearance.surfaceStyle].join(',');
  if(prop.liquidTone!==toneKey){prop.liquidTone=toneKey;w.color=appearance.body;m.color=appearance.surface;w.renderLiquidStyle=appearance.bodyStyle;m.renderLiquidStyle=appearance.surfaceStyle;w.meshRevision=(w.meshRevision||0)+1;m.meshRevision=(m.meshRevision||0)+1;}
  if(prop.dryMatcha){const powder=prop.dryMatcha.box,n=scoopsOf(prop);
   if(n&&prop.waterAmount<.004&&!prop.broken&&!prop.concealed&&!prop.carryHidden){
    const sy=.55+.55*n,base=box.h*(prop.form==='cup'?-.36:-.385);
    const [dx,dy,dz]=vesselLocalOffset([0,base+powder.h*sy*.5+.001,0],box);
    Object.assign(powder,{x:prop.x+dx,y:prop.y+dy,z:prop.z+dz,yaw:box.yaw||0,roll:box.roll||0,pitch:box.pitch||0,scaleX:.66+.11*n,scaleZ:.66+.11*n,scaleY:sy});
   }
   else powder.y=-100;
  }
  if(prop.broken||prop.concealed||prop.carryHidden||!fill||prop.waterAmount<.004){w.y=m.y=hidden;if(prop.waterAmount<.004)prop.liquidLevel=box.h*vesselInterior(box).bottomY;continue;}
  prop.liquidLevel=fill.level/Math.max(.99,fill.normal[1]);
  const center=fill.level-.025;
  Object.assign(w,{x:prop.x,y:prop.y+center,z:prop.z,roll:0,pitch:0,yaw:0});
  Object.assign(m,{x:prop.x,y:prop.y+fill.level+.0004,z:prop.z,roll:0,pitch:0,yaw:0});
  if(prop.appliedLiquidFill!==fill){
   const translate=(arr,offset)=>arr.map((v,i)=>i%6===1?v-offset:v);
   w.liquidVertices=translate(fill.shell,center);m.liquidVertices=translate(fill.surface,fill.level);
   w.meshRevision=(w.meshRevision||0)+1;m.meshRevision=(m.meshRevision||0)+1;
   prop.appliedLiquidFill=fill;
  }
 }
 return spillCues;
}
export function faucetSoundProfile(world,camera){
 let level=0,impact='basin',fill=0,pan=0;
 for(const tap of world.kitchenTaps??world.objects.filter(o=>o.kind==='tap'&&o.flow)){
  if(!tap.flow||tap.flow.amount<=0)continue;
  const o=tap.flow.origin,d=Math.hypot(camera.x-o.x,camera.y-o.y,camera.z-o.z);
  const direct=tap.flow.amount*Math.max(0,1-d/4.2);
  if(direct<=level)continue;
  const gain=direct*(lineBlocked(world.boxes,camera,o)?.48:1);
  if(gain>level){level=gain;impact=tap.flow.impact;fill=tap.flow.fill||0;const yaw=camera.yaw||0;pan=clamp(((o.x-camera.x)*Math.cos(yaw)-(o.z-camera.z)*Math.sin(yaw))/Math.max(1,d),-.85,.85);}
 }
 return {level,impact,fill,pan};
}
export function faucetSoundLevel(world,camera){return faucetSoundProfile(world,camera).level;}

