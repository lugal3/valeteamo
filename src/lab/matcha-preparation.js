import {addScoop,pourMilk,milkFraction,canMilk,scoopsOf} from './matcha-recipe.js';
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
function part(id,w,h,d,color,shape='round',mat='cream'){return {box:{id,x:0,y:-100,z:0,w,h,d,color,shape,mat,dynamic:true,solid:false,segments:10,rings:5}};}
export function installPreparationVisuals(props){
 const v={spoon:part('matcha-spoon-bowl',.042,.016,.062,[.74,.67,.47],'round','wood'),handle:part('matcha-spoon-handle',.017,.014,.12,[.64,.47,.24],'rounded-box','wood'),powder:part('matcha-spoon-powder',.034,.014,.045,[.42,.58,.19]),stream:part('matcha-milk-stream',.013,1,.013,[.96,.95,.86],'upright-cylinder')};
 props.renderExtras=[...(props.renderExtras||[]),...Object.values(v)];return v;
}
export function hidePreparationVisuals(v){if(v)for(const p of Object.values(v))p.box.y=-100;}
export function beginPreparation(kind,held,target){
 if(kind==='matcha-scoop'&&held?.held&&!held.broken&&scoopsOf(held)<3&&milkFraction(held)===0)return {kind,held,target,age:0,duration:.94,applied:false};
 if(kind==='matcha-milk'&&held?.held&&held.id==='noise-food-milk'&&canMilk(target))return {kind,held,target,age:0,duration:1.40,applied:false,milkStart:milkFraction(target)};
 return null;
}
export function advancePreparation(a,dt){
 if(!a.held.held||a.held.broken||a.target.broken||a.kind==='matcha-milk'&&(a.target.held||a.target.flight||a.target.placementMotion||a.target.concealed))return {done:true,success:false};
 a.age=Math.min(a.duration,a.age+Math.max(0,Math.min(.1,dt||0)));
 const t=a.age/a.duration;
 if(a.kind==='matcha-scoop'){if(!a.applied&&t>=.72)a.applied=addScoop(a.held);}
 else if(!a.applied){
  const fraction=a.milkStart+(1-a.milkStart)*clamp((t-.28)/.58),delta=fraction-milkFraction(a.target);
  if(delta>0)pourMilk(a.target,delta);
  a.applied=a.target.matchaMilk===true;
 }
 return {done:t>=1,success:a.applied,t};
}
export function preparationPose(a,camera){
 if(a?.kind!=='matcha-milk')return null;
 const cup=a.target,t=a.age/a.duration,b=smooth(t/.25)*(1-smooth((t-.84)/.16)),yaw=camera.yaw||0,rx=Math.cos(yaw),rz=-Math.sin(yaw);
 return {x:mix(camera.x+Math.sin(yaw)*.65+rx*.2,cup.x+rx*.12,b),y:mix(camera.y-.25,cup.y+cup.box.h*.5+.18,b),z:mix(camera.z+Math.cos(yaw)*.65+rz*.2,cup.z+rz*.12,b),yaw:Math.PI-yaw,roll:b*1.05,pitch:0};
}
export function samplePreparationVisuals(v,a,camera,reduced=false){
 hidePreparationVisuals(v);if(!a||!v)return null;
 const t=a.age/a.duration,cup=a.kind==='matcha-scoop'?a.held:a.target,yaw=camera.yaw||0;
 if(a.kind==='matcha-scoop'){
  const travel=t<.22?0:t<.65?smooth((t-.22)/.43):t<.80?1:1-smooth((t-.80)/.20);
  const x=mix(a.target.x,cup.x,travel),z=mix(a.target.z,cup.z,travel),y=mix(a.target.y+.15,cup.y+cup.box.h*.5+.09,travel)+(reduced?0:Math.sin(Math.PI*travel)*.10),roll=t>.65&&t<.82?Math.sin(Math.PI*(t-.65)/.17)*.65:0;
  Object.assign(v.spoon.box,{x,y,z,yaw,roll});Object.assign(v.handle.box,{x:x-Math.sin(yaw)*.075,y,z:z-Math.cos(yaw)*.075,yaw,roll});
  if(t>.17&&t<.73)Object.assign(v.powder.box,{x,y:y+.012,z,yaw});
  return {x:v.handle.box.x,y,z:v.handle.box.z};
 }
 if(t>.28&&t<.86){const bottom=cup.y+cup.box.h*.44,len=Math.max(.025,a.held.y-.055-bottom);Object.assign(v.stream.box,{x:cup.x,y:bottom+len*.5,z:cup.z,scaleY:len,scaleX:.8,scaleZ:.8});}
 return null;
}
