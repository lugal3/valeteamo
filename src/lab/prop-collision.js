// Collision queries for the pooled environmental prop simulation. The
// player/navigation colliders are untouched. Local slab tests return the
// earliest contact and its normal, including rotated furniture.
const EPS=.001;
export function propExtent(prop){
 const b=prop.box;
 if(prop.portableFrame){
  // Project the eight corners onto the vertical axis. Opposite corners
  // have the same absolute height and horizontal radius, so four suffice.
  const r=b.roll||0,p=b.pitch||0,cp=Math.cos(p);
  const u=Math.sin(r)*cp*b.w/2,v=Math.cos(r)*cp*b.h/2,w=-Math.sin(p)*b.d/2;
  const a=Math.abs(u+v+w),d=Math.abs(u+v-w),e=Math.abs(u-v+w),f=Math.abs(u-v-w);
  const high=Math.max(a,d,e,f),low=Math.min(a,d,e,f);
  const diagonal=(b.w*b.w+b.h*b.h+b.d*b.d)/4;
  return {radius:Math.max(.018,Math.sqrt(Math.max(0,diagonal-low*low))),half:Math.max(.005,high)};
 }
 return {radius:Math.max(.018,Math.max(b.w,b.d)/2),half:Math.max(.005,b.h/2)};
}
function sweepBox(from,to,b,r,h,recoverOverlap=false){
 const a=b.yaw||0,c=Math.cos(a),s=Math.sin(a);
 const sx=from.x-b.x,sz=from.z-b.z,dx=to.x-from.x,dz=to.z-from.z;
 const start=[sx*c+sz*s,from.y-b.y,-sx*s+sz*c];
 const delta=[dx*c+dz*s,to.y-from.y,-dx*s+dz*c];
 const extent=[b.w/2+r,b.h/2+h,b.d/2+r];
 if(recoverOverlap&&start.every((v,i)=>Math.abs(v)<extent[i]-EPS)){
  let axis=0;for(let i=1;i<3;i++)if(extent[i]-Math.abs(start[i])<extent[axis]-Math.abs(start[axis]))axis=i;
  const sign=start[axis]===0?(delta[axis]>0?1:-1):Math.sign(start[axis]);
  // Moving furniture or a rotating prop may create an initial overlap.
  // Push to the nearest face, without turning the correction into an impact.
  const normal=axis===0?{x:sign*c,y:0,z:sign*s}:axis===1?{x:0,y:sign,z:0}:{x:-sign*s,y:0,z:sign*c};
  return {t:0,normal,box:b,penetration:extent[axis]-Math.abs(start[axis])};
 }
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
export function sweepProp(boxes,from,to,r,h,recoverOverlap=false){
 let best=null;
 // Conservative swept AABB: cheaper than a radial distance for every collider.
 const minX=Math.min(from.x,to.x)-r-EPS,maxX=Math.max(from.x,to.x)+r+EPS;
 const minY=Math.min(from.y,to.y)-h-EPS,maxY=Math.max(from.y,to.y)+h+EPS;
 const minZ=Math.min(from.z,to.z)-r-EPS,maxZ=Math.max(from.z,to.z)+r+EPS;
 for(const b of boxes){
  if(!b.solid||b.y+b.h/2<minY||b.y-b.h/2>maxY)continue;
  const a=b.yaw||0,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
  // Include the rotated local expansion used by sweepBox.
  const ex=(b.w*c+b.d*s)/2+r*(c+s-1),ez=(b.w*s+b.d*c)/2+r*(c+s-1);
  if(b.x+ex<minX||b.x-ex>maxX||b.z+ez<minZ||b.z-ez>maxZ)continue;
  const hit=sweepBox(from,to,b,r,h,recoverOverlap);
  if(hit&&(!best||hit.t<best.t||hit.t===best.t&&hit.penetration&&!best.penetration)){best=hit;if(hit.t===0&&!recoverOverlap)break;}
 }
 return best;
}
export function contactPosition(from,to,hit){
 const n=hit.normal,t=hit.t,offset=.003+(hit.penetration||0);
 return {x:from.x+(to.x-from.x)*t+n.x*offset,
  y:from.y+(to.y-from.y)*t+n.y*offset,z:from.z+(to.z-from.z)*t+n.z*offset};
}
export function reflectVelocity(f,n,restitution,friction=.82){
 const dot=f.vx*n.x+f.vy*n.y+f.vz*n.z;
 if(dot>=0)return;
 f.vx=(f.vx-dot*n.x)*friction-dot*n.x*restitution;
 f.vy=(f.vy-dot*n.y)*friction-dot*n.y*restitution;
 f.vz=(f.vz-dot*n.z)*friction-dot*n.z*restitution;
}
// Project the real oriented box onto the local axes of each collider.
function projectedExtent(prop,pose,b){
 const box=prop.box,r=pose.roll||0,p=pose.pitch||0,y=(pose.yaw||0)-(b.yaw||0);
 const cr=Math.cos(r),sr=Math.sin(r),cp=Math.cos(p),sp=Math.sin(p),cy=Math.cos(y),sy=Math.sin(y);
 const vectors=[[cr*cy-sr*sp*sy,sr*cp,cr*sy+sr*sp*cy],[-sr*cy-cr*sp*sy,cr*cp,-sr*sy+cr*sp*cy],[-cp*sy,-sp,cp*cy]];
 return [0,1,2].map(k=>Math.abs(vectors[0][k])*box.w/2+Math.abs(vectors[1][k])*box.h/2+Math.abs(vectors[2][k])*box.d/2);
}
export function propPoseBlocked(boxes,prop,pose,support=null){
 const range=Math.hypot(prop.box.w,prop.box.h,prop.box.d)/2;
 for(const b of boxes){
  if(b===support||!b.solid||Math.abs(b.y-pose.y)>b.h/2+range+.003)continue;
  const reach=Math.hypot(b.w,b.d)/2+range+.005;
  if(Math.abs(b.x-pose.x)>reach||Math.abs(b.z-pose.z)>reach)continue;
  const c=Math.cos(b.yaw||0),s=Math.sin(b.yaw||0),dx=pose.x-b.x,dz=pose.z-b.z;
  const [w,h,d]=projectedExtent(prop,pose,b);
  if(Math.abs(dx*c+dz*s)<b.w/2+w+.003&&Math.abs(pose.y-b.y)<b.h/2+h+.003&&Math.abs(-dx*s+dz*c)<b.d/2+d+.003)return true;
 }
 return false;
}
export function fitCarriedPose(world,prop,camera,goal){
 if(!world?.boxes)return goal;
 const from={x:camera.x,y:camera.y-.10,z:camera.z};
 // Never move the object across a wall to reach the desired grip.
 const ray=sweepProp(world.boxes,from,goal,.004,.004);
 const limit=ray?Math.max(0,ray.t-.025):1;
 const at=t=>({...goal,x:from.x+(goal.x-from.x)*t,y:from.y+(goal.y-from.y)*t,z:from.z+(goal.z-from.z)*t});
 for(let i=0;i<=12;i++){
  const t=limit*(1-i/12),pose=at(t);
  if(t<.22)break;
  if(!propPoseBlocked(world.boxes,prop,pose))return pose;
 }
 // In cramped spaces try a lower or more central carry pose without changing
 // the object's orientation. If none fits, keep the last reachable safe pose.
 for(const side of [0,.15,-.15])for(const down of [0,.12,.24]){
  const pose={...at(.32),x:from.x+Math.cos(camera.yaw||0)*side,z:from.z-Math.sin(camera.yaw||0)*side,y:from.y-down};
  if(!propPoseBlocked(world.boxes,prop,pose)&&!sweepProp(world.boxes,from,pose,.004,.004))return pose;
 }
 // A broad frame can be carried edge-on in a narrow corridor.
 if(prop.portableFrame){
  for(const t of [.65,.48,.32]){
   const pose={...at(limit*t),yaw:(goal.yaw||0)+Math.PI/2};
   if(!propPoseBlocked(world.boxes,prop,pose))return pose;
  }
 }
 return null;
}
// Swept character volume, compared with the first wall contact by caller.
export function sweepActor(from,to,actor,r,h,{width=.80,bottom=.20,height=1.80}={}){
 if(!actor||!Number.isFinite(actor.y))return null;
 const b={x:actor.x,y:actor.y+bottom+height/2,z:actor.z,w:width,h:height,d:width,yaw:actor.yaw||0};
 const hit=sweepBox(from,to,b,r,h);if(hit)return hit;
 // Actor movement can put a projectile inside the hit volume between ticks.
 // Count this as an immediate contact rather than tunneling out of the actor.
 const c=Math.cos(b.yaw),s=Math.sin(b.yaw),x=from.x-b.x,z=from.z-b.z;
 if(Math.abs(x*c+z*s)<width/2+r&&Math.abs(-x*s+z*c)<width/2+r&&Math.abs(from.y-b.y)<height/2+h){
  const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,len=Math.hypot(dx,dy,dz)||1;
  return {t:0,normal:{x:-dx/len,y:-dy/len,z:-dz/len},box:b};
 }
 return null;
}
export function safeReleaseOrigin(world,prop,camera){
 // Sweep from the player's eye to the held object; never release it on
 // the far side of a wall that the view-model visually overlaps.
 const to={x:prop.x,y:prop.y,z:prop.z};
 return fitCarriedPose(world,prop,camera,{...to,yaw:prop.box.yaw||0,roll:prop.box.roll||0,pitch:prop.box.pitch||0});
}
