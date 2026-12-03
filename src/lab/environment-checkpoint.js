// Optional environmental checkpoint data. No transient animation or input
// state enters the narrative checkpoint. Held/in-flight props restore at
// their last stable position instead of being attached to a respawned player.
import {captureShelfStates,restoreShelfStates} from './shelf-books.js';
import {settleMatchaLid} from './matcha-preparation.js';
import {resetDrinkGesture} from './held-interactions.js';
import {propPoseBlocked} from './prop-collision.js';
import {recoverNoiseProp,quarantineNoiseProp} from './noise-props.js';
const finite=v=>Number.isFinite(v);
const validPosition=p=>!!p&&finite(p.x)&&finite(p.y)&&finite(p.z)&&p.x>=-10&&p.x<=26&&p.z>=-8&&p.z<=32&&p.y>=-8&&p.y<=7;
const stable=p=>!p.held&&!p.flight&&!p.mountMotion&&!p.holidayMotion&&!p.placementMotion;
function snapshot(p,pose=p.box){
 return {id:p.id,x:pose.x,y:pose.y,z:pose.z,floor:p.floor,yaw:pose.yaw||0,roll:pose.roll||0,pitch:pose.pitch||0,
  broken:!!p.broken,recoveryPending:!!p.recoveryPending,fridgeSlot:p.fridgeSlot||null,hung:!!p.hung,mounted:!!p.mounted,
  frameSecretOf:p.frameSecretOf||null,carefulWater:!!p.carefulWater,waterAmount:Math.max(0,Math.min(1,p.waterAmount||0)),matchaScoops:Math.max(0,Math.min(3,Math.floor(p.matchaScoops||0))),matchaMilk:p.matchaMilk===true,matchaMilkFraction:p.matchaMilk?1:Math.max(0,Math.min(1,Number(p.matchaMilkFraction)||0)),matchaSipped:Math.max(0,Math.min(1,Number(p.matchaSipped)||0)),
  shards:p.broken?(p.shards||[]).map(({box,active})=>!active&&validPosition(box)?({x:box.x,y:box.y,z:box.z,yaw:box.yaw||0,roll:box.roll||0,pitch:box.pitch||0}):null):undefined};
}
export function rememberEnvironmentalProps(props){
 for(const p of props){
  if(p.recoveryPending){if(validPosition(p))p.environmentRest=snapshot(p);continue;}
  // A put-down has already reserved its destination. Persist that endpoint,
  // not the former shelf position or an intermediate animated pose.
  if(p.placementMotion?.to&&validPosition(p.placementMotion.to)){p.environmentRest=snapshot(p,p.placementMotion.to);continue;}
  if(p.mountMotion&&validPosition(p.frameHome)){p.environmentRest={...snapshot(p,p.frameHome),hung:true,roll:0,pitch:0};continue;}
  if(p.holidayMotion&&validPosition(p.holidayMount)){p.environmentRest={...snapshot(p,p.holidayMount),mounted:true,roll:0,pitch:0};continue;}
  if(stable(p)&&validPosition(p))p.environmentRest=snapshot(p,{...p.box,x:p.x,y:p.y,z:p.z});
  else if(['glass','cup'].includes(p.form)&&(p.held||p.flight)&&p.environmentRest){
   // Return the vessel to its last support, with the water still inside it at save time.
   const waterAmount=finite(p.waterAmount)?Math.max(0,Math.min(1,p.waterAmount)):0;
   p.environmentRest={...p.environmentRest,waterAmount,matchaScoops:Math.max(0,Math.min(3,Math.floor(p.matchaScoops||0))),matchaMilk:p.matchaMilk===true,matchaMilkFraction:p.matchaMilk?1:Math.max(0,Math.min(1,Number(p.matchaMilkFraction)||0)),matchaSipped:Math.max(0,Math.min(1,Number(p.matchaSipped)||0))};
  }
 }
}
export function captureEnvironment(world,props){
 rememberEnvironmentalProps(props);
 return {version:1,props:props.map(p=>p.environmentRest).filter(Boolean),fallenShelves:captureShelfStates(world),
  curtains:world.objects.filter(o=>o.kind==='curtain').map(o=>({id:o.id,open:!!o.open})),
  taps:world.objects.filter(o=>o.kind==='tap').map(o=>({id:o.id,on:!!o.on})),
  fridge:world.objects.find(o=>o.id==='fridge')?.open===true,
  matchaTinOpen:world.objects.find(o=>o.id==='matcha-tin')?.opened===true};
}
export function restoreEnvironment(saved,world,props,{poseFurniture,toggleCurtain,partial=false}={}){
 if(saved?.version!==1||!Array.isArray(saved.props))return false;
 const records=new Map(saved.props.slice(0,256).filter(p=>p&&typeof p.id==='string'&&validPosition(p)).map(p=>[p.id,p]));
 for(const p of props){
  const record=records.get(p.id);if(!record)continue;
  const {x,y,z}=record,home=p.frameHome||p.holidayMount;
  const broken=!!p.fragile&&record.broken===true;
  const isHung=!broken&&!!p.portableFrame&&record.hung===true,isMounted=!broken&&!!p.holidayMount&&record.mounted===true;
  const at=(isHung||isMounted)&&home?home:{x,y,z};
  const slot=!broken&&typeof record.fridgeSlot==='string'&&/^[0-2]-[0-2]-[01]$/.test(record.fridgeSlot)&&x>12.85&&x<13.73&&z>.25&&z<1.02?record.fridgeSlot:null;
  Object.assign(p,{x:at.x,y:at.y,z:at.z,floor:finite(record.floor)&&record.floor>=-8&&record.floor<=3.15?record.floor:p.floor,
   held:false,flight:null,placementMotion:null,mountMotion:null,holidayMotion:null,frameLift:null,pickupLift:null,mountLift:null,
   carryHidden:false,carryObstructed:false,carryLag:null,carryCamera:null,matchaPouring:false,broken,spent:broken,interactable:!broken,hung:isHung,mounted:isMounted,fridgeSlot:slot});
  Object.assign(p.box,{x:p.x,y:p.y,z:p.z,yaw:finite(at.yaw)?at.yaw:finite(record.yaw)?record.yaw:0,roll:isHung||isMounted?0:finite(record.roll)?record.roll:0,pitch:isHung||isMounted?0:finite(record.pitch)?record.pitch:0});
  const secretHome=p.frameSecretHome||p.frameSecretOf;
  if(secretHome)p.frameSecretOf=record.frameSecretOf===secretHome?secretHome:null;
  p.recoveryPending=false;
  if(!p.frameSecretOf)p.concealed=!!slot;
  if(p.portableFrame)p.label=isHung?'Descolgar cuadro':'Recoger cuadro';
  if(p.holidayMount?.kind==='ornament')p.label=isMounted?'Retirar adorno':'Recoger adorno';
  if(['glass','cup'].includes(p.form)){resetDrinkGesture(p);p.matchaScoops=broken?0:Math.max(0,Math.min(3,Math.floor(Number(record.matchaScoops)||0)));p.matchaMilk=!broken&&record.matchaMilk===true;p.matchaMilkFraction=broken?0:p.matchaMilk?1:Math.max(0,Math.min(1,Number(record.matchaMilkFraction)||0));p.matchaSipped=broken?0:Math.max(0,Math.min(1,Number(record.matchaSipped)||0));p.waterSlosh=null;p.waterPrevious=null;p.liquidKey=null;p.liquidFill=null;p.appliedLiquidFill=null;p.spillTime=0;p.spillVolume=0;p.spillSoundPending=0;p.spillSoundCooldown=0;p.overflowLoss=0;for(const puddle of p.spillPool||[p.spillVisual])if(puddle){puddle.box.y=-100;puddle.life=0;puddle.volume=0;}p.waterAmount=broken?0:Math.max(0,Math.min(1,finite(record.waterAmount)?record.waterAmount:0));p.carefulWater=!broken&&!slot&&record.carefulWater===true&&p.waterAmount>.07&&Math.abs(p.y-p.floor-p.box.h/2)<.035;}
  for(const [i,shard] of (p.shards||[]).entries()){
   const q=broken&&Array.isArray(record.shards)?record.shards[i]:null;shard.active=false;
   // Keep indices stable; airborne debris is transient and must not freeze in midair.
   if(q&&validPosition(q)){Object.assign(shard.box,{x:q.x,y:q.y,z:q.z,yaw:finite(q.yaw)?q.yaw:0,roll:finite(q.roll)?q.roll:0,pitch:finite(q.pitch)?q.pitch:0});}
   else shard.box.y=-100;
  }
 }
 if(partial){validateRestoredProps(world,props,records);rememberEnvironmentalProps(props);return true;}
 const curtains=new Map((Array.isArray(saved.curtains)?saved.curtains:[]).filter(o=>o&&typeof o.id==='string').map(o=>[o.id,o.open===true]));
 const taps=new Map((Array.isArray(saved.taps)?saved.taps:[]).filter(o=>o&&typeof o.id==='string').map(o=>[o.id,o.on===true]));
 for(const o of world.objects){
  if(o.kind==='curtain'&&curtains.has(o.id)&&o.open!==curtains.get(o.id))toggleCurtain?.(o,true);
  if(o.kind==='tap'&&taps.has(o.id))o.on=taps.get(o.id);
  if(o.id==='matcha-tin')settleMatchaLid(o,typeof saved.matchaTinOpen==='boolean'?saved.matchaTinOpen:props.some(p=>p.matchaScoops>0||p.matchaMilk));
  if(o.id==='fridge'&&poseFurniture&&typeof saved.fridge==='boolean'){o.open=saved.fridge===true;o.state=o.open?'open':'closed';o.motion=null;poseFurniture(o,Number(o.open));}
 }
 restoreShelfStates(world,saved.fallenShelves);
 validateRestoredProps(world,props,records);
 rememberEnvironmentalProps(props);
 return true;
}

// Only check restored loose props, after furniture and shelves have settled.
// Shrink the collision envelope slightly to tolerate normal support contact;
// authored nested, mounted and refrigerator placements are not loose props.
function validateRestoredProps(world,props,records){
 if(!world.boxes?.length)return;
 for(const p of props){
  const record=records.get(p.id);
  if(!record||p.broken||p.spent||p.hung||p.mounted||p.fridgeSlot||p.frameSecretOf||p.form==='fabric'||p.flight||p.held)continue;
  const b=p.box;
  if(![b.w,b.h,b.d].every(Number.isFinite))continue;
  const probe={...p,box:{...b,w:Math.max(.001,b.w-.024),h:Math.max(.001,b.h-.024),d:Math.max(.001,b.d-.024)}};
  // A book at its exact authored position can overlap its own upright
  // shelf's coarse proxy. Preserve that placement, but validate moved
  // books against all solids and honor recovery requests and fallen shelves.
  const home=p.shelfHome;
  const atShelfHome=home&&record.x===home.x&&record.y===home.y&&record.z===home.z&&
   (b.yaw||0)===home.yaw&&!b.roll&&!b.pitch;
  const shelf=atShelfHome&&world.bookShelves?.find(s=>s.id===p.shelfId&&s.state==='upright');
  const boxes=shelf?world.boxes.filter(box=>!shelf.wood.some(part=>part.proxy===box)):world.boxes;
  if(!record.recoveryPending&&!propPoseBlocked(boxes,probe,b))continue;
  p.environmentRest={...record};p.flight={vx:0,vy:0,vz:0,ttl:0};
  if(!recoverNoiseProp(world,p))quarantineNoiseProp(world,p);
 }
}
