import {blendFrame} from './joints.js';
import {EMY_SKIN_BONES,EMY_SKIN_REST,emyRetarget,emySkinFrames} from './emy-sculpt.js';
import {rotateEmy,emyTailSurface,tailPoint} from './emy-surface.js';
import {emyBlink,smoothEmy} from './emy-motion.js';
import {framePivots,EMY_FACE_YAW,EMY_EYE_OFFSETS,EMY_NEURAL_SCALE,EMY_NEURAL_BIND,emyNeuralFrames,emyNeuralLandmarks,emyNeuralSurface} from './emy-neural-rig.js';
// Anatomical proportions from Emy's photos; silver long coat, tabby M,
// almond green eyes, pink nose, tall tufted ears and a continuous plume tail.
export const EMY_COLORS=Object.freeze({fur:[.45,.46,.47],dark:[.25,.26,.27],silver:[.60,.61,.60],ruff:[.64,.65,.62],ear:[.62,.43,.42],eye:[.61,.68,.35],nose:[.68,.42,.35]});
export function installEmyModel(add,{prefix='emy',hidden=false,neural=false}={}){
 const parts=[],p=EMY_COLORS;
 const part=(id,pos,size,color,joint,extra={})=>{
  if(hidden&&!extra.asset)extra={...extra,segments:Math.max(4,Math.floor((extra.segments||14)*.5)),rings:Math.max(3,Math.floor((extra.rings||9)*.5))};
  const spec={w:size[0],h:size[1],d:size[2],color,...extra};
  const box=add(prefix+'-'+id,...pos,...size,'plaster',false,{shape:'emy-surface',color,dynamic:true,hiddenGeometry:hidden,castShadow:true,chibi:true,emySpec:spec,emyPose:{pos,rot:[0,0,0],scale:[1,1,1]}});
  parts.push({id,box,x:pos[0],y:pos[1],z:pos[2],joint,base:pos});
 };
 if(neural){
  part('coat',[0,0,0],[.39,.63,1],p.fur,'skin',{neural:true});
  parts[0].box.emyMesh=emyNeuralSurface();
  part('tongue',EMY_NEURAL_BIND.tongue,[.018,.025,.006],[.70,.34,.39],'tongue');
  // The existing key-carrying action reads this mouth attachment.
  part('philtrum',EMY_NEURAL_BIND.mouth,[.001,.001,.001],p.dark,'head');
  const attachment={vertices:new Float32Array(0),indices:[]};
  parts.at(-1).box.emyMesh=attachment;
  parts.at(-1).box.castShadow=false;
  // Keep the original eye controls in the actor while the textured surface
  // supplies the visible pupils and lids.
  for(const side of [-1,1]){
   part('iris'+side,EMY_EYE_OFFSETS[Number(side<0)],[.001,.001,.001],p.eye,'eye');
   parts.at(-1).box.emyMesh=attachment;
   parts.at(-1).box.castShadow=false;
  }
  return parts;
 }
 // A fused sculpt replaces the separate torso, joints, cheek and muzzle balls.
 part('coat',[0,0,0],[.40,.63,.85],p.fur,'skin',{asset:hidden?'coatLow':'coat',fibres:hidden?150:1650});
 part('head',[0,0,0],[.38,.43,.25],p.fur,'head',{asset:hidden?'headLow':'head',fibres:hidden?80:750});
 for(const side of [-1,1]){
  part('concha'+side,[side*.107,.131,0],[.077,.128,.003],p.ear,'head',{form:'concha',side,segments:16,rings:12});
  part('socket'+side,[side*.065,.018,.095],[.079,.046,.010],p.dark,'head',{form:'eye',side,segments:20,rings:10});
  part('iris'+side,[side*.065,.018,.102],[.073,.043,.009],p.eye,'eye',{form:'eye',side,segments:32,rings:14});
  part('lid'+side,[side*.065,.018,.108],[.081,.049,.007],p.fur,'lid',{form:'eye',side,fur:'head',uvOrigin:[side*.065,.018],segments:18,rings:10});
  part('closed-eye'+side,[side*.065,.018,.117],[.062,.002,.003],p.dark,'lid',{roll:side*.11,segments:12,rings:6});
  // Fine curved whiskers grow out of the fused muzzle rather than cheek balls.
  for(let n=0;n<6;n++)for(let j=0;j<4;j++){
   part('whisker'+side+n+'-'+j,[side*(.055+j*.031),-.066+(n-2.5)*.008+(j*j)*.0016*(n-2.5),.156-j*.009],[.037,.0007,.0007],[.73,.73,.69],'head',{segments:4,rings:3,roll:side*(n-2.5)*.09});
  }
 }
 part('nose',[0,-.046,.150],[.035,.025,.015],p.nose,'head',{form:'nose',segments:24,rings:14});
 for(const side of [-1,1])part('nostril'+side,[side*.010,-.048,.162],[.004,.0014,.001],[.25,.16,.15],'head',{segments:8,rings:5,roll:side*.25});
 part('philtrum',[0,-.063,.160],[.0018,.017,.002],p.dark,'head',{segments:8,rings:6});
 for(const side of [-1,1])part('mouth'+side,[side*.016,-.077,.156],[.029,.002,.002],p.dark,'head',{roll:side*.10,segments:10,rings:6});
 part('tongue',[0,-.086,.163],[.018,.025,.006],[.70,.34,.39],'tongue');
 part('tail',[0,0,0],[.55,.62,.9],p.silver,'tail',{form:'tail',fibres:hidden?100:520});
 return parts;
}
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
// Stance occupies 57% of a stride. The four offsets give a lateral-sequence
// walk: hind paw, forepaw on the same side, then the other pair.
const strideLength=.48, stance=.57;
function stridePhase(travel,front,side){
 return (travel/strideLength+(side===1?.5:0)+(front?.75:0))%1;
}
export function emyLandmarks(mode='idle',phase=0,walking=false,reduced=false,travel=phase*.55,visual=null){
 const sit=['sit','groom','purr'].includes(mode),sleep=mode==='sleep',stretch=mode==='stretch',groom=mode==='groom',jump=mode==='jump',crouch=mode==='crouch',alert=mode==='alert';
 const motion=reduced?0:Math.sin(phase*8);
 const stepWave=Math.sin(travel/strideLength*Math.PI);
 const pace=walking&&!reduced?(visual?.gait??1):0;
 const transfer=pace*Math.sin(2*Math.PI*travel/strideLength);
 const bob=!walking||reduced?0:visual?.neural ? .006*stepWave*stepWave*visual.gait:Math.abs(motion)*.006;
 const breathPhase=phase*(sleep?1.65:2.25);
 const breath=reduced?0:visual?.neural ? (sleep?.006:.004)*Math.sin(breathPhase):Math.round(Math.sin(Math.floor(breathPhase*8)/8)*(sleep?6:4))/1000;
 const body=sleep?[0,.17+breath,-.12]:crouch?[0,.215,-.12]:stretch?[0,.30,-.13]:sit?[0,.32+breath,-.14]:[.009*transfer,.31+bob+breath,-.12];
 const head=sleep?[.13,.205+breath,.12]:crouch?[0,.33,.26]:stretch?[0,.245,.35]:sit?[0,.585,.14]:[.003*transfer,.52+bob*.34,.26];
 const lick=reduced?0:.5+.5*Math.sin(phase*6.4),wash=reduced?0:.5+.5*Math.sin(phase*2.1);
 const headRot=sleep?[.10,-.75,-.35]:crouch?[.10,0,0]:alert?[-.12,0,0]:stretch?[.22+motion*.024,0,0]:groom?[.35+.24*lick,-.20-.20*wash,-.13-.12*wash]:mode==='purr'?[-.16,0,.17]:[0,0,0];
 const legs={};
 for(const front of [true,false])for(const side of [-1,1]){
  const key=(front?'front':'hind')+side;
  let hip=[side*.10,front?.36:.31,front?.11:-.30],paw=[side*.105,.030,front?.20:-.34];
  if(walking){
   const cycle=stridePhase(travel,front,side);
   const swing=Math.max(0,(cycle-stance)/(1-stance));
   const shoulderWave=Math.cos(2*Math.PI*cycle)*pace;
   hip[2]+=(front?.016:.009)*shoulderWave;
   hip[1]+=.005*shoulderWave;
   hip[0]+=.006*transfer;
   const reach=strideLength*stance;
   paw[2]+=cycle<stance?reach/2-cycle*strideLength:reach*(swing*swing*(3-2*swing)-.5);
   paw[1]+=(reduced?.028:.065)*(visual?.gait??1)*Math.sin(Math.PI*swing)**2;
  }
  if(sit){hip=[side*(front?.095:.115),front?.40:.17,front?.07:-.24];paw=[side*(front?.09:.14),.030,front?.20:-.20];}
  if(stretch){hip=[side*.10,front?.20:.37,front?.21:-.34];paw=[side*.12,.030,front?.48:-.43];}
  if(jump){hip=[side*.10,front?.37:.30,front?.12:-.30];paw=[side*.12,front?.18:.16,front?.42:-.22];}
  if(sleep){hip=[side*.08,.14,front?.07:-.28];paw=[side*.09,.030,front?.25:-.08];}
  if(crouch){hip=[side*.10,front?.24:.22,front?.11:-.28];paw=[side*.12,.030,front?.25:-.32];}
  if(groom&&front&&side===-1)paw=[-.065-.045*wash,.40+.14*wash,.24+.07*lick];
  if(mode==='purr'&&front&&side===1)paw=[.125,.13+Math.max(0,motion)*.015,.28];
  const knee=lerp(hip,paw,.5);knee[2]+=(front?-.035:.07);if(sit&&!front){knee[1]=.105;knee[2]=-.33;}
  legs[key]={hip,knee,paw};
 }
 return {body,head,headRot,legs,sit,sleep,stretch,groom,crouch,alert};
}
export function poseEmy(cat,{walking=false,reduced=false,mode='idle',phase=cat.age,activityAge=null,headYaw=0,lookBearing=null,lookUp=0,turnTravel=0,blend=1,leap,reunion=0,dt=null,stair=null,drink=null,sniff=0}={}){
 const neural=!!cat.parts[0]?.box.emySpec.neural;
 const size=neural?EMY_NEURAL_SCALE:1;
 const live=neural&&dt!==null&&!leap;
 if(!live)cat.footTakeoffs=null;
 cat.walkAge=live&&walking?(cat.walkAge||0)+dt:0;
 const walkBlend=live?smoothEmy(cat.walkAge/.22):1;
 const previous=cat.lastFootRoot;
 const distance=previous?Math.hypot(cat.x-previous.x,cat.z-previous.z):0;
 const yawDelta=cat.megaLastYaw===undefined?0:Math.atan2(Math.sin(cat.yaw-cat.megaLastYaw),Math.cos(cat.yaw-cat.megaLastYaw));
 const resetContacts=!live||distance>.45||Math.abs(yawDelta)>1.25||cat.megaMode!==mode;
 if(resetContacts){cat.footContacts=null;cat.footTakeoffs=null;}
 const moved=distance>.45?0:distance;
 const changing=live&&cat.megaMode!==undefined&&cat.megaMode!==mode;
 if(changing)cat.megaSettle=.24;
 if(!live||distance>.45)cat.megaSettle=0;
 if(live&&cat.megaSettle>0){
  const response=1-Math.exp(-dt*(14+16*(1-cat.megaSettle/.24)));
  blend=Math.min(blend,response);
  cat.megaSettle=Math.max(0,cat.megaSettle-dt);
 }
 cat.megaLastYaw=cat.yaw;cat.megaMode=mode;
 const turnStep=Math.max(Math.abs(turnTravel),Math.min(.1,Math.abs(yawDelta)*.095));
 cat.walkTravel=(cat.walkTravel||0)+(walking?(moved+(resetContacts?0:turnStep))/size:0);
 cat.lastFootRoot={x:cat.x,z:cat.z};
 let gait=1;
 if(live){
  const target=walking?Math.min(1,.24+(moved+(resetContacts?0:turnStep))/Math.max(dt,.001)*1.32):0;
  gait=cat.gaitStrength=(cat.gaitStrength??0)+(target-(cat.gaitStrength??0))*(1-Math.exp(-14*dt));
 }
 const l=emyLandmarks(mode,phase,walking,reduced,cat.walkTravel,{neural,gait});
 if(live&&stair){
  const {lean,grade}=stair,lift=stair.lift/size;
  l.bodyPitch=-Math.atan(grade)*.85;
  l.stairGrade=grade;l.stairLift=lift;
  l.head[1]+=lift+grade*.31;
  l.headRot[0]-=lean*.16;
  for(const [key,leg] of Object.entries(l.legs)){
   const liftHip=lift+grade*EMY_NEURAL_BIND.legs[key].hip[2];
   leg.hip[1]+=liftHip;leg.knee[1]+=liftHip*.5;
  }
 }
 // Stretch begins and ends with a planted neutral stance, rather than a
 // sudden slide of all four paws. Other tasks keep their authored poses.
 if(mode==='stretch'&&activityAge!==null){
  const t=activityAge-15,amount=Math.min(1,Math.max(0,t/.72),Math.max(0,(3-t)/.65));
  const neutral=emyLandmarks('idle',phase,false,reduced,cat.walkTravel,{neural,gait});
  for(const key of ['body','head','headRot'])l[key]=lerp(neutral[key],l[key],amount);
  for(const key of Object.keys(l.legs))for(const part of ['hip','knee','paw'])l.legs[key][part]=lerp(neutral.legs[key][part],l.legs[key][part],amount);
 }
 if(leap){
  const {compression,flight,airborne,strike=0,grip=0,rake=0}=leap;
  // A defensive pounce leads with the paws; retract the muzzle and keep
  // the neck behind the contact plane. No new meshes or bone allocation.
  l.head[2]-=.145*grip+.065*strike;l.head[1]-=.065*grip;
  l.headRot[0]+=.20*grip;l.body[2]-=.045*grip;
  l.body[1]-=.105*compression;l.head[1]-=.13*compression;
  l.headRot[0]+=.18*compression;
  for(const [name,leg] of Object.entries(l.legs)){
   const front=name.startsWith('front');
   leg.hip[1]-=.10*compression;leg.knee[1]-=.06*compression;
   if(airborne){
    const tuck=Math.sin(Math.PI*flight);
    leg.paw[1]+=(front?.13:.18)*tuck;
    leg.paw[2]+=(front?.18:-.08)*tuck;
    leg.knee[1]+=.065*tuck;
    // The near front paw leads the strike; the other supports the body.
    // Optional channel is zero for the existing companion vent jumps.
    if(front&&strike>0){const lead=name.endsWith('-1')?1:.62;
     leg.paw[2]+=.14*strike*lead;leg.paw[1]+=.045*strike*lead;
     leg.knee[2]+=.06*strike*lead;
    }
    if(front&&grip>0){
     const active=name.endsWith('-1')?rake:1-rake;
     leg.paw[2]+=.14*grip+.035*grip*active;
     leg.paw[1]+=.09*grip-.09*grip*active;
     leg.paw[0]+=(name.endsWith('-1')?-1:1)*.018*grip;
     leg.knee[2]+=.045*grip;
    }
   }
  }
 }
 // Breathing is a local ribcage change. The pads and attachments keep their size.
 l.breath=reduced||leap?0:Math.sin(phase*(l.sleep?1.55:2.22+.55*(cat.alarm||0)))*(l.sleep?.014:.009);
 const skinBlend=blend;
 if(walking){
  const anchors=cat.footContacts??={};
  const takeoffs=live?(cat.footTakeoffs??={}):null;
  const sn=Math.sin(cat.yaw),cs=Math.cos(cat.yaw);
  for(const [key,leg] of Object.entries(l.legs)){
   const cycle=stridePhase(cat.walkTravel,key.startsWith('front'),key.endsWith('-1')?-1:1);
   const rest=EMY_SKIN_REST.legs[key].paw,bind=neural?EMY_NEURAL_BIND.legs[key].paw:rest;
   const [x,y,z]=emyRetarget(leg.paw,rest,bind);
   const wx=cat.x+size*(x*cs+z*sn),wz=cat.z+size*(-x*sn+z*cs);
   const ground=live&&stair?stair.support(wx,wz):cat.y;
   let foot;
   if(cycle<stance){
    if(takeoffs)delete takeoffs[key];
    let anchor=anchors[key];
    // During sharp turns an old contact can end up under the opposite limb.
    // Replant against the actual tread before solving the leg in bind space.
    if(!anchor||Math.hypot(anchor.x-wx,anchor.z-wz)>.185*size||Math.abs(anchor.y-ground-size*y)>.23*size){
     anchor=anchors[key]={x:wx,y:ground+size*y,z:wz};
    }
    const dx=(anchor.x-cat.x)/size,dz=(anchor.z-cat.z)/size;
    foot=[dx*cs-dz*sn,(anchor.y-cat.y)/size,dx*sn+dz*cs];
   }else{
    if(takeoffs&&anchors[key])takeoffs[key]=anchors[key];
    delete anchors[key];
    if(!live)continue;
    const swing=(cycle-stance)/(1-stance),lift=y-bind[1];
    const start=takeoffs[key];
    if(start){
     const ease=smoothEmy(swing/.77),dx=(start.x-cat.x)/size,dz=(start.z-cat.z)/size;
     const swingHeight=lift+(stair?(reduced?.020:.043)*Math.sin(Math.PI*swing)**2:0);
     foot=lerp([dx*cs-dz*sn,(start.y-cat.y)/size,dx*sn+dz*cs],[x,(ground-cat.y)/size+bind[1],z],ease);
     foot[1]+=swingHeight;
    }else foot=[x,(ground-cat.y)/size+y,z];
    if(stair){
     const [sx,,sz]=foot;
     const tread=stair.support(cat.x+size*(sx*cs+sz*sn),cat.z+size*(-sx*sn+sz*cs));
     foot[1]=Math.max(foot[1],(tread-cat.y)/size+bind[1]);
    }
   }
   foot=emyRetarget(foot,bind,rest);
   for(let i=0;i<3;i++)leg.knee[i]+=(foot[i]-leg.paw[i])*.5;
   leg.paw=foot;
  }
  blend=1;
 }else{
  cat.footContacts=null;
  cat.footTakeoffs=null;
  if(live&&stair){
   const sn=Math.sin(cat.yaw),cs=Math.cos(cat.yaw);
   for(const [key,leg] of Object.entries(l.legs)){
    const [x,,z]=emyRetarget(leg.paw,EMY_SKIN_REST.legs[key].paw,EMY_NEURAL_BIND.legs[key].paw);
    const rise=(stair.support(cat.x+size*(x*cs+z*sn),cat.z+size*(-x*sn+z*cs))-cat.y)/size;
    leg.paw[1]+=rise;leg.knee[1]+=rise*.5;
   }
  }
 }
 // A continuous relief gesture without switching meshes or sit presets.
 const relief=Math.min(1,Math.max(0,reunion));
 if(relief){l.head[1]+=.045*relief;l.headRot[0]-=.12*relief;l.headRot[2]+=.09*relief;}
 // Ambient gestures stay within the neck's existing range and preserve paw contacts.
 const sniffWeight=!walking&&!leap&&!drink&&!reduced&&mode==='idle'?Math.max(0,Math.min(1,sniff)):0;
 if(sniffWeight){
  const pulse=.5+.5*Math.sin(phase*11);
  l.head[1]-=sniffWeight*(.020+.008*pulse);
  l.head[2]+=sniffWeight*(.012+.008*pulse);
  l.headRot[0]+=sniffWeight*(.065+.025*pulse);
 }
 if(mode==='purr'&&!walking&&!reduced&&!leap){
  const comfort=Math.sin(phase*2.8);
  l.head[1]+=.007*comfort;
  l.headRot[2]+=.025*comfort;
 }
 const fear=cat.alarm||0;
 l.head[1]+=.035*fear;l.head[2]-=.060*fear;
 l.body[1]+=.075*fear;
 if(fear>.01&&!l.sleep){for(const leg of Object.values(l.legs)){leg.hip[1]+=.035*fear;leg.knee[1]+=.018*fear;}}
 const curl=neural&&l.sleep?.86:1;
 // Ease the gaze back toward neutral when the target passes behind Emy.
 // Clamping the wrapped angle made the head flip from one side to the other.
 const oldGaze=cat.lookYaw||0;
 // An explicit target bearing works in live and sampled poses. Authored
 // gestures keep their existing direct pose and legacy smoothing semantics.
 const limit=.60*Math.sin(.42);
 const targetYaw=lookBearing===null?(live?.60*Math.sin(headYaw):headYaw):
  Math.max(-limit,Math.min(limit,.60*Math.sin(lookBearing)));
 cat.lookYaw=live?oldGaze+(targetYaw-oldGaze)*(1-Math.exp(-9*dt)):targetYaw;
 const headRotation=[l.headRot[0]-.14*fear,l.headRot[1]*curl+cat.lookYaw,l.headRot[2]*curl];
 if(neural){
  // Pitch about the face's lateral axis in its authored rest frame.
  const target=Math.min(.32,Math.max(0,lookUp));
  const old=cat.lookUp||0;
  cat.lookUp=live?old+(target-old)*(1-Math.exp(-7*dt)):target;
  headRotation[0]-=cat.lookUp*Math.cos(EMY_FACE_YAW);
  headRotation[2]+=cat.lookUp*Math.sin(EMY_FACE_YAW);
 }
 const blink=l.sleep||cat.age%4.6>4.42||(mode==='purr'&&Math.sin(phase*2.8)>.15),eyes=blink?.035:mode==='purr'?.65:1+.43*fear;
 if(drink){
  const lap=Math.min(1,Math.max(0,drink.amount));
  headRotation[0]+=.40*lap;
  l.body[1]-=.029*lap;l.head[1]-=.048*lap;l.head[2]+=.021*lap;
  for(const [key,leg] of Object.entries(l.legs))if(key.startsWith('front')){
   leg.hip[1]-=.050*lap;leg.knee[1]-=.022*lap;
  }
 }
 const visualLandmarks=neural?emyNeuralLandmarks(l,headRotation,rotateEmy):l,headPosition=visualLandmarks.head;
 if(drink){
  const dx=drink.target.x-cat.x,dz=drink.target.z-cat.z,c=Math.cos(cat.yaw),s=Math.sin(cat.yaw);
  const mouth=rotateEmy(EMY_NEURAL_BIND.mouth,...headRotation);
  const goal=[(dx*c-dz*s)/size,(drink.target.y-cat.y)/size,(dx*s+dz*c)/size];
  const reach=goal.map((v,k)=>v-mouth[k]-headPosition[k]);
  const amount=Math.min(1,.105/Math.max(.0001,Math.hypot(...reach)))*Math.max(0,Math.min(1,drink.amount));
  for(let k=0;k<3;k++)headPosition[k]+=reach[k]*amount;
 }
 // The two irises share one damped gaze target. The small shift moves the
 // painted eye region with its pigment; the outer eyelid stays anchored.
 const eyeClock=cat.parts[0].box.id.startsWith('grey-cat')?1.73:0;
 const fixation=!l.sleep&&!l.groom&&!leap&&!drink;
 const bearing=lookBearing??headYaw;
 const glance=fixation&&!reduced?.11*Math.sin((phase+eyeClock)*.88)**9:0;
 const earAim=Math.max(-.62,Math.min(.62,cat.earTurn||0));
 const earFold=Math.max(0,Math.min(1,cat.earFlatten||0));
 const earEase=live&&!reduced?1-Math.exp(-dt*(earFold>.35?19:11)):1;
 const outer=cat.megaEars??={turn:earAim,fold:earFold};
 outer.turn+=(earAim-outer.turn)*earEase;outer.fold+=(earFold-outer.fold)*earEase;
 const listen=fixation&&!reduced&&!walking&&mode==='idle'&&fear<.15;
 const twitchTime=(phase+eyeClock)%6.9;
 const twitch=listen&&twitchTime<.38?.065*Math.sin(Math.PI*twitchTime/.38)**2:0;
 const eyeTarget=fixation?Math.max(-1,Math.min(1,Math.sin(bearing)*.85+glance)):0;
 const eyeEase=live?1-Math.exp(-16*dt):1;
 cat.megaGaze=(cat.megaGaze??eyeTarget)+(eyeTarget-(cat.megaGaze??eyeTarget))*eyeEase;
 const root=p=>{const v=rotateEmy(p,0,cat.yaw,0);return [cat.x+size*v[0],cat.y+size*v[1],cat.z+size*v[2]];};
 for(const part of cat.parts){
  const {box,joint,base}=part;let p=[...base],rot=[0,0,box.emySpec.roll||0],scale=[1,1,1];
  const turn=outer.turn,alarm=Math.min(1,Math.max(0,cat.alarm||0)),flatten=outer.fold;
  if(part.id==='head'&&(box.earTurn!==turn||box.earFlatten!==flatten)){box.earTurn=turn;box.earFlatten=flatten;box.emyRevision=(box.emyRevision||0)+1;}
  if(joint==='eye'&&box.emissive!==!!cat.darkEyes){box.emissive=!!cat.darkEyes;box.emyRevision=(box.emyRevision||0)+1;}
  if(joint==='skin'){
   if(box.bristle!==alarm){box.bristle=alarm;box.emyRevision=(box.emyRevision||0)+1;}
   if(!neural)scale=[1+.32*alarm,1+.22*alarm,1+.035*alarm];
   else{
    const closed=emyBlink(cat.age,mode,phase,l.sleep,eyeClock,fear),glow=Number(!!cat.darkEyes),open=1+(.12*fear-(mode==='purr'?.14:0))*(1-closed);
    const onTreads=!!stair&&live;
    if(box.emyOnTreads!==onTreads){box.emyOnTreads=onTreads;box.emyRevision=(box.emyRevision||0)+1;}
    if(box.emyClosed!==closed||box.emyGlow!==glow||box.emyOpen!==open||box.megaGaze!==cat.megaGaze){
     box.megaGaze=cat.megaGaze;
     box.emyClosed=closed;box.emyGlow=glow;box.emyOpen=open;box.emyRevision=(box.emyRevision||0)+1;
    }
   }
   p=[0,0,0];
   const next=neural?emyNeuralFrames(visualLandmarks,headRotation,{turn,flatten,alarm,twitch,mode,phase:reduced?0:phase,tailState:box.megaTail??={},dt:live&&!reduced&&distance<=.45?dt:null},rotateEmy,tailPoint):emySkinFrames(l,rotateEmy);
   const old=box.emySkinFrames;
   if(!old||next.some((f,i)=>f.some((v,k)=>Math.abs(v-old[i][k])>1e-6))){
    const amount=live?skinBlend:blend;
    box.emySkinFrames=old&&amount<1?next.map((f,i)=>{
     const leg=walking&&i>=5&&i<EMY_SKIN_BONES.length;
     return blendFrame(old[i],f,leg&&!(cat.megaSettle>0)?Math.max(amount,walkBlend):amount,framePivots[i]);
    }):next;
    box.emyRevision=(box.emyRevision||0)+1;
   }
  }else if(['head','eye','lid','tongue'].includes(joint)){
   p=rotateEmy(base,...headRotation).map((v,i)=>v+headPosition[i]);rot=[...headRotation];rot[2]+=box.emySpec.roll||0;
   if(part.id.startsWith('concha')){rot[1]+=turn;rot[0]+=.35*flatten;rot[2]+=(base[0]<0?1:-1)*.18*flatten;}
   if(joint==='eye')scale=blink?[.001,.001,.001]:[1,eyes,1];
   if(joint==='lid')scale=blink?[1,1,1]:[.001,.001,.001];
   if(joint==='tongue'){
    if(neural)rot[1]+=EMY_FACE_YAW;
    const lick=Math.sin(phase*6.4);
    const show=drink?Math.max(.01,drink.lick*drink.amount):l.groom?(neural?Math.max(.01,smoothEmy((lick-.1)/.48)):lick>.10?1:.01):.01;
    scale=show>.01?[show,show*(.65+.35*lick),show]:[.01,.01,.01];
   }
  }else if(joint==='body-fur'){
   const local=base.map((v,i)=>v-[0,.31,-.12][i]);const pitch=l.sleep?.12:l.stretch?.25:l.sit?-.65:0;
   p=rotateEmy(local,pitch,0,0).map((v,i)=>v+l.body[i]);rot[0]=pitch;
  }else if(joint==='chest-fur'){
   const center=l.sleep?[.09,.17,.12]:l.stretch?[0,.18,.26]:l.sit?[0,.40,.12]:[0,.35,.22];
   p=base.map((v,i)=>v-[0,.35,.22][i]+center[i]);if(l.sleep)scale=[.9,.6,.9];
  }else if(joint==='body'){
   p=l.body;rot[0]=l.sleep?.12:l.stretch?.25:l.sit?-.65:0;
   scale=l.sleep?[1.1,.78,1.03]:l.stretch?[1,.88,1.22]:[1,1,1];
  }else if(joint==='pelvis')p=l.sleep?[-.055,.16,-.27]:l.stretch?[0,.34,-.33]:l.sit?[0,.16,-.26]:[0,.29,-.31];
  else if(joint==='shoulders')p=l.sleep?[.04,.17,.04]:l.stretch?[0,.20,.19]:l.sit?[0,.40,.06]:[0,.35,.09];
  else if(joint==='neck'||joint==='chest'){
   const chest=joint==='chest';p=l.sleep?[.09,.17,.12]:l.stretch?[0,chest?.18:.22,.26]:l.sit?[0,chest?.40:.49,.12]:base;
   if(l.sleep)scale=[.9,.65,.9];
  }else if(joint==='tail'){
   p=[0,0,0];
   const tailMode=alarm>.28?'alert':mode;
   const key=tailMode+':'+(['sleep','crouch'].includes(tailMode)||reduced?0:Math.floor(phase*(['sit','groom'].includes(tailMode)?8:12)))+':'+alarm;
   if(box.emyTailMode!==tailMode){box.emyTailMode=tailMode;box.emyTailBlend=1;}
   if(key!==box.emyTailKey||box.emyTailBlend>.002){
   box.emyTailKey=key;box.emyTailBlend*=1-blend;box.emyTailRevision=(box.emyTailRevision||0)+1;
   const next=emyTailSurface(tailMode,reduced?0:phase,box.emySpec.fibres,alarm),old=box.emyTailMesh;
   if(old&&blend<1){for(let i=0;i<next.vertices.length;i+=16){for(let k=0;k<3;k++)next.vertices[i+k]=old.vertices[i+k]+(next.vertices[i+k]-old.vertices[i+k])*blend;}}
   box.emyTailMesh=next;
   }
  }else{
   const key=joint.replace(/-(upper|lower|paw|toe|joint)$/,''),leg=l.legs[key];
   if(leg){
    if(joint.endsWith('joint')){p=[...leg.knee];}
    else if(joint.endsWith('upper')||joint.endsWith('lower')){
     const upper=joint.endsWith('upper'),a=upper?leg.hip:leg.knee,b=upper?leg.knee:leg.paw;
     p=lerp(a,b,.5);const d=b.map((v,i)=>v-a[i]);scale[1]=Math.hypot(...d);
     // Ellipsoid's local Y aligns with this skeletal segment.
     rot=[Math.atan2(d[2],d[1]),0,-Math.atan2(d[0],Math.hypot(d[1],d[2]))];
    }else{p=[...leg.paw];if(joint.endsWith('toe')){p[2]+=.045;}}
   }
  }
  // Toe offsets retain the original spacing, without affecting the foot rig.
  if(joint.endsWith('-toe')){const side=joint.includes('-1')?-1:1;p[0]=l.legs[joint.slice(0,-4)].paw[0]+base[0]-side*.10;}
  if(neural)scale=scale.map(v=>v*size);
  const desired={pos:root(p),rot:[rot[0],rot[1]+cat.yaw,rot[2]],scale};
  const old=box.emyPose;
  box.emyPose=blend<1?{pos:lerp(old.pos,desired.pos,blend),rot:lerp(old.rot,desired.rot,blend),scale:lerp(old.scale,desired.scale,blend)}:desired;
  // Yaw wraps at ±pi. Blend across the seam without spinning the face or tail.
  if(blend<1){
   const turn=desired.rot[1]-old.rot[1];
   box.emyPose.rot[1]=old.rot[1]+Math.atan2(Math.sin(turn),Math.cos(turn))*blend;
  }
  if(neural&&(joint==='head'||joint==='eye'||joint==='tongue')){
   // Use the same blended bone and root that the coat writer renders. A
   // second smoothing pass on a mouth marker lets a carried ring trail it.
   const coat=cat.parts[0].box;
   const frame=coat.emySkinFrames[EMY_SKIN_BONES.length];
   const bind=base.map((v,k)=>v+EMY_NEURAL_BIND.head[k]);
   const rootPose=coat.emyPose;
   const local=bind.map((_,k)=>(frame[k]*bind[0]+frame[k+3]*bind[1]+
    frame[k+6]*bind[2]+frame[k+9])*rootPose.scale[k]);
   box.emyPose.pos=rotateEmy(local,...rootPose.rot).map((v,k)=>v+rootPose.pos[k]);
   if(part.id==='philtrum'){
    const forward=rotateEmy(frame.slice(6,9),...rootPose.rot);
    box.muzzleYaw=Math.hypot(forward[0],forward[2])>.0001?
     Math.atan2(forward[0],forward[2]):rootPose.rot[1];
   }
  }
  if(['pos','rot','scale'].some(key=>box.emyPose[key].some((v,i)=>Math.abs(v-old[key][i])>1e-6)))box.emyRevision=(box.emyRevision||0)+1;
  [box.x,box.y,box.z]=box.emyPose.pos;[box.pitch,box.yaw,box.roll]=box.emyPose.rot;
  const spec=box.emySpec;box.w=spec.w*scale[0];box.h=joint==='tail'?.01:spec.h*scale[1];box.d=spec.d*scale[2];
  // Skin vertices are in skeleton space. Keep its broad-phase box above the
  // floor while the independent pose origin stays at the skeleton root.
  if(joint==='skin'){box.h=spec.h*size;box.y=cat.y+box.h/2;}
 }
 // Expose contacts in actor-local game units for petting and planted paws.
 if(neural){
  for(const point of [visualLandmarks.head,...Object.values(visualLandmarks.legs).flatMap(leg=>[leg.hip,leg.knee,leg.paw])]){
   for(let i=0;i<3;i++)point[i]*=size;
  }
  visualLandmarks.body=visualLandmarks.body.map(v=>v*size);
 }
 cat.landmarks=visualLandmarks;cat.visualMode=mode;
}
export function emyLookElevation(cat,player){
 const range=Math.hypot(player.x-cat.x,player.z-cat.z);
 const rise=(player.y??cat.y)+(player.eye??1.63)-cat.y-EMY_NEURAL_BIND.head[1]*EMY_NEURAL_SCALE;
 return .40*Math.atan2(rise,Math.max(.25,range));
}
export const EMY_UPSTAIRS_ROUTE=Object.freeze([{x:6.05,z:8.4},{x:6.65,z:6.8},{x:5.85,z:5.4},{x:6.4,z:3.9},{x:5.65,z:2.5}]);
export function installUpstairsEmy(add,floor=3.15,{neural=false}={}){
 const cat={parts:installEmyModel(add,{neural}),age:0,x:6.05,y:floor,z:8.4,yaw:Math.PI,waypoint:1,direction:1,phase:'walk',phaseAge:0,cycle:0,reaction:0,hidden:false};
 poseEmy(cat);return cat;
}
export function petEmy(cat){if(cat.hidden)return false;cat.reaction=3.4;cat.phase='purr';cat.phaseAge=0;return true;}
export function updateUpstairsEmy(cat,delta,{player,blocked=()=>false,reduced=false,hidden=false}={}){
 const dt=Number.isFinite(delta)?Math.max(0,Math.min(.1,delta)):0;
 cat.hidden=hidden;
 for(const {box} of cat.parts)box.hiddenGeometry=hidden;
 if(hidden)return;
 cat.age+=dt;cat.phaseAge+=dt;
 const near=player&&Math.abs(player.y-cat.y)<.6&&Math.hypot(player.x-cat.x,player.z-cat.z)<1.4;
 let walking=false;
 if(cat.reaction>0){cat.reaction=Math.max(0,cat.reaction-dt);cat.phase='purr';if(!cat.reaction){cat.phase='walk';cat.phaseAge=0;}}
 else if(cat.phase==='walk'){
  const goal=EMY_UPSTAIRS_ROUTE[cat.waypoint],dx=goal.x-cat.x,dz=goal.z-cat.z,d=Math.hypot(dx,dz);
  if(d<.07){cat.phase=['sit','groom','stretch','sleep'][cat.cycle++%4];cat.phaseAge=0;}
  else if(!near){
   const step=Math.min(d,.38*dt),nx=cat.x+dx/d*step,nz=cat.z+dz/d*step;
   if(!blocked(nx,cat.y,nz,.24,.72)){cat.x=nx;cat.z=nz;cat.yaw=Math.atan2(dx,dz);walking=true;}
   else{cat.phase='sit';cat.phaseAge=0;cat.direction*=-1;}
  }
 }else if(cat.phaseAge>(cat.phase==='sleep'?6:3.8)){
  if(cat.waypoint===EMY_UPSTAIRS_ROUTE.length-1)cat.direction=-1;
  if(cat.waypoint===0)cat.direction=1;
  cat.waypoint=Math.max(0,Math.min(EMY_UPSTAIRS_ROUTE.length-1,cat.waypoint+cat.direction));cat.phase='walk';cat.phaseAge=0;
 }
 const faceYaw=cat.parts[0]?.box.emySpec.neural?EMY_FACE_YAW:0;
 let headYaw=near?Math.atan2(player.x-cat.x,player.z-cat.z)-cat.yaw-faceYaw:0;
 headYaw=Math.atan2(Math.sin(headYaw),Math.cos(headYaw));
 const lookBearing=cat.parts[0]?.box.emySpec.neural?headYaw:null;
 if(lookBearing===null)headYaw=Math.max(-.65,Math.min(.65,headYaw));
 poseEmy(cat,{walking,reduced,mode:cat.phase,phase:cat.age,headYaw,lookBearing,lookUp:near&&!['sleep','groom','stretch'].includes(cat.phase)?emyLookElevation(cat,player):0,dt,blend:1-Math.exp(-dt*10)});
}
