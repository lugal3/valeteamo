import {addScoop,pourMilk,milkFraction,canMilk,scoopsOf} from './matcha-recipe.js';
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
// Same roll → pitch → yaw order used by the prop renderer.
export function preparationOffset(box,x,y,z){
 const r=box.roll||0,p=box.pitch||0,a=box.yaw||0;
 const cr=Math.cos(r),sr=Math.sin(r),cp=Math.cos(p),sp=Math.sin(p),cy=Math.cos(a),sy=Math.sin(a);
 const rx=x*cr-y*sr,ry=x*sr+y*cr,py=ry*cp-z*sp,pz=ry*sp+z*cp;
 return {x:rx*cy-pz*sy,y:py,z:rx*sy+pz*cy};
}
function localPoint(box,x,y,z){const o=preparationOffset(box,x,y,z);return {x:box.x+o.x,y:box.y+o.y,z:box.z+o.z};}
function milkMouth(box){return box?localPoint(box,.025,.128,0):null;}
function milkAligned(a){const mouth=milkMouth(a.held.box),cup=a.target;return !!(mouth&&cup.box&&!a.held.carryHidden&&!a.held.carryObstructed&&Math.hypot(mouth.x-cup.x,mouth.z-cup.z)<Math.min(cup.box.w,cup.box.d)*.42&&mouth.y>cup.y+cup.box.h*.5);}
export function settleMatchaLid(tin,opened=!!tin?.opened){
 if(!tin?.lid)return;
 tin.opened=!!opened;
 const lid=tin.lid,home=tin.lidHome??={x:tin.x,y:tin.y+.052,z:tin.z};
 Object.assign(lid,opened?(tin.lidRest??{x:home.x+.24,y:tin.y-.1085,z:home.z}):home);
 if(tin.lidRim)Object.assign(tin.lidRim,{x:lid.x,y:lid.y+.012,z:lid.z});
}
export function cancelPreparation(a){
 if(!a)return;
 if(a.kind==='matcha-scoop')settleMatchaLid(a.target);
 if(a.kind==='matcha-milk')a.held.matchaPouring=false;
}
function part(id,w,h,d,color,shape='round',mat='cream'){return {box:{id,x:0,y:-100,z:0,w,h,d,color,shape,mat,dynamic:true,solid:false,segments:14,rings:6}};}
export function installPreparationVisuals(props,world=null){
 const v={spoon:part('matcha-spoon-bowl',.049,.013,.071,[.79,.65,.40],'round','wood'),handle:part('matcha-spoon-handle',.019,.012,.145,[.69,.49,.26],'rounded-box','wood'),powder:part('matcha-spoon-powder',.034,.014,.045,[.42,.58,.19]),stream:part('matcha-milk-stream',.013,1,.013,[.96,.95,.86],'upright-cylinder'),swirls:Array.from({length:3},(_,i)=>part('matcha-milk-swirl-'+i,.026,.0015,.008,[.83,.88,.65],'round')),grains:Array.from({length:5},(_,i)=>part('matcha-grain-'+i,.009,.008,.009,[.40+i*.018,.54+i*.015,.18]))};
 Object.assign(v.spoon.box,{shape:'upright-lathe',profile:[[-.5,0],[-.5,.35],[-.3,.68],[.25,.95],[.5,1],[.5,.84],[.16,.72],[-.12,.40],[-.15,0]]});
 const island=world?.boxes?.find(b=>b.id==='kitchen-bar-top'),tin=world?.objects?.find(o=>o.id==='matcha-tin');
 if(island&&tin)v.rest=tin.spoonRest??{x:tin.x-.23,y:island.y+island.h*.5+v.spoon.box.h*.5+.001,z:tin.z+.22,yaw:0,roll:0,pitch:0};
 props.renderExtras=[...(props.renderExtras||[]),v.spoon,v.handle,v.powder,v.stream,...v.swirls,...v.grains];hidePreparationVisuals(v);return v;
}
export function hidePreparationVisuals(v){
 if(!v)return;
 for(const p of [v.spoon,v.handle,v.powder,v.stream,...v.swirls,...v.grains])p.box.y=-100;
 if(v.rest){Object.assign(v.spoon.box,v.rest);Object.assign(v.handle.box,v.rest,localPoint(v.rest,0,0,-.088));}
}
export function beginPreparation(kind,held,target){
 if(kind==='matcha-scoop'&&target?.lid&&held?.held&&!held.broken&&scoopsOf(held)<3&&milkFraction(held)===0)return {kind,held,target,age:0,duration:1.24,opening:(target.lid&&!target.opened) ? .86 : 0,openAge:0,applied:false};
 if(kind==='matcha-milk'&&held?.held&&held.id==='noise-food-milk'&&held.box&&target?.box&&canMilk(target))return {kind,held,target,age:0,duration:1.85,applied:false,milkStart:milkFraction(target),pourTime:0,pourWait:0,flowTime:0,flowing:false};
 return null;
}
export function advancePreparation(a,dt){
 if(!a.held.held||a.held.broken||a.target.broken||a.kind==='matcha-milk'&&(a.target.held||a.target.flight||a.target.placementMotion||a.target.concealed)){
  cancelPreparation(a);
  return {done:true,success:false};
 }
 if(a.opening&&a.openAge<a.opening){a.openAge=Math.min(a.opening,a.openAge+Math.max(0,Math.min(.1,dt||0)));if(a.openAge>=a.opening)settleMatchaLid(a.target,true);return {done:false,success:false,cues:[]};}
 const d=Math.max(0,Math.min(.1,dt||0));
 a.age=Math.min(a.duration,a.age+d);
 if(a.kind==='matcha-milk'&&!a.applied&&a.age>a.duration*.80&&a.pourWait<.9){a.age=a.duration*.80;a.pourWait+=d;}
 const t=a.age/a.duration;
 if(a.kind==='matcha-scoop'){if(!a.applied&&t>=.72&&t<=.83&&!a.held.carryHidden&&!a.held.carryObstructed)a.applied=addScoop(a.held);}
 else if(!a.applied){
  a.flowing=t>=.28&&t<=.86&&milkAligned(a);
  if(a.flowing){
   // Count actual aligned pouring time, not elapsed animation time.
   // Obstructions cannot create a sudden catch-up in volume.
   a.pourTime+=d;a.flowTime+=d;
   const fraction=a.milkStart+(1-a.milkStart)*clamp(a.pourTime/(a.duration*.58)),delta=fraction-milkFraction(a.target);
   if(delta>0)pourMilk(a.target,delta);
  }
  a.applied=a.target.matchaMilk===true;
 }else a.flowing=false;
 const cues=[];a.cues??=new Set();
 const emit=(name,when)=>{if(when&&!a.cues.has(name)){a.cues.add(name);cues.push(name);}};
 if(a.kind==='matcha-scoop'){emit('matcha-scoop',t>=.18);emit('matcha-dust',a.applied);}
 else{emit('matcha-pour',a.flowing);emit('matcha-drip',a.pourTime>0&&(a.applied||t>=.86));}
 if(t>=1)cancelPreparation(a);
 return {done:t>=1,success:a.applied,t,cues};
}
export function preparationPose(a,camera){
 if(a?.kind==='matcha-scoop'){
  const yaw=camera.yaw||0,p=camera.pitch||0,t=a.age/a.duration,b=smooth(t/.20)*(1-smooth((t-.84)/.16));
  const reach=.65,side=.12,down=.24;
  return {x:camera.x+Math.sin(yaw)*Math.cos(p)*reach+Math.cos(yaw)*side,y:camera.y+Math.sin(p)*reach-down+.08*b,z:camera.z+Math.cos(yaw)*Math.cos(p)*reach-Math.sin(yaw)*side,yaw:a.held.form==='cup'?-yaw:Math.PI-yaw,roll:0,pitch:0};
 }
 if(a?.kind!=='matcha-milk')return null;
 const cup=a.target,t=a.age/a.duration,b=smooth(t/.25)*(1-smooth((t-.84)/.16)),yaw=camera.yaw||0,rx=Math.cos(yaw),rz=-Math.sin(yaw);
 const angle={yaw:Math.PI-yaw,roll:b*1.22,pitch:0},mouth=preparationOffset(angle,.025,.128,0);
 a.held.matchaPouring=t>.17&&t<.88;
 return {x:mix(camera.x+Math.sin(yaw)*.65+rx*.2,cup.x-mouth.x,b),y:mix(camera.y-.25,cup.y+cup.box.h*.5+.13-mouth.y,b),z:mix(camera.z+Math.cos(yaw)*.65+rz*.2,cup.z-mouth.z,b),...angle};
}
export function samplePreparationVisuals(v,a,camera,reduced=false){
 hidePreparationVisuals(v);if(!a||!v)return null;
 const t=a.age/a.duration,cup=a.kind==='matcha-scoop'?a.held:a.target,yaw=camera.yaw||0;
 if(a.kind==='matcha-scoop'){
  if(a.opening&&!a.target.opened){
   const f=clamp(a.openAge/a.opening),lift=smooth((f-.10)/.28),slide=smooth((f-.32)/.42),lower=smooth((f-.72)/.24),lid=a.target.lid;
   const home=a.target.lidHome??={x:a.target.x,y:a.target.y+.052,z:a.target.z},rest=a.target.lidRest??{x:home.x+.24,y:a.target.y-.1085,z:home.z};
   Object.assign(lid,{x:mix(home.x,rest.x,slide),y:mix(home.y+.12*lift,rest.y,lower),z:mix(home.z,rest.z,slide)});
   if(a.target.lidRim)Object.assign(a.target.lidRim,{x:lid.x,y:lid.y+.012,z:lid.z});
   return {x:lid.x,y:lid.y+.018,z:lid.z,reach:smooth(f/.10)*(1-smooth((f-.96)/.04)),preparationGrip:true,pitch:.2,roll:.08,yaw:0};
  }
  const travel=t<.22?0:t<.65?smooth((t-.22)/.43):t<.80?1:1-smooth((t-.80)/.20);
   const pickup=v.rest?smooth(t/.12):1,putdown=v.rest?smooth((t-.86)/.14):0;
  const dip=t>=.12&&t<.25?Math.sin(Math.PI*(t-.12)/.13)*.062:0;
  const x=mix(a.target.x,cup.x,travel),z=mix(a.target.z,cup.z,travel),y=mix(a.target.y+.075-dip,cup.y+cup.box.h*.5+.09,travel)+(reduced?0:Math.sin(Math.PI*travel)*.10),roll=t>.65&&t<.82?Math.sin(Math.PI*(t-.65)/.17)*.90:0;
  const spoon={x,y,z,yaw:-yaw,roll:0,pitch:roll};
  if(v.rest){const blend=pickup*(1-putdown);for(const axis of ['x','y','z','pitch','roll'])spoon[axis]=mix(v.rest[axis],spoon[axis],blend);spoon.y+=Math.sin(Math.PI*blend)*.055;spoon.yaw=v.rest.yaw+Math.atan2(Math.sin(spoon.yaw-v.rest.yaw),Math.cos(spoon.yaw-v.rest.yaw))*blend;}
  Object.assign(v.spoon.box,spoon);
  Object.assign(v.handle.box,spoon,localPoint(spoon,0,0,-.088));
  if(t>.17&&t<.70)Object.assign(v.powder.box,spoon,localPoint(spoon,0,.012,0));
  if(!reduced&&a.applied&&t>=.72&&t<.85)for(const [i,g] of v.grains.entries()){const f=clamp((t-.72-i*.006)/.09);if(f>0&&f<1)Object.assign(g.box,{x:mix(spoon.x,cup.x,f)+(i-2)*.006,y:mix(spoon.y,cup.y+(cup.waterAmount>.004?(cup.liquidLevel??0):-cup.box.h*.30+.006*scoopsOf(cup)),f*f),z:mix(spoon.z,cup.z,f)+Math.sin(i*2)*.008});}
  const grip=localPoint(spoon,0,0,-.115);
  return {...grip,reach:smooth(t/.12)*(1-smooth((t-.92)/.08)),preparationGrip:true,pitch:spoon.pitch,roll:spoon.roll,yaw:spoon.yaw};
 }
 if(a.flowing){const bottom=cup.y+(cup.liquidLevel??(-cup.box.h*.355+cup.box.h*.803*(cup.waterAmount||0))),mouth=milkMouth(a.held.box),dx=mouth.x-cup.x,dy=mouth.y-bottom,dz=mouth.z-cup.z,len=Math.hypot(dx,dy,dz),flow=smooth(a.pourTime/.10)*Math.max(.15,smooth((1-milkFraction(cup))/.12));if(a.held.carryHidden||a.held.carryObstructed||dy<=0||Math.hypot(dx,dz)>=Math.min(cup.box.w,cup.box.d)*.42)return null;Object.assign(v.stream.box,{x:cup.x+dx*.5,y:bottom+dy*.5,z:cup.z+dz*.5,roll:Math.atan2(-dx,Math.hypot(dy,dz)),pitch:Math.atan2(dz,dy),yaw:0,scaleY:len,scaleX:.35+.55*flow,scaleZ:.35+.55*flow});if(!reduced)for(const [i,p] of v.swirls.entries()){const angle=a.flowTime*8+i*2.094,r=.012+.014*flow;Object.assign(p.box,{x:cup.x+Math.cos(angle)*r,y:bottom+.002,z:cup.z+Math.sin(angle)*r,yaw:-angle,scaleX:.5+flow,scaleZ:.6+flow*.4});}}
 return null;
}
