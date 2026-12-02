const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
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
 const centers=[l.body,l.sleep?[-.030,.185,-.29]:l.stretch?[0,.34,-.33]:l.sit?[0,.16,-.26]:restCenters[1],
  l.sleep?[.025,.205,.07]:l.stretch?[0,.20,.19]:l.sit?[0,.40,.06]:restCenters[2],
  l.sleep?[.055,.225,.145]:l.stretch?[0,.22,.26]:l.sit?[0,.49,.12]:restCenters[3],
  l.sleep?[.055,.225,.145]:l.stretch?[0,.18,.26]:l.sit?[0,.40,.12]:restCenters[4]];
 const frames=centers.map((p,i)=>{
  const center=emyRetarget(p,restCenters[i],bind.centers[i]);
  if(i>0)center[0]+=l.body[0]*(i===1?.9:.43);
  center[1]+=(l.stairLift??0)+(l.stairGrade??0)*bind.centers[i][2];
  const basePitch=i===0?(l.sleep?.12:l.stretch?.25:l.sit?-.65:0):0;
  const scale=i===0?(l.sleep?[1.06,.86,1.02]:l.stretch?[1,.88,1.22]:[1,1,1]):(l.sleep&&i>2?[.96,.82,.96]:[1,1,1]);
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
