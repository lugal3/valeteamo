import {solveLeg} from './joints.js';
import {rotateEmy} from './emy-surface.js';
import {EMY_REST} from './assets/emy/rest.js';
import {EMY_SKIN_REST, emyRetarget, emySegmentMatrix, emySkinFrames, emySkinMatrix} from './emy-sculpt.js';

const clamp = x => Math.max(0,Math.min(1,x));
const smooth = (a,b,x) => {
 const t=clamp((x-a)/(b-a));
 return t*t*(3-2*t);
};
const unit = [1,1,1];
// Gameplay tracks targets relative to the measured facial axis in rest space.
export const EMY_FACE_YAW=EMY_REST.restFaceYaw;
export const EMY_NEURAL_SCALE=1.13;
const faceVector=v=>rotateEmy(v,0,EMY_FACE_YAW,0);
const attachment=v=>rotateEmy(v,0,EMY_REST.attachmentYaw,0);
const legacyHead = [0,.52,.26];

// Measured in the approved mesh's coordinate system. The four paws have
// distinct bind points even though they use the same four legacy leg chains.
export const EMY_NEURAL_BIND = {
 centers:[[.004,.265,.011],[-.023,.262,-.112],[.010,.313,.173],[.012,.375,.252],[.012,.305,.297]],
 legs:{
  'front-1':{hip:[-.075,.306,.227],knee:[-.065,.151,.257],paw:[-.030,.027,.345]},
  front1:{hip:[.083,.308,.174],knee:[.088,.153,.211],paw:[.089,.027,.266]},
  'hind-1':{hip:[-.080,.268,-.103],knee:[-.086,.135,-.071],paw:[-.082,.027,-.075]},
  hind1:{hip:[.074,.274,-.072],knee:[.080,.141,-.019],paw:[.073,.027,.023]},
 },
 head:EMY_REST.head,
 mouth:attachment(EMY_REST.mouthOffset),
 tongue:attachment(EMY_REST.tongueOffset),
};
const eyesInSource = EMY_REST.eyeCentersInScan;
export const EMY_EYE_OFFSETS=eyesInSource.map(center=>
 rotateEmy(center.map((v,k)=>v-EMY_REST.scanHead[k]),0,EMY_REST.attachmentYaw-EMY_REST.scanFaceYaw,0));
const earBind = EMY_REST.earOffsets.map(offset=>
 attachment(offset).map((v,k)=>v+EMY_NEURAL_BIND.head[k]));
export const tailBind = [
 [-.021,.280,-.110],[-.019,.214,-.162],[-.011,.161,-.213],[-.006,.132,-.265],
 [.009,.126,-.317],[.024,.117,-.369],[.052,.105,-.420],[.073,.089,-.470],
];
const tailSegments = tailBind.length-1;
export const framePivots=[
 ...EMY_NEURAL_BIND.centers,
 ...Object.values(EMY_NEURAL_BIND.legs).flatMap(leg=>[leg.hip,leg.knee,leg.paw]),
 EMY_NEURAL_BIND.head,...earBind,...tailBind
];
export function emyNeuralLandmarks(pose,rotation,rotate){
 const legs={};
 for(const [key,leg] of Object.entries(pose.legs)){
  const rest=EMY_SKIN_REST.legs[key],bind=EMY_NEURAL_BIND.legs[key];
  const posed=legs[key]={
   hip:emyRetarget(leg.hip,rest.hip,bind.hip),
   knee:emyRetarget(leg.knee,rest.knee,bind.knee),
   paw:emyRetarget(leg.paw,rest.paw,bind.paw),
  };
  if(pose.sleep){
   // Fold around the actual short, staggered Mega bind rather than moving
   // the old long-legged skeleton through the chest and across opposite paws.
   const front=key.startsWith('front'),{hip,knee,paw}=posed;
   hip[0]=bind.hip[0]*.92;hip[1]=front?.158:.137;hip[2]=bind.hip[2]+(front?-.015:.018);
   paw[0]=bind.paw[0]*.92;paw[1]=bind.paw[1];paw[2]=hip[2]+(front?.070:.045);
   knee[0]=(hip[0]+paw[0])*.5;knee[1]=.080;knee[2]=(hip[2]+paw[2])*.5+(front?-.065:.065);
  }
  if(key.startsWith('hind')&&pose.sit&&!pose.sleep){
   // The sculpt already has staggered hind feet. Fold each paw beneath
   // its own hip and keep the hock-to-pad length of the source animal.
   const {hip,knee,paw}=posed;
   paw[2]=hip[2]+.36*(bind.paw[2]-bind.hip[2])+.014;
   const lower=Math.hypot(...bind.paw.map((v,i)=>v-bind.knee[i]));
   const dy=knee[1]-paw[1],dx=knee[0]-paw[0];
   knee[2]=paw[2]-Math.sqrt(Math.max(0,lower*lower-dx*dx-dy*dy));
  }
 }
 const head=emyRetarget(pose.head,legacyHead,EMY_NEURAL_BIND.head);
 // The longer reconstructed ruff needs more clearance from the shoulders
 // when the cat sits back or lifts a paw.
 if(pose.sit){head[1]-=.012;head[2]+=.044;}
 if(pose.sleep){
  // Keep the ruff resting in front of the folded forelegs in the curled pose.
  head[2]+=.018;head[1]+=.020;
 }
 // Copy the authored paw-to-mouth relationship when Emy licks her paw.
 // The generic stance offset would carry the staggered front paw past it.
 if(pose.groom){
  const oldMouth=rotate([0,-.063,.160],...rotation).map((v,k)=>v+pose.head[k]);
  const mouth=rotate(EMY_NEURAL_BIND.mouth,...rotation).map((v,k)=>v+head[k]);
  const lead=legs['front-1'];
  const paw=emyRetarget(pose.legs['front-1'].paw,oldMouth,mouth);
  lead.knee=lead.knee.map((v,k)=>v+(paw[k]-lead.paw[k])*.5);
  lead.paw=paw;
 }
 for(const [key,leg] of Object.entries(legs))solveLeg(leg,EMY_NEURAL_BIND.legs[key],key.startsWith('front'));
 return {...pose,head,legs};
}

export function emyNeuralFrames(l,rotation,{turn,flatten,alarm,twitch,mode,phase,tailState,dt},rotate,tailPoint){
 const frames=emySkinFrames(l,rotate,EMY_NEURAL_BIND),restHead=EMY_NEURAL_BIND.head,head=l.head;
 frames.push(emySkinMatrix(head,rotation,unit,restHead,rotate));
 for(const [side,hinge] of earBind.entries()){
  // First fold the ear in its own bind space, then carry it with the head.
  const local = [flatten*.43+(side===0?twitch*.35:0),turn*(side===0?1:.90)+(side===0?twitch:0),(side===0?1:-1)*flatten*.18];
  const columns=[[1,0,0],[0,1,0],[0,0,1]].map(axis=>{
   const inFace=rotate(axis,0,-EMY_FACE_YAW,0);
   return rotate(faceVector(rotate(inFace,...local)),...rotation);
  });
  const pivot=rotate(hinge.map((v,k)=>v-restHead[k]),...rotation).map((v,k)=>v+head[k]);
  frames.push([...columns.flat(),...pivot.map((v,k)=>v-columns[0][k]*hinge[0]-columns[1][k]*hinge[1]-columns[2][k]*hinge[2])]);
 }
 const alarmBlend=smooth(.14,.62,alarm);
 const tick=mode==='sleep'||mode==='crouch'?0:phase;
 const baseRoot=tailPoint(0,mode,tick),alertRoot=tailPoint(0,'alert',phase);
 const idleRoot=tailPoint(0,'idle',0),pelvis=frames[1],restRoot=tailBind[0];
 const posedRoot=restRoot.map((_,k)=>pelvis[k]*restRoot[0]+pelvis[k+3]*restRoot[1]+pelvis[k+6]*restRoot[2]+pelvis[k+9]);
 const amplitude=mode==='sleep'?.61:.77;
 const offsets=tailState.offsets??=new Float32Array((tailSegments+1)*3);
 const posed=tailBind.map((point,i)=>{
  const t=i/tailSegments,old=tailPoint(t,'idle',0),base=tailPoint(t,mode,tick);
  const alert=alarmBlend>0?tailPoint(t,'alert',phase):base;
  const follow=dt===null||!tailState.ready?1:1-Math.exp(-Math.max(0,dt)*(22-12*t*t));
  const pos=point.map((v,k)=>{
   const relaxed=base[k]-baseRoot[k],raised=alert[k]-alertRoot[k];
   const target=v-restRoot[k]+amplitude*(relaxed+(raised-relaxed)*alarmBlend-old[k]+idleRoot[k]);
   const at=i*3+k;
   offsets[at]+=(target-offsets[at])*follow;
   return posedRoot[k]+offsets[at];
  });
  if(l.stairLift)pos[1]+=(l.stairGrade??0)*(pos[2]-posedRoot[2])+l.stairLift*t*(l.stairGrade<0?1.5:1);
  // A rounded floor contact keeps neighbouring plume segments continuous.
  if(pos[1]<.085)pos[1]=.060+.005*Math.log1p(Math.exp((pos[1]-.060)/.005));
  return pos;
 });
 tailState.ready=true;
 for(let i=0;i<=tailSegments;i++){
  const a=i===tailSegments?i-1:i,b=a+1;
  frames.push(emySegmentMatrix(tailBind[a],tailBind[b],posed[a],posed[b],rotate));
 }
 return frames;
}
