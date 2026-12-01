import {EMY_SCULPT} from './assets/emy/sculpt.js';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
const restCenters=[[0,.31,-.12],[0,.29,-.31],[0,.35,.09],[0,.43,.15],[0,.35,.22]];
export const EMY_SKIN_BONES=['body','pelvis','shoulders','neck','chest'];
const legRest={};
for(const front of [true,false])for(const side of [-1,1]){
 const key=(front?'front':'hind')+side,hip=[side*.10,front?.36:.31,front?.11:-.30],paw=[side*.105,.030,front?.20:-.34];
 const knee=hip.map((v,k)=>(v+paw[k])*.5);knee[2]+=front?-.035:.07;
 legRest[key]={hip,knee,paw};
 EMY_SKIN_BONES.push(...['upper','lower','paw'].map(segment=>key+'-'+segment));
}
const legKeys=Object.keys(legRest);
export const EMY_SKIN_REST={centers:restCenters,legs:legRest};

export function emySkinWeights(p,bind=EMY_SKIN_REST){
 const [x,y,z]=p;
 const broad=bind.centers.map((c,i)=>[i,Math.exp(-(((x-c[0])/.20)**2+((y-c[1])/.16)**2+((z-c[2])/.17)**2))]);
 const sum=broad.reduce((a,b)=>a+b[1],0)||1;
 for(const b of broad)b[1]/=sum;
 const segmentDistance=(a,b)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const t=clamp(((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/(dx*dx+dy*dy+dz*dz));
  return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy,z-a[2]-t*dz);
 };
 let best=0,distance=Infinity;
 for(let i=0;i<4;i++){
  const {hip,knee,paw}=bind.legs[legKeys[i]];
  // Penalise the opposite limb continuously through the medial plane.
  const side=Math.sign(hip[0]),crossing=Math.max(0,-side*x-.004);
  const d=Math.min(segmentDistance(hip,knee),segmentDistance(knee,paw))+2*crossing;
  if(d<distance){best=i;distance=d;}
 }
 const {hip,knee,paw}=bind.legs[legKeys[best]];
 const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
 const base=smooth((.125-distance)/.082);
 const distal=smooth((.155-y)/.070)*smooth((.093-distance)/.045);
 const influence=Math.max(distal,base*smooth((hip[1]+.037-y)/.116));
 for(const b of broad)b[1]*=1-influence;
 const upper=smooth((y-knee[1]+.044)/.088);
 const foot=smooth((paw[1]+.066-y)/.048);
 broad.push([5+best*3,influence*upper*(1-foot)],[6+best*3,influence*(1-upper)*(1-foot)],[7+best*3,influence*foot]);
 return normalizeEmyWeights(broad);
}

export function normalizeEmyWeights(weights){
 const chosen=weights.sort((a,b)=>b[1]-a[1]).slice(0,4);
 while(chosen.length<4)chosen.push([0,0]);
 const total=chosen.reduce((sum,[,weight])=>sum+weight,0)||1;
 return chosen.flatMap(([id,weight])=>[id,weight/total]);
}
function uvFor(p,head){
 if(head)return [clamp((p[0]/.36+.5)*.5,.006,.494),clamp(.5+(p[1]/.36+.5)*.5,.506,.994)];
 // Use the same long silky mane tile over the torso, without dark rib-like bands.
 // Chest colour blends through vertex tint,
 // so triangles never cross unrelated atlas quadrants.
 return [.012+(Math.atan2(p[0]/.18,(p[2]+.14)/.30)/(Math.PI*2)+.5)*.476,.012+clamp(p[1]/.62)*.476];
}
function coatTint(p,head){
 if(head){const pale=clamp((-p[1]-.035)/.09)*clamp((p[2]+.01)/.12);return [.94+pale*.14,.98+pale*.12,1.01+pale*.10];}
 const pale=clamp((p[2]-.07)/.18)*clamp((.47-p[1])/.13);
 return [.66+pale*.39,.69+pale*.38,.72+pale*.36];
}
export function sculptSurface(spec,source=EMY_SCULPT[spec.asset]){
 const head=spec.asset.startsWith('head'),vertices=[],indices=[...source.indices],skin=[];
 for(let i=0;i<source.vertices.length;i+=6){
  const p=source.vertices.slice(i,i+3),n=source.vertices.slice(i+3,i+6),uv=uvFor(p,head),color=coatTint(p,head);
  vertices.push(...p,...color,...n,...uv,20,64,1,0,0);
  if(!head)skin.push(...emySkinWeights(p));
 }
 if(spec.fibres){
  let seed=941;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const areas=[],src=source.vertices;let area=0;
  for(let i=0;i<source.indices.length;i+=3){
   const [a,b,c]=source.indices.slice(i,i+3).map(n=>n*6),ab=[src[b]-src[a],src[b+1]-src[a+1],src[b+2]-src[a+2]],ac=[src[c]-src[a],src[c+1]-src[a+1],src[c+2]-src[a+2]];
   const flank=!head&&Math.abs((src[a+3]+src[b+3]+src[c+3])/3)>.45&&(src[a+1]+src[b+1]+src[c+1])/3>.18&&(src[a+2]+src[b+2]+src[c+2])/3<.12;
   area+=Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])*(flank?3.2:1);areas.push(area);
  }
  for(let strand=0;strand<spec.fibres;strand++){
   const pick=rand()*area;let low=0,high=areas.length-1;
   while(low<high){const m=(low+high)>>1;if(areas[m]<pick)low=m+1;else high=m;}
   const ids=source.indices.slice(low*3,low*3+3).map(i=>i*6),a=Math.sqrt(rand()),b=rand(),w=[1-a,a*(1-b),a*b];
   const p=[0,1,2].map(k=>ids.reduce((s,id,i)=>s+src[id+k]*w[i],0)),n=unit([3,4,5].map(k=>ids.reduce((s,id,i)=>s+src[id+k]*w[i],0)));
   const eye=head&&p[2]>.065&&[-1,1].some(side=>((p[0]-side*.065)/.047)**2+((p[1]-.018)/.034)**2<1.32);
   const muzzle=head&&p[2]>.115&&Math.abs(p[0])<.058&&p[1]<-.030;
   if(eye||muzzle)continue; // Clear only the actual eye/mouth apertures.
   const ear=head&&p[1]>.11,cheek=head&&Math.abs(p[0])>.090&&p[1]<.08;
   const forehead=head&&!ear&&!cheek&&p[1]>.030;
   const mane=!head&&p[2]>.09&&p[1]>.23,flank=!head&&Math.abs(n[0])>.4&&p[1]>.18&&p[2]<.12;
   const length=head?(ear?.018:cheek?.030+rand()*.027:forehead?.008+rand()*.012:.014+rand()*.022):
    (flank?.065+rand()*.040:mane?.045+rand()*.040:.030+rand()*.048)*clamp((p[1]-.018)/.10);
   if(length<.003)continue;
   const down=head?[n[0]*(cheek?1.2:.45),cheek?-.55:-1,n[2]*.10]:[n[0]*(flank?.45:.30),-1,flank?-.35:n[2]*.12],dot=down.reduce((a,v,k)=>a+v*n[k],0);
   const flow=unit(down.map((v,k)=>v-n[k]*dot));
   const side=unit([n[1]*flow[2]-n[2]*flow[1],n[2]*flow[0]-n[0]*flow[2],n[0]*flow[1]-n[1]*flow[0]]),width=(flank?.0011:head&&forehead?.00020:.00035)+rand()*(flank?.0007:.00050),uv=uvFor(p,head),tint=coatTint(p,head),shade=1.18+rand()*.26,offset=vertices.length/16;
   const bind=head?null:emySkinWeights(p);
   for(let row=0;row<4;row++){
    const t=row/3,half=width*(1-t),bend=Math.sin(t*Math.PI)*.003;
    const center=p.map((v,k)=>v+n[k]*(.0008+length*.25*Math.sin(t*Math.PI*.8)+bend)+flow[k]*length*t);
    for(const s of row===3?[0]:[-1,1]){
     const pt=center.map((v,k)=>v+side[k]*half*s);
     vertices.push(...pt,...tint.map(c=>c*shade),...n,uv[0],uv[1]-length*t*.5,20,65,...side);
     if(bind)skin.push(...bind);
    }
   }
   const triangles=[0,1,3,0,3,2,2,3,5,2,5,4,4,5,6];
   for(let j=0;j<triangles.length;j+=3){const tri=triangles.slice(j,j+3).map(i=>i+offset);indices.push(...tri,tri[2],tri[1],tri[0]);}
  }
 }
 return {vertices:new Float32Array(vertices),indices,skin:head?null:new Float32Array(skin),baseCount:source.vertices.length/6,baseIndexCount:source.indices.length};
}
export const emySkinMatrix=(p,rotation,scale,origin,rotate)=>{
 const a=rotate([scale[0],0,0],...rotation),b=rotate([0,scale[1],0],...rotation),c=rotate([0,0,scale[2]],...rotation);
 return [...a,...b,...c,...p.map((v,k)=>v-a[k]*origin[0]-b[k]*origin[1]-c[k]*origin[2])];
};
// Retarget a joint by retaining the displacement authored for the original bind.
export const emyRetarget=(posed,rest,bind)=>posed.map((v,i)=>v+(bind[i]-rest[i]));

export function emySegmentMatrix(restA,restB,a,b,rotate){
 const restDir=restB.map((v,k)=>v-restA[k]),d=b.map((v,k)=>v-a[k]);
 const frame=dir=>[Math.atan2(dir[2],dir[1]),0,-Math.atan2(dir[0],Math.hypot(dir[1],dir[2]))];
 const rr=frame(restDir),nr=frame(d);
 const R=[rotate([1,0,0],...rr),rotate([0,1,0],...rr),rotate([0,0,1],...rr)];
 const N=[rotate([1,0,0],...nr),rotate([0,clamp(Math.hypot(...d)/Math.max(.0001,Math.hypot(...restDir)),.89,1.12),0],...nr),rotate([0,0,1],...nr)];
 const columns=[0,1,2].map(k=>[0,1,2].map(j=>N.reduce((s,v,i)=>s+v[j]*R[i][k],0)));
 const origin=restA.map((v,k)=>(v+restB[k])*.5),p=a.map((v,k)=>(v+b[k])*.5);
 return [...columns.flat(),...p.map((v,k)=>v-columns[0][k]*origin[0]-columns[1][k]*origin[1]-columns[2][k]*origin[2])];
}

export function emySkinFrames(l,rotate,bind=EMY_SKIN_REST){
 const centers=[l.body,l.sleep?[-.055,.16,-.27]:l.stretch?[0,.34,-.33]:l.sit?[0,.16,-.26]:restCenters[1],
  l.sleep?[.04,.17,.04]:l.stretch?[0,.20,.19]:l.sit?[0,.40,.06]:restCenters[2],
  l.sleep?[.09,.17,.12]:l.stretch?[0,.22,.26]:l.sit?[0,.49,.12]:restCenters[3],
  l.sleep?[.09,.17,.12]:l.stretch?[0,.18,.26]:l.sit?[0,.40,.12]:restCenters[4]];
 const frames=centers.map((p,i)=>{
  const center=emyRetarget(p,restCenters[i],bind.centers[i]);
  if(i>0)center[0]+=l.body[0]*(i===1?.9:.43);
  center[1]+=(l.stairLift??0)+(l.stairGrade??0)*bind.centers[i][2];
  const basePitch=i===0?(l.sleep?.12:l.stretch?.25:l.sit?-.65:0):0;
  const scale=i===0?(l.sleep?[1.1,.78,1.03]:l.stretch?[1,.88,1.22]:[1,1,1]):(l.sleep&&i>2?[.9,.65,.9]:[1,1,1]);
  if(i===2||i===4){scale[0]*=1+(l.breath||0);scale[1]*=1+.32*(l.breath||0);}
  return emySkinMatrix(center,[basePitch+(l.bodyPitch??0),0,0],scale,bind.centers[i],rotate);
 });
 for(const key of legKeys){
  const rest=bind.legs[key],{hip,knee,paw}=l.legs[key];
  frames.push(emySegmentMatrix(rest.hip,rest.knee,hip,knee,rotate),emySegmentMatrix(rest.knee,rest.paw,knee,paw,rotate),
   emySkinMatrix(paw,[0,0,0],[1,1,1],rest.paw,rotate));
 }
 return frames;
}
