const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const length=v=>Math.hypot(...v);
const unit=(v,fallback)=>{const n=length(v);return n>1e-7?v.map(x=>x/n):fallback.slice();};
const minus=(a,b)=>a.map((x,k)=>x-b[k]);
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

function quaternion(m){
 const tr=m[0]+m[4]+m[8];
 if(tr>0){
  const s=2*Math.sqrt(1+tr);
  return [(m[5]-m[7])/s,(m[6]-m[2])/s,(m[1]-m[3])/s,s/4];
 }
 const i=m[0]>m[4]&&m[0]>m[8]?0:m[4]>m[8]?1:2,j=(i+1)%3,k=(j+1)%3;
 const q=[0,0,0,0],s=2*Math.sqrt(Math.max(1e-10,1+m[i*3+i]-m[j*3+j]-m[k*3+k]));
 q[i]=s/4;q[j]=(m[i*3+j]+m[j*3+i])/s;q[k]=(m[i*3+k]+m[k*3+i])/s;
 q[3]=(m[j*3+k]-m[k*3+j])/s;
 return q;
}
function split(m){
 const a=m.slice(0,3),b=m.slice(3,6),c=m.slice(6,9),x=unit(a,[1,0,0]);
 const y=unit(b.map((v,i)=>v-dot(b,x)*x[i]),[0,1,0]);
 return {q:quaternion([...x,...y,...cross(x,y)]),scale:[length(a),length(b),length(c)]};
}
// Interpolate about the actual bind pivot: the jaw, eyes and carried key
// follow the same short-arc transform when two very different poses meet.
export function blendFrame(a,b,t,pivot){
 if(t>=1)return b;if(t<=0)return a;
 const A=split(a),B=split(b),q=A.q;
 const sign=q.reduce((s,v,i)=>s+v*B.q[i],0)<0?-1:1;
 const [x,y,z,w]=unit(q.map((v,i)=>mix(v,B.q[i]*sign,t)),[0,0,0,1]);
 const cols=[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),
  2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),
  2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)];
 for(let c=0;c<3;c++){
  const s=clamp(mix(A.scale[c],B.scale[c],t),.62,1.4);
  for(let r=0;r<3;r++)cols[c*3+r]*=s;
 }
 for(let r=0;r<3;r++){
  const point=m=>m[9+r]+m[r]*pivot[0]+m[r+3]*pivot[1]+m[r+6]*pivot[2];
  cols[9+r]=mix(point(a),point(b),t)-cols[r]*pivot[0]-cols[r+3]*pivot[1]-cols[r+6]*pivot[2];
 }
 return cols;
}

// Solve the knee around its measured bend plane. A small shoulder/hip
// allowance absorbs overreach before clamping the requested contact point.
export function solveLeg(leg,rest,front){
 const {hip,knee,paw}=leg,U=length(minus(rest.knee,rest.hip)),L=length(minus(rest.paw,rest.knee));
 const delta=minus(paw,hip),axis=unit(delta,[0,-1,0]),span=length(delta);
 const reach=U+L-.0005,shift=clamp(span-reach,0,front?.033:.027);
 for(let k=0;k<3;k++)hip[k]+=axis[k]*shift;
 const d=clamp(span-shift,Math.abs(U-L)+.001,reach);
 const along=clamp((U*U-L*L+d*d)/(2*d),-U,U),bend=Math.sqrt(Math.max(0,U*U-along*along));
 const authored=minus(knee,hip),hint=[0,0,front?-1:1];
 const project=v=>v.map((x,k)=>x-axis[k]*dot(v,axis));
 const neutral=unit(project(hint),[1,0,0]),raw=project(authored);
 const pole=unit(raw.map((x,k)=>neutral[k]*.028+(dot(raw,neutral)>0?x:0)),neutral);
 for(let k=0;k<3;k++){
  paw[k]=hip[k]+axis[k]*d;
  knee[k]=hip[k]+axis[k]*along+pole[k]*bend;
 }
}
