import {readFile,writeFile} from 'node:fs/promises';
import {deflateSync} from 'node:zlib';
import {decodeCoatPNG} from '../../src/lab/emy-variants/mega/emy-coat.js';
import {EMY_NEURAL,EMY_REST} from '../../src/lab/emy-variants/mega/assets/emy/neural-bind.js';

// Always repaint the unmodified source atlas; running twice must not accumulate paint.
const atlasPath = '../../src/lab/emy-variants/';
const source = await readFile(new URL(atlasPath+'polish/assets/emy/neural-coat.png',import.meta.url));
const {width:W,height:H,data:rgba} = await decodeCoatPNG(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength));
const n=W*H;
const array=(v,T)=>new T(Uint8Array.from(Buffer.from(v,'base64')).buffer);
const attrs=array(EMY_NEURAL.attributes,Float32Array), scan=array(EMY_NEURAL.skinReference,Float32Array);
const indices=array(EMY_NEURAL.indices,Uint16Array);
const [left,right]=EMY_REST.eyeCentersInScan;
const mid=left.map((x,k)=>(x+right[k])*.5);
const D=Math.hypot(right[0]-left[0],right[2]-left[2]);
const rx=(right[0]-left[0])/D,rz=(right[2]-left[2])/D;
const frontSign=Math.sign(rz*Math.sin(EMY_REST.scanFaceYaw)-rx*Math.cos(EMY_REST.scanFaceYaw));
const fx=rz*frontSign,fz=-rx*frontSign;
const sat=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t);};
const band=(v,a,b,feather)=>smooth(a-feather,a,v)*(1-smooth(b,b+feather,v));
const bell=(x,w)=>Math.exp(-.5*(x/w)**2);
const ellipse=(x,y,w,h)=>Math.exp(-.5*((x/w)**2+(y/h)**2));
const mix=(a,b,t)=>a+(b-a)*t;
const lum=i=>.299*rgba[i]+.587*rgba[i+1]+.114*rgba[i+2];
const palette={
 tabby:[131,117,110],root:[145,129,121],back:[164,149,140],side:[181,165,155],silver:[191,176,165],
 bridge:[209,194,183],cheek:[222,210,199],muzzle:[229,219,210],chin:[234,225,217],
 bib:[238,229,222],tips:[242,235,229],ear:[213,182,169],nose:[180,141,128],
 nostril:[156,119,107],mouth:[119,100,93],liner:[81,72,63],iris:[195,193,124],
 honey:[216,211,148],olive:[146,151,91],pupil:[37,37,30],whisker:[243,236,228]
};
const P=palette;
function glaze(c,target,amount){const a=sat(amount);for(let k=0;k<3;k++)c[k]=mix(c[k],target[k],a);}
const p3=(a,i)=>[a[i],a[i+1],a[i+2]];
function normal(a,b,c){
 const u=b.map((v,k)=>v-a[k]),v=c.map((s,k)=>s-a[k]);
 return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
}
const nv=scan.length/3,nt=indices.length/3;
// The packer keeps the scan vertex order. Read its quantized influences once.
const mesh=await readFile(new URL(atlasPath+'mega/assets/emy/mega-mesh.bin',import.meta.url));
if(mesh.toString('ascii',0,4)!=='MEMI'||mesh.readUInt32LE(4)!==1||mesh.readUInt32LE(8)!==nv)
 throw Error('Mega mesh does not match the scan vertex layout');
const limbByVertex=new Float32Array(nv),tailByVertex=new Float32Array(nv);
for(let i=0;i<nv;i++){
 const offset=16+i*48;
 for(let slot=0;slot<4;slot++){
  const bone=mesh[offset+28+slot],weight=mesh.readUInt16LE(offset+32+2*slot)/65535;
  if(bone>=5&&bone<=16)limbByVertex[i]+=weight;
  if(bone>=20)tailByVertex[i]+=weight;
 }
}
const scanNormals=new Float64Array(scan.length);
const parent=Int32Array.from({length:nt},(_,i)=>i);
function root(i){while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i];}return i;}
const corners=new Map(),cornerId=new Int32Array(nv),edges=new Map();
for(let i=0;i<nv;i++){
 const key=[...scan.subarray(3*i,3*i+3),attrs[i*8+6],attrs[i*8+7]].map(x=>Math.round(x*1e6)).join('/');
 if(!corners.has(key))corners.set(key,corners.size);
 cornerId[i]=corners.get(key);
}
for(let j=0;j<nt;j++){
 const ids=Array.from(indices.subarray(j*3,j*3+3));
 const face=normal(...ids.map(i=>p3(scan,i*3))),bindFace=normal(...ids.map(i=>p3(attrs,i*8)));
 const facing=ids.reduce((sum,i)=>sum+bindFace.reduce((s,v,k)=>s+v*attrs[i*8+3+k],0),0);
 for(const i of ids)for(let k=0;k<3;k++)scanNormals[i*3+k]+=face[k]*(facing<0?-1:1);
 for(let k=0;k<3;k++){
  const a=cornerId[ids[k]],b=cornerId[ids[(k+1)%3]],key=Math.min(a,b)*nv+Math.max(a,b);
  if(edges.has(key))parent[root(j)]=root(edges.get(key));else edges.set(key,j);
 }
}
for(let i=0;i<nv;i++){const v=i*3,len=Math.hypot(...scanNormals.subarray(v,v+3))||1;for(let k=0;k<3;k++)scanNormals[v+k]/=len;}

const uvChart=new Int32Array(n).fill(-1),coverage=new Float32Array(n).fill(-Infinity);
const limbs=new Float32Array(n),tails=new Float32Array(n);
const pos=new Float32Array(3*n),facing=new Float32Array(n),ny=new Float32Array(n),footprint=new Float32Array(n);
for(let j=0;j<nt;j++){
 const ids=indices.subarray(3*j,3*j+3);
 const [a,b,c]=Array.from(ids,i=>[attrs[i*8+6]*W-.5,(1-attrs[i*8+7])*H-.5]);
 const area=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
 if(Math.abs(area)<1e-9)continue;
 const px=Math.min(.09,Math.sqrt(Math.hypot(...normal(...Array.from(ids,i=>p3(scan,3*i))))/Math.abs(area))/D);
 const chart=root(j);
 for(let y=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])));y<=Math.min(H-1,Math.floor(Math.max(a[1],b[1],c[1])));y++){
  for(let x=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])));x<=Math.min(W-1,Math.floor(Math.max(a[0],b[0],c[0])));x++){
   const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/area;
   const v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/area;
   const w=1-u-v,min=Math.min(u,v,w),i=y*W+x;
   if(min<-.00001||min<=coverage[i])continue;
   const inter=(arr,k)=>u*arr[ids[0]*3+k]+v*arr[ids[1]*3+k]+w*arr[ids[2]*3+k];
   for(let k=0;k<3;k++)pos[3*i+k]=inter(scan,k);
   const nx=inter(scanNormals,0),up=inter(scanNormals,1),nz=inter(scanNormals,2),len=Math.hypot(nx,up,nz)||1;
   facing[i]=(nx*fx+nz*fz)/len;ny[i]=up/len;footprint[i]=px;
   limbs[i]=u*limbByVertex[ids[0]]+v*limbByVertex[ids[1]]+w*limbByVertex[ids[2]];
   tails[i]=u*tailByVertex[ids[0]]+v*tailByVertex[ids[1]]+w*tailByVertex[ids[2]];
   uvChart[i]=chart;coverage[i]=min;
  }
 }
}

// Fit only the source's existing warm nose patch inside its anatomical window.
// A small prior keeps the mouth and whisker pads from pulling the centre down.
let noseX=0,noseY=0,noseW=0;
function facePoint(i){
 const x=pos[3*i]-mid[0],z=pos[3*i+2]-mid[2];
 return [(x*rx+z*rz)/D,(pos[3*i+1]-mid[1])/D,(x*fx+z*fz)/D];
}
for(let i=0;i<n;i++)if(uvChart[i]>=0&&rgba[4*i+3]===255){
 const [x,y,z]=facePoint(i);
 if(Math.abs(x)>.29||y<-.83||y>-.18||z<-.12)continue;
 const at=4*i,w=ellipse(x,y+.48,.17,.20)*smooth(.02,.5,facing[i])*smooth(6,25,rgba[at]-rgba[at+1])*smooth(2,18,rgba[at]-rgba[at+2]);
 noseX+=w*x;noseY+=w*y;noseW+=w;
}
noseX=noseW>1?noseX/noseW:0;noseY=noseW>1?noseY/noseW:-.47;
function eyeCoverage(i){return 1-smooth(.79,.99,rgba[4*i+3]/255);}
function anatomy(i){
 const [X,Y,Z]=facePoint(i),x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2],a=Math.abs(X);
 const front=smooth(-.98,-.33,Z)*smooth(-.52,.25,facing[i]);
 const face=front*band(Y,-1.00,1.04,.28)*(1-smooth(1.18,1.72,a));
 const aperture=ellipse(a-.50,Y,.32,.255)*smooth(-.59,-.23,Z);
 const ear=band(a,.48,1.38,.27)*band(Y,.64,1.67,.28)*smooth(-.55,.42,facing[i])*smooth(-1.55,-.78,Z);
 const bib=smooth(.162,.261,z)*(1-smooth(.108,.175,Math.abs(x-.010)))*band(y,.165,.38,.07);
 const noseZone=ellipse(X-noseX,Y-noseY,.19,.13)*front*smooth(-.26,.03,Z);
 return {X,Y,Z,x,y,z,a,front,face,aperture,ear,bib,noseZone};
}
const group=new Uint8Array(n),value=new Float32Array(n);
for(let i=0;i<n;i++){
 value[i]=lum(i*4);if(uvChart[i]<0)continue;
 const s=anatomy(i);
 group[i]=s.aperture*eyeCoverage(i)>.05||rgba[i*4+3]<245?1:s.noseZone>.52?2:s.ear>.24?3:s.face>.34?4:s.bib>.38?5:6;
}
// Chart- and anatomy-aware taps retain medium-scale coat detail without
// borrowing darkness from a neighbouring UV island or the eye aperture.
const taps=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
function blur(input,radii){
 const result=new Float32Array(input);
 for(let i=0;i<n;i++)if(uvChart[i]>=0){
  const x=i%W,y=Math.floor(i/W);
  let sum=input[i]*3,weight=3;
  for(const rad of radii)for(const [dx,dy] of taps){
   const col=x+dx*rad,row=y+dy*rad;
   if(col<0||row<0||col>=W||row>=H)continue;
   const j=row*W+col;
   if(uvChart[i]!==uvChart[j]||group[j]!==group[i])continue;
   const dist=Math.hypot(pos[3*j]-pos[3*i],pos[3*j+1]-pos[3*i+1],pos[3*j+2]-pos[3*i+2]);
   const w=1-smooth(.009*rad,.021*rad,dist);
   sum+=input[j]*w;weight+=w;
  }
  result[i]=sum/weight;
 }
 return result;
}
const fine=blur(value,[1,2]),broad=blur(fine,[3,6,10]);
const painted=new Uint8Array(rgba);
const fan=[[.18,.84,-.055,.12],[.25,1.04,-.020,.055],[.30,1.14,.014,-.018],[.27,1.04,.061,-.095],[.24,.91,.090,-.17]];
// UV islands may rotate. Use scan height to choose the lid above each opening.
function upperLid(i,region,eyeHeight,Y){
 if(region<.04||Y<eyeHeight-.045||rgba[i*4+3]<250)return 0;
 const col=i%W,row=Math.floor(i/W);
 let edge=0;
 for(const [dx,dy] of taps){
  const u=col+dx,v=row+dy;
  if(u<0||u>=W||v<0||v>=H)continue;
  const j=v*W+u;
  if(uvChart[j]!==uvChart[i]||pos[3*j+1]>=pos[3*i+1])continue;
  edge=Math.max(edge,eyeCoverage(j)/Math.hypot(dx,dy));
 }
 return edge*smooth(.04,.38,region)*smooth(-.045,.035,Y-eyeHeight);
}
function paint(i){
 const {X,Y,Z,x,y,z,a,front,face,aperture,ear,bib,noseZone}=anatomy(i);
 const raw=4*i,bright=value[i],side=X<0?-1:1;
 const c=P.back.slice(),lateral=smooth(.018,.117,Math.abs(x));
 glaze(c,P.side,.74*lateral+.14*(1-ny[i]));
 glaze(c,P.root,.36*smooth(.28,.39,y)*(1-lateral)*smooth(.09,-.13,z));
 glaze(c,P.silver,.22*lateral*(1-smooth(.22,.34,y)));
 // Broad value changes follow the swept-back shoulder and descend along the flank.
 const body=(1-Math.max(face,ear,bib,limbs[i],tails[i]))*smooth(.13,.28,y);
 const drop=lateral*(1-smooth(-.02,.22,z));
 const across=y-z*mix(.12,.68,drop)+.10*Math.abs(x);
 const sweep=.66*Math.sin(53*across+.65*Math.sin(12*z))+
  .34*Math.sin(29*across-1.2*Math.sin(9*x+5*z));
 for(let k=0;k<3;k++)c[k]+=5*body*sweep;
 const leg=limbs[i]*(1-smooth(.17,.285,y));
 glaze(c,P.silver,.85*leg);
 const ring=Math.cos(y*85+2.2*Math.sin(20*x)+1.0*Math.sin(21*z));
 glaze(c,P.root,.13*leg*smooth(.15,.92,ring)*smooth(.025,.064,y)*(.35+.65*lateral));
 glaze(c,P.cheek,.78*leg*(1-smooth(.027,.103,y)));
 const tail=tails[i]*(1-limbs[i]);
 glaze(c,P.back,tail*(.59+.24*Math.max(0,ny[i])));
 glaze(c,P.side,.46*tail*(1-Math.max(0,ny[i])));
 glaze(c,P.root,.12*tail*smooth(.18,.98,Math.cos(-z*38+5*x+1.4*Math.sin(16*z))));
 const bibCore=bib*(1-smooth(.028,.108,Math.abs(x-.01)));
 glaze(c,P.silver,bib);glaze(c,P.cheek,.88*bib);glaze(c,P.bib,.88*bibCore);
 const drape=x-.01-(x-.01)*1.6*(y-.26);
 const flow=.50+.31*Math.cos(57*drape+1.2*Math.sin(9*y+4*z))+
  .19*Math.cos(33*drape-.8*Math.sin(12*y-5*z));
 glaze(c,P.tips,.06*bibCore*flow*smooth(90,190,fine[i]));
 let muzzleWeight=0;
 if(face>.0001){
  const f=P.side.slice(),ax=Math.abs(X-noseX);
  glaze(f,P.back,smooth(.02,.64,Y)+.40*smooth(.70,1.30,a));
  // The lateral cheeks share the warm taupe of the flank, framing the ivory muzzle.
  glaze(f,P.side,.90*ellipse(a-.59,Y+.26,.56,.37));
  const split=.012*Math.sin(7*Y+side*.84)+side*.012;
  const browZone=band(Y,.21,.88,.18);
  const inner=.12+.18*Y+.055*Math.sin(4.1*Y+.3)+split;
  const outer=.42+.21*Y+.04*Math.sin(5.3*Y)+split;
  const fold=Math.max(bell(a-inner,.047),.85*bell(a-outer,.065),.38*bell(a-(.025+.11*Math.abs(Y-.56)),.030));
  const foreheadStrength=mix(.55,.90,smooth(.24,.75,Y));
  glaze(f,P.tabby,foreheadStrength*browZone*fold);
  const eyeY=side*(right[1]-left[1])/(2*D);
  glaze(f,P.bridge,.88*(1-.18*smooth(.46,.79,a))*ellipse(a-.47,Y-eyeY-.19,.32,.085));
  glaze(f,P.cheek,.57*ellipse(a-.39,Y-eyeY-.16,.19,.071));
  for(let k=0;k<3;k++){
   const path=eyeY-.075-.13*k-.22*(a-.70)+.21*(a-.95)**2;
   glaze(f,P.tabby,(.55-k*.09)*band(a,.72,1.20-.05*k,.14)*bell(Y-path,.032+.011*k));
  }
  const bridge=band(Y,noseY+.065,.07,.15)*bell(X-noseX,mix(.094,.148,smooth(noseY,0,Y)));
  glaze(f,P.bridge,.86*bridge);
  const pads=ellipse(ax-.265,Y-noseY+.10,.220,.175);
  glaze(f,P.muzzle,.98*pads);
  const chin=ellipse(X-noseX,Y-noseY+.34,.36,.15);
  glaze(f,P.chin,.95*chin);
  muzzleWeight=face*smooth(.12,.72,Math.max(pads,chin));
  // A short philtrum and two restrained lateral splits under the pads.
  const phil=band(Y,noseY-.21,noseY-.08,.027)*bell(X-noseX,.016);
  const mouth=band(ax,.015,.30,.045)*bell(Y-(noseY-.216+.049*ax),.014);
  glaze(f,P.mouth,.48*Math.max(phil,mouth));
  for(let k=0;k<fan.length;k++){
   const [start,end,at,slope]=fan[k],t=(ax-start)/(end-start),tc=sat(t);
   const yy=noseY-.12+at+slope*tc+.046*tc*tc+side*.008*Math.sin(tc*4+k);
   const width=mix(.009,.0045,tc),pixel=Math.min(.040,footprint[i]*.32);
   const hair=bell(Y-yy,Math.hypot(width,pixel))*width/Math.hypot(width,pixel);
   glaze(f,P.whisker,.94*band(t,.025,.94,.06)*hair);
   glaze(f,P.root,.31*ellipse(ax-start,Y-(noseY-.12+at),.012,.011));
  }
  // The dark stroke follows the source aperture edge (upper lashes only).
  glaze(f,P.liner,.83*upperLid(i,aperture,eyeY,Y));
  glaze(c,f,face);
 }
 const pinkSignal=smooth(3,22,rgba[raw]-rgba[raw+1])*smooth(1,15,rgba[raw]-rgba[raw+2]);
 const noseMask=smooth(.20,.60,noseZone)*smooth(.10,.74,.88*pinkSignal+.18*smooth(121,68,bright));
 if(noseMask>0){
  const nose=P.nose.slice();glaze(nose,P.nostril,.81*(1-smooth(57,126,bright)));
  glaze(c,nose,noseMask);
 }
 if(ear>.0001){
  const t=sat((Y-.70)/1.05),centre=.81+.22*t+side*.036;
  const interior=ear*bell(a-centre,.25-.105*t);
  const warm=smooth(2,24,rgba[raw]-rgba[raw+2]);
  glaze(c,P.ear,interior*(.36+.36*warm));
  const acrossEar=a-centre;
  const fringe=.5+.5*Math.sin(38*acrossEar+1.5*Math.sin(3.8*t+side*.8)+.65*Math.sin(16*acrossEar-2*t));
  const innerRim=smooth(.35,.88,Math.abs(acrossEar)/(.25-.105*t));
  glaze(c,P.cheek,interior*(.65-.31*t));
  glaze(c,P.bib,interior*sat(.63*(1-t)+.17*innerRim+.46*smooth(.48,.93,fringe)*(.32+.68*(1-warm))));
 }
 const medium=fine[i]-broad[i],high=bright-fine[i];
 const faceWeight=face*(1-ear);
 const facialMedium=mix(mix(.48,.73,faceWeight),.45,muzzleWeight);
 const facialHigh=mix(mix(.24,.49,faceWeight),.08,muzzleWeight);
 const mediumGain=mix(mix(facialMedium,.46,ear),.30,bib);
 const highGain=mix(mix(facialHigh,.20,ear),.04,bib);
 const detail=medium*mediumGain+high*highGain+
  .16*Math.max(-39,Math.min(39,broad[i]-133));
 const sourceDetail=mix(detail,.70*(bright-broad[i]),noseMask);
 const valueShift=sourceDetail;
 for(let k=0;k<3;k++)c[k]+=valueShift;
 if(rgba[raw+3]<255){
  // Outside the active eye, hidden RGB belongs to the source data.
  if(aperture<.001)return;
  const alphaEye=eyeCoverage(i);
  const exposure=alphaEye*smooth(.04,.39,aperture);
  const tint=P.olive.slice();
  glaze(tint,P.iris,smooth(47,143,bright));
  glaze(tint,P.honey,smooth(143,218,bright));
  const tintValue=.299*tint[0]+.587*tint[1]+.114*tint[2];
  // Tint chroma separately so the source's iris striations and pupil survive.
  const colourStrength=.65*smooth(28,85,bright);
  for(let k=0;k<3;k++){
   const original=rgba[raw+k];
   const corrected=bright+(tint[k]-tintValue)+.18*(tintValue-bright);
   c[k]=mix(original,corrected,exposure*colourStrength);
  }
 }
 for(let k=0;k<3;k++)painted[raw+k]=Math.max(0,Math.min(255,Math.round(c[k])));
}
for(let i=0;i<n;i++)if(uvChart[i]>=0)paint(i);

// Grow pigments into unclaimed, opaque padding only. Resolve distance ties
// between different charts by leaving their original separator in place.
let owners=new Int32Array(uvChart);
for(let pass=0;pass<5;pass++){
 const next=owners.slice(),copy=painted.slice();
 for(let i=0;i<n;i++){
  if(owners[i]!==-1||rgba[4*i+3]!==255)continue;
  const x=i%W,y=Math.floor(i/W);let owner=-1,found=-1;
  for(const [dx,dy] of taps){
   if(x+dx<0||x+dx>=W||y+dy<0||y+dy>=H)continue;
   const j=i+dy*W+dx;if(owners[j]<0||rgba[j*4+3]!==255)continue;
   if(owner>=0&&owner!==owners[j]){owner=-2;break;}
   if(found<0){owner=owners[j];found=j;}
  }
  if(owner===-2){next[i]=-2;continue;}
  if(found<0)continue;
  next[i]=owner;for(let k=0;k<3;k++)painted[i*4+k]=copy[found*4+k];
 }
 owners=next;
}

function chunk(type,data){
 const name=Buffer.from(type),out=Buffer.alloc(data.length+12);
 out.writeUInt32BE(data.length);name.copy(out,4);data.copy(out,8);
 let crc=0xffffffff;
 for(let i=4;i<8+data.length;i++){
  crc^=out[i];for(let b=0;b<8;b++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
 }
 out.writeUInt32BE((crc^0xffffffff)>>>0,out.length-4);return out;
}
const header=Buffer.alloc(13);header.writeUInt32BE(W);header.writeUInt32BE(H,4);header[8]=8;header[9]=6;
const stride=W*4,raw=Buffer.alloc((stride+1)*H);
for(let y=0;y<H;y++){
 const start=y*(stride+1);raw[start]=1;
 for(let k=0;k<stride;k++)raw[start+1+k]=(painted[y*stride+k]-(k>=4?painted[y*stride+k-4]:0))&255;
}
const png=Buffer.concat([source.subarray(0,8),chunk('IHDR',header),chunk('sRGB',Buffer.from([0])),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
await writeFile(new URL(atlasPath+'mega/assets/emy/mega-coat.png',import.meta.url),png);
