// Collision queries for the pooled environmental prop simulation. The
// player/navigation colliders are untouched. Local slab tests return the
// earliest contact and its normal, including rotated furniture.
const EPS=.001;
export function propExtent(prop){
 const b=prop.box;
 return {radius:Math.max(.018,Math.max(b.w,prop.portableFrame?b.h:b.d)/2),
  half:Math.max(.005,(prop.portableFrame?b.d:b.h)/2)};
}
function sweepBox(from,to,b,r,h){
 const a=b.yaw||0,c=Math.cos(a),s=Math.sin(a);
 const sx=from.x-b.x,sz=from.z-b.z,dx=to.x-from.x,dz=to.z-from.z;
 const start=[sx*c+sz*s,from.y-b.y,-sx*s+sz*c];
 const delta=[dx*c+dz*s,to.y-from.y,-dx*s+dz*c];
 const extent=[b.w/2+r,b.h/2+h,b.d/2+r];
 let near=-Infinity,far=1,axis=0,sign=0;
 for(let i=0;i<3;i++){
  if(Math.abs(delta[i])<1e-8){
   if(start[i]<=-extent[i]+EPS||start[i]>=extent[i]-EPS)return null;
   continue;
  }
  const t1=(-extent[i]-start[i])/delta[i],t2=(extent[i]-start[i])/delta[i];
  const enter=Math.min(t1,t2),exit=Math.max(t1,t2);
  if(enter>near){near=enter;axis=i;sign=delta[i]>0?-1:1;}
  far=Math.min(far,exit);
  if(near>far)return null;
 }
 if(near<-.001||near>1||far<0||!sign)return null;
 const n=axis===0?{x:sign*c,y:0,z:sign*s}:axis===1?{x:0,y:sign,z:0}:{x:-sign*s,y:0,z:sign*c};
 return {t:Math.max(0,near),normal:n,box:b};
}
export function sweepProp(boxes,from,to,r,h){
 let best=null;
 const span=Math.hypot(to.x-from.x,to.z-from.z);
 for(const b of boxes){
  if(!b.solid)continue;
  const radial=Math.hypot(b.w,b.d)/2+r+span;
  if(Math.abs(b.x-from.x)>radial||Math.abs(b.z-from.z)>radial||
     Math.abs(b.y-from.y)>b.h/2+h+Math.abs(to.y-from.y)+.002)continue;
  const hit=sweepBox(from,to,b,r,h);
  if(hit&&(!best||hit.t<best.t))best=hit;
 }
 return best;
}
export function contactPosition(from,to,hit){
 const n=hit.normal,t=hit.t;
 return {x:from.x+(to.x-from.x)*t+n.x*.003,
  y:from.y+(to.y-from.y)*t+n.y*.003,z:from.z+(to.z-from.z)*t+n.z*.003};
}
export function reflectVelocity(f,n,restitution,friction=.82){
 const dot=f.vx*n.x+f.vy*n.y+f.vz*n.z;
 if(dot>=0)return;
 f.vx=(f.vx-dot*n.x)*friction-dot*n.x*restitution;
 f.vy=(f.vy-dot*n.y)*friction-dot*n.y*restitution;
 f.vz=(f.vz-dot*n.z)*friction-dot*n.z*restitution;
}
export function safeReleaseOrigin(world,prop,camera){
 const {radius,half}=propExtent(prop);
 // Sweep from the player's eye to the held object; never release it on
 // the far side of a wall that the view-model visually overlaps.
 const from={x:camera.x,y:camera.y-.10,z:camera.z};
 const to={x:prop.x,y:prop.y,z:prop.z};
 const hit=sweepProp(world.boxes,from,to,Math.min(radius,.18),Math.min(half,.18));
 return hit?contactPosition(from,to,hit):to;
}
