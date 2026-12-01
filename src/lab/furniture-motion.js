import {poseFurniture,overlaps} from './world.js';
export const FURNITURE_SECONDS=.42;

const ease=t=>t*t*(3-2*t);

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
 return !actors.some(actor=>actor&&Number.isFinite(actor.x)&&Number.isFinite(actor.y)&&Number.isFinite(actor.z)&&overlaps(leaf,actor.x,actor.y,actor.z,actor.radius??.18,actor.bodyHeight??(actor.crouched?1.04:1.64)));
}

function furnitureBoxes(object){
 return object.wardrobeLeaves?object.wardrobeLeaves.flatMap(leaf=>leaf.parts.map(p=>p.box)):[object.box,...(object.parts||[]).map(p=>p.box)];
}
function actorOverlaps(box,actor){
 return actor&&Number.isFinite(actor.x)&&Number.isFinite(actor.y)&&Number.isFinite(actor.z)&&overlaps(box,actor.x,actor.y,actor.z,actor.radius??.18,actor.bodyHeight??(actor.crouched?1.04:1.64));
}
export function sweepClear(object,from,to,player,actors=[]){
 const occupants=[player,...actors].filter(Boolean);
 if(!occupants.length)return true;
 if(object.kind==='door')return to>from||to!==0||doorClosingClear(object,occupants);
 const start=object.amount||0,boxes=furnitureBoxes(object);
 const travel=object.wardrobeLeaves?2:object.hinge?Math.abs(object.swingAngle||0)*Math.max(object.box.w,object.box.d):Math.abs(object.slideDistance||1);
 const steps=Math.max(1,Math.ceil(Math.abs(to-from)*travel/.035));
 let clear=true;
 try{
  for(let i=0;i<=steps;i++){
   poseFurniture(object,from+(to-from)*i/steps);
   if(boxes.some(box=>occupants.some(actor=>actorOverlaps(box,actor)))){clear=false;break;}
  }
 }finally{poseFurniture(object,start);}
 return clear;
}

export function animateFurniture(object,open,{player=null,reducedMotion=false,actors=[]}={}){
 if(object.motion)return {started:false,reason:'moving'};
 const target=open?1:0,from=object.amount||0;
 if(from===target)return {started:false,reason:'settled'};
 if(object.kind==='door'?!open&&!doorClosingClear(object,[player,...actors]):!sweepClear(object,from,target,player,actors))return {started:false,reason:'blocked'};
 if(reducedMotion){
  poseFurniture(object,target);
  object.open=open;
  object.state=open?'open':'closed';
  return {started:true,complete:true};
 }
 object.motion={from,target,elapsed:0,speed:0};
 object.state=open?'opening':'closing';
 if(object.kind==='door')object.box.solid=false;
 return {started:true,complete:false};
}

export function updateFurniture(objects,delta,player=null,actors=[]){
 let changed=false;
 const dt=Number.isFinite(delta)?Math.max(0,Math.min(.1,delta)):0;
 for(const object of objects){
  const motion=object.motion;if(!motion)continue;
  const elapsed=Math.min(FURNITURE_SECONDS,motion.elapsed+dt);
  const u=elapsed/FURNITURE_SECONDS;
  const factor=object.kind==='door'?doorEase(u,motion.target===1):ease(u);
  const amount=motion.from+(motion.target-motion.from)*factor;
  if(object.kind==='door'){
   if(motion.target===0&&elapsed>=FURNITURE_SECONDS&&!doorClosingClear(object,[player,...actors])){
    object.motion={from:object.amount,target:1,elapsed:0,speed:0};object.state='opening';object.open=true;object.box.solid=false;continue;
   }
   }else if(!sweepClear(object,object.amount,amount,player,actors)){
   motion.speed=0;motion.blockedFor=(motion.blockedFor||0)+dt;
   // Return to the original endpoint only if that entire path is clear.
   const fallback=motion.target===1?0:1;
   if(motion.blockedFor>=.65&&sweepClear(object,object.amount,fallback,player,actors)){
    object.motion={from:object.amount,target:fallback,elapsed:0,speed:0};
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
  if(elapsed>=FURNITURE_SECONDS){
   object.open=motion.target===1;
   object.state=object.open?'open':'closed';
   object.motion=null;
   poseFurniture(object,motion.target);
  }
 }
 return changed;
}
