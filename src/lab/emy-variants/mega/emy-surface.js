// The coat and the invisible attachment markers already own their geometry.
// Only the tongue needs a small parametric surface at installation.
export function emySurface(box){
 if(box.emyMesh)return box.emyMesh;
 const s=box.emySpec,cols=s.segments||14,rows=s.rings||9,vertices=[],indices=[];
 for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
  const u=x/cols,v=y/rows,a=u*2*Math.PI,lat=(v-.5)*Math.PI;
  const dx=Math.cos(a)*Math.cos(lat),dy=Math.sin(lat),dz=Math.sin(a)*Math.cos(lat);
  const n=Math.hypot(dx/s.w,dy/s.h,dz/s.d);
  vertices.push(dx*s.w/2,dy*s.h/2,dz*s.d/2,...s.color,dx/(n*s.w),dy/(n*s.h),dz/(n*s.d),u,v,0,64,-Math.sin(a),0,Math.cos(a));
 }
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const a=y*(cols+1)+x,b=a+1,c=b+cols+1,d=c-1;
  indices.push(a,b,c,a,c,d);
 }
 return box.emyMesh={vertices:Float32Array.from(vertices),indices:Uint16Array.from(indices)};
}
export function rotateEmy(v,rx=0,ry=0,rz=0){
 const cr=Math.cos(rz),sr=Math.sin(rz),cp=Math.cos(rx),sp=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry);
 const x=v[0]*cr-v[1]*sr,y=v[0]*sr+v[1]*cr,z=v[2];const yy=y*cp-z*sp,zz=y*sp+z*cp;
 return [x*cy+zz*sy,yy,-x*sy+zz*cy];
}
export function tailPoint(t,mode,phase){
 if(mode==='sleep'){
  const a=-Math.PI*.4+t*Math.PI*1.55;
  return [.01+Math.sin(a)*.255,.09+Math.sin(t*Math.PI)*.012,-.10-Math.cos(a)*.32];
 }
 if(mode==='sit'||mode==='groom'||mode==='crouch'){
  const a=t*2.9,sway=mode==='crouch'?0:Math.sin(phase*1.05)*.018*t*t;
  return [.28*(1-Math.cos(a))*.5+sway,.10+.10*(1-t),-.30-Math.sin(a)*.22];
 }
 if(mode==='alert')return [.025*Math.sin(t*3+phase*2)*t,.30+.49*Math.sin(t*Math.PI*.64),-.35-.24*t];
 const sway=Math.sin(phase*1.8+t*1.3)*.035*t;
 return [sway+.06*Math.sin(t*Math.PI),.30+.27*t+(mode==='purr'?.09*t:0),-.35-.43*t+.07*Math.sin(t*Math.PI)];
}
export function writeEmySurface(out,start,box){
 const mesh=emySurface(box),v=mesh.vertices,p=box.emyPose;
 if(mesh.skin&&box.emyNormalSource!==box.emySkinFrames){
  box.emyNormalSource=box.emySkinFrames;
  box.emyNormalFrames=box.emySkinFrames.map(m=>{
   const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],a=m.slice(0,3),b=m.slice(3,6),c=m.slice(6,9),bc=cross(b,c),det=a.reduce((sum,v,k)=>sum+v*bc[k],0);
   if(Math.abs(det)<1e-7)return [1,0,0,0,1,0,0,0,1];
   return [...bc,...cross(c,a),...cross(a,b)].map(v=>v/det);
  });
 }
 // The upper lid closes toward the lower lid while preserving a thin seam.
 const closure=box.emyClosed??0;
 const lidEdge=1.45*(box.emyOpen??1)*(1-closure)-2.20*closure;
 const gaze=(box.megaGaze??0)*.0019;
 const floor=box.emyOnTreads?-.38:.0005;
 const s=p.scale||[1,1,1],a=rotateEmy([1,0,0],...p.rot),b=rotateEmy([0,1,0],...p.rot),c=rotateEmy([0,0,1],...p.rot);
 for(let i=0;i<v.length;i+=16){
  let px=v[i],py=v[i+1],pz=v[i+2],nnx=v[i+6],nny=v[i+7],nnz=v[i+8];
  let tangentX=v[i+13],tangentY=v[i+14],tangentZ=v[i+15];
  const eyeAt=i/8;
  if(mesh.eye){
   const w=mesh.eye[eyeAt],h=mesh.eye[eyeAt+1];
   if(w>0){
    // The mobile upper rim travels farther than the lower. The iris
    // retains volume beneath it; closure is finished by the aperture shader.
    const upper=Math.min(1,Math.max(0,(h+.25)/1.4));
    py+=w*closure*(.0012-.0055*upper);
    pz+=w*closure*.0013*(1-Math.min(1,h*h));
    px+=gaze*w*(1-closure);
    if(upper>0&&upper<1)nny/=1-.28*w*closure;
   }
  }
  if(box.bristle&&box.emySpec.neural&&py>.14&&py<.40){
   const lift=.025*box.bristle*Math.sin(Math.PI*(py-.14)/.26);
   px+=nnx*lift;py+=nny*lift;pz+=nnz*lift;
  }
  if((box.earTurn||box.earFlatten)&&py>.09){
   const weight=Math.min(1,(py-.09)/.06),angle=(box.earTurn||0)*weight;
   const cs=Math.cos(angle),sn=Math.sin(angle),pivot=Math.sign(px)*.107,dx=px-pivot;
   px=pivot+cs*dx+sn*pz;pz=cs*pz-sn*dx;
   const nx=nnx;nnx=cs*nx+sn*nnz;nnz=cs*nnz-sn*nx;
   const fold=(box.earFlatten||0)*weight*.46,cf=Math.cos(fold),sf=Math.sin(fold),ey=py-.09;
   py=.09+cf*ey-sf*pz;pz=sf*ey+cf*pz;
   const ny=nny;nny=cf*ny-sf*nnz;nnz=sf*ny+cf*nnz;
  }
  if(mesh.skin&&box.emySkinFrames){
   const at=i/2;let x=0,y=0,z=0,nx=0,ny=0,nz=0,ux=0,uy=0,uz=0;
   for(let k=0;k<8;k+=2){
    const w=mesh.skin[at+k+1];
    // Zero-weight influences contribute exactly nothing. Their matrices are
    // finite by construction; skip both position and normal multiplication.
    if(w===0)continue;
    const id=mesh.skin[at+k],m=box.emySkinFrames[id],n=box.emyNormalFrames[id];
    ux+=w*(m[0]*tangentX+m[3]*tangentY+m[6]*tangentZ);
    uy+=w*(m[1]*tangentX+m[4]*tangentY+m[7]*tangentZ);
    uz+=w*(m[2]*tangentX+m[5]*tangentY+m[8]*tangentZ);
    x+=(m[0]*px+m[3]*py+m[6]*pz+m[9])*w;y+=(m[1]*px+m[4]*py+m[7]*pz+m[10])*w;z+=(m[2]*px+m[5]*py+m[8]*pz+m[11])*w;
    nx+=(n[0]*nnx+n[3]*nny+n[6]*nnz)*w;ny+=(n[1]*nnx+n[4]*nny+n[7]*nnz)*w;nz+=(n[2]*nnx+n[5]*nny+n[8]*nnz)*w;
   }
   px=x;py=y;pz=z;nnx=nx;nny=ny;nnz=nz;tangentX=ux;tangentY=uy;tangentZ=uz;
   // Soft contact compression for the long belly coat when crouching/curling.
   // Pads keep their skeletal supports; only the flexible skin is compressed.
   if(py<floor+.0175){const t=(py-floor)/.003,derivative=1/(1+Math.exp(-t));py=floor+.003*Math.log1p(Math.exp(t));nny/=Math.max(.025,derivative);}
  }
  const at=start+i,x=px*s[0],y=py*s[1],z=pz*s[2];
  // Copy only unchanged material attributes; normal and tangent slots
  // are fully written by the exact original transforms below.
  out[at+3]=v[i+3];out[at+4]=mesh.eye?mesh.eye[eyeAt+1]-lidEdge:v[i+4];out[at+5]=mesh.eye?mesh.eye[eyeAt]*(1+(box.emyGlow??0)):v[i+5];
  out[at+9]=v[i+9];out[at+10]=v[i+10];out[at+11]=v[i+11];out[at+12]=v[i+12];
  if(box.emissive)out[at+12]=96;
  out[at]=p.pos[0]+a[0]*x+b[0]*y+c[0]*z;out[at+1]=p.pos[1]+a[1]*x+b[1]*y+c[1]*z;out[at+2]=p.pos[2]+a[2]*x+b[2]*y+c[2]*z;
  const nx=nnx/s[0],ny=nny/s[1],nz=nnz/s[2];
  const tx=a[0]*nx+b[0]*ny+c[0]*nz,ty=a[1]*nx+b[1]*ny+c[1]*nz,tz=a[2]*nx+b[2]*ny+c[2]*nz,len=Math.hypot(tx,ty,tz)||1;
  out[at+6]=tx/len;out[at+7]=ty/len;out[at+8]=tz/len;
  let ux=a[0]*s[0]*tangentX+b[0]*s[1]*tangentY+c[0]*s[2]*tangentZ;
  let uy=a[1]*s[0]*tangentX+b[1]*s[1]*tangentY+c[1]*s[2]*tangentZ;
  let uz=a[2]*s[0]*tangentX+b[2]*s[1]*tangentY+c[2]*s[2]*tangentZ;
  const dot=(ux*tx+uy*ty+uz*tz)/(len*len);
  ux-=dot*tx;uy-=dot*ty;uz-=dot*tz;
  if(ux*ux+uy*uy+uz*uz<1e-8){
   if(Math.abs(ty)<.8*len){ux=-tz;uy=0;uz=tx;}else{ux=0;uy=tz;uz=-ty;}
  }
  const tl=Math.hypot(ux,uy,uz)||1;
  out[at+13]=ux/tl;out[at+14]=uy/tl;out[at+15]=uz/tl;
 }
}
