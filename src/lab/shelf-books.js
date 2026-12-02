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
}
export function shelfImpact(shelf,player,dx,dz,sprint,speed){
 if(!sprint||speed<1.7||Math.abs(player.y-shelf.floor)>.35)return false;
 const b=shelf.back,a=b.yaw||0,c=Math.cos(a),s=Math.sin(a),x=player.x-b.x,z=player.z-b.z;
 const lateral=x*c+z*s,front=-x*s+z*c,approach=dx*s-dz*c;
 return Math.abs(lateral)<b.w/2+.23&&front>.28&&front<.82&&approach>.002;
}
export function releaseShelfBooks(shelf){
 const a=shelf.back.yaw||0,c=Math.cos(a),s=Math.sin(a);let count=0;
 for(const p of shelf.books){
  if(p.held||p.flight||p.broken||p.placementMotion||Math.hypot(p.x-p.shelfHome.x,p.y-p.shelfHome.y,p.z-p.shelfHome.z)>.035)continue;
  const side=(count%4-1.5)*.15,force=2.5+(count%3)*.18;
  p.flight={vx:-s*force+c*side,vy:1.65+(count%4)*.12,vz:c*force+s*side,ttl:2.2,throwing:true,impacts:0};
  p.interactable=false;count++;
 }
 return count;
}
export function bumpBookShelves(world,player,dx,dz,sprint,speed,dt){
 const cues=[];
 for(const shelf of world.bookShelves||[]){
  shelf.cooldown=Math.max(0,shelf.cooldown-dt);
  if(shelf.cooldown||!shelfImpact(shelf,player,dx,dz,sprint,speed))continue;
  const count=releaseShelfBooks(shelf);if(count){shelf.cooldown=1.5;cues.push({x:shelf.back.x,y:shelf.floor+.7,z:shelf.back.z,count,material:'wood',surface:'wood'});}
 }
 return cues;
}
