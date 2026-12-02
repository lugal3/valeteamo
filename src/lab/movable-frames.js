// Movable pictures use the original artwork atlas and existing physical props.
import {groundHeight,lineBlocked} from './world.js';
import {MATCHA_NOTE_ID,MATCHA_NOTE} from './matcha-recipe.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const yawFor=dir=>dir==='east'?-Math.PI/2:dir==='west'?Math.PI/2:dir==='north'?Math.PI:0;
const facing=dir=>({x:dir==='east'?1:dir==='west'?-1:0,z:dir==='south'?1:dir==='north'?-1:0});
function box(id,x,y,z,w,h,d,mat,extra={}){
 return {id,x,y,z,w,h,d,mat,dynamic:true,solid:false,...extra};
}
function part(prop,name,offset,w,h,d,mat,extra={}){
 return {local:offset,box:box(prop.id+'-'+name,prop.x+offset[0],prop.y+offset[1],prop.z+offset[2],w,h,d,mat,extra)};
}
export function installMovableFrames(world,props){
 for(const prop of world.objects.filter(o=>o.portableFrame)){
  const f=prop.portableFrame,yaw=yawFor(f.dir),n=facing(f.dir);
  prop.pictureLabel=prop.label;prop.label='Descolgar cuadro';
  Object.assign(prop,{kind:'noise-prop',form:'wood',held:false,spent:false,flight:null,fragile:false,broken:false,breakThreshold:Infinity,
   floor:groundHeight(f.x,f.z,f.y-1.6),hung:true,frameHome:{x:f.x,y:f.y,z:f.z,yaw,n},interactable:true,shards:[]});
  prop.box=box(prop.id+'-wood',f.x,f.y,f.z,f.width+.12,f.height+.12,.10,'wood',{yaw});
  prop.parts=[part(prop,'art',[0,0,.061],f.width,f.height,.02,'paper',{art:prop.art,front:'south',noHeldFill:true})];
  props.push(prop);
  if(f.secret){
   const x=f.x+n.x*.045,z=f.z+n.z*.045,y=f.y-.13,id=prop.id+'-secret';
   const secret={id,kind:'noise-prop',label:'Recoger fotografía',form:'paper',x,y,z,floor:prop.floor,
    box:box(id,x,-100,z,.13,.095,.012,'paper',{yaw,color:[.88,.81,.67],art:prop.art,front:'south',noHeldFill:true}),
    concealed:true,interactable:false,held:false,spent:false,flight:null,fragile:false,broken:false,breakThreshold:Infinity,shards:[],frameSecretOf:prop.id,frameSecretHome:prop.id};
   world.objects.push(secret);props.push(secret);
   if(prop.id==='picture-living-tour'){
    const nx=x+n.x*.006,nz=z+n.z*.006,ny=y+.24;
    const note={...secret,id:MATCHA_NOTE_ID,kind:'note',label:'Receta secreta de matcha',text:MATCHA_NOTE,x:nx,y:ny,z:nz,taken:false,box:box(MATCHA_NOTE_ID,nx,-100,nz,.19,.15,.012,'paper',{yaw,color:[.93,.87,.66],front:'south',noHeldFill:true})};
    world.objects.push(note);props.push(note);
   }
  }
 }
 advanceMovableFrames(world,props,0);
}
export function framePlacement(world,prop,camera){
 if(!prop?.held||!prop.portableFrame||!prop.frameHome||prop.carryHidden||prop.carryObstructed)return false;
 const h=prop.frameHome,dx=h.x-camera.x,dy=h.y-camera.y,dz=h.z-camera.z;
 const d=Math.hypot(dx,dy,dz),forward=dx*Math.sin(camera.yaw)*Math.cos(camera.pitch)+dy*Math.sin(camera.pitch)+dz*Math.cos(camera.yaw)*Math.cos(camera.pitch);
 if(d<.3||d>1.85||forward<=0||Math.sqrt(Math.max(0,d*d-forward*forward))>.40)return false;
 if((camera.x-h.x)*h.n.x+(camera.z-h.z)*h.n.z<.15)return false;
 return !lineBlocked(world.boxes,camera,{x:h.x+h.n.x*.11,y:h.y,z:h.z+h.n.z*.11});
}
export function beginFrameMount(world,prop,camera,reduced=false){
 if(!framePlacement(world,prop,camera))return false;
 prop.held=false;prop.carryHidden=false;prop.carryObstructed=false;prop.flight=null;prop.interactable=false;
 prop.frameLift=null;prop.pickupLift=null;prop.mountLift=null;prop.carryLag=null;
 prop.mountMotion={age:reduced?.46:0,from:{x:prop.x,y:prop.y,z:prop.z,yaw:prop.box.yaw||0,roll:prop.box.roll||0,pitch:prop.box.pitch||0}};
 return true;
}
function sync(prop){
 const b=prop.box,y=b.yaw||0,r=b.roll||0,p=b.pitch||0;
 for(const part of prop.parts||[]){
  const [x,yy,z]=part.local,rx=x*Math.cos(r)-yy*Math.sin(r),ry=x*Math.sin(r)+yy*Math.cos(r),py=ry*Math.cos(p)-z*Math.sin(p),pz=ry*Math.sin(p)+z*Math.cos(p);
  Object.assign(part.box,{x:b.x+rx*Math.cos(y)-pz*Math.sin(y),y:b.y+py,z:b.z+rx*Math.sin(y)+pz*Math.cos(y),yaw:y,roll:r,pitch:p});
  part.held=prop.held;part.broken=prop.broken;part.carryHidden=!!prop.carryHidden;
 }
}
export function advanceMovableFrames(world,props,dt){
 for(const p of props){
  if(!p.portableFrame)continue;
  if(p.mountMotion){
   const m=p.mountMotion,h=p.frameHome;m.age+=dt;
   const t=clamp(m.age/.46,0,1),smooth=v=>v*v*(3-2*v);
   const e=smooth(Math.min(1,t/.72)),seat=smooth(clamp((t-.72)/.28,0,1));
   const mix=(a,b)=>a+(b-a)*e;
   const yaw=m.from.yaw+Math.atan2(Math.sin(h.yaw-m.from.yaw),Math.cos(h.yaw-m.from.yaw))*e;
   // Align the picture in front of its hook, then seat it against the wall.
   Object.assign(p,{x:mix(m.from.x,h.x+h.n.x*.10)-h.n.x*.10*seat,y:mix(m.from.y,h.y+.035)-.035*seat,z:mix(m.from.z,h.z+h.n.z*.10)-h.n.z*.10*seat});
   Object.assign(p.box,{x:p.x,y:p.y,z:p.z,yaw,roll:mix(m.from.roll,0),pitch:mix(m.from.pitch,0)});
   if(t>=1){p.hung=true;p.interactable=true;p.label='Descolgar cuadro';p.mountMotion=null;}
  }
  sync(p);
 }
 for(const secret of props){
  if(!secret.frameSecretOf)continue;
  const frame=props.find(p=>p.id===secret.frameSecretOf);
  // The picture still covers its secret during the initial lift from the hook.
  const hide=!!secret.taken||!!frame?.hung||!!frame?.frameLift?.hung&&frame.frameLift.age<.30||!!frame?.mountMotion&&frame.mountMotion.age>=.46*.72;
  secret.concealed=hide;secret.interactable=!hide&&!frame?.mountMotion&&!secret.held&&!secret.flight&&!secret.broken&&!secret.spent&&!secret.placementMotion;
  secret.box.y=hide?-100:secret.y;
 }
}
