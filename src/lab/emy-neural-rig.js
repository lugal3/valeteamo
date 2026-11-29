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
 const missingNormals=new Set();
 for(let i=0;i<count;i++){
  const j=i*8;
  const p=[source[j],source[j+1],source[j+2]],n=[source[j+3],source[j+4],source[j+5]];
  const [x,y,z]=p;
  const fromHead=p.map((v,k)=>v-head[k]);
  const radial=Math.hypot(fromHead[0],fromHead[2]);
  const vertical=smooth(.297,.404,y),neck=1-smooth(.167,.238,radial);
  const headWeight=vertical*neck,yaw=-1.40*headWeight;
  const rotated=rotate(fromHead,0,yaw,0).map((v,k)=>v+head[k]);
  // This twist preserves radius and height, so it can turn the face
  // forward without folding the original shoulder or neck topology.
  const radialSlope=1.40*vertical*slope(.167,.238,radial)/(radial||1);
  const grad=[radialSlope*fromHead[0],-1.40*neck*slope(.297,.404,y),radialSlope*fromHead[2]];
  const tangentDot=n[0]*fromHead[2]-n[2]*fromHead[0];
  const localNormal=n.map((v,k)=>v-grad[k]*tangentDot);
  const normal=rotate(localNormal,0,yaw,0);
  if(Math.hypot(...normal)<1e-6)missingNormals.add(i);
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
  legs[key]={
   hip:emyRetarget(leg.hip,rest.hip,bind.hip),
   knee:emyRetarget(leg.knee,rest.knee,bind.knee),
   paw:emyRetarget(leg.paw,rest.paw,bind.paw),
  };
 }
 const head=emyRetarget(pose.head,legacyHead,EMY_NEURAL_BIND.head);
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
