import {blocked,groundHeight,lineBlocked,HEIGHT,HOUSE,WORLD_BOUNDS} from './world.js';
import {navigate,PLAYER_RADIUS,PLAYER_HEIGHT} from './navigation.js';
import {difficultyProfile} from './difficulty.js';
import {indexNavigationColliders} from './navigation-collision.js';
import {sampleMatchaFall,matchaImpactYaw,MATCHA_FLIGHT_DISTANCE,MATCHA_HIT,MATCHA_CONTACT,MATCHA_LAND,MATCHA_WAKE,MATCHA_STAND} from './matcha-knockout.js';
import {BED_EXIT,RISE_SECONDS,visitMatchaBody} from './pursuer-model.js';
import {canHearNoise,searchAroundLastSeen,TRAIL_SEARCH_SECONDS} from './pursuer-perception.js';

const CELL=.4,dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*2,a.z-b.z);
const GRID_COLUMNS=35,GRID_ROWS=38;
const NEIGHBORS=[[1,0],[-1,0],[0,1],[0,-1]],LEVELS=[0,HEIGHT,-3.55];
const cellId=(i,j)=>i*(GRID_ROWS+2)+j;
export const SEARCH_ROUTE=Object.freeze([{x:12,y:HEIGHT,z:4.2},{x:6,y:HEIGHT,z:2.8},{x:2.5,y:HEIGHT,z:3.6},{x:6,y:HEIGHT,z:5.8},{x:6,y:0,z:8.7},{x:8.67,y:0,z:2.20}]);
const ENTRY_APPROACH={x:5.8,y:0,z:11};
const QUIET_ROUTE_END=4;
const CHASE_SECONDS=5.5,COOLDOWN_SECONDS=5;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const KO_RADIUS=.36,KO_HEIGHT=2.24,KO_STEP=.04;
const RECOVERY_SAMPLE=.35,RECOVERY_STALL=4.2,RECOVERY_RETRY=2.4;
const finitePosition=p=>!!p&&[p.x,p.y,p.z].every(Number.isFinite);
const recoveryPosition=p=>({x:p.x,y:p.y,z:p.z});
// Keep this watchdog out of the companion navigator and scripted scenes.
const TASK_RECOVERY_MODES=new Set(['to-bed','to-entry']);
const RECOVERY_MODES=new Set(['search','cooldown','investigate','chase','noise-investigate','trail-search','matcha-ko','matcha-retreat','rc-chase',...TASK_RECOVERY_MODES]);
function koWall(b){return b.solid&&b.h>1.5&&(/^wall/.test(b.mat||'')||/^tunnel-(earth|shoulder|end)/.test(b.id));}
function koColliders(world,actor,range){
 // Normal walking intentionally ignores fully open door leaves. A launched
 // body must still respect the physical leaf at its current pose.
 const leaves=(world.objects||[]).filter(o=>o.kind==='door'&&o.box&&!o.box.solid).map(o=>({...o.box,solid:true}));
 const candidates=leaves.length?world.boxes.concat(leaves):world.boxes;
 return candidates.filter(b=>b.solid&&b.y+b.h*.5>actor.y-.02&&b.y-b.h*.5<actor.y+KO_HEIGHT+.05&&Math.abs(b.x-actor.x)<range+Math.hypot(b.w,b.d)*.5&&Math.abs(b.z-actor.z)<range+Math.hypot(b.w,b.d)*.5);
}
function koClear(world,boxes,x,z,floor,radius=KO_RADIUS,height=KO_HEIGHT){
 const y=groundHeight(x,z,floor,world.hatch?.amount===1);
 return Number.isFinite(y)&&Math.abs(y-floor)<=.065&&!blocked(boxes,x,floor,z,radius,height);
}
function koSweep(actor,boxes,yaw,distance,player=null){
 const floor=actor.matchaFloor,dx=Math.sin(yaw),dz=Math.cos(yaw);let moved=0;
 for(let left=distance;left>1e-6;){
  const step=Math.min(KO_STEP,left),x=actor.x+dx*step,z=actor.z+dz*step;
  if(player&&Math.abs(player.y-floor)<.3&&Math.hypot(x-player.x,z-player.z)<.46&&Math.hypot(x-player.x,z-player.z)<=Math.hypot(actor.x-player.x,actor.z-player.z)+1e-7)break;
  if(!koClear(actor.world,boxes,x,z,floor))break;
  actor.x=x;actor.z=z;actor.y=floor;moved+=step;left-=step;
 }
 return moved;
}
function koWallAhead(actor,boxes){
 const dx=Math.sin(actor.matchaFlightYaw),dz=Math.cos(actor.matchaFlightYaw),walls=boxes.filter(koWall),other=boxes.filter(b=>!koWall(b));
 for(let d=.02;d<=.17;d+=.02){
  const x=actor.x+dx*d,z=actor.z+dz*d;
  if(blocked(other,x,actor.matchaFloor,z,KO_RADIUS,KO_HEIGHT))return false;
  if(blocked(walls,x,actor.matchaFloor,z,KO_RADIUS,KO_HEIGHT))return true;
 }
 return false;
}
function koPoseClear(actor,boxes,space,fallLimit,player){
 const pose={...actor,matchaPoseSpace:space,matchaFallLimit:fallLimit,matchaTravel:actor.matchaSlideLimit};
 return visitMatchaBody(pose,(x,y,z,r)=>{
  // Check the actual height slice of the articulated body. The floor
  // support is checked separately from walls to allow shoes on the floor.
  if(![x,y,z].every(Number.isFinite))return false;
  if(blocked(boxes,x,Math.max(actor.matchaFloor,y-r),z,r,Math.max(.02,y+r-Math.max(actor.matchaFloor,y-r))))return false;
  const support=groundHeight(x,z,actor.matchaFloor,actor.world.hatch?.amount===1);
  if(!Number.isFinite(support)||support>y-r+.12||support<actor.matchaFloor-.10&&y-r<actor.matchaFloor+.25)return false;
  if(player&&Math.abs(player.y+.7-y)<.8&&Math.hypot(player.x-x,player.z-z)<r+.16)return false;
  return true;
 },!!actor.matchaReduced);
}
function koFitPose(actor,boxes,player,dt){
 const previous=actor.matchaPoseSpace??1,limit=Math.min(koBodyClearance(actor,boxes),actor.matchaFallLimit+dt*3);
 // Tighten immediately, restore space gradually. Bound the number of
 // skeletal evaluations, with no mesh generation or per-vertex physics.
 const wanted=Math.min(1,previous+dt*3);
 for(const f of [limit,limit*.65,0]){
  for(const space of [wanted,wanted*.45,0]){
   if(koPoseClear(actor,boxes,space,f,player)){
    actor.matchaPoseSpace=space;actor.matchaFallLimit=f;return true;
   }
  }
 }
 actor.matchaPoseSpace=0;actor.matchaFallLimit=0;return false;
}
function koBodyClearance(actor,boxes){
 const yaw=actor.matchaBodyYaw??actor.matchaFallYaw,dx=Math.sin(yaw),dz=Math.cos(yaw);let clear=0;
 // Body extends behind its feet. Reserve a low, broad corridor for the
 // torso/head and keep the folded pose in tight corners.
 for(let d=.18;d<=1.85;d+=.08){
  const x=actor.x+dx*d,z=actor.z+dz*d;
  if(!koClear(actor.world,boxes,x,z,actor.matchaFloor,.38,.68))break;
  clear=d;
 }
 return clamp(clear/1.80,0,1);
}
export class Pursuer{
 constructor(world,navigationProfile=null){this.world=world;this.navigationProfile=navigationProfile;this.difficulty=difficultyProfile('normal',false);this.reset();}
 setDifficulty(profile){this.difficulty=profile||difficultyProfile('normal',false);}
 reset(){this.captureGrace=0;this.doorReach=0;this.doorWait=0;this.failedPlans=0;this.turnRate=0;this.breakerDelay=15;this.breakerGoal=null;this.intruderSeen=false;this.x=5.8;this.y=0;this.z=11;this.yaw=this.facing=Math.PI;this.mode='dormant';this.awareness=0;this.lost=10;this.witnessed=null;this.lastSeen=null;this.path=[];this.route=0;this.visited=0;this.replan=0;this.walk=this.speed=this.age=this.bedTime=0;this.stepDistance=0;this.caught=false;this.stuck=0;this.task=null;this.modeTime=0;this.quiet=false;this.noiseGoal=null;this.noiseSource=null;this.emyLure=null;this.emyDistractionCat=null;this.emyTrackAt=0;this.noiseRemaining=0;this.stunned=0;this.matchaAge=0;this.matchaFall=0;this.matchaFallYaw=0;this.matchaBodyYaw=null;this.matchaRetreatFloor=null;this.matchaFallLimit=1;this.matchaPoseSpace=1;this.matchaPoseClock=0;this.matchaPoseBlockedAge=0;this.matchaRetreatAge=0;this.matchaRetry=0;this.trailPoints=[];this.trailIndex=0;this.trailRemaining=0;this.searchPause=0;this.recoverySafe=null;this.recoverySafeClock=0;this.recoverySample=null;this.recoveryClock=0;this.recoveryWait=0;this.recoveryStall=0;this.recoveryCount=0;this.recoveryReason=null;this.recoveryQuarantined=false;}
 get active(){return this.mode!=='dormant';}
 get available(){return this.active&&!this.recoveryQuarantined&&finitePosition(this);}
 hearNoise(position,intensity=1,sourceKind=null){
  if(!this.available||['dormant','sleeping','lying-down','rising','to-bed','to-entry','trapped','stunned','matcha-ko','matcha-retreat','rc-chase'].includes(this.mode))return false;
  if(this.mode==='chase'&&(this.lost<.85||this.witnessed||intensity<1.25))return false;
  if(!position||![position.x,position.y,position.z].every(Number.isFinite))return false;
  if(this.mode==='investigate'&&this.awareness>=.26)return false;
  const origin={x:this.x,y:this.y+1.1,z:this.z};
  const source={x:position.x,y:position.y+.4,z:position.z};
  // Sound is not an omniscient map ping. Walls and floors reduce range;
  // loud, purposeful Emy distractions can still be heard across the house.
  if(!canHearNoise(origin,source,intensity,lineBlocked(this.world.boxes,origin,source)))return false;
  const changed=this.mode!=='noise-investigate'||!this.noiseGoal||dist(this.noiseGoal,position)>.6;
  this.noiseSource=sourceKind;
  if(sourceKind!=='emy')this.emyLure=null;
  this.noiseGoal={x:position.x,y:position.y,z:position.z};
  this.noiseRemaining=Math.max(this.noiseRemaining,Math.min(9,3+intensity*2.5));
  if(changed){
   this.mode='noise-investigate';this.task=null;this.captureGrace=0;this.replan=0;this.path=[];
   this.trailPoints=[];this.trailIndex=0;this.trailRemaining=0;
   // Hearing a sound only generates suspicion, never a confirmed sighting.
   this.awareness=Math.min(.25,Math.max(.12,this.awareness));
  }
  return true;
 }
 trackEmyDistraction(cat){
  this.emyDistractionCat=cat&&!cat.hidden?cat:null;
  if(!this.available||this.mode!=='noise-investigate'||this.noiseSource!=='emy'||!cat||cat.hidden||Math.abs(cat.y-this.y)>.5)return false;
  const gap=dist(this,cat);
  if(gap>3.5){this.emyLure=null;return false;}
  this.emyLure=cat;
  if(gap>.95&&lineBlocked(this.world.boxes,{x:this.x,y:this.y+1.25,z:this.z},{x:cat.x,y:cat.y+.35,z:cat.z}))return false;
  if(gap<=.95){this.path=[];this.noiseGoal={x:this.x,y:this.y,z:this.z};this.goal={...this.noiseGoal};this.replan=.3;this.yaw=Math.atan2(cat.x-this.x,cat.z-this.z);return true;}
  const ratio=1-.80/gap;
  const goal={x:this.x+(cat.x-this.x)*ratio,y:cat.y,z:this.z+(cat.z-this.z)*ratio};
  if(this.age>=this.emyTrackAt&&(!this.noiseGoal||dist(goal,this.noiseGoal)>.38)){
   this.noiseGoal=goal;this.replan=0;this.path=[];this.emyTrackAt=this.age+.36;
  }
  this.yaw=Math.atan2(cat.x-this.x,cat.z-this.z);return true;
 }
 endEmyDistraction(){if(this.mode==='noise-investigate'&&this.noiseSource==='emy')this.cooldown();this.noiseSource=null;this.emyLure=null;this.emyDistractionCat=null;}
 stun(seconds=2){
  if(!this.available||['trapped','matcha-ko','matcha-retreat'].includes(this.mode))return false;
  this.stunned=Math.max(.5,Math.min(3,seconds*this.difficulty.stun/2));this.mode='stunned';this.path=[];this.speed=0;this.noiseGoal=null;this.noiseRemaining=0;
  return true;
 }
 beginMatchaKnockout(player){
  if(!this.available||['trapped','matcha-ko','matcha-retreat'].includes(this.mode))return false;
  if(this.recoveryClear(this,true))this.recoverySafe=recoveryPosition(this);
  this.recoveryStall=0;this.recoverySample=null;this.recoveryWait=0;
  this.caught=false;this.clearSight();this.mode='matcha-ko';this.matchaAge=0;this.matchaFall=0;
  this.path=[];this.task=null;this.noiseGoal=null;this.noiseSource=null;this.noiseRemaining=0;this.emyLure=null;this.emyDistractionCat=null;this.breakerGoal=null;this.stuck=0;this.doorReach=0;this.doorWait=0;this.speed=0;this.captureGrace=0;
  const away=matchaImpactYaw(this,player);
  // Momentum is fixed by the contact, not by the nearest wall. Use a
  // single continuous, collision-limited sweep even in an open room.
  this.matchaFloor=this.y;
  const boxes=koColliders(this.world,this,MATCHA_FLIGHT_DISTANCE+.8),walls=boxes.filter(koWall),other=boxes.filter(b=>!koWall(b));
  const dx=Math.sin(away),dz=Math.cos(away);let clear=0,wall=false;
  for(let d=KO_STEP;d<=MATCHA_FLIGHT_DISTANCE+1e-6;d+=KO_STEP){
   const x=this.x+dx*d,z=this.z+dz*d;
   const floor=groundHeight(x,z,this.matchaFloor,this.world.hatch?.amount===1);
   if(!Number.isFinite(floor)||Math.abs(floor-this.matchaFloor)>.065)break;
   // The attacker may start inside Kitty's catch radius. Motion away
   // from her must still be allowed to separate the two actors.
   if(blocked(boxes,x,this.matchaFloor,z,KO_RADIUS,KO_HEIGHT)){
    wall=blocked(walls,x,this.matchaFloor,z,KO_RADIUS,KO_HEIGHT)&&!blocked(other,x,this.matchaFloor,z,KO_RADIUS,KO_HEIGHT);break;
   }
   clear=d;
  }
  this.matchaFlightYaw=away;this.matchaFallYaw=away+Math.PI;this.matchaBodyYaw=null;this.matchaWall=wall;
  this.matchaFallLimit=koBodyClearance(this,boxes);this.matchaSlide=0;this.matchaSlideLimit=clear;
  this.matchaPoseSpace=1;this.matchaPoseClock=0;this.matchaPoseBlockedAge=0;this.matchaWallCue=false;this.matchaRebound=0;this.matchaFlightCue=false;this.matchaReboundCue=false;this.matchaRetreatAge=0;this.matchaRetry=0;this.matchaRetreatFloor=player.y>HEIGHT*.5?0:HEIGHT;
  this.yaw=this.facing=away+Math.PI;return true;
 }
 recoveryClear(q,roomToMove=false){
  if(!finitePosition(q)||q.x<WORLD_BOUNDS.minX||q.x>WORLD_BOUNDS.maxX||q.z<WORLD_BOUNDS.minZ||q.z>WORLD_BOUNDS.maxZ||q.y>HEIGHT+.1||q.y< -5)return false;
  const ground=groundHeight(q.x,q.z,q.y,this.world.hatch?.amount===1);
  if(!Number.isFinite(ground)||Math.abs(ground-q.y)>.09||blocked(this.world.boxes,q.x,q.y,q.z,.18,1.72))return false;
  if(!roomToMove)return true;
  // A free centre alone is not a usable navigation anchor: require at
  // least two swept exits of .42 m on the same walking surface.
  let exits=0;
  for(let k=0;k<8;k++){
   const dx=Math.sin(k*Math.PI/4),dz=Math.cos(k*Math.PI/4);let free=true,last=q.y;
   for(let d=.105;d<=.421;d+=.105){
    const x=q.x+dx*d,z=q.z+dz*d,y=groundHeight(x,z,last,this.world.hatch?.amount===1);
    if(!Number.isFinite(y)||Math.abs(y-last)>.09||blocked(this.world.boxes,x,y,z,.18,1.72)){free=false;break;}last=y;
   }
   if(free&&++exits>=2)return true;
  }
  return false;
 }
 recoverPosition(player,reason){
  const old=finitePosition(this)?recoveryPosition(this):null,safe=this.recoverySafe,base=old&&this.recoveryClear(old)?old:safe||old;
  const taskMode=TASK_RECOVERY_MODES.has(this.mode)?this.mode:null;
  const taskGoal=taskMode?(finitePosition(this.task)?{...this.task}:taskMode==='to-bed'?BED_EXIT:ENTRY_APPROACH):null;
  const floor=Number.isFinite(base?.y)?base.y:0,choices=[];
  const add=q=>{
   if(!finitePosition(q)||q.x<.22||q.x>HOUSE.width-.22||q.z<.22||q.z>HOUSE.depth-.22||!this.recoveryClear(q,true))return;
   if(reason!=='invalid-position'&&old&&Math.hypot(q.x-old.x,q.z-old.z)<.22&&Math.abs(q.y-old.y)<.12)return;
   if(finitePosition(player)&&Math.abs(q.y-player.y)<.65&&Math.hypot(q.x-player.x,q.z-player.z)<1.65)return;
   if(choices.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<.13&&Math.abs(p.y-q.y)<.1))return;
   const hidden=!finitePosition(player)||player.hidden||Math.abs(q.y-player.y)>1.9||lineBlocked(this.world.boxes,{x:player.x,y:player.y+1.35,z:player.z},{x:q.x,y:q.y+1,z:q.z});
   const distance=base?Math.hypot(q.x-base.x,q.z-base.z):0;
   choices.push({...recoveryPosition(q),score:Math.abs(q.y-floor)*12+distance+(hidden?0:5)});
  };
  // Prefer nearby valid points, then the last known usable location,
  // then existing patrol anchors. Never use unchecked coordinates.
  if(base)for(const radius of [.42,.8,1.3,2])for(let k=0;k<12;k++){
   const x=base.x+Math.sin(k*Math.PI/6)*radius,z=base.z+Math.cos(k*Math.PI/6)*radius;
   add({x,z,y:groundHeight(x,z,floor,this.world.hatch?.amount===1)});
  }
  if(reason==='invalid-position')add(old);
  add(safe);for(const q of SEARCH_ROUTE)add(q);add(ENTRY_APPROACH);
  choices.sort((a,b)=>a.score-b.score);
  this.recoveryWait=RECOVERY_RETRY;this.recoveryStall=0;this.recoverySample=null;
  if(!choices.length)return false;
  // Verify actual movement using the same swept navigation used by patrol,
  // not merely a clear point on the collision grid.
  let chosen=null;
  // For a scripted task, reject locally free anchors that cannot reach its
  // original destination. A separate bounded planner leaves the live path intact.
  const taskPlanner=taskMode?new Pursuer(this.world,{radius:.16,height:1.72,cellSize:CELL}):null;
  let routeChecks=0;
  for(const q of choices){
   let movable=false;
   for(let k=0;k<8;k++){
    const probe=recoveryPosition(q),dx=Math.sin(k*Math.PI/4)*.36,dz=Math.cos(k*Math.PI/4)*.36;
    if(navigate(probe,this.world,dx,dz,1.72)>.30){movable=true;break;}
   }
   if(!movable)continue;
   if(taskPlanner){
    if(++routeChecks>12)break;
    Object.assign(taskPlanner,q);
    if(!taskPlanner.plan(taskGoal))continue;
   }
   chosen=q;break;
  }
  if(!chosen)return false;
  const wasKO=this.mode==='matcha-ko',wasRetreat=this.mode==='matcha-retreat';
  Object.assign(this,recoveryPosition(chosen));this.recoverySafe=recoveryPosition(chosen);
  this.recoveryCount++;this.recoveryReason=reason;this.recoveryQuarantined=false;this.caught=false;this.path=[];this.task=null;this.goal=null;this.replan=0;this.stuck=0;this.failedPlans=0;this.speed=0;this.turnRate=0;this.doorWait=0;this.doorReach=0;this.breakerGoal=null;
  this.yaw=this.facing=Number.isFinite(this.facing)?this.facing:Math.PI;
  if(wasKO){
   // If physics failed before landing, finish the knockdown at the safe
   // location and keep the full unconscious interval. No fake wall cue.
   this.matchaAge=Number.isFinite(this.matchaAge)?Math.max(MATCHA_LAND,this.matchaAge):MATCHA_LAND;
   this.matchaFloor=this.y;this.matchaWall=false;this.matchaWallCue=false;this.matchaSlideLimit=0;this.matchaSlide=0;this.matchaRebound=0;this.matchaPoseSpace=0;this.matchaPoseClock=0;this.matchaPoseBlockedAge=0;this.matchaFlightYaw=this.facing+Math.PI;this.matchaFallYaw=this.facing;this.matchaBodyYaw=null;this.matchaFallLimit=koBodyClearance(this,koColliders(this.world,this,2.5));this.matchaFall=1;
  }else if(wasRetreat){this.beginMatchaRetreat(player,true);}
  else if(taskMode){this.mode=taskMode;this.task=taskGoal;this.plan(taskGoal);}
  else{this.cooldown();this.modeTime=Math.max(3,this.modeTime);}
  return true;
 }
 recoveryTick(dt,player){
  if(this.navigationProfile||!RECOVERY_MODES.has(this.mode))return null;
  this.recoveryWait=Math.max(0,this.recoveryWait-dt);this.recoveryClock+=dt;
  const invalid=!finitePosition(this)||![this.facing,this.yaw].every(Number.isFinite)||this.mode==='matcha-ko'&&(!Number.isFinite(this.matchaAge)||this.matchaAge<0||![this.matchaFlightYaw,this.matchaFallYaw,this.matchaFloor,this.matchaSlideLimit,this.matchaSlide,this.matchaRebound,this.matchaPoseSpace,this.matchaFallLimit].every(Number.isFinite)||this.matchaBodyYaw!=null&&!Number.isFinite(this.matchaBodyYaw));
  if(!invalid&&this.recoveryClock<RECOVERY_SAMPLE)return this.recoveryQuarantined?'waiting':null;
  const elapsed=this.recoveryClock;this.recoveryClock=0;
  const clear=!invalid&&this.recoveryClear(this);
  if(!clear){
   // A moving door can overlap a standing actor momentarily; allow it
   // to finish before relocating, except for non-finite physics states.
   this.recoveryStall+=elapsed;
   if(invalid||this.recoveryStall>=.70){
    this.recoveryQuarantined=true;this.caught=false;this.speed=0;
    if(this.recoveryWait<=0&&this.recoverPosition(player,'invalid-position'))return 'recovered';
    return 'waiting';
   }
   return null;
  }
  this.recoveryQuarantined=false;
  const previous=this.recoverySample;this.recoverySample=recoveryPosition(this);
  this.recoverySafeClock+=elapsed;
  if(this.mode!=='matcha-ko'&&(!this.recoverySafe||this.recoverySafeClock>=1.4||Math.abs(this.y-this.recoverySafe.y)>.35)){
   this.recoverySafeClock=0;if(this.recoveryClear(this,true))this.recoverySafe=recoveryPosition(this);
  }
  const taskMoving=TASK_RECOVERY_MODES.has(this.mode)&&finitePosition(this.task)&&this.doorWait<=0&&dist(this,this.task)>(this.mode==='to-bed'?.05:.8);
  if(this.mode==='matcha-retreat'||taskMoving){
   const progress=previous?Math.hypot(this.x-previous.x,this.y-previous.y,this.z-previous.z):.2;
   this.recoveryStall=progress>.09?0:this.recoveryStall+elapsed;
   if(this.recoveryStall>=RECOVERY_STALL&&this.recoveryWait<=0){
    const reason=taskMoving?'task-stalled':'retreat-stalled';
    return this.recoverPosition(player,reason)?'recovered':'waiting';
   }
  }else this.recoveryStall=0;
  return null;
 }
 beginMatchaRetreat(player,retry=false){
  this.matchaFall=0;this.clearSight();this.mode='matcha-retreat';this.task=null;this.path=[];this.replan=0;this.failedPlans=0;this.stuck=0;this.speed=0;
  const floor=retry&&this.matchaRetreatFloor!==null?this.matchaRetreatFloor:player.y>HEIGHT*.5?0:HEIGHT;this.matchaRetreatFloor=floor;
  if(!retry){this.matchaRetreatAge=0;this.matchaRetry=0;}
  const choices=SEARCH_ROUTE.filter(q=>q.y===floor).sort((a,b)=>dist(b,player)-dist(a,player));
  for(let i=0;i<choices.length;i++){const goal=choices[(i+this.matchaRetry)%choices.length];if(this.plan(goal)){this.task=goal;return true;}}
  // No teleport if a locked door or furniture makes the other floor inaccessible.
  this.mode='matcha-retreat';this.task=null;this.path=[];this.replan=.9;return false;
 }
 start(){this.reset();this.mode='search';this.plan(SEARCH_ROUTE[0]);}
 goToBed(){this.mode='to-bed';this.task=BED_EXIT;this.plan(this.task);}
 sleep(){this.mode='sleeping';this.speed=0;this.turnRate=0;this.doorReach=0;this.doorWait=0;this.task=null;Object.assign(this,BED_EXIT,{facing:BED_EXIT.yaw});}
 wake(){this.mode='rising';this.bedTime=0;}
 resumeSearch(){this.task=null;this.mode='search';this.route=4;this.visited=0;this.clearSight();this.plan(SEARCH_ROUTE[this.route]);}
 clearSight(){
  this.witnessed=null;this.lastSeen=null;this.awareness=0;this.lost=10;
  this.trailPoints=[];this.trailIndex=0;this.trailRemaining=0;this.searchPause=0;
 }
 startTrailSearch(){
  // Sample only the last *actually seen* coordinate. Never query hidden
  // Kitty's live position to decide where the secuestrador should search.
  const goal=this.lastSeen;
  if(!goal)return false;
  const hatchOpen=this.world.hatch?.amount>.92;
  this.trailPoints=searchAroundLastSeen(goal,
   (x,z,y)=>groundHeight(x,z,y,hatchOpen),
   (x,y,z)=>!blocked(this.world.boxes,x,y,z,.16,1.72));
  if(!this.trailPoints.length)return false;
  this.mode='trail-search';this.trailIndex=0;this.searchPause=0;
  this.trailRemaining=this.difficulty.trail;this.modeTime=this.difficulty.trail;
  this.replan=0;this.path=[];this.task=null;
  return true;
 }
 cooldown(){this.clearSight();this.mode='cooldown';this.modeTime=this.difficulty.cooldown;this.replan=0;this.noiseGoal=null;this.noiseSource=null;this.emyLure=null;this.noiseRemaining=0;}
 settleUpstairs(){this.quiet=true;this.task=null;this.route=3;this.cooldown();}
 checkpoint(){
  const safe=this.available?this:this.recoverySafe||this;
  const saved={x:safe.x,y:safe.y,z:safe.z,facing:Number.isFinite(this.facing)?this.facing:Math.PI,route:this.route,visited:this.visited,
   rest:this.mode==='patrol-rest'?this.modeTime:0};
  // Never save an in-flight transform. On load the knockdown resumes
  // already landed, with the original remaining sleep time and no replay
  // of the hit/wall sounds. Old checkpoints remain valid.
  if(this.mode==='matcha-ko'&&Number.isFinite(this.matchaAge)){
   saved.knockout={age:clamp(this.matchaAge,MATCHA_LAND,MATCHA_STAND),yaw:this.matchaBodyYaw??this.matchaFallYaw,
    space:this.matchaPoseSpace,clearance:this.matchaFallLimit,retreatFloor:this.matchaRetreatFloor};
  }else if(this.mode==='matcha-retreat')saved.retreatFloor=this.matchaRetreatFloor;
  return saved;
 }
 restorePatrol(saved,quiet){
  const {x,y,z,facing,route,visited,rest,knockout,retreatFloor}=saved??{};
  if(![x,y,z,facing,rest].every(Number.isFinite)||!Number.isInteger(route)||route<0||route>=SEARCH_ROUTE.length||
   !Number.isInteger(visited)||visited<0||x<0||x>HOUSE.width||z<0||z>HOUSE.depth||y<0||y>HEIGHT||
   !(Math.abs(groundHeight(x,z,y,false)-y)<=.08)||blocked(this.world.boxes,x,y,z,.16,1.72))return false;
  Object.assign(this,{x,y,z,facing,yaw:facing,route,visited,quiet,mode:'cooldown',modeTime:Math.max(3,clamp(rest,0,7)),replan:0});
  this.recoverySafe=recoveryPosition(this);
  const validFloor=v=>v===0||v===HEIGHT;
  if(knockout&&Number.isFinite(knockout.age)&&knockout.age>=MATCHA_LAND&&knockout.age<MATCHA_STAND&&Number.isFinite(knockout.yaw)){
   Object.assign(this,{mode:'matcha-ko',matchaAge:knockout.age,matchaFloor:y,
    matchaFlightYaw:knockout.yaw+Math.PI,matchaFallYaw:knockout.yaw,matchaBodyYaw:knockout.yaw,
    matchaSlideLimit:0,matchaSlide:0,matchaRebound:0,matchaWall:false,matchaWallCue:false,
    matchaFlightCue:true,matchaReboundCue:true,matchaPoseClock:0,matchaPoseBlockedAge:0,
    matchaPoseSpace:Number.isFinite(knockout.space)?clamp(knockout.space,0,1):0,
    matchaFallLimit:Number.isFinite(knockout.clearance)?clamp(knockout.clearance,0,1):0,
    matchaRetreatFloor:validFloor(knockout.retreatFloor)?knockout.retreatFloor:null,
    speed:0,caught:false,age:knockout.age});
   // Settle against the current furniture layout instead of trusting the
   // old body envelope. The watchdog handles later environmental changes.
   koFitPose(this,koColliders(this.world,this,2.5),null,0);
   this.matchaFall=sampleMatchaFall(this.matchaAge,this.matchaFallLimit,false,false,0).fall;
  }else if(validFloor(retreatFloor)){
   Object.assign(this,{mode:'matcha-retreat',matchaRetreatFloor:retreatFloor,matchaRetreatAge:0,matchaRetry:0,task:null,path:[],replan:0});
  }
  return true;
 }
 planningBoxes(){const leaves=new Set(this.world.objects.filter(o=>o.kind==='door'&&o.state!=='open'&&!o.locked&&!o.sealed).flatMap(o=>[o.box,...(o.parts||[]).map(p=>p.box)]));return this.world.boxes.filter(b=>b.solid&&!leaves.has(b));}
 buildGraph(){
  const hatchOpen=this.world.hatch?.amount>.92,revision=this.world.navigationRevision||0;
  if(this.nodes&&this.graphHatchOpen===hatchOpen&&this.graphRevision===revision)return;
  this.graphHatchOpen=hatchOpen;this.graphRevision=revision;
  const doors=new Set(this.world.objects.filter(o=>o.kind==='door').flatMap(o=>[o.box,...(o.parts||[]).map(p=>p.box)])),boxes=this.world.boxes.filter(b=>b.solid&&!doors.has(b));
  const profile=this.navigationProfile,ground=profile?.ground??groundHeight;
  const cellSize=profile?.cellSize??CELL,columns=profile?Math.ceil(HOUSE.width/cellSize):GRID_COLUMNS,rows=profile?Math.ceil(15.2/cellSize):GRID_ROWS;
  const keyOf=profile?((i,j)=>i*(rows+2)+j):cellId;
  const isBlocked=indexNavigationColliders(boxes,profile?.radius??.16,profile?.height??1.72);
  this.nodes=[];this.cells=new Map();
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++)for(const level of LEVELS){
   const x=.2+i*cellSize,z=.2+j*cellSize,y=ground(x,z,level,hatchOpen),key=keyOf(i,j);
   const cell=this.cells.get(key)||[];
   if(!Number.isFinite(y)||cell.some(n=>Math.abs(n.y-y)<.1)||isBlocked(x,y,z))continue;
   const n={x,y,z,i,j,index:this.nodes.length};cell.push(n);this.cells.set(key,cell);this.nodes.push(n);
  }
  for(const n of this.nodes){n.neighbors=[];for(const [di,dj]of NEIGHBORS)for(const next of this.cells.get(keyOf(n.i+di,n.j+dj))||[]){
   if(Math.abs(next.y-n.y)>((n.y<0||next.y<0)?0.60:0.34))continue;
   let clear=true,sampleY=n.y;
   // Check the real walking surface on each substep, not a linear interpolation
   // between endpoints. At the hatch edge, that interpolation previously let
   // A* enter a wall that navigate() correctly refused to cross.
   for(let k=1;k<=8;k++){
    const t=k/8,x=n.x+(next.x-n.x)*t,z=n.z+(next.z-n.z)*t;
    const y=ground(x,z,sampleY,hatchOpen);
    if(!Number.isFinite(y)||Math.abs(y-sampleY)>.35||isBlocked(x,y,z)){clear=false;break;}
    sampleY=y;
   }
   if(clear&&Math.abs(sampleY-next.y)<.08)n.neighbors.push(next.index);
  }}
 }
 plan(goal){
  this.buildGraph();
  // Cache occupancy only for this planning pass: the door/furniture state may change
  // between plans, but remains fixed while the synchronous search is running.
  const profile=this.navigationProfile,ground=profile?.ground??groundHeight,hatchOpen=this.world.hatch?.amount>.92;
  const isBlocked=indexNavigationColliders(this.planningBoxes(),profile?.radius??.16,profile?.height??1.72),availability=new Map();
  // The companion is small enough to enter real low refuges. Connect its
  // exact position to the graph with a swept, height-aware segment instead
  // of selecting a nearest node on the wrong side of a stair wall.
  const link=(from,to)=>{
   if(!profile)return true;
   const length=Math.hypot(to.x-from.x,to.z-from.z);
   if(length>1.15)return false;
   let y=from.y;
   const steps=Math.max(1,Math.ceil(length/.05));
   for(let i=1;i<=steps;i++){
    const x=from.x+(to.x-from.x)*i/steps,z=from.z+(to.z-from.z)*i/steps,next=ground(x,z,y,hatchOpen);
    if(!Number.isFinite(next)||Math.abs(next-y)>.12||isBlocked(x,next,z))return false;
    y=next;
   }
   return Math.abs(y-to.y)<.10;
  };
  const available=n=>{
   if(!availability.has(n.index))availability.set(n.index,!isBlocked(n.x,n.y,n.z));
   return availability.get(n.index);
  };
  const nearest=(p,fromActor)=>{let best=null,d=Infinity;for(const n of this.nodes){const v=dist(n,p);if(v<d&&available(n)&&(!profile||(fromActor?link(p,n):link(n,p)))){best=n;d=v;}}return best;};
  const start=nearest(this,true),end=nearest(goal,false);this.goal={...goal};this.path=[];this.replan=.8;if(!start||!end)return false;
  const open=new Set([start.index]),cost=new Map([[start.index,0]]),parent=new Map();let found=false;
  while(open.size){let id=null,best=Infinity;for(const i of open){const f=cost.get(i)+dist(this.nodes[i],end);if(f<best){best=f;id=i;}}open.delete(id);if(id===end.index){found=true;break;}
   for(const ni of this.nodes[id].neighbors){const n=this.nodes[ni];if(!available(n)||profile&&!link(this.nodes[id],n))continue;const value=cost.get(id)+dist(this.nodes[id],n);if(value>=(cost.get(ni)??Infinity))continue;cost.set(ni,value);parent.set(ni,id);open.add(ni);}
  }
  if(!found)return false;let at=end.index;while(at!==start.index){this.path.unshift(this.nodes[at]);at=parent.get(at);}this.path.unshift(start);return true;
 }
 canSee(p){
  if(!this.available||p.hidden||!finitePosition(p))return false;const dx=p.x-this.x,dz=p.z-this.z,d=Math.hypot(dx,dz);
  const range=(p.crouched?3.1:p.flashlight?6.2:5.1)*(p.dark&&!p.flashlight?.8:1)*this.difficulty.sight;
  if(d>range||Math.abs(p.y-this.y)>1.8)return false;
  if(d>1.6&&(dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw))/Math.max(.01,d)<.05)return false;
  return !lineBlocked(this.world.boxes,{x:this.x,y:this.y+1.4,z:this.z},{x:p.x,y:p.y+(p.crouched?.75:1.1),z:p.z});
 }
 update(dt,p,onDoor=()=>{},decoy=null){
  const cues=[];if(!this.active||!Number.isFinite(dt)||dt<=0)return cues;
  const recovered=this.recoveryTick(dt,p);if(recovered){if(recovered==='recovered')cues.push('matcha-recovered');return cues;}
  if(this.mode==='trapped'){this.age+=dt;this.speed=0;return cues;}
  if(this.mode==='matcha-ko'){
   const old=this.matchaAge;this.matchaAge+=dt;this.age+=dt;this.speed=0;
   this.matchaReduced=!!p.reducedMotion;
   if(old<MATCHA_HIT&&this.matchaAge>=MATCHA_HIT)cues.push('matcha-hit');
   const boxes=old<MATCHA_LAND&&this.matchaAge>=MATCHA_HIT?koColliders(this.world,this,Math.max(2.5,this.matchaSlideLimit-this.matchaSlide+.5)):null;
   if(this.matchaAge>=MATCHA_HIT&&old<MATCHA_CONTACT){
    const flight=Math.min(1,Math.max(0,(this.matchaAge-MATCHA_HIT)/(MATCHA_CONTACT-MATCHA_HIT)));
    const slide=Math.max(0,this.matchaSlideLimit*(1-Math.pow(1-flight,2))-this.matchaSlide);
    if(slide>0){
     const actual=koSweep(this,boxes,this.matchaFlightYaw,slide,p);
     this.matchaSlide+=actual;
     if(!this.matchaFlightCue&&this.matchaSlide>.09){this.matchaFlightCue=true;cues.push('matcha-flight');}
     if(actual<slide-1e-5){
      const dx=Math.sin(this.matchaFlightYaw),dz=Math.cos(this.matchaFlightYaw);
      const playerBlocks=Math.abs(p.y-this.matchaFloor)<.3&&Math.hypot(this.x+dx*KO_STEP-p.x,this.z+dz*KO_STEP-p.z)<.46;
      this.matchaWall=!playerBlocks&&koWallAhead(this,boxes);this.matchaSlideLimit=this.matchaSlide;
     }
    }
   }
   if(old<MATCHA_CONTACT&&this.matchaAge>=MATCHA_CONTACT){
    this.matchaWall=this.matchaWall&&koWallAhead(this,boxes);
    if(this.matchaWall){this.matchaWallCue=true;cues.push('matcha-wall');}
   }
   if(this.matchaWallCue&&old<MATCHA_LAND&&this.matchaAge>=MATCHA_CONTACT){
    const t=clamp((this.matchaAge-MATCHA_CONTACT)/(MATCHA_LAND-MATCHA_CONTACT),0,1),desired=Math.min(.72,this.matchaSlide*.8)*t*t*(3-2*t),delta=Math.max(0,desired-this.matchaRebound);
    if(delta>0){const moved=koSweep(this,boxes,this.matchaFallYaw,delta,p);this.matchaRebound+=moved;if(!this.matchaReboundCue&&this.matchaRebound>.065){this.matchaReboundCue=true;cues.push('matcha-rebound');}}
   }
   if(old<MATCHA_CONTACT&&this.matchaAge>=MATCHA_CONTACT){
    // Rebound stays opposite the wall, but choose a safe direction to
    // lay the torso. A player standing in the rebound corridor must not
    // force the unconscious character into a permanent standing pose.
    let best=null;
    for(const turn of [0,-.52,.52,-1.05,1.05,-1.57,1.57]){
     const yaw=this.matchaFallYaw+turn,trial={...this,matchaBodyYaw:yaw};
     const clearance=koBodyClearance(trial,boxes);
     const probe={...trial,matchaAge:MATCHA_LAND,matchaFallLimit:clearance};
     const clear=koPoseClear(probe,boxes,.55,clearance,p);
     const score=clearance-(clear?0:2)-Math.abs(turn)*.13;
     if(!best||score>best.score)best={yaw,score};
    }
    this.matchaBodyYaw=best?.yaw??this.matchaFallYaw;
   }
   if(old<MATCHA_LAND&&this.matchaAge>=MATCHA_HIT)this.matchaFallLimit=Math.min(this.matchaFallLimit,koBodyClearance(this,boxes));
   // Sample pose volume during flight, landing and wake, not each sleeping frame.
   this.matchaPoseClock+=dt;
   if(this.matchaAge>=MATCHA_HIT&&(this.matchaAge<MATCHA_LAND+.28||this.matchaAge>=MATCHA_WAKE||this.matchaPoseClock>=.45)){
    const poseBoxes=boxes??koColliders(this.world,this,2.5);
    const period=this.matchaPoseClock;this.matchaPoseClock=0;
    const fitted=koFitPose(this,poseBoxes,p,period);
    // Kitty can walk around a sleeping actor; her proximity alone must
    // never cause a teleport. Only a persistent solid obstruction does.
    const solidFit=fitted||koFitPose(this,poseBoxes,null,period);
    this.matchaPoseBlockedAge=solidFit?0:this.matchaPoseBlockedAge+period;
    if(this.matchaAge>=MATCHA_LAND&&this.matchaPoseBlockedAge>=.7&&this.recoveryWait<=0&&this.recoverPosition(p,'body-obstructed')){cues.push('matcha-recovered');return cues;}
   }
   this.matchaFall=sampleMatchaFall(this.matchaAge,this.matchaFallLimit,this.matchaReduced,this.matchaWallCue,this.matchaSlideLimit).fall;
   if(old<MATCHA_LAND&&this.matchaAge>=MATCHA_LAND)cues.push('matcha-ground');
   if(this.matchaAge>=MATCHA_LAND+.6&&this.matchaAge<MATCHA_WAKE&&Math.floor((old-MATCHA_LAND-.6)/2.8)!==Math.floor((this.matchaAge-MATCHA_LAND-.6)/2.8))cues.push('matcha-snore');
   if(old<MATCHA_WAKE&&this.matchaAge>=MATCHA_WAKE)cues.push('matcha-stir');
   if(this.matchaAge>=MATCHA_STAND){this.yaw=this.facing=this.matchaBodyYaw??this.matchaFallYaw;this.beginMatchaRetreat(p);cues.push('matcha-wake');}
   return cues;
  }
  if(this.mode==='matcha-retreat'){
   decoy=null;this.matchaRetreatAge+=dt;
   if(this.matchaRetreatAge>55){
    if(this.recoveryWait<=0&&this.recoverPosition(p,'retreat-timeout')){this.matchaRetreatAge=0;cues.push('matcha-recovered');}
    else if(this.recoveryClear(this,true)){this.task=null;this.cooldown();}
    else{this.recoveryQuarantined=true;this.caught=false;this.speed=0;}
    return cues;
   }
   if(!this.task){this.age+=dt;this.speed=0;this.replan-=dt;if(this.replan<=0){this.matchaRetry++;this.beginMatchaRetreat(p,true);}return cues;}
  }
  if(this.mode==='stunned'){this.stunned=Math.max(0,this.stunned-dt);this.age+=dt;this.speed=0;if(!this.stunned)this.cooldown();return cues;}
  if(this.mode==='noise-investigate'){this.noiseRemaining=Math.max(0,this.noiseRemaining-dt);if(!this.noiseRemaining){this.noiseGoal=null;this.cooldown();}}
  if(this.mode==='sleeping'){this.age+=dt;return cues;}
  if(this.mode==='lying-down'||this.mode==='rising'){
   this.bedTime=Math.min(RISE_SECONDS,this.bedTime+dt);this.age+=dt;
   if(this.bedTime===RISE_SECONDS){
    if(this.mode==='lying-down')this.sleep();
    else{this.mode='to-entry';this.task=ENTRY_APPROACH;this.plan(this.task);cues.push('stood');}
   }
   return cues;
  }
  this.modeTime=Math.max(0,this.modeTime-dt);
  this.captureGrace=Math.max(0,this.captureGrace-dt);this.doorReach=Math.max(0,this.doorReach-dt);this.doorWait=Math.max(0,this.doorWait-dt);
  // Confirmed pursuit of Kitty outranks a new RC lure. An unconfirmed
  // rustle may still be overridden by the RC or Emy distraction.
  const kittyVisible=this.mode!=='matcha-retreat'&&this.canSee(p);
  const confirmedKitty=kittyVisible&&(
   this.mode==='chase'||this.awareness>=.85||
   Math.abs(this.y-p.y)<.65&&Math.hypot(this.x-p.x,this.z-p.z)<1.25);
  if(confirmedKitty&&this.mode==='rc-chase'){
   // Spotting Kitty at close range cancels the toy decoy. A sound alone
   // does not grant knowledge of Kitty's hidden position.
   this.mode='investigate';this.awareness=Math.max(.75,this.awareness);
   this.modeTime=3;this.replan=0;this.path=[];this.task=null;
  }
  // The RC horn is deliberately loud, but it cannot reveal a position
  // beyond the same finite, wall-aware acoustic model used for Emy.
  const validDecoy=decoy?.active&&[decoy.x,decoy.y,decoy.z].every(Number.isFinite);
  const audibleDecoy=validDecoy&&decoy.noisy&&canHearNoise(
   {x:this.x,y:this.y+1.1,z:this.z},{x:decoy.x,y:decoy.y+.2,z:decoy.z},2.5,
   lineBlocked(this.world.boxes,{x:this.x,y:this.y+1.1,z:this.z},{x:decoy.x,y:decoy.y+.2,z:decoy.z}));
  const bait=validDecoy&&!confirmedKitty&&(audibleDecoy||this.canSee(decoy));
  if(bait){
   if(this.mode!=='rc-chase'){this.mode='rc-chase';this.replan=0;}
   this.lastSeen={x:decoy.x,y:decoy.y,z:decoy.z};this.task=null;this.witnessed=null;
   this.modeTime=6;
  }else if(this.mode==='rc-chase'&&this.modeTime===0)this.cooldown();
  const inPatrol=['search','patrol-rest','cooldown','investigate','chase','noise-investigate','trail-search'].includes(this.mode);
  const inSight=inPatrol&&!this.task&&kittyVisible;
  if(inSight&&!(this.mode==='cooldown'&&this.modeTime>0&&this.difficulty.id==='story')){
   this.intruderSeen=true;this.breakerGoal=null;
   if(this.mode==='patrol-rest'||this.mode==='cooldown'){this.mode='search';this.replan=0;}
  }
  if(this.mode==='patrol-rest'){
   if(this.modeTime>0){this.age+=dt;this.speed*=Math.exp(-8*dt);return cues;}
   this.mode='search';this.replan=0;
  }
  if(this.mode==='cooldown'&&this.modeTime===0){this.mode='search';this.replan=0;}
  const watching=!this.task&&!['cooldown','rc-chase'].includes(this.mode);
  const visible=watching&&inSight;
  const near=visible&&Math.hypot(this.x-p.x,this.z-p.z)<1.15;
  this.lost=visible?0:this.lost+dt;
  this.awareness=clamp(this.awareness+dt*(visible?(near?4.8:p.crouched?1:1.7)*this.difficulty.awareness:-.65),0,1);
  if(visible){this.lastSeen={x:p.x,y:p.y,z:p.z};if(p.entering)this.witnessed=p.hideId;}
  const witnessed=!!this.witnessed&&(p.hidden||p.entering)&&this.witnessed===p.hideId;
  if(!p.hidden&&!p.entering)this.witnessed=null;
  if((['search','noise-investigate'].includes(this.mode)&&
    (this.awareness>=.26||witnessed))||
   (this.mode==='trail-search'&&visible&&this.awareness>=.26)){
   this.mode='investigate';this.modeTime=3;this.replan=0;cues.push('investigate');
  }
  if((this.awareness>=1||witnessed)&&this.mode==='investigate'){
   this.mode='chase';this.modeTime=CHASE_SECONDS;this.captureGrace=this.difficulty.grace;this.replan=0;cues.push('spotted');
  }else if(this.mode==='chase'&&(!visible&&!witnessed&&(this.modeTime===0||this.lost>this.difficulty.lost))){
   if(!this.startTrailSearch())this.cooldown();
   cues.push('lost');
  }else if(this.mode==='investigate'&&this.modeTime===0){
   if(!visible&&!witnessed&&this.lastSeen&&this.lost<6){
    if(!this.startTrailSearch())this.cooldown();
   }else this.cooldown();
  }
  if(this.mode==='trail-search'){
   this.trailRemaining=Math.max(0,this.trailRemaining-dt);
   if(!this.trailRemaining||this.trailIndex>=this.trailPoints.length)this.cooldown();
   else if(this.searchPause>0){
    // The enemy visibly pauses and looks rather than checking five
    // suspicious points in a single frame. Awareness can still reacquire
    // a truly visible Kitty earlier in this update.
    this.searchPause=Math.max(0,this.searchPause-dt);
    this.age+=dt;this.speed*=Math.exp(-8*dt);
    this.facing+=Math.sin(this.age*2.2)*dt*.23;
    return cues;
   }
  }
  if(bait&&Math.abs(this.y-decoy.y)<.55&&Math.hypot(this.x-decoy.x,this.z-decoy.z)<.75){this.mode='search';this.lastSeen=null;cues.push('rc-hit');return cues;}
  const contact=witnessed?(p.hideExit||p):p;
  if(this.mode==='chase'&&this.captureGrace<=0&&(witnessed||(visible&&!cues.includes('spotted')))&&Math.abs(this.y-contact.y)<.65&&Math.hypot(this.x-contact.x,this.z-contact.z)<(witnessed?1.1:.92)){
   this.caught=true;cues.push('caught');return cues;
  }
  // A discovered intruder prompts a detour only during an otherwise free patrol.
  if(this.mode!=='search'||!this.world.lights.power.on)this.breakerGoal=null;
  if(this.intruderSeen&&!visible&&this.mode==='search'&&!this.task&&this.world.lights.power.on){
   this.breakerDelay-=dt;
   const meter=this.world.lights.meter;
   if(this.breakerDelay<=0&&!this.breakerGoal){this.breakerGoal={x:meter.x,y:0,z:meter.z+.58};this.replan=0;}
   if(this.breakerGoal&&Math.abs(this.y)<.2&&Math.hypot(this.x-meter.x,this.z-meter.z)<1){
    this.yaw=this.facing=Math.atan2(meter.x-this.x,meter.z-this.z);
    this.speed=0;this.path=[];this.breakerGoal=null;this.breakerDelay=78;
    this.mode='patrol-rest';this.modeTime=.85;this.replan=0;
    cues.push('cut-power');return cues;
   }
  }
  this.replan-=dt;
  const target=this.task||this.breakerGoal||
   (this.mode==='noise-investigate'?this.noiseGoal:null)||
   (this.mode==='trail-search'?this.trailPoints[this.trailIndex]:null)||
   (['rc-chase','investigate','chase'].includes(this.mode)?
    witnessed?(p.hideExit||this.lastSeen):this.lastSeen:SEARCH_ROUTE[this.route]);
  if(!target)return cues;
  if(this.replan<=0&&(this.mode==='chase'||this.mode==='rc-chase'||this.mode==='noise-investigate'||!this.path.length||this.stuck>.5||!this.goal||dist(target,this.goal)>.5)){
   const planned=this.plan(target);this.failedPlans=planned?0:this.failedPlans+1;
   if(!planned&&this.failedPlans>=3&&this.mode==='matcha-retreat'){this.matchaRetry++;this.beginMatchaRetreat(p,true);return cues;}
   if(!planned&&this.failedPlans>=3&&!this.task&&!this.navigationProfile){
    this.failedPlans=0;this.stuck=0;this.breakerGoal=null;
    if(this.mode==='search'||this.mode==='cooldown'){this.route=(this.route+1)%(this.quiet?QUIET_ROUTE_END:SEARCH_ROUTE.length);this.replan=.45;}
    else if(this.mode!=='rc-chase'){this.cooldown();}
   }
  }
  for(const door of this.world.objects)if(door.kind==='door'&&!door.open&&!door.motion&&!door.locked&&!door.sealed&&Math.abs(door.y-1.1-this.y)<1.2&&Math.hypot(door.origin.x-this.x,door.origin.z-this.z)<1.6&&(this.stuck>.35||this.path.slice(0,6).some(n=>dist(n,{...door.origin,y:door.y-1.1})<.85))){
   if(onDoor(door)===true){this.doorReach=.44;this.doorWait=.24;this.doorYaw=Math.atan2(door.x-this.x,door.z-this.z);break;}
  }
  if(this.doorWait>0){this.age+=dt;this.speed*=Math.exp(-10*dt);if(Number.isFinite(this.doorYaw)){const turn=Math.atan2(Math.sin(this.doorYaw-this.facing),Math.cos(this.doorYaw-this.facing));this.facing+=turn*(1-Math.exp(-10*dt));}return cues;}
  let moved=0;
  if(this.mode==='noise-investigate'&&this.noiseSource==='emy'&&this.emyLure&&dist(this,this.emyLure)<.95){
   this.path=[];this.yaw=Math.atan2(this.emyLure.x-this.x,this.emyLure.z-this.z);
  }
  const next=this.path[0];if(next){const dx=next.x-this.x,dz=next.z-this.z,d=Math.hypot(dx,dz);if(d<.07){this.path.shift();}else{
   this.yaw=Math.atan2(dx,dz);const pace=this.mode==='matcha-retreat'?2.0:this.mode==='rc-chase'?2.15:this.mode==='noise-investigate'&&this.noiseSource==='emy'?Math.max(1.55,this.difficulty.patrol):this.mode==='chase'?this.difficulty.chase:this.difficulty.patrol;
   const step=Math.min(d,dt*pace),old={x:this.x,y:this.y,z:this.z};
   moved=navigate(this,this.world,dx/d*step,dz/d*step,1.72);
   const cat=this.emyDistractionCat;
   if(cat&&!cat.hidden&&Math.abs(cat.y-this.y)<.48){
    const before=Math.hypot(old.x-cat.x,old.z-cat.z),after=Math.hypot(this.x-cat.x,this.z-cat.z);
    if(after<.75&&after<before){Object.assign(this,old);moved=0;this.path=[];this.replan=.25;}
   }
   this.walk+=moved;this.stepDistance+=moved;this.stuck=moved<.003?this.stuck+dt:0;
   if(this.stuck>.75&&!this.navigationProfile){this.path=[];this.replan=.12;this.stuck=0;this.failedPlans++;if(this.mode==='matcha-retreat'){this.matchaRetry++;this.beginMatchaRetreat(p,true);return cues;}if(this.failedPlans>=3&&!this.task&&this.mode==='search'){this.route=(this.route+1)%(this.quiet?QUIET_ROUTE_END:SEARCH_ROUTE.length);this.failedPlans=0;}}
   if(this.stepDistance>.65){this.stepDistance%=.65;cues.push('step');}
  }}else if(this.goal&&dist(this,this.goal)<.8){
   if(this.mode==='to-bed'){
    const distance=Math.hypot(BED_EXIT.x-this.x,BED_EXIT.z-this.z);
    const turn=Math.atan2(Math.sin(BED_EXIT.yaw-this.facing),Math.cos(BED_EXIT.yaw-this.facing));
    this.yaw=BED_EXIT.yaw;
    if(distance>.025){
     const step=Math.min(distance,dt*.85),scale=step/distance;
     moved=navigate(this,this.world,(BED_EXIT.x-this.x)*scale,(BED_EXIT.z-this.z)*scale,1.72);this.walk+=moved;
    }else if(Math.abs(turn)<.09){this.sleep();this.mode='lying-down';this.bedTime=0;}
   }
   else if(this.mode==='matcha-retreat'&&Math.abs(this.y-this.matchaRetreatFloor)<.20){this.task=null;this.route=Math.max(0,SEARCH_ROUTE.findIndex(q=>q===this.goal||dist(q,this.goal)<.1));this.cooldown();}
   else if(this.mode==='to-entry')cues.push('at-entry');
   else if(this.mode==='trail-search'){
    this.trailIndex++;this.replan=0;this.path=[];this.searchPause=.72;
    // No supernatural leap from a checked cupboard to Kitty's new location:
    // continue through a few safe, locally sampled points only.
    if(this.trailIndex>=this.trailPoints.length)this.cooldown();
   }
   else if(this.mode==='search'||this.mode==='cooldown'){
    this.visited++;this.route=(this.route+1)%(this.quiet?QUIET_ROUTE_END:SEARCH_ROUTE.length);
    this.path=[];this.replan=0;
    if(this.mode==='search'&&this.visited%2===0){this.mode='patrol-rest';this.modeTime=(4+(this.route%3)*1.5)*this.difficulty.rest;}
   }
  }
  this.age+=dt;
  this.speed+=(moved/dt-this.speed)*(1-Math.exp(-8*dt));
  const turn=this.yaw-this.facing;
  const angle=Math.atan2(Math.sin(turn),Math.cos(turn));
  this.turnRate+=(Math.max(-4,Math.min(4,angle/dt))-this.turnRate)*(1-Math.exp(-8*dt));
  this.facing+=angle*(1-Math.exp(-9*dt));
  return cues;
 }
 snapshot(){return {...this.checkpoint(),yaw:this.yaw,mode:this.mode,modeTime:this.modeTime,awareness:this.awareness,lost:this.lost,walk:this.walk,speed:this.speed,age:this.age,bedTime:this.bedTime,active:this.available,witnessed:this.witnessed,path:this.path.length,caught:this.caught,stunned:this.stunned,matchaAge:this.matchaAge,matchaFall:this.matchaFall,matchaFallYaw:this.matchaFallYaw,matchaBodyYaw:this.matchaBodyYaw,matchaFallLimit:this.matchaFallLimit,matchaPoseSpace:this.matchaPoseSpace,matchaWall:this.matchaWall,matchaWallCue:!!this.matchaWallCue,matchaTravel:this.matchaSlideLimit,matchaRetreatFloor:this.matchaRetreatFloor,recoveryCount:this.recoveryCount,recoveryReason:this.recoveryReason,recoveryQuarantined:this.recoveryQuarantined,difficulty:this.difficulty.id,assistance:this.difficulty.assistance,captureGrace:this.captureGrace,doorReach:this.doorReach,turnRate:this.turnRate,searching:this.mode==='trail-search',searchStops:this.trailPoints.length-this.trailIndex};}
}

// One-shot route query for RC recovery. This uses an independent planner with
// Kitty's actual swept body dimensions; it cannot change the live enemy's path.
// The graph is shared across candidate probes within this crash only, because
// doors and movable furniture can change before the next crash.
export function createRCRecoveryProbe(world,player){
 const start={x:player?.x,y:player?.y,z:player?.z};
 let planner=null;
 return target=>{
  if(!finitePosition(start)||!finitePosition(target))return false;
  planner??=new Pursuer(world,{radius:PLAYER_RADIUS,height:PLAYER_HEIGHT,cellSize:CELL,ground:groundHeight});
  Object.assign(planner,start);
  return planner.plan(target);
 };
}
