// Promote the existing book meshes, retaining their original locations.
export function installShelfBooks(world,props){
 const shelves=new Map();
 for(const b of [...world.boxes]){
  const m=/^(study-shelf|reading-books|music-books)-book-([0-3])([0-3])$/.exec(b.id);if(!m)continue;
  const [,shelf,row,column]=m,back=world.boxes.find(x=>x.id===shelf+'-back');if(!back)continue;
  const id='noise-'+b.id,floor=back.y-1,home={x:b.x,y:b.y,z:b.z,yaw:b.yaw||0};
  const prop={id,kind:'noise-prop',form:'paper',label:'Recoger libro',...home,floor,shelfId:shelf,shelfHome:home,spawnSettled:true,
   held:false,flight:null,spent:false,broken:false,fragile:false,breakThreshold:Infinity,interactable:true,
   box:{...b,id,solid:false,dynamic:true,color:b.mat==='pink'?[.77,.47,.61]:[.76,.74,.62]},parts:[],shards:[]};
  // A single page block adds a readable edge without a heavy model.
  prop.parts.push({local:[b.w*.10,0,b.d*.015],box:{id:id+'-pages',x:b.x,y:b.y,z:b.z,w:b.w*.72,h:b.h*.91,d:b.d*.94,mat:'paper',color:[.92,.88,.76],solid:false,dynamic:true}});
  props.push(prop);world.objects.push(prop);world.boxes.splice(world.boxes.indexOf(b),1);
  if(!shelves.has(shelf))shelves.set(shelf,{id:shelf,back,floor,books:[],cooldown:0});
  shelves.get(shelf).books.push(prop);
 }
 world.bookShelves=[...shelves.values()];
 for(const shelf of world.bookShelves){
  const a=shelf.back.yaw||0,c=Math.cos(a),sn=Math.sin(a);
  shelf.yaw=a;shelf.pivot={x:shelf.back.x-sn*.43,y:shelf.floor+.012,z:shelf.back.z+c*.43};shelf.angle=0;shelf.target=0;shelf.angular=0;shelf.wobble=0;shelf.state='upright';
  shelf.wood=world.boxes.filter(b=>b.id===shelf.id+'-back'||b.id.startsWith(shelf.id+'-shelf-')).map(b=>{
   const rx=b.x-shelf.pivot.x,rz=b.z-shelf.pivot.z;
   const visual={box:{...b,id:b.id+'-visual',solid:false,dynamic:true},held:false};
   b.hiddenGeometry=true;
   return {proxy:b,visual,local:[rx*c+rz*sn,b.y-shelf.pivot.y,-rx*sn+rz*c],size:[b.w,b.h,b.d]};
  });
  props.renderExtras=[...(props.renderExtras||[]),...shelf.wood.map(p=>p.visual)];
 }

}
export function shelfImpact(shelf,player,dx,dz,sprint,speed){
 if(shelf.state==='down'||shelf.state==='falling'||!sprint||speed<1.7||Math.abs(player.y-shelf.floor)>.35)return false;
 const b=shelf.back,a=shelf.yaw??b.yaw??0,c=Math.cos(a),s=Math.sin(a),x=player.x-(shelf.pivot?shelf.pivot.x+s*.43:b.x),z=player.z-(shelf.pivot?shelf.pivot.z-c*.43:b.z);
 const lateral=x*c+z*s,front=-x*s+z*c,approach=dx*s-dz*c;
 return Math.abs(lateral)<b.w/2+.23&&front>.28&&front<.82&&approach>.002;
}
export function releaseShelfBooks(shelf){
 const a=shelf.yaw??shelf.back.yaw??0,c=Math.cos(a),s=Math.sin(a);let count=0;
 for(const p of shelf.books){
  if(p.held||p.flight||p.broken||p.placementMotion||Math.hypot(p.x-p.shelfHome.x,p.y-p.shelfHome.y,p.z-p.shelfHome.z)>.035)continue;
  const side=(count%4-1.5)*.15,force=2.5+(count%3)*.18;
  p.flight={vx:-s*force+c*side,vy:1.65+(count%4)*.12,vz:c*force+s*side,ttl:2.2,throwing:true,impacts:0};
  p.interactable=false;count++;
 }
 return count;
}
// The five wooden parts share one hinge. Collision proxies are conservative
// axis-aligned bounds in shelf-local axes; visuals retain the actual rotation.
export function shelfPartPose(shelf,part,angle){
 const [x,y,z]=part.local,[w,h,d]=part.size,c=Math.cos(shelf.yaw),sn=Math.sin(shelf.yaw),cp=Math.cos(angle),sp=Math.sin(angle),py=y*cp-z*sp,pz=y*sp+z*cp;
 return {x:shelf.pivot.x+x*c-pz*sn,y:shelf.pivot.y+py,z:shelf.pivot.z+x*sn+pz*c,yaw:shelf.yaw,pitch:angle,w,h,d,extentH:Math.abs(h*cp)+Math.abs(d*sp),extentD:Math.abs(h*sp)+Math.abs(d*cp)};
}
function bounds(b){const c=Math.abs(Math.cos(b.yaw||0)),s=Math.abs(Math.sin(b.yaw||0));return {x:b.x,y:b.y,z:b.z,w:b.w*c+b.d*s,h:b.h,d:b.w*s+b.d*c};}
function intersect(a,b){return Math.abs(a.x-b.x)<(a.w+b.w)/2-.018&&Math.abs(a.y-b.y)<(a.h+b.h)/2-.018&&Math.abs(a.z-b.z)<(a.d+b.d)/2-.018;}
export function shelfClearAngle(world,shelf,angle){
 const own=new Set(shelf.wood.map(p=>p.proxy));
 const nearby=world.boxes.filter(b=>b.solid&&!own.has(b)&&!b.walkSurface&&Math.abs(b.x-shelf.pivot.x)<3+b.w/2&&Math.abs(b.z-shelf.pivot.z)<3+b.d/2&&Math.abs(b.y-shelf.floor-1)<2+b.h/2).map(bounds);
 for(const part of shelf.wood){
  const p=shelfPartPose(shelf,part,angle),a=bounds({...p,h:p.extentH,d:p.extentD});
  if(a.y-a.h/2<shelf.floor-.025||nearby.some(b=>intersect(a,b)))return false;
 }
 return true;
}
export function shelfCanFall(world,shelf){
 for(let i=1;i<=16;i++)if(!shelfClearAngle(world,shelf,i*Math.PI/32))return false;
 return true;
}
export function poseShelf(shelf,angle,passable=false){
 shelf.angle=angle;
 for(const part of shelf.wood){
  const p=shelfPartPose(shelf,part,angle);
  Object.assign(part.visual.box,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:p.pitch});
  // During the animation and after landing the wood remains a solid prop
  // collider, but actors can pass over it; it cannot soft-lock a doorway.
  Object.assign(part.proxy,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,h:p.extentH,d:p.extentD,walkSurface:passable});
 }
}
// Only passability transitions invalidate the shared navigation topology.
// Animation frames with the same passability never rebuild actor graphs.
function poseNavigationShelf(world,shelf,angle,passable=false){
 const changed=shelf.wood.some(part=>!!part.proxy.walkSurface!==passable);
 poseShelf(shelf,angle,passable);
 if(changed)world.navigationRevision=(world.navigationRevision||0)+1;
}
export function bumpBookShelves(world,player,dx,dz,sprint,speed,dt){
 const cues=[];
 for(const shelf of world.bookShelves||[]){
  shelf.cooldown=Math.max(0,shelf.cooldown-dt);
  if(shelf.cooldown||shelf.state!=='upright')continue;
  if(!shelfImpact(shelf,player,dx,dz,true,speed))continue;
  if(!sprint){shelf.wobble=.32;shelf.cooldown=.45;continue;}
  const count=releaseShelfBooks(shelf);
  const fall=shelfCanFall(world,shelf);
  if(fall){shelf.state='falling';shelf.angular=.65;shelf.target=Math.PI/2;}
  else shelf.wobble=.48;
  shelf.cooldown=1.5;
  if(count||fall)cues.push({x:shelf.pivot.x,y:shelf.floor+.7,z:shelf.pivot.z,count,fall,material:'wood',surface:'wood'});
 }
 return cues;
}
export function advanceBookShelves(world,dt,reduced=false){
 const cues=[];
 for(const shelf of world.bookShelves||[]){
  if(shelf.state==='falling'){
   const d=Math.min(.055,Math.max(0,dt));shelf.angular+=4.9*Math.sin(Math.max(.15,shelf.angle))*d;
   const next=reduced?shelf.target:Math.min(shelf.target,shelf.angle+shelf.angular*d);
   if(next>shelf.angle&&!shelfClearAngle(world,shelf,next)){
    // A door or moving piece entered the sweep after the original check.
    shelf.state='upright';shelf.angular=0;poseNavigationShelf(world,shelf,0);continue;
   }
   poseNavigationShelf(world,shelf,next,true);
   if(next>=shelf.target-1e-6){shelf.state='down';cues.push({x:shelf.pivot.x,y:shelf.floor+.25,z:shelf.pivot.z,material:'wood',surface:'wood'});}
  }else if(shelf.state==='upright'&&shelf.wobble>0){
   shelf.wobble=Math.max(0,shelf.wobble-dt);const angle=reduced?0:Math.max(0,Math.sin(shelf.wobble*31))*.045*Math.min(1,shelf.wobble*4);
   if(shelfClearAngle(world,shelf,angle))poseShelf(shelf,angle);else poseShelf(shelf,0);
   if(!shelf.wobble)poseShelf(shelf,0);
  }
 }
 return cues;
}
export function captureShelfStates(world){
 return (world.bookShelves||[]).filter(s=>s.state==='down').map(s=>s.id);
}
export function restoreShelfStates(world,ids){
 if(!Array.isArray(ids))return;
 for(const shelf of world.bookShelves||[]){
  if(!ids.includes(shelf.id)||!shelfCanFall(world,shelf))continue;
  shelf.state='down';poseNavigationShelf(world,shelf,Math.PI/2,true);
  // If a save occurred while books were airborne, old home poses must not
  // remain hovering after the shelves have fallen.
  releaseShelfBooks(shelf);
 }
}
