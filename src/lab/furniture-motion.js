import {poseFurniture,overlaps} from './world.js';
import {propPoseBlocked} from './prop-collision.js';
export const FURNITURE_SECONDS=.42;

const ease=t=>t*t*(3-2*t);
// Preserve the story door clock; only environmental furniture has a heavier profile.
export function furnitureDuration(object,from=0,target=1){
 const base=object.kind==='cupboard'?.58:object.kind==='safe'?.62:object.kind==='drawer'?.46:FURNITURE_SECONDS;
 return object.kind==='door'?base:Math.max(.16,base*Math.abs(target-from));
}
function furnitureEase(object,u,opening){
 if(object.kind==='door')return doorEase(u,opening);
 if(object.kind==='drawer'){
  // Short release from the runners, then a damped stop.
  const t=opening?u:1-u;
  const v=t*t*t*(4-3*t);
  return opening?v:1-v;
 }
 // Heavy hinged leaves accelerate slowly and settle without overshooting.
 return u*u*u*(10+u*(-15+6*u));
}
function newMotion(object,from,target){
 return {from,target,elapsed:0,speed:0,duration:furnitureDuration(object,from,target)};
}

function doorEase(u,opening){
 if(!opening){
  const approach=.90,contact=.84;
  return u<contact?approach*ease(u/contact):approach+(1-approach)*ease((u-contact)/(1-contact));
 }
 if(u<.84){
  const s=u/.84;
  return 1.024*(s*s*(3-2*s));
 }
 const s=(u-.84)/.16;
 return 1.024-.024*(s*s*(3-2*s));
}

export function doorClosingClear(object,actors=[]){
 // Test the final closed leaf, not the entire visual swing. Never mutate
 // the live geometry just to ask whether the doorway is occupied.
 const leaf={...object.box,x:object.origin.x,z:object.origin.z,yaw:0,solid:true};
 return !actors.some(actor=>actor&&!actor.environmentProp&&Number.isFinite(actor.x)&&Number.isFinite(actor.y)&&Number.isFinite(actor.z)&&overlaps(leaf,actor.x,actor.y,actor.z,actor.radius??.18,actor.bodyHeight??(actor.crouched?1.04:1.64)));
}

function furnitureBoxes(object){
 return object.wardrobeLeaves?object.wardrobeLeaves.flatMap(leaf=>leaf.parts.map(p=>p.box)):[object.box,...(object.parts||[]).map(p=>p.box)];
}
function actorOverlaps(box,actor){
 return actor&&Number.isFinite(actor.x)&&Number.isFinite(actor.y)&&Number.isFinite(actor.z)&&overlaps(box.solid?box:{...box,solid:true},actor.x,actor.y,actor.z,actor.radius??.18,actor.bodyHeight??(actor.crouched?1.04:1.64));
}
export function sweepClear(object,from,to,player,actors=[]){
 const occupants=[player,...actors].filter(Boolean);
 if(!occupants.length)return true;
 if(object.kind==='door')return to>from||to!==0||doorClosingClear(object,occupants);
 const start=object.amount||0,boxes=furnitureBoxes(object);
 const living=occupants.filter(a=>!a.environmentProp),props=occupants.filter(a=>a.environmentProp).map(a=>a.environmentProp);
 // Props do not obstruct story doors. For furniture, protect only newly
 // intersected loose objects; an existing contact must not lock the leaf.
 const initial=new Map();
 const travel=object.wardrobeLeaves?2:object.hinge?Math.abs(object.swingAngle||0)*Math.max(object.box.w,object.box.d):Math.abs(object.slideDistance||1);
 const steps=Math.max(1,Math.ceil(Math.abs(to-from)*travel/.035));
 let clear=true;
 try{
  for(let i=0;i<=steps;i++){
   poseFurniture(object,from+(to-from)*i/steps);
   if(boxes.some(box=>living.some(actor=>actorOverlaps(box,actor)))){clear=false;break;}
   if(props.length){
    for(const box of boxes){
     let touching=initial.get(box);
     if(!touching){touching=new Set();initial.set(box,touching);}
     const solid=box.solid?box:{...box,solid:true};
     for(const p of props){
      const hit=propPoseBlocked([solid],p,p.box);
      if(i===0){if(hit)touching.add(p);continue;}
      if(!hit){touching.delete(p);continue;}
      if(!touching.has(p)){clear=false;break;}
     }
     if(!clear)break;
    }
    if(!clear)break;
   }
  }
 }finally{poseFurniture(object,start);}
 return clear;
}

export function animateFurniture(object,open,{player=null,reducedMotion=false,actors=[]}={}){
 if(object.motion){
  const motion=object.motion;
  if(object.kind==='door'||!(motion.blockedFor>=.65))return {started:false,reason:'moving'};
  const target=motion.target===1?0:1,from=object.amount;
  if(!sweepClear(object,from,target,player,actors))return {started:false,reason:'blocked'};
  if(reducedMotion){object.motion=null;object.open=!!target;object.state=target?'open':'closed';poseFurniture(object,target);return {started:true,complete:true};}
  object.motion=newMotion(object,from,target);object.state=target?'opening':'closing';return {started:true,complete:false};
 }
 const target=open?1:0,from=object.amount||0;
 if(from===target)return {started:false,reason:'settled'};
 if(object.kind==='door'?!open&&!doorClosingClear(object,[player,...actors]):!sweepClear(object,from,target,player,actors))return {started:false,reason:'blocked'};
 if(reducedMotion){
  poseFurniture(object,target);
  object.open=open;
  object.state=open?'open':'closed';
  return {started:true,complete:true};
 }
 object.motion=newMotion(object,from,target);
 object.state=open?'opening':'closing';
 if(object.kind==='door')object.box.solid=false;
 return {started:true,complete:false};
}

export function updateFurniture(objects,delta,player=null,actors=[]){
 let changed=false;
 const dt=Number.isFinite(delta)?Math.max(0,Math.min(.1,delta)):0;
 for(const object of objects){
  const motion=object.motion;if(!motion)continue;
  const duration=motion.duration??furnitureDuration(object,motion.from,motion.target);
  const elapsed=Math.min(duration,motion.elapsed+dt);
  const u=elapsed/duration;
  const factor=furnitureEase(object,u,motion.target===1);
  const amount=motion.from+(motion.target-motion.from)*factor;
  if(object.kind==='door'){
   if(motion.target===0&&elapsed>=duration&&!doorClosingClear(object,[player,...actors])){
    object.motion=newMotion(object,object.amount,1);object.state='opening';object.open=true;object.box.solid=false;continue;
   }
  }else if(!sweepClear(object,object.amount,amount,player,actors)){
   motion.speed=0;motion.blockedFor=(motion.blockedFor||0)+dt;
   // Return to the original endpoint only if that entire path is clear.
   const fallback=motion.target===1?0:1;
   if(motion.blockedFor>=.65&&sweepClear(object,object.amount,fallback,player,actors)){
    object.motion=newMotion(object,object.amount,fallback);
    object.state=fallback?'opening':'closing';
   }
   continue;
  }
  motion.blockedFor=0;
  const prevAmount=object.amount||0;
  motion.speed=dt>0?Math.abs(amount-prevAmount)/dt:0;
  motion.elapsed=elapsed;
  poseFurniture(object,amount);
  changed=true;
  if(elapsed>=duration){
   object.open=motion.target===1;
   object.state=object.open?'open':'closed';
   object.motion=null;
   poseFurniture(object,motion.target);
  }
 }
 return changed;
}
