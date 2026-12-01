import {addScoop,pourMilk,milkFraction,canMilk,scoopsOf} from './matcha-recipe.js';
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
function part(id,w,h,d,color,shape='round',mat='cream'){return {box:{id,x:0,y:-100,z:0,w,h,d,color,shape,mat,dynamic:true,solid:false,segments:14,rings:6}};}
export function installPreparationVisuals(props){
 const v={spoon:part('matcha-spoon-bowl',.049,.013,.071,[.79,.65,.40],'round','wood'),handle:part('matcha-spoon-handle',.019,.012,.145,[.69,.49,.26],'rounded-box','wood'),powder:part('matcha-spoon-powder',.034,.014,.045,[.42,.58,.19]),stream:part('matcha-milk-stream',.013,1,.013,[.96,.95,.86],'upright-cylinder'),swirls:Array.from({length:3},(_,i)=>part('matcha-milk-swirl-'+i,.026,.0015,.008,[.83,.88,.65],'round')),grains:Array.from({length:5},(_,i)=>part('matcha-grain-'+i,.009,.008,.009,[.40+i*.018,.54+i*.015,.18]))};
 props.renderExtras=[...(props.renderExtras||[]),v.spoon,v.handle,v.powder,v.stream,...v.swirls,...v.grains];return v;
}
export function hidePreparationVisuals(v){if(v)for(const p of [v.spoon,v.handle,v.powder,v.stream,...v.swirls,...v.grains])p.box.y=-100;}
export function beginPreparation(kind,held,target){
 if(kind==='matcha-scoop'&&held?.held&&!held.broken&&scoopsOf(held)<3&&milkFraction(held)===0)return {kind,held,target,age:0,duration:1.24,opening:(target.lid&&!target.opened) ? .86 : 0,openAge:0,applied:false};
 if(kind==='matcha-milk'&&held?.held&&held.id==='noise-food-milk'&&canMilk(target))return {kind,held,target,age:0,duration:1.85,applied:false,milkStart:milkFraction(target)};
 return null;
}
export function advancePreparation(a,dt){
 if(!a.held.held||a.held.broken||a.target.broken||a.kind==='matcha-milk'&&(a.target.held||a.target.flight||a.target.placementMotion||a.target.concealed)){
  if(a.kind==='matcha-scoop'&&a.opening&&a.target.lid){const lid=a.target.lid,opened=!!a.target.opened;Object.assign(lid,{x:a.target.x+(opened?.24:0),y:opened?1.1125:1.272,z:a.target.z});if(a.target.lidRim)Object.assign(a.target.lidRim,{x:lid.x,y:lid.y+.012,z:lid.z});}
  return {done:true,success:false};
 }
 if(a.opening&&a.openAge<a.opening){a.openAge=Math.min(a.opening,a.openAge+Math.max(0,Math.min(.1,dt||0)));if(a.openAge>=a.opening)a.target.opened=true;return {done:false,success:false,cues:[]};}
 a.age=Math.min(a.duration,a.age+Math.max(0,Math.min(.1,dt||0)));
 const t=a.age/a.duration;
 if(a.kind==='matcha-scoop'){if(!a.applied&&t>=.72)a.applied=addScoop(a.held);}
 else if(!a.applied){
  const fraction=a.milkStart+(1-a.milkStart)*clamp((t-.28)/.58),delta=fraction-milkFraction(a.target);
  if(delta>0)pourMilk(a.target,delta);
  a.applied=a.target.matchaMilk===true;
 }
 const cues=[];for(const [name,at] of (a.kind==='matcha-scoop'?[['matcha-scoop',.18],['matcha-dust',.71]]:[['matcha-pour',.29],['matcha-drip',.86]])){a.cues??=new Set();if(t>=at&&!a.cues.has(name)){a.cues.add(name);cues.push(name);}}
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
 return {x:mix(camera.x+Math.sin(yaw)*.65+rx*.2,cup.x+rx*.12,b),y:mix(camera.y-.25,cup.y+cup.box.h*.5+.18,b),z:mix(camera.z+Math.cos(yaw)*.65+rz*.2,cup.z+rz*.12,b),yaw:Math.PI-yaw,roll:b*1.05,pitch:0};
}
export function samplePreparationVisuals(v,a,camera,reduced=false){
 hidePreparationVisuals(v);if(!a||!v)return null;
 const t=a.age/a.duration,cup=a.kind==='matcha-scoop'?a.held:a.target,yaw=camera.yaw||0;
 if(a.kind==='matcha-scoop'){
  if(a.opening){const f=clamp(a.openAge/a.opening),lift=smooth(f/.30),slide=smooth((f-.25)/.48),lower=smooth((f-.73)/.27),lid=a.target.lid;Object.assign(lid,{x:a.target.x+.24*slide,y:1.272+.12*lift-.2795*lower,z:a.target.z});if(a.target.lidRim)Object.assign(a.target.lidRim,{x:lid.x,y:lid.y+.012,z:lid.z});if(f<1)return {x:lid.x,y:lid.y+.025,z:lid.z,reach:1};}
  const travel=t<.22?0:t<.65?smooth((t-.22)/.43):t<.80?1:1-smooth((t-.80)/.20);
  const dip=t<.22?Math.sin(Math.PI*t/.22)*.085:0;
  const x=mix(a.target.x,cup.x,travel),z=mix(a.target.z,cup.z,travel),y=mix(a.target.y+.075-dip,cup.y+cup.box.h*.5+.09,travel)+(reduced?0:Math.sin(Math.PI*travel)*.10),roll=t>.65&&t<.82?Math.sin(Math.PI*(t-.65)/.17)*.90:0;
  Object.assign(v.spoon.box,{x,y,z,yaw,roll});Object.assign(v.handle.box,{x:x-Math.sin(yaw)*.088*Math.cos(roll),y:y+.088*Math.sin(roll),z:z-Math.cos(yaw)*.088*Math.cos(roll),yaw,pitch:roll,roll:0});
  if(t>.17&&t<.70)Object.assign(v.powder.box,{x,y:y+.012,z,yaw,roll});
  if(!reduced&&t>=.69&&t<.83)for(const [i,g] of v.grains.entries()){const f=clamp((t-.69-i*.008)/.10);if(f>0&&f<1)Object.assign(g.box,{x:mix(x,cup.x,f)+(i-2)*.006,y:mix(y,cup.y+cup.box.h*.25,f*f),z:mix(z,cup.z,f)+Math.sin(i*2)*.008});}
  return {x:v.handle.box.x,y,z:v.handle.box.z,reach:smooth(t/.12)*(1-smooth((t-.86)/.14))};
 }
 if(t>.28&&t<.86){const bottom=cup.y+(cup.liquidLevel??(-cup.box.h*.355+cup.box.h*.803*(cup.waterAmount||0))),len=Math.max(.025,a.held.y+.025-bottom),flow=smooth((t-.28)/.08)*(1-smooth((t-.79)/.07));Object.assign(v.stream.box,{x:cup.x,y:bottom+len*.5,z:cup.z,scaleY:len,scaleX:.35+.55*flow,scaleZ:.35+.55*flow});if(!reduced)for(const [i,p] of v.swirls.entries()){const angle=t*8+i*2.094,r=.012+.014*flow;Object.assign(p.box,{x:cup.x+Math.cos(angle)*r,y:bottom+.002,z:cup.z+Math.sin(angle)*r,yaw:-angle,scaleX:.5+flow,scaleZ:.6+flow*.4});}}
 return null;
}
