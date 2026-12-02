import {HEIGHT,STAIR} from './house-layout.js';
import {ease} from './animations/pose-tools.js';
import {sampleMatchaFall,MATCHA_HIT,MATCHA_LAND,MATCHA_WAKE,MATCHA_STAND} from './matcha-knockout.js';
import {FACE_PARENTS,pursuerFacePose,pursuerShell} from './pursuer-face.js';

const HIP=.88,KNEE=.47,ANKLE=.06,SEGMENT=HIP-KNEE,SHOULDER=1.40,ELBOW=1.10;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const TAU=Math.PI*2,STRIDE=1.22,STANCE=.60;
export const BED_EXIT={x:2.69,y:HEIGHT,z:1.72,yaw:Math.PI/2};
export const RISE_SECONDS=2.25;

export function pursuerPieces(capture=false){
 const parts=[],add=(id,joint,x,y,z,w,h,d,color,extra={})=>parts.push({id,joint,x,y,z,w,h,d,color,solid:false,chibi:true,...extra});
 const round={shape:'round',smooth:true,segments:12,rings:8};
 const bevel={shape:'rounded-box',roundness:.24,segments:8,rings:5};
 const suit=[.23,.26,.32],lapel=[.31,.35,.42],pants=[.16,.18,.24],shirt=[.89,.88,.82];
 const skin=[.94,.79,.73],shade=[.66,.47,.45],hair=[.94,.94,.91],silver=[.70,.73,.77],tie=[.52,.13,.19];
 add('jacket','chest',0,1.21,0,.625,.62,.36,suit,bevel);
 add('shirt','chest',0,1.34,.168,.225,.28,.036,shirt,bevel);
 for(const side of [-1,1]){
  add('collar'+side,'chest',side*.059,1.44,.202,.081,.12,.028,shirt,{roll:side*.38});
  add('lapel'+side,'chest',side*.105,1.33,.201,.094,.31,.044,lapel,{...bevel,roll:side*.33});
  add('shoulder'+side,'arm'+side,side*.284,1.393,-.005,.182,.181,.245,suit,round);
  add('flap'+side,'chest',side*.17,1.068,.176,.136,.032,.026,lapel,bevel);
 }
 add('tie-knot','chest',0,1.408,.218,.063,.054,.03,tie,bevel);
 add('tie','chest',0,1.28,.213,.054,.216,.026,tie,{roll:.052});
 add('presidential-pin','chest',.148,1.378,.226,.032,.032,.013,[.83,.64,.29],round);
 add('pocket-square','chest',.193,1.276,.171,.084,.039,.052,shirt,{...bevel,roll:.11});
 add('pocket-welt','chest',.193,1.256,.195,.104,.023,.022,lapel,bevel);
 for(const y of [1.16,1.068,.985])add('button'+y,'chest',0,y,.182,.024,.024,.013,[.44,.43,.43],round);
 add('waist','hips',0,.94,0,.48,.21,.31,pants,bevel);
 add('neck','head',0,1.52,.007,.16,.18,.16,skin,round);
 add('face','head',0,1.687,0,.351,.414,.329,skin,round);
 add('jaw','head',0,1.605,.042,.285,.151,.251,skin,bevel);
 add('chin','head',0,1.560,.084,.23,.12,.166,skin,round);
 add('nose-bridge','head',0,1.692,.164,.062,.121,.072,skin,round);
 add('nose-tip','head',0,1.646,.196,.083,.057,.066,skin,round);
 add('mouth','head',0,1.590,.166,.106,.012,.019,[.42,.24,.27],round);
 add('hair-back','head',0,1.75,-.057,.348,.277,.254,silver,round);
 add('hair-top','head',-.009,1.861,-.011,.369,.128,.312,hair,{...round,roll:-.17});
 for(let n=0;n<5;n++)add('hair-part'+n,'head',-.137+n*.061,1.868+n*.006,.053,.094,.072,.231,n%2?hair:silver,{...round,roll:-.20,yaw:-.31});
 for(const side of [-1,1]){
  add('ear'+side,'head',side*.174,1.674,-.009,.073,.096,.067,skin,round);
  add('ear-fold'+side,'head',side*.181,1.672,.022,.030,.047,.012,shade,round);
  add('temple'+side,'head',side*.158,1.771,.022,.061,.151,.141,hair,round);
  add('eye-socket'+side,'head',side*.074,1.716,.151,.080,.040,.032,shade,round);
  add('eye-white'+side,'head',side*.074,1.715,.166,.065,.027,.020,[.93,.93,.90],round);
  add('iris'+side,'head',side*.072,1.715,.174,.029,.027,.013,[.23,.56,.89],round);
  add('pupil'+side,'head',side*.072,1.715,.183,.013,.018,.008,[.08,.14,.23],round);
  add('brow'+side,'head',side*.073,1.744,.162,.087,.024,.030,silver,{...round,roll:side*.22});
  add('eye-crease'+side,'head',side*.084,1.686,.157,.063,.009,.012,shade,{...round,roll:side*.15});
  add('cheek-crease'+side,'head',side*.059,1.611,.171,.010,.057,.014,shade,{...round,roll:side*-.33});
  const x=side*.321,leg=side*.136;
  add('upper-arm'+side,'arm'+side,x,1.26,0,.17,.33,.19,suit,bevel);
  add('sleeve'+side,'forearm'+side,x,.98,0,.154,.29,.165,suit,bevel);
  add('cuff'+side,'forearm'+side,x,.827,.013,.145,.054,.148,shirt,bevel);
  add('hand'+side,'forearm'+side,x,.762,.025,.128,.139,.14,skin,round);
  add('thigh'+side,'thigh'+side,leg,.674,0,.209,.43,.228,pants,bevel);
  add('shin'+side,'shin'+side,leg,.275,0,.172,.424,.179,pants,bevel);
  add('shoe'+side,'foot'+side,leg,.071,.060,.176,.142,.325,[.083,.082,.111],bevel);
  add('sole'+side,'foot'+side,leg,.025,.060,.182,.048,.333,[.06,.06,.08],bevel);
 }
 return pursuerShell(parts,capture);
}

function footfall(phase,amount){
 const reach=STRIDE*STANCE*.5*amount;
 if(phase<STANCE)return {z:reach*(1-2*phase/STANCE),lift:0,pitch:0};
 const t=(phase-STANCE)/(1-STANCE),curve=t*t*(3-2*t);
 return {z:reach*(2*curve-1),lift:Math.sin(Math.PI*t)*.16*amount,pitch:Math.sin(TAU*t)*.23*amount};
}

function stepOffset(actor,z){
 if(actor.x<STAIR.xMin||actor.x>STAIR.xMax||actor.z<STAIR.zTop||actor.z>STAIR.zBottom)return 0;
 const footZ=actor.z+z*Math.cos(actor.facing??actor.yaw);
 const along=clamp((STAIR.zBottom-footZ)/(STAIR.zBottom-STAIR.zTop),0,1)*16;
 const tread=Math.floor(along),edge=clamp((along-tread)/.19,0,1);
 return (tread+edge*edge*(3-2*edge))*HEIGHT/16-actor.y;
}

export function pursuerPose(actor,reduced=false){
 // Only the porch cinematic uses this overlay. Blend back to the exact
 // live actor pose before handoff; normal chase and capture stay unchanged.
 if(Number.isFinite(actor.finalePose)){
  const weight=clamp(actor.finalePose,0,1),hit=clamp(actor.finaleImpact||0,0,1);
  const baseActor={...actor,finalePose:undefined,finaleImpact:undefined,captureFace:undefined,captureReach:0};
  const base=pursuerPose(baseActor,reduced);
  if(weight<=0)return base;
  const performance=pursuerPose({...baseActor,captureFace:actor.captureFace,captureReach:Math.max(.001,actor.captureReach||0)},reduced);
  performance.chest.pitch-=.31*hit;
  performance.chest.roll=(performance.chest.roll||0)-.13*hit;
  performance.chest.z-=.08*hit;
  performance.head.pitch-=.26*hit;
  performance.head.roll=(performance.head.roll||0)+.18*hit;
  // One shoulder throws back first; the other reaches toward the impact.
  for(const side of [-1,1]){
   const arm=performance['arm'+side],forearm=performance['forearm'+side];
   const delta=side===-1?.54:-.32;
   const pitch=arm.pitch+delta*hit;
   arm.pitch=pitch;arm.roll=(arm.roll||0)+side*.21*hit;
   forearm.pitch=pitch-.26*(actor.captureReach||0)-.32*hit;
   forearm.y=arm.y+(SHOULDER-ELBOW)*(1-Math.cos(pitch));
   forearm.z=arm.z-(SHOULDER-ELBOW)*Math.sin(pitch);
  }
  const result={...base};
  for(const [name,pose] of Object.entries(performance)){
   const original=base[name];
   if(!original){result[name]=pose;continue;}
   const blended={...original};
   for(const key of new Set([...Object.keys(original),...Object.keys(pose)])){
    const neutral=key==='scale'?1:0,from=original[key]??neutral,to=pose[key]??neutral;
    blended[key]=from+(to-from)*weight;
   }
   result[name]=blended;
  }
  return result;
 }

 const amount=clamp((actor.speed??0)/1.42,0,1)*(reduced?.68:1);
 const phase=(actor.walk/STRIDE)%1,step=phase*TAU;
 const sway=Math.sin(step)*.037*amount;
 const turning=reduced?0:clamp((actor.turnRate||0)/4,-1,1);
 let hips=-.104*amount+Math.cos(2*step)*.022*amount;
 const feet=[-1,1].map(side=>{
  const cycle=(phase+(side===1?.5:0))%1,foot=footfall(cycle,amount);
  // A cinematic recoil translates the root backwards. Keep the supporting
  // foot planted until its own step, rather than sliding both feet together.
  if(actor.rescueStep!==undefined){
   const u=clamp(actor.rescueStep,0,1),span=clamp(actor.rescueDistance||0,0,.5);
   const first=side===(actor.rescueSide||1),s=ease(first?u/.64:(u-.36)/.64);
   foot.z=span*(ease(u)-s);foot.lift=(first?.10:.075)*Math.sin(Math.PI*s);foot.pitch=.11*Math.sin(TAU*s);
  }
  foot.lift+=stepOffset(actor,foot.z);
  const reach=Math.sqrt((2*SEGMENT)**2-foot.z**2);
  hips=Math.min(hips,ANKLE+foot.lift+reach-HIP);
  return {side,cycle,foot};
 });
 const hurry=['chase','rc-chase'].includes(actor.mode)?amount:0;
 const joints={hips:{y:hips},chest:{py:1.07,x:sway,y:hips,pitch:.06+hurry*.15,yaw:-Math.sin(step)*.11*amount,roll:sway*.8-turning*.046},
  head:{py:1.52,x:sway,y:hips-.005,z:.033+hurry*.065,yaw:reduced?0:Math.sin((actor.age??0)*(hurry?3.7:2.1))*(hurry?.065:.17),pitch:-.02-hurry*.07}};
 joints.head.yaw+=turning*.17;
 for(const side of [-1,1])joints['ko-cover'+side]={px:side*.074,py:1.730,pz:.140,scaleY:0,z:-.04};
 const settled=1-amount;
 if(actor.mode==='patrol-rest'){
  const breath=reduced?0:Math.sin(actor.age*2.2);
  joints.chest.pitch+=settled*(.07+breath*.016);
  joints.head.pitch+=settled*(.11+breath*.012);
 }else if(['investigate','trail-search','noise-investigate'].includes(actor.mode)&&!reduced){
  // During a last-seen search the existing neck/torso mesh scans the nearby
  // corners. No new geometry or extra WebGL draw calls on mobile.
  const searching=actor.mode==='trail-search';
  joints.head.yaw+=settled*Math.sin(actor.age*(searching?2.25:2.8))*(searching?.34:.21);
  joints.head.pitch+=settled*(searching?.07:.035);
  joints.chest.yaw+=settled*Math.sin(actor.age*1.15)*(searching?.075:.035);
 }
 for(const {side,cycle,foot} of feet){
  const dy=HIP+hips-ANKLE-foot.lift;
  const thigh=Math.atan2(foot.z,dy)+Math.acos(clamp(Math.hypot(foot.z,dy)/(2*SEGMENT),0,1));
  const kneeZ=Math.sin(thigh)*SEGMENT,kneeY=HIP+hips-Math.cos(thigh)*SEGMENT;
  const shin=Math.atan2(foot.z-kneeZ,kneeY-ANKLE-foot.lift);
  joints['thigh'+side]={py:HIP,x:sway,y:hips,pitch:-thigh};
  joints['shin'+side]={py:KNEE,x:sway,y:kneeY-KNEE,z:kneeZ,pitch:-shin};
  joints['foot'+side]={py:ANKLE,x:sway,y:foot.lift,z:foot.z,pitch:foot.pitch};
  const swing=Math.cos(TAU*cycle)*(.37+hurry*.18)*amount-.11*hurry;
  const shoulderZ=(side*-.037*Math.sin(step)+.033)*amount;
  joints['arm'+side]={py:SHOULDER,x:sway,y:hips,z:shoulderZ,pitch:swing};
  joints['forearm'+side]={py:ELBOW,x:sway,y:hips+(SHOULDER-ELBOW)*(1-Math.cos(swing)),z:shoulderZ-(SHOULDER-ELBOW)*Math.sin(swing),pitch:swing-.13-amount*.20-hurry*.35};
 }
 if(actor.doorReach>0&&!actor.captureReach&&actor.mode!=='stunned'){
  const t=clamp(actor.doorReach/.44,0,1),reach=reduced?.6:Math.sin(Math.PI*t)**.65;
  const side=1,pitch=-.28-1.05*reach;
  joints.chest.yaw+=.12*reach;joints.head.yaw+=.12*reach;
  joints['arm'+side]={py:SHOULDER,y:hips,pitch,roll:-.17*reach};
  joints['forearm'+side]={py:ELBOW,pitch:pitch-.46*reach,y:hips+(SHOULDER-ELBOW)*(1-Math.cos(pitch)),z:-(SHOULDER-ELBOW)*Math.sin(pitch)};
 }
 if(actor.captureReach){
  joints.chest.pitch=.12-.10*actor.captureLift;
  const {bite,jaw,twitch,pressure=0,strain=0}=actor.captureFace;
  // The torso yields as the jaw opens, leaving space behind the cavity.
  const drop=.116*jaw;
  joints.chest.y-=drop;
  joints.chest.z=-.043*jaw;
  joints.head.yaw=(twitch*.033-.058*pressure-.071*strain)*(1-bite);
  joints.head.pitch=.23-.23*actor.captureLift-.084*pressure+.056*strain+bite*.17;
  joints.head.roll=twitch*.028+.081*pressure-.053*strain;
  joints.head.z+=bite*.057+.028*strain;
  for(const side of [-1,1]){
   const pitch=-actor.captureReach*(1.08+.34*actor.captureLift+side*.09);
   joints['arm'+side]={py:SHOULDER,y:-drop,z:-.043*jaw,pitch,roll:side*.13*actor.captureReach};
   joints['forearm'+side]={py:ELBOW,pitch:pitch-.26*actor.captureReach,
    y:(SHOULDER-ELBOW)*(1-Math.cos(pitch))-drop,z:-(SHOULDER-ELBOW)*Math.sin(pitch)-.043*jaw};
  }
  pursuerFacePose(joints,actor.captureFace);
 }else if(actor.mode==='matcha-ko'){
  const motion=sampleMatchaFall(actor.matchaAge||0,actor.matchaFallLimit??1,reduced,!!actor.matchaWallCue,actor.matchaTravel??1),{fall,flail,reach,recovering,compact,armLag,legLag,headLag,splat,rise,brace,push}=motion;
  const breathing=motion.asleep&&!reduced?Math.sin(actor.age*2.1)*.016:0;
  const surprise=reach+splat*.7,closed=motion.asleep?1:fall*(1-rise),confused=recovering;
  for(const side of [-1,1]){
   joints['ko-lid'+side]={y:.008*surprise-.017*closed};
   joints['ko-lower-lid'+side]={y:.004*closed};
   joints['ko-eye'+side]={px:side*.074,py:1.714,pz:.123,scaleY:Math.max(.08,1-.92*closed)};
   joints['ko-cover'+side]={px:side*.074,py:1.730,pz:.140,scaleY:closed,z:-.04*(1-closed)};
   joints['ko-brow'+side]={px:side*.071,y:.019*surprise-.006*closed+.009*confused*(side===1?1:.35),roll:side*.09*surprise+.16*confused*(side===1?1:-.4),py:1.75};
  }
  const limp=fall,wobble=reduced?0:Math.sin((actor.matchaAge||0)*13)*recovering;
  const space=clamp(actor.matchaPoseSpace??1,0,1);
  // Local joint rotations. These are composed as a separate KO skeleton
  // below, so elbows/knees remain attached even at exaggerated angles.
  joints.hips={py:HIP,pitch:.12*fall-.12*splat-.22*push,roll:.06*limp-.08*brace};
  joints.chest={py:1.07,pitch:-.15*fall+.15*reach+.32*recovering-.16*splat+.36*push,y:breathing,roll:.10*limp+.13*wobble};
  joints.head={py:1.52,pitch:.20*fall-.16*reach+.23*recovering,roll:.12*fall+.24*headLag+.27*splat+.12*wobble,yaw:.16*recovering+(reduced?0:Math.sin((actor.matchaAge||0)*7)*.22*recovering)};
  for(const side of [-1,1]){
   const lag=armLag*(side===1?1.05:-.68),x=side*.321,leg=side*.136;
   joints['arm'+side]={px:x,py:SHOULDER,pitch:-1.1*reach-.12*fall+lag*.44-(side===1?.70:.20)*brace+.23*push-.65*splat+(side===1?-.38:.24)*limp,roll:side*(.12+(.66-compact*.52)*fall+.72*splat+.18*brace)+lag*.27};
   joints['forearm'+side]={px:x,py:ELBOW,pitch:-.45*reach-.24*fall-lag*.3-.65*splat-(side===1?1.05:.42)*brace-.27*push-(side===1?.48:.16)*limp,roll:side*.10*splat};
   const thigh=-fall*(.14+compact*.90)+recovering*.30-.42*splat-(side===1?.54:.22)*brace-.36*push+(side===1?-.36:.08)*limp+legLag*(side===1?.43:-.28);
   joints['thigh'+side]={px:leg,py:HIP,pitch:thigh,roll:side*(.07*fall+.20*splat)*(1-compact*.7)};
   joints['shin'+side]={px:leg,py:KNEE,pitch:.24*fall+compact*.65*fall+(side===1?.45:.09)*limp+.38*splat+.82*brace+.42*push};
   joints['foot'+side]={px:leg,py:ANKLE,pz:.02,pitch:-.18*fall+.12*splat};
   // Keep the same articulated hierarchy but tuck limbs into the body
   // when the physics probe cannot reserve the full comic pose.
   for(const joint of ['arm','forearm','thigh','shin','foot']){
    const j=joints[joint+side];for(const axis of ['pitch','roll','yaw'])if(Number.isFinite(j[axis]))j[axis]*=space;
   }
  }
  for(const name of ['hips','chest','head']){const j=joints[name];for(const axis of ['pitch','roll','yaw'])if(Number.isFinite(j[axis]))j[axis]*=.35+.65*space;}
  }else if(actor.mode==='stunned'){
  // Short, readable impact recoil. This animates existing bones only and
  // does not change pursuit position, collision capsules or face geometry.
  const strength=clamp((actor.stunned??0)/2,0,1);
  const recoil=Math.sin(strength*Math.PI*.8)*.08;
  joints.chest.pitch=-.21-.13*strength;
  joints.chest.z=-.055-.06*strength;
  joints.chest.roll=reduced?0:Math.sin((actor.age??0)*9)*.032*strength;
  joints.head.pitch=.20+.18*strength;
  joints.head.z=-recoil;
  joints.head.roll=reduced?0:Math.sin((actor.age??0)*11)*.06*strength;
  for(const side of [-1,1]){
   joints['arm'+side]={py:SHOULDER,pitch:-.45-.2*strength,roll:side*(.20+.08*strength)};
   joints['forearm'+side]={py:ELBOW,pitch:-.77-.12*strength,roll:side*.13};
  }
 }else if(actor.mode==='trapped'){
  // Frustrated rhythmic pounding and head turns, retained in low-motion mode.
  const beat=reduced?0:Math.max(0,Math.sin((actor.age||0)*4.2));
  joints.chest={...joints.chest,pitch:.08+beat*.08,roll:Math.sin((actor.age||0)*1.8)*.035};
  joints.head={...joints.head,pitch:-.12+beat*.045,yaw:reduced?0:Math.sin((actor.age||0)*1.6)*.22};
  for(const side of [-1,1]){
   joints['arm'+side]={py:SHOULDER,pitch:-1.05-beat*.4,roll:side*.17};
   joints['forearm'+side]={py:ELBOW,pitch:-1.32-beat*.5,roll:side*.14};
  }
 }
 // Emergency rescue uses the ordinary mesh, not the horror capture face.
 if(actor.rescueGrip!==undefined){
  const hold=clamp(actor.rescueGrip,0,1),hit=clamp(actor.rescueImpact||0,0,1),side=actor.rescueSide||1;
  joints.chest.pitch+=.16*hold-.22*hit;
  joints.chest.roll+=side*.12*hit;
  joints.head.pitch+=.18*hold-.20*hit;
  joints.head.yaw+=side*.24*hit;
  for(const sign of [-1,1]){
   const a=joints['arm'+sign],f=joints['forearm'+sign];
   if(a&&f){
    // Aim the two arms independently, then derive the elbow from the
    // transformed upper arm. Forearms are separate rigid mesh groups.
    a.px=sign*.321;a.pitch-=.92*hold;a.roll=(a.roll||0)+sign*(.06*hold+.20*hit);
    const reaction=sign===side?1:.45;
    a.pitch-=.26*hit*reaction;f.pitch-=.70*hold+.24*hit*reaction;
    f.px=sign*.321;f.roll=(f.roll||0)+sign*.15*hit;
    const {r,t}=jointMatrix(a),x=sign*.321;
    f.x=r[0]*x+r[1]*ELBOW+t[0]-x;
    f.y=r[3]*x+r[4]*ELBOW+t[1]-ELBOW;
    f.z=r[6]*x+r[7]*ELBOW+t[2];
   }
  }
 }
 return joints;
}

function jointMatrix({px=0,py=0,pz=0,x=0,y=0,z=0,pitch=0,yaw=0,roll=0,scale=1,scaleY=1}={}){
 const cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw),cr=Math.cos(roll),sr=Math.sin(roll);
 const r=[
  cr*cy+sr*sp*sy,-sr*cy+cr*sp*sy,cp*sy,
  sr*cp,cr*cp,-sp,
  -cr*sy+sr*sp*cy,sr*sy+cr*sp*cy,cp*cy
 ].map((n,i)=>n*scale*(i%3===1?scaleY:1));
 return {r,t:[
  px+x-(r[0]*px+r[1]*py+r[2]*pz),
  py+y-(r[3]*px+r[4]*py+r[5]*pz),
  pz+z-(r[6]*px+r[7]*py+r[8]*pz)
 ]};
}

function attachJoint(parent,child){
 const a=parent.r,b=child.r;
 return {
  r:a.map((_,i)=>{
   const row=i-i%3,col=i%3;
   return a[row]*b[col]+a[row+1]*b[col+3]+a[row+2]*b[col+6];
  }),
  t:parent.t.map((value,i)=>value+a[i*3]*child.t[0]+a[i*3+1]*child.t[1]+a[i*3+2]*child.t[2])
 };
}

export function pursuerGraspAnchor(actor,reduced){
 const pose=pursuerPose(actor,reduced),head=jointMatrix(pose.head);
 const jaw=attachJoint(head,jointMatrix(pose['face-jaw']));
 const c=Math.cos(actor.facing),s=Math.sin(actor.facing);
 return (x,y,z,lower)=>{
  const {r,t}=lower?jaw:head;
  const lx=r[0]*x+r[1]*y+r[2]*z+t[0],ly=r[3]*x+r[4]*y+r[5]*z+t[1];
  const lz=r[6]*x+r[7]*y+r[8]*z+t[2];
  return [actor.x+lx*c+lz*s,actor.y+ly,actor.z-lx*s+lz*c];
 };
}

function poseRigidRange(base,out,start,end,{r,t}){
 for(let i=start*16;i<end*16;i+=16){
  const x=base[i],y=base[i+1],z=base[i+2];
  out[i]=r[0]*x+r[1]*y+r[2]*z+t[0];
  out[i+1]=r[3]*x+r[4]*y+r[5]*z+t[1];
  out[i+2]=r[6]*x+r[7]*y+r[8]*z+t[2];
  for(let at=i+6;at<=i+13;at+=7){
   const a=base[at],b=base[at+1],d=base[at+2];
   out[at]=r[0]*a+r[1]*b+r[2]*d;
   out[at+1]=r[3]*a+r[4]*b+r[5]*d;
   out[at+2]=r[6]*a+r[7]*b+r[8]*d;
  }
 }
}

export function posePursuer(base,out,groups,actor,reduced=false,groundOffset=null){
 out.set(base);
 const inBed=['sleeping','lying-down','rising'].includes(actor.mode);
 const bedTime=actor.mode==='rising'?actor.bedTime:actor.mode==='lying-down'?RISE_SECONDS-actor.bedTime:0;
 const t=inBed?bedTime/RISE_SECONDS:1,sit=ease(t/.46),turn=ease((t-.32)/.36),stand=ease((t-.62)/.38);
 const ko=actor.mode==='matcha-ko',knockout=ko?sampleMatchaFall(actor.matchaAge||0,actor.matchaFallLimit??1,reduced,!!actor.matchaWallCue,actor.matchaTravel??1):null;
 const normalFacing=actor.facing??actor.yaw;
 const flightYaw=actor.matchaFallYaw??normalFacing,bodyYaw=actor.matchaBodyYaw??flightYaw;
 const koYaw=ko?flightYaw+Math.atan2(Math.sin(bodyYaw-flightYaw),Math.cos(bodyYaw-flightYaw))*ease(((actor.matchaAge||0)-MATCHA_HIT-.42)/.34):flightYaw;
 const facing=inBed?turn*BED_EXIT.yaw:ko?normalFacing+Math.atan2(Math.sin(koYaw-normalFacing),Math.cos(koYaw-normalFacing))*knockout.faceTurn:normalFacing,c=Math.cos(facing),s=Math.sin(facing);
 const pitchRoot=inBed?-(1-sit)*Math.PI/2:ko?knockout.angle:0,cpRoot=Math.cos(pitchRoot),spRoot=Math.sin(pitchRoot);
 const breath=actor.mode==='sleeping'&&!reduced?Math.sin(actor.age*2)*.009:0;
 const originX=inBed?1.76+.53*turn+.40*stand:actor.x;
 const originY=inBed?HEIGHT+.98-.10*stand+breath:actor.y+(knockout?.drop||0);
 const originZ=inBed?1.27+.45*turn:actor.z;
 // Compose fixed capture pieces once per joint instead of rotating
 // every position, normal and tangent through two matrices.
 const captureRoot=actor.captureFace&&!inBed?{r:[c,0,s,0,1,0,-s,0,c],t:[originX,originY,originZ]}:null;
 const pose=pursuerPose(inBed?{...actor,walk:0,speed:0}:actor,reduced);
 if(inBed){
  const thigh=-1.32*sit*(1-stand),lift=Math.sin(stand*Math.PI)*.10;
  const kneeY=HIP-Math.cos(thigh)*SEGMENT,kneeZ=-Math.sin(thigh)*SEGMENT;
  for(const side of [-1,1]){
   pose['thigh'+side]={py:HIP,pitch:thigh};
   pose['shin'+side]={py:KNEE,y:kneeY-KNEE,z:kneeZ,pitch:lift};
   pose['foot'+side]={py:ANKLE,y:kneeY-KNEE,z:kneeZ};
   pose['arm'+side]={py:SHOULDER,pitch:.22*sit*(1-stand),roll:side*.12*sit*(1-stand)};
   pose['forearm'+side]={py:ELBOW,pitch:-.13*stand-.45*sit*(1-stand)};
  }
  pose.head={py:1.52,pitch:-.02*stand+.16*sit*(1-stand),y:-.005*stand,z:.033*stand,yaw:pose.head.yaw*stand};
  pose.chest={py:1.07,pitch:.06*stand+.25*Math.sin(sit*Math.PI)*(1-stand)};
 }
 const matrices=new Map();
 function matrixFor(joint){
  if(!matrices.has(joint)){
   const local=jointMatrix(pose[joint]);
   let parent=joint.startsWith('ko-')?'head':FACE_PARENTS[joint];
   if(ko){
    if(joint==='chest')parent='hips';
    else if(joint==='head'||/^arm-?1$/.test(joint))parent='chest';
    else if(/^forearm-?1$/.test(joint))parent=joint.replace('forearm','arm');
    else if(/^thigh-?1$/.test(joint))parent='hips';
    else if(/^shin-?1$/.test(joint))parent=joint.replace('shin','thigh');
    else if(/^foot-?1$/.test(joint))parent=joint.replace('foot','shin');
   }
   matrices.set(joint,parent?attachJoint(matrixFor(parent),local):local);
  }
  return matrices.get(joint);
 }
 let lowest=Infinity;
 for(const {joint,start,end,flex,strain} of groups){
  const matrix=matrixFor(joint);
  const cheekPressure=strain?(actor.captureFace?.pressure||0)*(1-.74*(actor.captureFace?.left||0))*.015:0;
  if(captureRoot&&!flex&&!cheekPressure){
   poseRigidRange(base,out,start,end,attachJoint(captureRoot,matrix));
   continue;
  }
  const {r,t}=matrix;
  const tip=flex&&matrixFor(flex.joint);
  const flexLength=flex?flex.axis.reduce((n,v)=>n+v*v,0):1;
  const strandBow=(flex?.bow||0)*(actor.captureFace?.jaw||0)*(1-.45*(actor.captureFace?.bite||0));
  const attachment=flex?.release===undefined?1:1-ease(((actor.captureFace?.rupture||0)-flex.release)/.10);
  for(let i=start*16;i<end*16;i+=16){
   const weight=flex?clamp(flex.axis.reduce((n,v,k)=>n+v*(base[i+k]-flex.anchor[k]),0)/flexLength,0,1)*attachment:0;
   for(let pass=0;pass<3;pass++){
    const offset=pass===0?0:pass===1?6:13;
    const at=i+offset,position=offset===0;
    let a=base[at],b=base[at+1],d=base[at+2];
    if(position&&cheekPressure){
     // Tension is local to the patch of skin beside and below the eye.
     const load=cheekPressure*Math.max(0,1-Math.abs(a+.084)/.104)*Math.max(0,1-Math.abs(b-1.684)/.093);
     a+=base[at+6]*load;b+=base[at+7]*load*.51;d+=base[at+8]*load;
    }
    let lx=r[0]*a+r[1]*b+r[2]*d+(position?t[0]:0);
    let ly=r[3]*a+r[4]*b+r[5]*d+(position?t[1]-(inBed?HIP:0):0);
    let lz=r[6]*a+r[7]*b+r[8]*d+(position?t[2]:0);
    if(weight){
     lx+=(tip.r[0]*a+tip.r[1]*b+tip.r[2]*d+(position?tip.t[0]:0)-lx)*weight;
     ly+=(tip.r[3]*a+tip.r[4]*b+tip.r[5]*d+(position?tip.t[1]:0)-ly)*weight;
     lz+=(tip.r[6]*a+tip.r[7]*b+tip.r[8]*d+(position?tip.t[2]:0)-lz)*weight;
     if(position&&strandBow){
      const middle=4*weight*(1-weight);
      lx+=strandBow*middle;
      ly-=Math.abs(strandBow)*middle*.62;
     }
    }
    const zRot=ly*spRoot+lz*cpRoot;
    out[at]=lx*c+zRot*s+(position?originX:0);
    out[at+1]=ly*cpRoot-lz*spRoot+(position?originY:0);
    out[at+2]=-lx*s+zRot*c+(position?originZ:0);
    if(ko&&position)lowest=Math.min(lowest,out[at+1]);
   }
  }
 }
 if(ko&&Number.isFinite(lowest)){
  // Resolve ground contact from the articulated geometry, not from a
  // fixed root height. Use the same model function for the shadow caster.
  const age=actor.matchaAge||0,settle=ease((age-(MATCHA_LAND-.28))/.28)*(1-ease((age-MATCHA_WAKE)/(MATCHA_STAND-MATCHA_WAKE)));
  const gap=actor.y+.006-lowest,offset=Number.isFinite(groundOffset)?groundOffset:gap>0?gap:gap*settle;
  if(Math.abs(offset)>1e-5)for(const {start,end} of groups)for(let i=start*16;i<end*16;i+=16)out[i+1]+=offset;
  return offset;
 }
 return 0;
}

// Low-cost body probes, sharing the visible rig and its world transform.
// Each sample represents a small sphere; unlike the root capsule this
// detects a hand, elbow, shoe or head entering nearby geometry.
const KO_PROBES=[];
function koProbe(joint,x,y,z,r){KO_PROBES.push({joint,x,y,z,r});}
for(const y of [1.01,1.21,1.42])for(const x of [-.18,0,.18])koProbe('chest',x,y,0,.145);
for(const y of [1.60,1.76,1.86])koProbe('head',0,y,0,.17);
koProbe('hips',0,.94,0,.19);
for(const side of [-1,1]){
 const x=side*.321,l=side*.136;
 for(const y of [1.39,1.26,1.12])koProbe('arm'+side,x,y,0,.10);
 for(const y of [1.08,.94,.79])koProbe('forearm'+side,x,y,.015,.09);
 for(const y of [.83,.67,.49])koProbe('thigh'+side,l,y,0,.115);
 for(const y of [.46,.28,.075])koProbe('shin'+side,l,y,0,.095);
 for(const z of [-.06,.06,.18])koProbe('foot'+side,l,.07,z,.075);
}
const KO_PROBE_BASE=new Float32Array(KO_PROBES.length*16),KO_PROBE_OUT=new Float32Array(KO_PROBE_BASE.length);
const KO_PROBE_GROUPS=KO_PROBES.map(({joint,x,y,z},i)=>{KO_PROBE_BASE.set([x,y,z],i*16);return {joint,start:i,end:i+1};});
export function visitMatchaBody(actor,visit,reduced=false){
 // Probe centers alone would produce a different floor correction. Use
 // the lowest sphere surface to approximate the visible rig's support.
 posePursuer(KO_PROBE_BASE,KO_PROBE_OUT,KO_PROBE_GROUPS,actor,reduced,0);
 let lowest=Infinity;
 for(let i=0;i<KO_PROBES.length;i++)lowest=Math.min(lowest,KO_PROBE_OUT[i*16+1]-KO_PROBES[i].r);
 const age=actor.matchaAge||0,settle=ease((age-(MATCHA_LAND-.28))/.28)*(1-ease((age-MATCHA_WAKE)/(MATCHA_STAND-MATCHA_WAKE)));
 const gap=actor.y+.006-lowest,offset=gap>0?gap:gap*settle;
 for(let i=0;i<KO_PROBES.length;i++){const at=i*16;if(visit(KO_PROBE_OUT[at],KO_PROBE_OUT[at+1]+offset,KO_PROBE_OUT[at+2],KO_PROBES[i].r,KO_PROBES[i].joint)===false)return false;}
 return true;
}
