import {HOLIDAY_TREE} from './holiday-tree.js';
import {lineBlocked} from './world.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function part(prop,id,local,size,mat,color,shape='box',extra={}){
 const [x,y,z]=local,[w,h,d]=size;
 return {local:[...local],baseLocal:[...local],box:{id:prop.id+'-'+id,x:prop.x+x,y:prop.y+y,z:prop.z+z,w,h,d,mat,color,shape,segments:8,rings:5,solid:false,dynamic:true,...extra},held:false};
}
function poseParts(prop){
 const b=prop.box,y=b.yaw||0,r=b.roll||0,p=b.pitch||0,cy=Math.cos(y),sy=Math.sin(y),cr=Math.cos(r),sr=Math.sin(r),cp=Math.cos(p),sp=Math.sin(p);
 for(const part of prop.parts){
  const [x,yy,z]=part.baseLocal;let dy=yy,dz=z,localPitch=0;
  if(part.giftLid){
   const e=prop.giftOpenAmount||0,angle=-1.22*e,py=yy-part.lidPivot,pz=z;
   dy=part.lidPivot+py*Math.cos(angle)-pz*Math.sin(angle)+.17*e;
   dz=py*Math.sin(angle)+pz*Math.cos(angle)-.15*e;localPitch=angle;
  }
  const rx=x*cr-dy*sr,ry=x*sr+dy*cr,py=ry*cp-dz*sp,pz=ry*sp+dz*cp;
  Object.assign(part.box,{x:b.x+rx*cy-pz*sy,y:prop.broken?-100:b.y+py,z:b.z+rx*sy+pz*cy,yaw:y,roll:r+(part.baseRoll||0),pitch:p+localPitch});
  part.held=prop.held;part.broken=prop.broken;part.carryHidden=!!prop.carryHidden;
 }
}
export function installPortableHoliday(world,props){
 const holiday=world.holiday;if(!holiday?.portableSpecs?.length)return;
 world.holidayOccluders=world.boxes.filter(b=>!b.id.startsWith('holiday-tier-'));
 for(const spec of holiday.portableSpecs){
  const {id,x,y,z,floor,yaw,kind,index,size,color,ribbon,fragile}=spec,[w,h,d]=size;
  const prop={id,kind:'noise-prop',form:kind==='gift'?'carton':fragile?'glass':'plastic',label:kind==='gift'?'Recoger regalo':'Retirar adorno',x,y,z,floor,
   box:{id,x,y,z,w,h,d,yaw,mat:kind==='gift'?'paper':'pink',color,shape:kind==='gift'?'box':'round',segments:9,rings:6,solid:false,dynamic:true},
   held:false,spent:false,broken:false,fragile,breakThreshold:fragile?3.6:Infinity,flight:null,interactable:true,
   holidayMount:{kind,index,x,y,z,yaw},mounted:true,parts:[],shards:[]};
  // Ornaments have different materials but are not drinking glasses.
  if(kind==='ornament'){
   prop.form=fragile?'glass-ornament':'plastic';
   prop.parts.push(part(prop,'cap',[0,.055,0],[.034,.022,.034],'brass',[.88,.70,.43],'upright-cylinder'),
    part(prop,'loop',[0,.075,0],[.025,.025,.007],'brass',[.86,.73,.49],'round'));
   if(fragile)prop.shards=Array.from({length:7},(_,i)=>part(prop,'shard-'+i,[0,-100,0],[.022,.007,.029],'pink',color));
   for(const shard of prop.shards){shard.box.y=-100;shard.active=false;}
  }else{
   const lid=(name,local,size,mat,tint,shape='box',extra={})=>{
    const p=part(prop,name,local,size,mat,tint,shape,extra);p.giftLid=index===0;p.lidPivot=h/2;p.baseRoll=extra.roll||0;prop.parts.push(p);
   };
   lid('lid',[0,h/2+.012,0],[w+.014,.034,d+.014],'paper',color);
   lid('ribbon-x',[0,h/2+.034,0],[w+.008,.014,.042],'pink',ribbon);
   lid('ribbon-z',[0,h/2+.036,0],[.042,.014,d+.008],'pink',ribbon);
   for(const side of [-1,1])lid('bow-'+side,[side*.052,h/2+.073,0],[.10,.057,.062],'pink',ribbon,'round',{roll:side*.35});
   for(const side of [-1,1]){
    prop.parts.push(part(prop,'band-x-'+side,[side*(w/2+.002),0,0],[.004,h,.036],'pink',ribbon));
    prop.parts.push(part(prop,'band-z-'+side,[0,0,side*(d/2+.002)],[.036,h,.004],'pink',ribbon));
   }
   if(index===0){
    prop.rewardItem=holiday.plushes[0];holiday.gift.portable=prop;
    prop.rewardItem.portable=prop;prop.rewardItem.concealed=true;prop.rewardItem.interactable=false;
    prop.giftOpenAmount=holiday.gift.opened?1:0;
   }
  }
  world.objects.push(prop);props.push(prop);poseParts(prop);
 }
}
export function holidayPlacement(world,prop,camera){
 const h=prop?.holidayMount;if(!h||!prop.held||prop.broken)return false;
 const dx=h.x-camera.x,dy=h.y-camera.y,dz=h.z-camera.z,d=Math.hypot(dx,dy,dz);
 const forward=dx*Math.sin(camera.yaw)*Math.cos(camera.pitch)+dy*Math.sin(camera.pitch)+dz*Math.cos(camera.yaw)*Math.cos(camera.pitch);
 if(d<.25||d>1.75||forward<=0||Math.sqrt(Math.max(0,d*d-forward*forward))>(h.kind==='gift'?.36:.23))return false;
 if(h.kind==='ornament'&&(camera.x-HOLIDAY_TREE.x)*(h.x-HOLIDAY_TREE.x)+(camera.z-HOLIDAY_TREE.z)*(h.z-HOLIDAY_TREE.z)<.07)return false;
 if(lineBlocked(world.holidayOccluders||world.boxes,camera,h))return false;
 return !world.noiseProps.some(p=>p!==prop&&!p.held&&!p.broken&&Math.abs(p.x-h.x)<(p.box.w+prop.box.w)/2+.015&&Math.abs(p.z-h.z)<(p.box.d+prop.box.d)/2+.015&&Math.abs(p.y-h.y)<(p.box.h+prop.box.h)/2+.015);
}
export function beginHolidayMount(world,prop,camera,reduced=false){
 if(!holidayPlacement(world,prop,camera))return false;
 prop.held=false;prop.carryHidden=false;prop.carryObstructed=false;prop.flight=null;prop.interactable=false;prop.mountLift=null;
 prop.holidayMotion={age:reduced?.36:0,from:{x:prop.x,y:prop.y,z:prop.z,yaw:prop.box.yaw||0,roll:prop.box.roll||0,pitch:prop.box.pitch||0}};
 return true;
}
export function advancePortableHoliday(world,props,dt){
 for(const p of props){
  if(!p.holidayMount)continue;
  if(p.holidayMotion){
   const m=p.holidayMotion,h=p.holidayMount;m.age+=dt;
   const t=clamp(m.age/.36,0,1),e=t*t*(3-2*t),mix=(a,b)=>a+(b-a)*e;
   const yaw=m.from.yaw+Math.atan2(Math.sin(h.yaw-m.from.yaw),Math.cos(h.yaw-m.from.yaw))*e;
   Object.assign(p,{x:mix(m.from.x,h.x),y:mix(m.from.y,h.y)+Math.sin(t*Math.PI)*.055,z:mix(m.from.z,h.z)});
   Object.assign(p.box,{x:p.x,y:p.y,z:p.z,yaw,roll:mix(m.from.roll,0),pitch:mix(m.from.pitch,0)});
   if(t>=1){p.mounted=true;p.interactable=true;p.holidayMotion=null;p.label=h.kind==='ornament'?'Retirar adorno':'Recoger regalo';}
  }
  if(p.rewardItem){
   Object.assign(p.rewardItem,{x:p.x,y:p.y,z:p.z});
   if(world.holiday.gift.opening)p.interactable=false;
  }
  poseParts(p);
 }
}
export function canOpenPortableGift(world,prop){
 return !!prop?.rewardItem&&!prop.rewardItem.taken&&!prop.held&&!prop.flight&&!prop.placementMotion&&!prop.holidayMotion&&prop.interactable!==false&&!world?.holiday?.gift.opening;
}
