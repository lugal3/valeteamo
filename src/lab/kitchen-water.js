import {lineBlocked} from './world.js';
import {floorOverlay} from './floor-sounds.js';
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
 for(const tap of world.objects.filter(o=>o.kind==='tap')){
  const origin=flowTarget(tap);tap.flow={origin,amount:0,time:0};
  if(tap.water)tap.water.y=hidden;
  tap.flow.stream=part(tap.id+'-stream',origin.x,origin.z,.025,1,.025,'upright-cylinder',113,[.61,.83,.94]);
  tap.flow.drops=Array.from({length:5},(_,i)=>part(tap.id+'-drop-'+i,origin.x,origin.z,.014,.021,.014,'round',113,[.76,.90,.96]));
  extras.push(tap.flow.stream,...tap.flow.drops);
 }
 for(const prop of props.filter(p=>p.form==='glass')){
  prop.waterAmount=0;
  prop.box.shape='upright-lathe';prop.box.liquidStyle=114;
  // Closed base, gently tapered walls, rounded lip and a true hollow interior.
  prop.box.segments=24;prop.box.color=[.89,.94,.97];prop.box.liquidGroup=prop.id;
  prop.box.profile=[[-.5,0],[-.5,.72],[-.485,.79],[-.45,.82],[.46,.98],[.49,1],[.5,.97],[.5,.91],[.485,.88],[.455,.88],[-.36,.70],[-.385,.65],[-.385,0]];
  prop.waterVisual=part(prop.id+'-water',prop.x,prop.z,prop.box.w*.69,prop.box.h*.79,prop.box.d*.69,'upright-lathe',113,[.73,.87,.91]);
  prop.waterVisual.box.liquidGroup=prop.id;
  prop.waterVisual.box.profile=[[-.5,0],[-.5,1],[.44,1],[.49,.98],[.5,.90],[.5,0]];
  prop.waterVisual.box.segments=20;
  // Meniscus is independent from the volume, so a nearly empty glass has a readable surface.
  prop.meniscus=part(prop.id+'-meniscus',prop.x,prop.z,prop.box.w*.70,.002,prop.box.d*.70,'upright-cylinder',115,[.85,.94,.96]);
  prop.meniscus.box.liquidGroup=prop.id;prop.meniscus.box.segments=20;
  prop.spillVisual=part(prop.id+'-spill',0,0,.22,.001,.18,'prop-contact',117,[.48,.65,.71]);
  prop.spillTime=0;extras.push(prop.waterVisual,prop.meniscus,prop.spillVisual);
 }
 props.renderExtras=[...(props.renderExtras||[]),...extras];
}
export function faucetPlacement(world,prop,camera){
 if(!prop?.held||prop.form!=='glass')return null;
 const dx=Math.sin(camera.yaw)*Math.cos(camera.pitch),dy=Math.sin(camera.pitch),dz=Math.cos(camera.yaw)*Math.cos(camera.pitch);
 let best=null,score=Infinity;
 for(const tap of world.objects.filter(o=>o.kind==='tap'&&o.flow)){
  const origin=tap.flow.origin,y=basin(tap)+prop.box.h/2;
  const vx=origin.x-camera.x,vy=y-camera.y,vz=origin.z-camera.z;
  const t=vx*dx+vy*dy+vz*dz;if(t<.25||t>1.65)continue;
  const e=Math.hypot(vx-dx*t,vy-dy*t,vz-dz*t);if(e>.25||e>=score||lineBlocked(world.boxes,camera,{x:origin.x,y,z:origin.z}))continue;
  if(world.noiseProps.some(p=>p!==prop&&!p.held&&!p.broken&&Math.hypot(p.x-origin.x,p.z-origin.z)<.12&&Math.abs(p.y-y)<.18))continue;
  best=tap;score=e;
 }
 return best;
}
export function placeGlassAtTap(world,prop,camera){
 const tap=faucetPlacement(world,prop,camera);if(!tap)return false;
 const o=tap.flow.origin;
 Object.assign(prop,{held:false,flight:null,interactable:true,x:o.x,y:basin(tap)+prop.box.h/2+.003,z:o.z,floor:0});
 Object.assign(prop.box,{x:prop.x,y:prop.y,z:prop.z,roll:0,pitch:0,yaw:0});return true;
}
function underTap(prop,tap){
 const o=tap.flow.origin,top=prop.y+prop.box.h*.5;
 return !prop.broken&&!prop.flight&&!prop.placementMotion&&!prop.concealed&&Math.abs(prop.box.roll||0)<.45&&Math.abs(prop.box.pitch||0)<.45&&
 Math.hypot(prop.x-o.x,prop.z-o.z)<prop.box.w*.55&&top<o.y+.012&&top>basin(tap)+.045;
}
function spill(prop,amount,world){
 if(amount<=0)return;
 prop.waterAmount=clamp(prop.waterAmount-amount,0,1);
 const p=prop.spillVisual.box;
 // Pick the uppermost real support under the spill, or the current floor.
 const overlay=floorOverlay({x:prop.x,y:prop.floor,z:prop.z},world);
 let y=Math.max(prop.floor,overlay?overlay.y+overlay.h/2:prop.floor)+.003;
 for(const b of world.boxes){
  if(!b.solid||Math.abs(prop.x-b.x)>b.w/2||Math.abs(prop.z-b.z)>b.d/2)continue;
  const top=b.y+b.h/2;if(top<prop.y&&top>y)y=top+.008;
 }
 Object.assign(p,{x:prop.x,y,z:prop.z,scaleX:.35+amount,scaleZ:.35+amount});prop.spillTime=5;
}
export function advanceKitchenWater(world,props,dt,reduced=false){
 const d=clamp(dt,0,.055),taps=world.objects.filter(o=>o.kind==='tap'&&o.flow);
 const glasses=props.filter(p=>p.form==='glass');
 for(const tap of taps){
  const f=tap.flow,o=f.origin;f.amount+=(Number(tap.on)-f.amount)*Math.min(1,d*10);f.time+=d;
  if(!tap.on&&f.amount<.005)f.amount=0;
  const cup=glasses.find(p=>underTap(p,tap));
  const bottom=cup?cup.y-cup.box.h*.38+cup.box.h*.79*cup.waterAmount:basin(tap),length=Math.max(.01,o.y-bottom);
  Object.assign(f.stream.box,{y:f.amount>.012?o.y-length*f.amount/2:hidden,scaleY:length*f.amount,scaleX:reduced?1:.85+.15*Math.sin(f.time*12),scaleZ:1});
  for(const [i,drop] of f.drops.entries()){
   const a=(i*2.399+f.time*2),phase=(f.time*2.1+i*.21)%1;
   Object.assign(drop.box,{x:o.x+Math.sin(a)*phase*.065,z:o.z+Math.cos(a)*phase*.065,y:f.amount>.2&&!reduced?bottom+Math.sin(phase*Math.PI)*.025:hidden});
  }
  if(cup&&tap.on)cup.waterAmount=clamp(cup.waterAmount+d*.46,0,1);
 }
 for(const prop of glasses){
  if(prop.waterAmount>0){
   const tilt=Math.max(Math.abs(prop.box.roll||0),Math.abs(prop.box.pitch||0));
   if(prop.broken)spill(prop,prop.waterAmount,world);
   else if(!prop.placementMotion&&(prop.flight||tilt>.75))spill(prop,Math.min(prop.waterAmount,d*(prop.flight?2.5:1.4)),world);
  }
  if(prop.spillTime>0){prop.spillTime=Math.max(0,prop.spillTime-d);const b=prop.spillVisual.box;
   if(!prop.spillTime)b.y=hidden;else if(prop.spillTime<1.5){b.scaleX=b.scaleZ=Math.max(.02,prop.spillTime/1.5);}
  }
  const w=prop.waterVisual.box,amount=prop.waterAmount,roll=prop.box.roll||0,pitch=prop.box.pitch||0,yaw=prop.box.yaw||0;
  const offset=-prop.box.h*.38+w.h*amount/2;
  const lx=-offset*Math.sin(roll),ly=offset*Math.cos(roll)*Math.cos(pitch),lz=offset*Math.cos(roll)*Math.sin(pitch);
  Object.assign(w,{x:prop.x+lx*Math.cos(yaw)-lz*Math.sin(yaw),y:prop.broken||prop.concealed||prop.carryHidden||amount<.005?hidden:prop.y+ly,z:prop.z+lx*Math.sin(yaw)+lz*Math.cos(yaw),scaleY:amount,roll,pitch,yaw,scaleX:.96+.17*amount,scaleZ:.96+.17*amount});
  const meniscus=prop.meniscus.box,top=offset+w.h*amount/2,dx=-top*Math.sin(roll),dy=top*Math.cos(roll)*Math.cos(pitch),dz=top*Math.cos(roll)*Math.sin(pitch);
  Object.assign(meniscus,{x:prop.x+dx*Math.cos(yaw)-dz*Math.sin(yaw),y:w.y===hidden?hidden:prop.y+dy+.0008,z:prop.z+dx*Math.sin(yaw)+dz*Math.cos(yaw),roll,pitch,yaw,scaleX:.96+.17*amount,scaleZ:.96+.17*amount});
 }
}
export function faucetSoundLevel(world,camera){
 let level=0;
 for(const tap of world.objects.filter(o=>o.kind==='tap'&&o.flow)){
  const o=tap.flow.origin,d=Math.hypot(camera.x-o.x,camera.y-o.y,camera.z-o.z);
  level=Math.max(level,tap.flow.amount*Math.max(0,1-d/4.2));
 }
 return level;
}
