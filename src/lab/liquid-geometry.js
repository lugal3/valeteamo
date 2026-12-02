// Convex liquid fill, clipped against the inner wall of a tapered glass.
// Uses one bounded mesh per glass, no fluid particles or render-target passes.
const N=16,EPS=1e-8;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function vesselInterior(box){
 return box.surface==='porcelain'?{bottomY:-.33,bottomRadius:.28,rimY:.44,rimRadius:.418}:{bottomY:-.355,bottomRadius:.335,rimY:.448,rimRadius:.428};
}
function vessel(box){
 const bottom=[],rim=[],interior=vesselInterior(box);
 for(let i=0;i<N;i++){
  const a=i*2*Math.PI/N,c=Math.cos(a),s=Math.sin(a);
  bottom.push([c*box.w*interior.bottomRadius,box.h*interior.bottomY,s*box.d*interior.bottomRadius]);
  rim.push([c*box.w*interior.rimRadius,box.h*interior.rimY,s*box.d*interior.rimRadius]);
 }
 const faces=[bottom, [...rim].reverse()];
 for(let i=0;i<N;i++){const j=(i+1)%N;faces.push([bottom[i],rim[i],rim[j],bottom[j]]);}
 // Normalize winding once; all faces point away from the vessel interior.
 for(const f of faces){
  const center=mul(f.reduce(add,[0,0,0]),1/f.length);
  if(dot(cross(sub(f[1],f[0]),sub(f[2],f[0])),center)<0)f.reverse();
 }
 return {faces,bottom,rim};
}
function clip(v,n,level,makeMesh=false){
 const clipped=[],points=[];
 for(const face of v.faces){
  const out=[];
  for(let i=0;i<face.length;i++){
   const a=face[i],b=face[(i+1)%face.length],da=dot(a,n)-level,db=dot(b,n)-level;
   if(da<=EPS)out.push(a);
   if((da< -EPS&&db>EPS)||(da>EPS&&db< -EPS)){
    const p=add(a,mul(sub(b,a),da/(da-db)));out.push(p);points.push(p);
   }else if(Math.abs(da)<=EPS)points.push(a);
  }
  if(out.length>=3)clipped.push(out);
 }
 const cap=[];
 for(const p of points)if(!cap.some(q=>Math.hypot(...sub(p,q))<1e-6))cap.push(p);
 if(cap.length>=3){
  const center=mul(cap.reduce(add,[0,0,0]),1/cap.length),u=unit(cross(Math.abs(n[1])>.8?[1,0,0]:[0,1,0],n)),w=cross(n,u);
  cap.sort((a,b)=>Math.atan2(dot(sub(a,center),w),dot(sub(a,center),u))-Math.atan2(dot(sub(b,center),w),dot(sub(b,center),u)));
 }
 let volume=0;
 for(const f of [...clipped,...(cap.length>=3?[cap]:[])])for(let i=1;i<f.length-1;i++)volume+=dot(f[0],cross(f[i],f[i+1]))/6;
 return {volume:Math.abs(volume),faces:makeMesh?clipped:null,cap:makeMesh?cap:null};
}
export function vesselLocalOffset(p,box){
 const r=box.roll||0,t=box.pitch||0,y=box.yaw||0,cr=Math.cos(r),sr=Math.sin(r),cp=Math.cos(t),sp=Math.sin(t),cy=Math.cos(y),sy=Math.sin(y);
 const x=p[0]*cr-p[1]*sr,yy=p[0]*sr+p[1]*cr,z=yy*sp+p[2]*cp;
 return [x*cy-z*sy,yy*cp-p[2]*sp,x*sy+z*cy];
}
const vessels=new Map();
export function liquidGeometry(box,amount,sloshX=0,sloshZ=0){
 const key=[box.w,box.h,box.d,box.surface==='porcelain'].join(',');
 let v=vessels.get(key);if(!v){v=vessel(box);v.full=clip(v,[0,1,0],box.h).volume;vessels.set(key,v);}
 const up=unit([sloshX,1,sloshZ]);
 // Inverse rotation via dot products with the vessel's rotated basis.
 const n=unit([[1,0,0],[0,1,0],[0,0,1]].map(axis=>dot(vesselLocalOffset(axis,box),up)));
 const dots=[...v.bottom,...v.rim].map(p=>dot(p,n)),min=Math.min(...dots),max=Math.max(...dots);
 const full=v.full;
 const limit=Math.min(...v.rim.map(p=>dot(p,n)))-.00015;
 const capacity=clamp(clip(v,n,limit).volume/full,0,1);
 const wanted=clamp(amount,0,capacity)*full;
 let lo=min,hi=Math.max(min,limit);
 // Monotone volume search; resolution well below a millimetre at rest.
 for(let i=0;i<9;i++){const mid=(lo+hi)/2;if(clip(v,n,mid).volume<wanted)lo=mid;else hi=mid;}
 const level=(lo+hi)/2,fill=clip(v,n,level,true),shell=[],surface=[];
 function triangulate(face,normal,out){
  if(face.length<3)return;
  const norm=vesselLocalOffset(normal,box);
  for(let i=1;i<face.length-1;i++)for(const p of [face[0],face[i],face[i+1]])out.push(...vesselLocalOffset(p,box),...norm);
 }
 if(wanted>1e-9){
  for(const face of fill.faces){const normal=unit(cross(sub(face[1],face[0]),sub(face[2],face[0])));triangulate(face,normal,shell);}
  triangulate(fill.cap,n,surface);
 }
 return {capacity,level,shell,surface,normal:up};
}
