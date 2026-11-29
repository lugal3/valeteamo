import {rotateEmy} from './emy-surface.js';
import {EMY_NEURAL} from './assets/emy/neural-bind.js';
import {EMY_SKIN_BONES, EMY_SKIN_REST, emyRetarget, emySegmentMatrix, emySkinFrames, emySkinMatrix, emySkinWeights, normalizeEmyWeights} from './emy-sculpt.js';

const clamp = x => Math.max(0,Math.min(1,x));
const smooth = (a,b,x) => {
 const t=clamp((x-a)/(b-a));
 return t*t*(3-2*t);
};
const unit = [1,1,1];
const headBone = EMY_SKIN_BONES.length, firstEar = headBone+1, firstTail = firstEar+2;
// The original scan looks 80 degrees over its shoulder. Correct the rest
// shape locally, without rotating the cat root, feet, tail, UVs or camera.
// Keep the scan frame separate: weights and eye masks are authored in it.
const SCAN_FACE_YAW=1.40;
const REST_CORRECTION=-1.20;
export const EMY_FACE_YAW=SCAN_FACE_YAW+REST_CORRECTION;
export const EMY_NEURAL_SCALE=1.13;
const faceVector=v=>rotateEmy(v,0,EMY_FACE_YAW,0);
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
 head:[.014,.427,.339],
 mouth:faceVector([-.004,-.023,.124]),
 tongue:faceVector([-.004,-.027,.121]),
};
const eyesInSource = [[.112,.463,.308],[.114,.466,.387]];
// Second local sculpt pass: the backward collar must not travel sideways
// with the skull. Widen the transition behind the jaw and ease the
// protruding right cheek and the underside of the chin into the ruff.
// The original vertex order, UVs and source-space skin weights are kept.
function correctedRestPosition(p){
 const [hx,hy,hz]=EMY_NEURAL_BIND.head;
 const [px,y,pz]=p;
 const collarFade=1-smooth(.37,.45,y);
 const angle=REST_CORRECTION*smooth(.26,.45,y)*smooth(.03,.24+.05*collarFade,pz);
 const q=rotateEmy([px-hx,y-hy,pz-hz],0,angle,0).map((v,k)=>v+EMY_NEURAL_BIND.head[k]);
 // Recenter the collar over a broader vertical band rather than pinching
 // only its right edge. Symmetric width adjustment preserves fur flow;
 // the small translation cancels the asymmetric twist displacement.
 const collar=smooth(.22,.32,y)*(1-smooth(.39,.465,y))*smooth(.035,.15,pz);
 q[0]-=collar*(.19*(q[0]-hx)+.012);
 q[2]-=.012*collar*smooth(.25,.44,pz);
 // Fourth pass: small feathered cheek/collar corrections in the corrected
 // rest frame. Do not narrow the whole head or change the eyes/ear pivots.
 const [cx,cy,cz]=q;
 const leftTuft=smooth(.365,.400,cy)*(1-smooth(.418,.443,cy))*
  smooth(.26,.33,cz)*(1-smooth(.40,.44,cz))*smooth(.075,.104,-cx);
 const rightTuft=smooth(.31,.35,cy)*(1-smooth(.423,.445,cy))*
  smooth(.14,.215,cz)*(1-smooth(.32,.38,cz))*smooth(.095,.135,cx);
 q[0]+=.003*leftTuft-.003*rightTuft;
 return q;
}
function correctedRest(p,n){
 const q=correctedRestPosition(p);
 if(p[1]<=.22||p[2]<=.03)return {p:q,n};
 // Transform the normals by the cofactor of the local deformation
 // Jacobian (central differences), including the collar adjustment.
 const eps=.00005;
 const j=[0,1,2].map(k=>{
  const a=p.slice(),b=p.slice();
  a[k]+=eps;b[k]-=eps;
  const u=correctedRestPosition(a),v=correctedRestPosition(b);
  return u.map((x,i)=>(x-v[i])/(2*eps));
 });
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const cof=[cross(j[1],j[2]),cross(j[2],j[0]),cross(j[0],j[1])];
 const normal=[0,1,2].map(k=>cof[0][k]*n[0]+cof[1][k]*n[1]+cof[2][k]*n[2]);
 const len=Math.hypot(...normal);
 return {p:q,n:len>1e-9?normal.map(v=>v/len):n};
}
const earBind = [[-.085,.062,.015],[.059,.065,.005]].map(offset=>
 faceVector(offset).map((v,k)=>v+EMY_NEURAL_BIND.head[k]));
const tailBind = [
 [-.021,.280,-.110],[-.019,.214,-.162],[-.011,.161,-.213],[-.006,.132,-.265],
 [.009,.126,-.317],[.024,.117,-.369],[.052,.105,-.420],[.073,.089,-.470],
];
const tailSegments = tailBind.length-1;
// Unpack once for the upstairs and finale actors; their poses live on their boxes.
let sharedMesh;
export function emyNeuralSurface(){
 if(sharedMesh)return sharedMesh;
 const decoded = data => Uint8Array.from(atob(data),ch=>ch.charCodeAt(0)).buffer;
 const source=new Float32Array(decoded(EMY_NEURAL.attributes));
 const indices=new Uint16Array(decoded(EMY_NEURAL.indices));
 const count=source.length/8;
 const vertices=new Float32Array(count*16),skin=new Float32Array(count*8),eye=new Float32Array(count*2);
 const {head}=EMY_NEURAL_BIND;
 const missingNormals=new Set();
 for(let i=0;i<count;i++){
  const j=i*8;
  const p=[source[j],source[j+1],source[j+2]],n=[source[j+3],source[j+4],source[j+5]];
  const [x,y,z]=p;
  const fromHead=p.map((v,k)=>v-head[k]);
  const radial=Math.hypot(fromHead[0],fromHead[2]);
  const vertical=smooth(.297,.404,y),neck=1-smooth(.167,.238,radial);
  const headWeight=vertical*neck;
  const faceSide=fromHead[0]*Math.cos(SCAN_FACE_YAW)-fromHead[2]*Math.sin(SCAN_FACE_YAW);
  if(Math.hypot(...n)<1e-6)missingNormals.add(i);
  const tailWeight=smooth(.118,.243,-z)*(1-smooth(.246,.311,y));
  const tailAt=clamp((-.110-z)/.360)*tailSegments;
  const tailFrom=Math.floor(tailAt),tailTo=Math.min(tailSegments,tailFrom+1),tailMix=tailAt-tailFrom;
  const earWeight=headWeight*smooth(.485,.556,y)*smooth(.036,.066,Math.abs(faceSide));
  const weights=emySkinWeights(p,EMY_NEURAL_BIND);
  const influences=[];
  for(let k=0;k<8;k+=2)influences.push([weights[k],weights[k+1]*(1-headWeight)*(1-tailWeight)]);
  influences.push([headBone,headWeight-earWeight],
   [firstEar+Number(faceSide>0),earWeight],
   [firstTail+tailFrom,tailWeight*(1-tailMix)],[firstTail+tailTo,tailWeight*tailMix]);
  // The atlas is authored in glTF coordinates and the runtime uploads with its origin at the bottom.
  const rest=correctedRest(p,n);
  vertices.set([...rest.p,1,0,0,...rest.n,source[j+6],source[j+7],20.25,64,1,0,0],i*16);
  skin.set(normalizeEmyWeights(influences),i*8);
  for(const center of eyesInSource){
   const distance=Math.hypot((x-center[0])/.036,(y-center[1])/.029,(z-center[2])/.042);
   const influence=1-smooth(.47,1,distance);
   if(influence>eye[i*2])eye.set([influence,center[1]],i*2);
  }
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

// Solve a two-segment limb in the existing bend plane, preserving the
// scanned leg lengths instead of stretching the skin to an unreachable paw.
function fitNeuralLeg(leg,bind,stretch=1.06){
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),len=v=>Math.hypot(...v);
 const upper=len(sub(bind.knee,bind.hip)),lower=len(sub(bind.paw,bind.knee));
 const reach=sub(leg.paw,leg.hip),raw=len(reach);
 if(raw<1e-6)return;
 const axis=reach.map(v=>v/raw);
 const distance=Math.max(Math.abs(upper-lower)+.002,Math.min(raw,(upper+lower)*stretch));
 const factor=Math.max(1,distance/(upper+lower)*1.002);
 const a=upper*factor,b=lower*factor;
 const along=(a*a-b*b+distance*distance)/(2*distance);
 const height=Math.sqrt(Math.max(0,a*a-along*along));
 let bend=sub(leg.knee,leg.hip);
 const dot=bend.reduce((sum,v,k)=>sum+v*axis[k],0);
 bend=bend.map((v,k)=>v-dot*axis[k]);
 if(len(bend)<1e-6){
  const ref=sub(bind.knee,bind.hip),d=ref.reduce((sum,v,k)=>sum+v*axis[k],0);
  bend=ref.map((v,k)=>v-d*axis[k]);
 }
 if(len(bend)<1e-6){const ref=Math.abs(axis[1])<.9?[0,1,0]:[0,0,1];const d=ref.reduce((sum,v,k)=>sum+v*axis[k],0);bend=ref.map((v,k)=>v-d*axis[k]);}
 const norm=len(bend);
 leg.paw=leg.hip.map((v,k)=>v+axis[k]*distance);
 leg.knee=leg.hip.map((v,k)=>v+axis[k]*along+bend[k]/norm*height);
}

// Walking has a fixed world-space contact target. Solve towards it by
// yielding the hip slightly instead of sliding the paw or scaling the leg.
function fitNeuralWalkingLeg(leg,bind){
 const original=leg.hip.slice();
 const upper=Math.hypot(...bind.knee.map((v,k)=>v-bind.hip[k]));
 const lower=Math.hypot(...bind.paw.map((v,k)=>v-bind.knee[k]));
 const reach=leg.paw.map((v,k)=>v-leg.hip[k]),raw=Math.hypot(...reach);
 const maxReach=(upper+lower)*.985,minReach=Math.abs(upper-lower)+.006;
 if(raw<1e-6)return [0,0,0];
 const correction=raw-Math.max(minReach,Math.min(maxReach,raw));
 // Leave extreme external contacts (teleports or abrupt repositioning)
 // to the existing controller instead of dragging the shoulder off the body.
 if(Math.abs(correction)>.065)return [0,0,0];
 leg.hip=leg.hip.map((v,k)=>v+reach[k]/raw*correction);
 const delta=leg.hip.map((v,k)=>v-original[k]);
 // Use the scan's actual bend plane as the pole, not the old sculpt knee.
 leg.knee=bind.knee.map((v,k)=>v+delta[k]);
 fitNeuralLeg(leg,bind,1);
 return delta;
}

export function emyNeuralLandmarks(pose,rotation,rotate,{mode='idle',leap,walk=null,groomMotion=null,lowMotion=null,moodMotion=null}={}){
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
 let walkPose=null;
 if(walk){
  const shifts={},pitch={};
  for(const [key,leg] of Object.entries(legs)){
   shifts[key]=fitNeuralWalkingLeg(leg,EMY_NEURAL_BIND.legs[key]);
   const front=key.startsWith('front'),side=key.endsWith('-1')?-1:1;
   const cycle=(walk.travel/walk.stride+(side===1?.5:0)+(front?.75:0))%1;
   const swing=Math.max(0,(cycle-.57)/.43);
   pitch[key]=walk.reduced?0:.13*walk.gait*Math.sin(2*Math.PI*swing)*Math.sin(Math.PI*swing);
  }
  const average=(a,b)=>a.map((v,k)=>(v+b[k])*.5);
  const fore=average(shifts['front-1'],shifts.front1),hind=average(shifts['hind-1'],shifts.hind1);
  for(let k=0;k<3;k++)head[k]+=fore[k]*.25;
  walkPose={fore,hind,pitch};
 }
 if(pose.sleep){
  // Rest on the sternum with folded legs, not the legacy flattened
  // sculpt pose. All dimensions are in the neural scan's bind units.
  const breath=pose.body[1]-.17;
  head.splice(0,3,.024,.178+breath*.45,.348);
  for(const [key,leg] of Object.entries(legs)){
   const bind=EMY_NEURAL_BIND.legs[key],front=key.startsWith('front'),side=key.endsWith('-1')?-1:1;
   leg.hip=[bind.hip[0]*.95,front?.185:.145,bind.hip[2]+(front?.015:.008)];
   leg.paw=[side*(front?.052:.069),.028,front?.302+(side===1?-.012:0):bind.paw[2]+.045];
   leg.knee=[leg.hip[0],front?.18:.075,leg.hip[2]+(front?-.13:.13)];
   fitNeuralLeg(leg,bind,1.0);
  }
 }
 // The longer reconstructed ruff needs more clearance from the shoulders
 // when the cat sits back or lifts a paw.
 if(pose.sit){head[1]-=.012;head[2]+=.044;}
 if((mode==='sit'||mode==='groom'||(mode==='purr'&&moodMotion))&&!leap){
  // A weight-bearing seated pose for this scan: shoulders above the
  // forepaws, pelvis lowered, hocks folded in front of the hindquarters.
  // Other seated actions keep their own landmarks until their polish pass.
  const breath=pose.body[1]-.32;
  head.splice(0,3,.014,.463+breath*.5,.354);
  for(const [key,leg] of Object.entries(legs)){
   const bind=EMY_NEURAL_BIND.legs[key],front=key.startsWith('front'),side=key.endsWith('-1')?-1:1;
   if(front){
    leg.hip=[side*.074,.313+breath*.4,side<0?.222:.174];
    leg.paw=[side*.063,.028,side<0?.294:.247];
    leg.knee=[side*.070,.165,leg.hip[2]-.025];
   }else{
    leg.hip=[side*.087,.149,bind.hip[2]-.023];
    leg.paw=[side*.085,.028,bind.hip[2]+.074];
    leg.knee=[side*.092,.125,leg.hip[2]+.13];
   }
   fitNeuralLeg(leg,bind,1.0);
  }
 }
 if(moodMotion&&mode==='purr'){
  // Both front paws support the body. Purring is a relaxed head rub,
  // not a suspended foreleg or a stretched legacy sitting posture.
  head[0]+=.017*moodMotion.sway;
  head[1]+=.009+.005*moodMotion.breath;
  head[2]+=.012;
 }
 if(moodMotion&&mode==='alert'){
  // Alert stance is grounded and ready to move, not a vertical chest lift.
  const f=moodMotion.fear,breath=moodMotion.breath*.003;
  head.splice(0,3,...EMY_NEURAL_BIND.head.map((v,k)=>v+(k===1?-.012*f+breath:k===2?-.019*f:0)));
  for(const [key,leg] of Object.entries(legs)){
   const bind=EMY_NEURAL_BIND.legs[key],front=key.startsWith('front'),side=key.endsWith('-1')?-1:1;
   leg.hip=bind.hip.map((v,k)=>v+(k===1?-(front?.027:.021)*f:k===0?side*.006*f:0));
   leg.paw=bind.paw.map((v,k)=>v+(k===0?side*.016*f:k===2?(front?.012:-.013)*f:0));
   leg.knee=bind.knee.slice();
   fitNeuralWalkingLeg(leg,bind);
  }
 }
 // The resting forepaw and pelvis stay on the seated support pose.
 // The raised paw follows a target in head space, with a cheek-side path
 // rather than crossing the eyes. Blend from its actual floor position.
 if(mode==='groom'&&!leap){
  const {lift,wash}=groomMotion??{lift:1,wash:0};
  head[0]-=.018*lift;head[1]-=.065*lift;head[2]-=.015*lift;
  const lead=legs['front-1'],restPaw=lead.paw.slice();
  const mouth=rotate(EMY_NEURAL_BIND.mouth,...rotation).map((v,k)=>v+head[k]);
  const lickOffset=rotate(faceVector([-.010,-.034,-.006]),...rotation);
  const cheekOffset=rotate(faceVector([-.063,.018,-.042]),...rotation);
  const target=mouth.map((v,k)=>v+lickOffset[k]*(1-wash)+cheekOffset[k]*wash);
  lead.hip[1]-=.012*lift;lead.hip[2]+=.014*lift;
  lead.paw=restPaw.map((v,k)=>v+(target[k]-v)*lift);
  lead.knee=[lead.hip[0]-.022*lift, .165+.025*lift, lead.hip[2]-.035];
  fitNeuralLeg(lead,EMY_NEURAL_BIND.legs['front-1'],1);
 }
 // Low poses use the original scan as the neutral state. Move bone
 // centers rather than stretching the torso or forcing the chest to
 // follow a distant paw. The deep crouch is reserved for hiding.
 let lowPose=null;
 if(lowMotion&&(mode==='stretch'||mode==='crouch')){
  const stretch=mode==='stretch',a=clamp(lowMotion.amount??1);
  const deep=stretch?0:clamp(leap?.compression??0);
  const mix=(p,q,t)=>p.map((v,k)=>v+(q[k]-v)*t);
  const offsets=stretch?[[0,-.025,-.012],[0,.018,-.025],[0,-.112,.046],[0,-.125,.053],[0,-.100,.050]]:
   [[0,-.075-.055*deep,0],[0,-.065-.060*deep,0],[0,-.082-.062*deep,.009],[0,-.100-.078*deep,.012],[0,-.078-.063*deep,.014]];
  const headOffset=stretch?[0,-.151,.065]:[0,-.117-.101*deep,.020];
  head.splice(0,3,...EMY_NEURAL_BIND.head.map((v,k)=>v+a*headOffset[k]));
  const shifts={};
  for(const [key,leg] of Object.entries(legs)){
   const bind=EMY_NEURAL_BIND.legs[key],front=key.startsWith('front'),side=key.endsWith('-1')?-1:1;
   const off=offsets[front?2:1];
   const oldPaw=leg.paw.slice();
   leg.hip=bind.hip.map((v,k)=>v+off[k]*a);
   const target=bind.paw.map((v,k)=>v+(k===0?side*(stretch?.008:.011):k===2?(stretch?(front?.105:-.028):(front?.028:.014)):0));
   leg.paw=!stretch&&lowMotion.walking?oldPaw:mix(bind.paw,target,a);
   leg.knee=bind.knee.map((v,k)=>v+(k===1?off[1]*.60:k===2?(front?-.050:.055):0)*a);
   // Keep ground contact exact. The bend pole follows the original scan,
   // with forward hocks and rearward front elbows.
   shifts[key]=fitNeuralWalkingLeg(leg,bind);
  }
  const mean=(u,v)=>u.map((x,k)=>(x+v[k])*.5);
  const fore=mean(shifts['front-1'],shifts.front1),hind=mean(shifts['hind-1'],shifts.hind1);
  lowPose={offsets,a,stretch,deep,fore,hind};
 }
 // Ordinary jumps use the scanned limbs directly. The root trajectory
 // belongs to the controller; these are only body-relative joint offsets.
 let jumpPose=null;
 if(leap&&(mode==='jump'||mode==='leap')){
  const u=clamp(leap.flight??0),c=clamp(leap.compression??0);
  const air=!!leap.airborne,arc=air?Math.sin(Math.PI*u):0;
  const rise=arc*(1-smooth(.30,.76,u)),land=arc*smooth(.42,.88,u);
  const prep=c*(1-smooth(.02,.2,u)),absorb=c*smooth(.78,.99,u);
  const bodyShift=[0,-.075*prep-.060*absorb+.018*arc,.012*rise-.014*prep+.018*absorb];
  const pitch=-.20*rise+.22*land+.09*absorb;
  head.splice(0,3,...EMY_NEURAL_BIND.head.map((v,k)=>v+bodyShift[k]));
  head[1]+=.012*rise-.010*land;
  head[2]+=.025*rise+.018*land-.010*prep;
  for(const [key,leg] of Object.entries(legs)){
   const bind=EMY_NEURAL_BIND.legs[key],front=key.startsWith('front');
   const side=key.endsWith('-1')?-1:1;
   leg.hip=bind.hip.map((v,k)=>v+bodyShift[k]);
   leg.hip[1]+=(front?.020:-.017)*rise+(front?-.016:.012)*land;
   leg.paw=bind.paw.slice();
   if(air){
    leg.paw[0]+=side*.009*arc;
    leg.paw[1]+=(front?.074:.112)*arc*(1-.55*smooth(.65,1,u));
    leg.paw[2]+=front?(.082*rise+.105*land):(-.045*rise+.035*land);
   }
   leg.knee=bind.knee.map((v,k)=>v+bodyShift[k]*.55);
   leg.knee[2]+=(front?-.035:.040)*arc;
   leg.knee[1]+=.030*arc;
   // Preserve the contact target whenever grounded; yield the hip if
   // necessary, just as in the walking solver.
   if(air)fitNeuralLeg(leg,bind,1);
   else fitNeuralWalkingLeg(leg,bind);
  }
  jumpPose={bodyShift,pitch,rise,land,arc};
 }
 // Defensive pounces retain their strike/grip targets, but the same
 // two-segment solver also protects the anatomy during grounded windup
 // and impact. Never change the scripted trajectory or cue timing.
 // The rescue leap and legacy dodge preset must not stretch the scanned
 // limbs even when their legacy offsets are combined. Keep the paws' target
 // directions and preserve the authored bend instead of scaling segments.
 if(!jumpPose&&!lowPose&&(mode==='jump'||leap?.airborne||leap?.grip>0||leap?.compression>0)){
  for(const [key,leg] of Object.entries(legs)){
   if(leap&&!leap.airborne&&leap.compression>0)fitNeuralWalkingLeg(leg,EMY_NEURAL_BIND.legs[key]);
   else fitNeuralLeg(leg,EMY_NEURAL_BIND.legs[key],1.04);
  }
 }
 return {...pose,head,legs,walkPose,groomMotion,jumpPose,lowPose,moodMotion};
}

export function emyNeuralFrames(l,rotation,{turn,flatten,alarm,mode,phase},rotate,tailPoint){
 const frames=emySkinFrames(l,rotate,EMY_NEURAL_BIND),restHead=EMY_NEURAL_BIND.head,head=l.head;
 if(l.sleep){
  const breath=l.body[1]-.17;
  const centers=[[.004,.184+breath,.011],[-.023,.160,-.112],
   [.010,.201+breath*.7,.173],[.014,.202+breath*.5,.255],[.014,.165+breath*.5,.297]];
  const scales=[[1.03,.94,1],[1,.96,1],[1,.96,1],[1,1,1],[1,1,1]];
  for(let i=0;i<5;i++)frames[i]=emySkinMatrix(centers[i],[0,0,0],scales[i],EMY_NEURAL_BIND.centers[i],rotate);
 }
 if(mode==='sit'||mode==='groom'||(mode==='purr'&&l.moodMotion)){
  const breath=l.body[1]-.32;
  const centers=[[.004,.242+breath*.7,.017],[-.023,.156,-.135],
   [.010,.318+breath*.5,.175],[.014,.382+breath*.5,.267],[.014,.293+breath*.5,.284]];
  const pitch=[-.25,0,-.08,-.05,0];
  if(mode==='groom'){
   const lift=l.groomMotion?.lift??1;
   centers[2][1]-=.009*lift;centers[2][2]+=.007*lift;
   centers[3][1]-=.035*lift;centers[3][2]-=.008*lift;
   centers[4][1]-=.015*lift;
   pitch[3]+=.10*lift;
  }
  if(mode==='purr'&&l.moodMotion){
   centers[0][1]+=.003*l.moodMotion.breath;
   centers[3][0]+=.009*l.moodMotion.sway;
   centers[3][1]+=.004*l.moodMotion.breath;
   centers[4][1]+=.003*l.moodMotion.breath;
  }
  for(let i=0;i<5;i++)frames[i]=emySkinMatrix(centers[i],[pitch[i],0,0],unit,EMY_NEURAL_BIND.centers[i],rotate);
 }
 if(mode==='alert'&&l.moodMotion){
  const f=l.moodMotion.fear;
  const drop=[.022,.021,.027,.020,.025];
  for(let i=0;i<5;i++){
   const rest=EMY_NEURAL_BIND.centers[i],center=rest.slice();
   center[1]-=drop[i]*f;center[1]+=.003*l.moodMotion.breath;
   frames[i]=emySkinMatrix(center,[0,0,0],unit,rest,rotate);
  }
 }
 if(l.walkPose){
  const {fore,hind,pitch}=l.walkPose;
  const follow=[.50,0,1,.60,.80];
  for(let i=0;i<5;i++)for(let k=0;k<3;k++){
   frames[i][9+k]+=.7*(hind[k]*(1-follow[i])+fore[k]*follow[i]);
  }
  // Only swing paws roll; a planted paw retains its original contact plane.
  for(const [key,angle] of Object.entries(pitch)){
   const i=EMY_SKIN_BONES.indexOf(key+'-paw');
   if(i>=0&&angle!==0)frames[i]=emySkinMatrix(l.legs[key].paw,[angle,0,0],unit,EMY_NEURAL_BIND.legs[key].paw,rotate);
  }
 }
 if(l.lowPose){
  const {offsets,a,stretch,fore,hind}=l.lowPose;
  const pitch=stretch?[.12,-.03,.20,.17,.14]:[.025,0,.035,.06,.035];
  const follow=[.5,0,1,.7,.85];
  for(let i=0;i<5;i++){
   const rest=EMY_NEURAL_BIND.centers[i];
   const center=rest.map((v,k)=>v+offsets[i][k]*a+.65*(hind[k]*(1-follow[i])+fore[k]*follow[i]));
   frames[i]=emySkinMatrix(center,[pitch[i]*a,0,0],unit,rest,rotate);
  }
 }
 if(l.jumpPose){
  const {bodyShift,pitch,rise,land}=l.jumpPose;
  const follow=[.65,.40,1,.72,.82];
  for(let i=0;i<5;i++){
   const rest=EMY_NEURAL_BIND.centers[i];
   const p=rest.map((v,k)=>v+bodyShift[k]);
   p[1]+=(follow[i]-.65)*(.035*rise-.035*land);
   frames[i]=emySkinMatrix(p,[pitch*follow[i],0,0],unit,rest,rotate);
  }
 }
 frames.push(emySkinMatrix(head,rotation,unit,restHead,rotate));
 for(const [side,hinge] of earBind.entries()){
  // First fold the ear in its own bind space, then carry it with the head.
  const mood=l.moodMotion;
  const relaxed=mode==='purr'&&mood?(side===0?1:-1)*.055+.025*mood.sway:0;
  const listening=mode==='alert'&&mood? .07*mood.sway*(side===0?1:-1)*mood.fear:0;
  const local = [flatten*.43+(mode==='alert'&&mood?.fear?mood.fear*.10:0),turn+relaxed+listening,(side===0?1:-1)*flatten*.18];
  const columns=[[1,0,0],[0,1,0],[0,0,1]].map(axis=>{
   const inFace=rotate(axis,0,-EMY_FACE_YAW,0);
   return rotate(faceVector(rotate(inFace,...local)),...rotation);
  });
  const pivot=rotate(hinge.map((v,k)=>v-restHead[k]),...rotation).map((v,k)=>v+head[k]);
  frames.push([...columns.flat(),...pivot.map((v,k)=>v-columns[0][k]*hinge[0]-columns[1][k]*hinge[1]-columns[2][k]*hinge[2])]);
 }
 const tailMode=alarm>.28?'alert':mode;
 const tick=['sleep','crouch'].includes(tailMode)?0:phase;
 const originalRoot=tailPoint(0,tailMode,tick);
 const idleRoot=tailPoint(0,'idle',0);
 const pelvis=frames[1];
 const restRoot=tailBind[0];
 const posedRoot=restRoot.map((_,k)=>pelvis[k]*restRoot[0]+pelvis[k+3]*restRoot[1]+pelvis[k+6]*restRoot[2]+pelvis[k+9]);
 // The legacy displacement curve can stretch the low-pose plume by
 // more than its own length. Lay out a genuine fixed-length chain for
 // resting poses, keeping its root attached to the posed pelvis.
 const lowPose=['sleep','sit','groom','crouch','purr'].includes(tailMode);
 let posed;
 if(tailMode==='alert'){
  // Raise the plume using a length-preserving chain. Blend the scan's
  // direction with an upright arc according to the same alarm signal.
  posed=[posedRoot];
  const amount=clamp(alarm),sway=.07*Math.sin(tick*2.0);
  for(let i=1;i<=tailSegments;i++){
   const rest=tailBind[i].map((v,k)=>v-tailBind[i-1][k]),len=Math.hypot(...rest);
   const t=(i-.5)/tailSegments;
   const angle=.95+1.42*t;
   const target=[sway*t,Math.sin(angle),-Math.cos(angle)];
   const d=rest.map((v,k)=>v/len*(1-amount)+target[k]*amount);
   const n=Math.hypot(...d)||1;
   posed.push(posed[i-1].map((v,k)=>v+len*d[k]/n));
  }
 }else if(lowPose){
  posed=[posedRoot];
  const curl=tailMode==='sleep'?3.05:tailMode==='crouch'?.35:2.05;
  const sway=['sit','groom','purr'].includes(tailMode)?.08*Math.sin(tick*1.05):0;
  for(let i=1;i<=tailSegments;i++){
   const previous=posed[i-1],t=(i-.5)/tailSegments;
   const length=Math.hypot(...tailBind[i].map((v,k)=>v-tailBind[i-1][k]));
   const angle=.10+(curl+sway)*t;
   const support=(l.stairGrade??0)*(previous[2]-posedRoot[2]);
   const target=.10+(posedRoot[1]-.10)*Math.exp(-i*.55)+support;
   const dy=Math.max(-length*.70,Math.min(length*.70,target-previous[1]));
   const horizontal=Math.sqrt(Math.max(0,length*length-dy*dy));
   posed.push([previous[0]+Math.sin(angle)*horizontal,previous[1]+dy,previous[2]-Math.cos(angle)*horizontal]);
  }
 }else{
  posed=tailBind.map((point,i)=>{
   const t=i/tailSegments;
   const old=tailPoint(t,'idle',0),next=tailPoint(t,tailMode,tick);
   const pos=point.map((v,k)=>posedRoot[k]+v-restRoot[k]+.77*((next[k]-originalRoot[k])-(old[k]-idleRoot[k])));
   if(l.stairLift)pos[1]+=(l.stairGrade??0)*(pos[2]-posedRoot[2])+l.stairLift*t*(l.stairGrade<0?1.5:1);
   pos[1]=Math.max(.065,pos[1]);
   return pos;
  });
 }
 for(let i=0;i<=tailSegments;i++){
  const a=i===tailSegments?i-1:i,b=a+1;
  frames.push(emySegmentMatrix(tailBind[a],tailBind[b],posed[a],posed[b],rotate));
 }
 return frames;
}
