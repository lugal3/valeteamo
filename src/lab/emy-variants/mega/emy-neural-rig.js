import {solveLeg} from './joints.js';
import {rotateEmy} from './emy-surface.js';
import {EMY_NEURAL,EMY_REST} from './assets/emy/neural-bind.js';
import {EMY_SKIN_BONES, EMY_SKIN_REST, emyRetarget, emySegmentMatrix, emySkinFrames, emySkinMatrix, emySkinWeights, normalizeEmyWeights} from './emy-sculpt.js';

const clamp = x => Math.max(0,Math.min(1,x));
const smooth = (a,b,x) => {
 const t=clamp((x-a)/(b-a));
 return t*t*(3-2*t);
};
const unit = [1,1,1];
const headBone = EMY_SKIN_BONES.length, firstEar = headBone+1, firstTail = firstEar+2;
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
const eyeMidpoint=eyesInSource[0].map((v,k)=>(v+eyesInSource[1][k])*.5);
const eyeLine=eyesInSource[1].map((v,k)=>v-eyesInSource[0][k]);
const eyeWidth=Math.hypot(eyeLine[0],eyeLine[2]);
const eyeRight=[eyeLine[0]/eyeWidth,eyeLine[2]/eyeWidth];
export const EMY_EYE_OFFSETS=eyesInSource.map(center=>
 rotateEmy(center.map((v,k)=>v-EMY_REST.scanHead[k]),0,EMY_REST.attachmentYaw-EMY_REST.scanFaceYaw,0));
const earBind = EMY_REST.earOffsets.map(offset=>
 attachment(offset).map((v,k)=>v+EMY_NEURAL_BIND.head[k]));
const tailBind = [
 [-.021,.280,-.110],[-.019,.214,-.162],[-.011,.161,-.213],[-.006,.132,-.265],
 [.009,.126,-.317],[.024,.117,-.369],[.052,.105,-.420],[.073,.089,-.470],
];
const tailSegments = tailBind.length-1;
export const framePivots=[
 ...EMY_NEURAL_BIND.centers,
 ...Object.values(EMY_NEURAL_BIND.legs).flatMap(leg=>[leg.hip,leg.knee,leg.paw]),
 EMY_NEURAL_BIND.head,...earBind,...tailBind
];
// Unpack once for the upstairs and finale actors; their poses live on their boxes.
let sharedMesh;
export function emyNeuralSurface(){
 if(sharedMesh)return sharedMesh;
 const decoded = data => Uint8Array.from(atob(data),ch=>ch.charCodeAt(0)).buffer;
 const source=new Float32Array(decoded(EMY_NEURAL.attributes));
 const reference=new Float32Array(decoded(EMY_NEURAL.skinReference));
 const indices=new Uint16Array(decoded(EMY_NEURAL.indices));
 const count=source.length/8;
 const vertices=new Float32Array(count*16),skin=new Float32Array(count*8),eye=new Float32Array(count*4);
 const head=EMY_REST.scanHead;
 const missingNormals=new Set();
 for(let i=0;i<count;i++){
  const j=i*8;
  const p=[source[j],source[j+1],source[j+2]],n=[source[j+3],source[j+4],source[j+5]];
  const original=[reference[i*3],reference[i*3+1],reference[i*3+2]];
  const [x,y,z]=original;
  const fromHead=original.map((v,k)=>v-head[k]);
  const radial=Math.hypot(fromHead[0],fromHead[2]);
  const facing=fromHead[0]*Math.sin(EMY_REST.scanFaceYaw)+fromHead[2]*Math.cos(EMY_REST.scanFaceYaw);
  const chin=smooth(.018,.075,facing)*smooth(.332,.402,y);
  const skull=smooth(.324,.444,y)*(1-smooth(.148,.223,radial));
  const headWeight=Math.max(chin*(1-smooth(.15,.204,radial)),skull);
  const faceSide=fromHead[0]*Math.cos(EMY_REST.scanFaceYaw)-fromHead[2]*Math.sin(EMY_REST.scanFaceYaw);
  if(Math.hypot(...n)<1e-6)missingNormals.add(i);
  const tailWeight=smooth(.117,.214,-z)*(1-smooth(.25,.322,y))*
   (1-smooth(.060,.132,Math.abs(x-tailBind[0][0]))*(1-smooth(.17,.26,-z)));
  const tailAt=clamp((-.110-z)/.360)*tailSegments;
  const tailFrom=Math.floor(tailAt),tailTo=Math.min(tailSegments,tailFrom+1),tailMix=tailAt-tailFrom;
  const earWeight=headWeight*smooth(.486,.553,y)*smooth(.032,.067,Math.abs(faceSide));
  // Hierarchical mixing reserves the remainder for neck and shoulders.
  const headShare=headWeight*(1-tailWeight),earShare=earWeight*(1-tailWeight);
  const weights=emySkinWeights(original,EMY_NEURAL_BIND);
  const influences=[];
  for(let k=0;k<8;k+=2)influences.push([weights[k],weights[k+1]*(1-headWeight)*(1-tailWeight)]);
  influences.push([headBone,headShare-earShare],
   [firstEar+Number(faceSide>0),earShare],
   [firstTail+tailFrom,tailWeight*(1-tailMix)],[firstTail+tailTo,tailWeight*tailMix]);
  // The atlas is authored in glTF coordinates and the runtime uploads with its origin at the bottom.
  vertices.set([...p,1,0,0,...n,source[j+6],source[j+7],20.45,64,1,0,0],i*16);
  skin.set(normalizeEmyWeights(influences),i*8);
  // The zero crossing follows the measured iris line. Keep the coordinate
  // signed across each eye so interpolation preserves its vertical slit.
  const rightEye=(x-eyeMidpoint[0])*eyeRight[0]+(z-eyeMidpoint[2])*eyeRight[1]>0;
  const iris=eyesInSource[Number(rightEye)];
  const lateral=(x-iris[0])*eyeRight[0]+(z-iris[2])*eyeRight[1];
  const height=(y-iris[1])/.014;
  const taper=Math.sqrt(Math.max(.21,1-height*height));
  vertices[i*16+3]=Math.max(-2,Math.min(3,.5+lateral/(.038*taper)));
  // Store scan-space aperture coordinates beside the bind; split UV seams agree.
  const depth=(x-iris[0])*(-eyeRight[1])+(z-iris[2])*eyeRight[0];
  const radius=Math.hypot(lateral/.029,(y-iris[1])/.021,depth/.033);
  const influence=1-smooth(.42,1.22,radius);
  eye.set([influence,Math.max(-2,Math.min(2,height)),lateral/.025,depth],i*4);
 }
 // A few welded source vertices have an averaged zero normal. Recover
 // them from the adjacent triangles in bind space before any pose.
 for(let i=0;i<indices.length&&missingNormals.size;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2];
  if(!missingNormals.has(a)&&!missingNormals.has(b)&&!missingNormals.has(c))continue;
  const u=[0,1,2].map(k=>vertices[b*16+k]-vertices[a*16+k]);
  const v=[0,1,2].map(k=>vertices[c*16+k]-vertices[a*16+k]);
  const outward=[u[2]*v[1]-u[1]*v[2],u[0]*v[2]-u[2]*v[0],u[1]*v[0]-u[0]*v[1]];
  for(const index of [a,b,c])if(missingNormals.has(index))for(let k=0;k<3;k++)vertices[index*16+6+k]+=outward[k];
 }
 return sharedMesh={vertices,indices,skin,eye,baseCount:count,baseIndexCount:indices.length};
}

export function emyNeuralLandmarks(pose,rotation,rotate){
 const legs={};
 for(const [key,leg] of Object.entries(pose.legs)){
  const rest=EMY_SKIN_REST.legs[key],bind=EMY_NEURAL_BIND.legs[key];
  const posed=legs[key]={
   hip:emyRetarget(leg.hip,rest.hip,bind.hip),
   knee:emyRetarget(leg.knee,rest.knee,bind.knee),
   paw:emyRetarget(leg.paw,rest.paw,bind.paw),
  };
  if(key.startsWith('hind')&&(pose.sit||pose.sleep)){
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
  head[2]+=.022;head[1]+=.016;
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
