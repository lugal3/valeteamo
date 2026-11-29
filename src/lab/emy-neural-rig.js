import {EMY_NEURAL} from './assets/emy/neural-bind.js';
import {EMY_SKIN_BONES, EMY_SKIN_REST, emyRetarget, emySegmentMatrix, emySkinFrames, emySkinMatrix, emySkinWeights, normalizeEmyWeights} from './emy-sculpt.js';

const clamp = x => Math.max(0,Math.min(1,x));
const smooth = (a,b,x) => {
 const t=clamp((x-a)/(b-a));
 return t*t*(3-2*t);
};
const slope = (a,b,x) => {
 const t=clamp((x-a)/(b-a));
 return 6*t*(1-t)/(b-a);
};

const unit = [1,1,1];
const headBone = EMY_SKIN_BONES.length, firstEar = headBone+1, firstTail = firstEar+2;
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
 mouth:[-.004,-.023,.124],
};
const eyesInSource = [[.112,.463,.308],[.114,.466,.387]];
const earBind = [[-.071,.489,.354],[.073,.492,.344]];
const tailBind = [
 [-.021,.280,-.110],[-.019,.214,-.162],[-.011,.161,-.213],[-.006,.132,-.265],
 [.009,.126,-.317],[.024,.117,-.369],[.052,.105,-.420],[.073,.089,-.470],
];
const tailSegments = tailBind.length-1;
const collarHeight=[.325,.412],collarRadius=[.153,.308];

// The forward-facing bind twists the top of the shoulder out of the
// centreline. Give that collar its volume back before it moves with the rig.
function napeLift([x,y,z]){
 const across=Math.abs(x-EMY_NEURAL_BIND.head[0]);
 const width=1-smooth(.131,.206,across);
 const front=1-smooth(.256,.345,z),back=smooth(.090,.215,z);
 const low=smooth(.277,.347,y),high=1-smooth(.407,.562,y);
 return .091*width*front*back*low*high;
}

// Unpack once for the upstairs and finale actors; their poses live on their boxes.
let sharedMesh;
export function emyNeuralSurface(rotate){
 if(sharedMesh)return sharedMesh;
 const decoded = data => Uint8Array.from(atob(data),ch=>ch.charCodeAt(0)).buffer;
 const source=new Float32Array(decoded(EMY_NEURAL.attributes));
 const indices=new Uint16Array(decoded(EMY_NEURAL.indices));
 const count=source.length/8;
 const vertices=new Float32Array(count*16),skin=new Float32Array(count*8),eye=new Float32Array(count*2);
 const {head}=EMY_NEURAL_BIND;
 const normalGroups=new Map(),normalRepairs=new Map();
 for(let i=0;i<count;i++){
  const j=i*8;
  const p=[source[j],source[j+1],source[j+2]],n=[source[j+3],source[j+4],source[j+5]];
  const [x,y,z]=p;
  const fromHead=p.map((v,k)=>v-head[k]);
  const radial=Math.hypot(fromHead[0],fromHead[2]);
  const vertical=smooth(.297,.404,y),neck=1-smooth(.167,.238,radial);
  const headWeight=vertical*neck;
  // Spread the bind twist through the upper ruff. Keep the original bone
  // weights so this change affects the shape without retargeting a motion.
  const collar=smooth(...collarHeight,y),wideNeck=1-smooth(...collarRadius,radial);
  const bindNeck=neck+(wideNeck-neck)*collar,yaw=-1.40*vertical*bindNeck;
  const rotated=rotate(fromHead,0,yaw,0).map((v,k)=>v+head[k]);
  // This twist preserves radius and height, so it can turn the face
  // forward without folding the original shoulder or neck topology.
  const radialSlope=1.40*vertical*(slope(.167,.238,radial)*(1-collar)+slope(...collarRadius,radial)*collar)/(radial||1);
  const heightSlope=-1.40*(bindNeck*slope(.297,.404,y)+vertical*(wideNeck-neck)*slope(...collarHeight,y));
  const grad=[radialSlope*fromHead[0],heightSlope,radialSlope*fromHead[2]];
  const tangentDot=n[0]*fromHead[2]-n[2]*fromHead[0];
  const localNormal=n.map((v,k)=>v-grad[k]*tangentDot);
  const normal=rotate(localNormal,0,yaw,0);
  const lift=napeLift(rotated);
  rotated[1]+=lift;
  if(Math.hypot(...normal)<1e-6){
   normalRepairs.set(i,{mix:1,sum:[0,0,0]});
  }else if(lift>0){
   // Weld only the lighting across UV seams. Each copy keeps its own UV.
   const key=rotated.map(v=>Math.round(v*1e6)).join(',');
   if(!normalGroups.has(key))normalGroups.set(key,[0,0,0]);
   normalRepairs.set(i,{mix:smooth(0,.008,lift),sum:normalGroups.get(key)});
  }
  const tailWeight=smooth(.118,.243,-z)*(1-smooth(.246,.311,y));
  const tailAt=clamp((-.110-z)/.360)*tailSegments;
  const tailFrom=Math.floor(tailAt),tailTo=Math.min(tailSegments,tailFrom+1),tailMix=tailAt-tailFrom;
  const earWeight=headWeight*smooth(.485,.556,y)*smooth(.036,.066,Math.abs(rotated[0]-head[0]));
  const weights=emySkinWeights(p,EMY_NEURAL_BIND);
  const influences=[];
  for(let k=0;k<8;k+=2)influences.push([weights[k],weights[k+1]*(1-headWeight)*(1-tailWeight)]);
  influences.push([headBone,headWeight-earWeight],
   [firstEar+Number(rotated[0]>head[0]),earWeight],
   [firstTail+tailFrom,tailWeight*(1-tailMix)],[firstTail+tailTo,tailWeight*tailMix]);
  // The atlas is authored in glTF coordinates and the runtime uploads with its origin at the bottom.
  vertices.set([...rotated,1,0,0,...normal,source[j+6],source[j+7],20.25,64,1,0,0],i*16);
  skin.set(normalizeEmyWeights(influences),i*8);
  for(const center of eyesInSource){
   const distance=Math.hypot((x-center[0])/.036,(y-center[1])/.029,(z-center[2])/.042);
   const influence=1-smooth(.47,1,distance);
   if(influence>eye[i*2])eye.set([influence,center[1]],i*2);
  }
 }
 // Refresh lighting on the shaped collar and on source vertices with zero normals.
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2];
  if(!normalRepairs.has(a)&&!normalRepairs.has(b)&&!normalRepairs.has(c))continue;
  const u=[0,1,2].map(k=>vertices[b*16+k]-vertices[a*16+k]);
  const v=[0,1,2].map(k=>vertices[c*16+k]-vertices[a*16+k]);
  const outward=[u[2]*v[1]-u[1]*v[2],u[0]*v[2]-u[2]*v[0],u[1]*v[0]-u[0]*v[1]];
  for(const index of [a,b,c]){
   const repair=normalRepairs.get(index);
   if(repair)for(let k=0;k<3;k++)repair.sum[k]+=outward[k];
  }
 }
 for(const [index,{mix,sum}] of normalRepairs){
  const repairedLength=Math.hypot(...sum);
  if(!repairedLength)continue;
  const start=index*16+6;
  const originalLength=Math.hypot(...vertices.subarray(start,start+3))||1;
  for(let k=0;k<3;k++)vertices[start+k]=vertices[start+k]*(1-mix)/originalLength+sum[k]*mix/repairedLength;
 }
 return sharedMesh={vertices,indices,skin,eye,baseCount:count,baseIndexCount:indices.length};
}

export function emyNeuralLandmarks(pose,rotation,rotate){
 const legs={};
 for(const [key,leg] of Object.entries(pose.legs)){
  const rest=EMY_SKIN_REST.legs[key],bind=EMY_NEURAL_BIND.legs[key];
  legs[key]={
   hip:emyRetarget(leg.hip,rest.hip,bind.hip),
   knee:emyRetarget(leg.knee,rest.knee,bind.knee),
   paw:emyRetarget(leg.paw,rest.paw,bind.paw),
  };
 }
 const head=emyRetarget(pose.head,legacyHead,EMY_NEURAL_BIND.head);
 // The longer reconstructed ruff needs more clearance from the shoulders
 // when the cat sits back or lifts a paw.
 if(pose.sit){head[1]-=.012;head[2]+=.044;}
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
 return {...pose,head,legs};
}

export function emyNeuralFrames(l,rotation,{turn,flatten,alarm,mode,phase},rotate,tailPoint){
 const frames=emySkinFrames(l,rotate,EMY_NEURAL_BIND),restHead=EMY_NEURAL_BIND.head,head=l.head;
 frames.push(emySkinMatrix(head,rotation,unit,restHead,rotate));
 for(const [side,hinge] of earBind.entries()){
  // First fold the ear in its own bind space, then carry it with the head.
  const local = [flatten*.43,turn,(side===0?1:-1)*flatten*.18];
  const columns=[[1,0,0],[0,1,0],[0,0,1]].map(axis=>rotate(rotate(axis,...local),...rotation));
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
 // The long plume needs a tighter curl in the original sleeping pose.
 const amplitude=tailMode==='sleep'?.61:.77;
 const posed=tailBind.map((point,i)=>{
  const t=i/tailSegments;
  const old=tailPoint(t,'idle',0),next=tailPoint(t,tailMode,tick);
  const pos=point.map((v,k)=>posedRoot[k]+v-restRoot[k]+amplitude*((next[k]-originalRoot[k])-(old[k]-idleRoot[k])));
  // Do not push the plume under the floor in the lying/curling clips.
  if(l.stairLift)pos[1]+=(l.stairGrade??0)*(pos[2]-posedRoot[2])+l.stairLift*t*(l.stairGrade<0?1.5:1);
  pos[1]=Math.max(.065,pos[1]);
  return pos;
 });
 for(let i=0;i<=tailSegments;i++){
  const a=i===tailSegments?i-1:i,b=a+1;
  frames.push(emySegmentMatrix(tailBind[a],tailBind[b],posed[a],posed[b],rotate));
 }
 return frames;
}
