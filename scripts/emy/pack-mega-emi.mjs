import {writeFile} from 'node:fs/promises';
import {EMY_NEURAL,EMY_REST} from '../../src/lab/emy-variants/mega/assets/emy/neural-bind.js';
import {EMY_NEURAL_BIND,tailBind} from '../../src/lab/emy-variants/mega/emy-neural-rig.js';

function packMegaMesh(source,reference,indices,EMY_REST,bind,tailBind){
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
 const restCenters=[[0,.31,-.12],[0,.29,-.31],[0,.35,.09],[0,.43,.15],[0,.35,.22]];
const EMY_SKIN_BONES=['body','pelvis','shoulders','neck','chest'];
const legRest={};
for(const front of [true,false])for(const side of [-1,1]){
 const key=(front?'front':'hind')+side,hip=[side*.10,front?.36:.31,front?.11:-.30],paw=[side*.105,.030,front?.20:-.34];
 const knee=hip.map((v,k)=>(v+paw[k])*.5);knee[2]+=front?-.035:.07;
 legRest[key]={hip,knee,paw};
 EMY_SKIN_BONES.push(...['upper','lower','paw'].map(segment=>key+'-'+segment));
}
const legKeys=Object.keys(legRest);
const EMY_SKIN_REST={centers:restCenters,legs:legRest};

function emySkinWeights(p,bind=EMY_SKIN_REST){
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

function normalizeEmyWeights(weights){
 const chosen=weights.sort((a,b)=>b[1]-a[1]).slice(0,4);
 while(chosen.length<4)chosen.push([0,0]);
 const total=chosen.reduce((sum,[,weight])=>sum+weight,0)||1;
 return chosen.flatMap(([id,weight])=>[id,weight/total]);
}

 const headBone = EMY_SKIN_BONES.length, firstEar = headBone+1, firstTail = firstEar+2;

 const eyesInSource = EMY_REST.eyeCentersInScan;
const eyeMidpoint=eyesInSource[0].map((v,k)=>(v+eyesInSource[1][k])*.5);
const eyeLine=eyesInSource[1].map((v,k)=>v-eyesInSource[0][k]);
const eyeWidth=Math.hypot(eyeLine[0],eyeLine[2]);
const eyeRight=[eyeLine[0]/eyeWidth,eyeLine[2]/eyeWidth];

 const tailSegments=tailBind.length-1,head=EMY_REST.scanHead;
 const count=source.length/8,header=16,stride=48;
 const buffer=new ArrayBuffer(header+count*stride+indices.length*2);
 const out=new DataView(buffer);
 out.setUint32(0,0x4d454d49,false);out.setUint32(4,1,true);
 out.setUint32(8,count,true);out.setUint32(12,indices.length,true);
 for(let i=0;i<count;i++){
  const at=header+i*stride,j=i*8;
  const original=Array.from(reference.subarray(i*3,i*3+3)),[x,y,z]=original;
  const fromHead=original.map((v,k)=>v-head[k]);
  const radial=Math.hypot(fromHead[0],fromHead[2]);
  const facing=fromHead[0]*Math.sin(EMY_REST.scanFaceYaw)+fromHead[2]*Math.cos(EMY_REST.scanFaceYaw);
  const chin=smooth(.018,.075,facing)*smooth(.332,.402,y);
  const skull=smooth(.324,.444,y)*(1-smooth(.148,.223,radial));
  const headWeight=Math.max(chin*(1-smooth(.15,.204,radial)),skull);
  const faceSide=fromHead[0]*Math.cos(EMY_REST.scanFaceYaw)-fromHead[2]*Math.sin(EMY_REST.scanFaceYaw);
  const tailWeight=smooth(.117,.214,-z)*(1-smooth(.25,.322,y))*
   (1-smooth(.060,.132,Math.abs(x-tailBind[0][0]))*(1-smooth(.17,.26,-z)));
  const tailAt=clamp((-.110-z)/.360)*tailSegments;
  const tailFrom=Math.floor(tailAt),tailTo=Math.min(tailSegments,tailFrom+1),tailMix=tailAt-tailFrom;
  const earWeight=headWeight*smooth(.486,.553,y)*smooth(.032,.067,Math.abs(faceSide));
  // Hierarchical mixing reserves the remainder for neck and shoulders.
  const headShare=headWeight*(1-tailWeight),earShare=earWeight*(1-tailWeight);
  const weights=emySkinWeights(original,bind);
  const influences=[];
  for(let k=0;k<8;k+=2)influences.push([weights[k],weights[k+1]*(1-headWeight)*(1-tailWeight)]);
  influences.push([headBone,headShare-earShare],
   [firstEar+Number(faceSide>0),earShare],
   [firstTail+tailFrom,tailWeight*(1-tailMix)],[firstTail+tailTo,tailWeight*tailMix]);

  const rightEye=(x-eyeMidpoint[0])*eyeRight[0]+(z-eyeMidpoint[2])*eyeRight[1]>0;
  const iris=eyesInSource[Number(rightEye)];
  const lateral=(x-iris[0])*eyeRight[0]+(z-iris[2])*eyeRight[1];
  const height=(y-iris[1])/.014;
  // A low frequency mask follows the anatomy. The original atlas still
  // supplies every marking, including dark ear edges and the chin pattern.
  const chest=smooth(.21,.30,z)*(1-smooth(.33,.43,y))*smooth(.15,.24,y);
  const ear=smooth(.494,.554,y)*smooth(.032,.075,Math.abs(faceSide));
  const jaw=smooth(.025,.087,facing)*smooth(.318,.37,y)*(1-smooth(.392,.44,y));
  const silver=Math.max(.55*chest,ear,.82*jaw);
  // Store scan-space aperture coordinates beside the bind; split UV seams agree.
  const depth=(x-iris[0])*(-eyeRight[1])+(z-iris[2])*eyeRight[0];
  const radius=Math.hypot(lateral/.029,(y-iris[1])/.021,depth/.033);
  const influence=1-smooth(.42,1.22,radius);

  // Keep source positions and UVs at full float precision.
  for(let k=0;k<3;k++){
   out.setFloat32(at+4*k,source[j+k],true);
   out.setInt16(at+12+2*k,Math.round(clamp(source[j+3+k],-1,1)*32767),true);
  }
  out.setUint16(at+18,Math.round(influence*65535),true);
  out.setFloat32(at+20,source[j+6],true);out.setFloat32(at+24,source[j+7],true);
  const skin=normalizeEmyWeights(influences);
  let units=65535;
  for(let k=0;k<4;k++){
   const w=k===3?units:Math.min(units,Math.round(skin[2*k+1]*65535));
   units-=w;out.setUint8(at+28+k,skin[2*k]);out.setUint16(at+32+2*k,w,true);
  }
  out.setInt16(at+40,Math.round(clamp(height,-2,2)*8192),true);
  out.setInt16(at+42,Math.round(silver*8192),true);
  // Project a directed coat flow instead of a uniform world-space tangent.
  const down=smooth(.09,.24,y)*(1-smooth(.44,.53,y));
  const fx=.16*Math.tanh((source[j]-.01)*10),fy=-.48-.45*down,fz=-.70+.48*down;
  const nx=source[j+3],ny=source[j+4],nz=source[j+5],dot=fx*nx+fy*ny+fz*nz;
  let tx=fx-dot*nx,ty=fy-dot*ny,tz=fz-dot*nz;
  if(Math.hypot(tx,ty,tz)<.025){tx=1-nx*nx;ty=-nx*ny;tz=-nx*nz;}
  const sum=Math.abs(tx)+Math.abs(ty)+Math.abs(tz)||1;
  let u=tx/sum,v=ty/sum;
  if(tz<0){const old=u;u=(1-Math.abs(v))*(Math.sign(u)||1);v=(1-Math.abs(old))*(Math.sign(v)||1);}
  out.setInt16(at+44,Math.round(u*32767),true);out.setInt16(at+46,Math.round(v*32767),true);
 }
 new Uint16Array(buffer,header+count*stride).set(indices);
 return buffer;
}

const bytes=s=>Uint8Array.from(Buffer.from(s,'base64')).buffer;
const mesh=packMegaMesh(new Float32Array(bytes(EMY_NEURAL.attributes)),new Float32Array(bytes(EMY_NEURAL.skinReference)),
 new Uint16Array(bytes(EMY_NEURAL.indices)),EMY_REST,EMY_NEURAL_BIND,tailBind);
await writeFile(new URL('../../src/lab/emy-variants/mega/assets/emy/mega-mesh.bin',import.meta.url),new Uint8Array(mesh));
