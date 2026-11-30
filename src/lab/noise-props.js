// Lightweight, deterministic props. Their small render batch stays separate from the full WebGL1 dynamic scene.
import {blocked,groundHeight,segmentHitsBox} from './world.js';
import {impactResponse,surfaceMaterial,throwSpeed} from './noise-materials.js';
const SPECS=[
 ['glass-living','Vaso',2.45,.995,8.79,0,'glass'],
 ['plate-living','Plato',2.48,.95,9.43,0,'plate'],
 ['glass-kitchen','Vaso',13.60,1.10,2.64,0,'glass'],
 ['plate-kitchen','Plato',10.97,1.13,3.66,0,'plate'],
 ['cup-study','Taza',3.10,.965,4.14,0,'cup'],
 ['cup-reading','Taza',2.15,4.13,7.92,3.15,'cup'],
 ['can-kitchen','Lata',13.38,1.10,2.64,0,'metal']
];
export function installNoiseProps(world){
 const props=[];
 for(const [id,label,x,y,z,floor,form] of SPECS){
  const size=form==='plate'?[.22,.027,.22]:form==='glass'?[.105,.18,.105]:[.13,.12,.13];
  const box={id:'noise-'+id,x,y,z,w:size[0],h:size[1],d:size[2],mat:form==='glass'?'glass':form==='metal'?'metal':'cream',solid:false,dynamic:true,
   shape:form==='plate'?'round':'lathe',segments:12,color:form==='glass'?[.70,.87,.93]:[.94,.86,.79]};
  // Do not insert these meshes into world.boxes: the existing Emy/Lois rig
  // almost exhausts the single 16-bit dynamic index buffer on iPhone.
  const prop={id:'noise-'+id,kind:'noise-prop',label:'Recoger '+label.toLowerCase(),x,y,z,floor,box,form,held:false,flight:null,spent:false,fragile:form==='glass'||form==='plate'||form==='cup',broken:false,breakThreshold:form==='glass'?3.8:5.2};
  prop.shards=prop.fragile?Array.from({length:7},(_,i)=>({box:{id:prop.id+'-shard-'+i,x:0,y:-100,z:0,w:.028+(i%3)*.012,h:.008,d:.055-(i%3)*.008,mat:box.mat,color:box.color,solid:false,dynamic:true,yaw:0,roll:0,pitch:0},active:false})):[];
  world.objects.push(prop);props.push(prop);
 }
 world.noiseProps=props;
 return props;
}
export function grabNoiseProp(prop){
 if(!prop||prop.broken||prop.spent||prop.flight||prop.held)return false;
 prop.held=true;prop.interactable=false;return true;
}
export function holdNoiseProp(prop,camera,charge=0){
 if(!prop?.held)return;
 const yaw=camera.yaw||0,pitch=camera.pitch||0,cp=Math.cos(pitch);
 const forward={x:Math.sin(yaw)*cp,y:Math.sin(pitch),z:Math.cos(yaw)*cp};
 // The prop follows the gaze but stays offset to Kitty's right hand.
 const c=Math.max(0,Math.min(1,charge)),ease=c*c*(3-2*c),reach=.72-.22*ease,side=.20+.12*ease;
 prop.x=camera.x+forward.x*reach+Math.cos(yaw)*side;
 prop.y=camera.y+forward.y*reach-.22+.09*ease;
 prop.z=camera.z+forward.z*reach-Math.sin(yaw)*side;
 Object.assign(prop.box,{x:prop.x,y:prop.y,z:prop.z,roll:.22-.34*ease,pitch:.05-.28*ease});
}
export function releaseNoiseProp(prop,camera,throwing=true,power=1){
 if(!prop?.held)return false;
 prop.held=false;
 const speed=throwing?throwSpeed(power):0,pitch=camera.pitch||0,cp=Math.cos(pitch);
 prop.interactable=false;
 prop.flight={throwing,impacts:0,vx:Math.sin(camera.yaw)*cp*speed,vy:throwing?Math.sin(pitch)*speed+1.5:0,
  vz:Math.cos(camera.yaw)*cp*speed,ttl:2.2};
 return true;
}
export function kickNoiseProp(prop,camera){
 if(!prop||prop.held||prop.flight||prop.broken||prop.spent||Math.abs(prop.y-prop.floor)>.28)return false;
 prop.interactable=false;
 prop.flight={vx:Math.sin(camera.yaw)*2.8,vy:.65,vz:Math.cos(camera.yaw)*2.8,ttl:1.4,throwing:true,impacts:0};
 return true;
}
export function stepNoiseProps(props,dt,world,pursuer,emy){
 const cues=[];
 for(const prop of props){
  for(const shard of prop.shards||[]){
   if(!shard.active)continue;
   const b=shard.box,d=Math.min(.055,Math.max(0,dt));shard.vy-=9.8*d;
   const nx=b.x+shard.vx*d,nz=b.z+shard.vz*d;
   if(!blocked(world.boxes,nx,shard.floor,nz,.025,.035)){b.x=nx;b.z=nz;}else{shard.vx*=-.25;shard.vz*=-.25;}
   b.y+=shard.vy*d;b.yaw+=shard.spin*d;b.roll+=shard.spin*d*.7;
   if(b.y<=shard.floor+.012){b.y=shard.floor+.012;b.roll=0;b.pitch=0;shard.active=false;}
  }
  if(!prop.flight)continue;
  const f=prop.flight,step=Math.min(.055,Math.max(0,dt));f.ttl-=step;
  const prev={x:prop.x,y:prop.y,z:prop.z};
  f.vy-=9.8*step;prop.x+=f.vx*step;prop.y+=f.vy*step;prop.z+=f.vz*step;
  let hitEnemy=pursuer?.active&&Math.abs(pursuer.x-prop.x)<.5&&Math.abs(pursuer.z-prop.z)<.5&&
   prop.y>pursuer.y+.2&&prop.y<pursuer.y+2;
  const nearCat=emy&&!emy.hidden&&!emy.dodge&&!f.dodged&&Math.abs(emy.x-prop.x)<.48&&Math.abs(emy.z-prop.z)<.48&&Math.abs(emy.y+.35-prop.y)<.60;
  if(nearCat){
   // Real sideways dodge to an unblocked spot; projectile keeps flying.
   const lateral=Math.atan2(f.vx,f.vz)+Math.PI/2;
   for(const side of [1,-1]){
    const nx=emy.x+Math.sin(lateral)*side*.62,nz=emy.z+Math.cos(lateral)*side*.62;
    const floor=groundHeight(nx,nz,emy.y,world.hatch?.amount>.92);
    if(Number.isFinite(floor)&&Math.abs(floor-emy.y)<.25&&!blocked(world.boxes,nx,floor,nz,.20,.62)){
     // A safe endpoint is not sufficient: sample the whole sidestep to
     // avoid slipping through a cabinet corner or interior partition.
     let clear=true;
     for(let i=1;i<=7;i++){
      const t=i/7,x=emy.x+(nx-emy.x)*t,z=emy.z+(nz-emy.z)*t;
      const h=groundHeight(x,z,emy.y,world.hatch?.amount>.92);
      if(!Number.isFinite(h)||Math.abs(h-emy.y)>.25||blocked(world.boxes,x,h,z,.20,.62)){clear=false;break;}
     }
     if(!clear)continue;
     emy.dodge={from:{x:emy.x,y:emy.y,z:emy.z,yaw:emy.yaw},
      to:{x:nx,y:floor,z:nz,yaw:lateral+side*Math.PI/2},elapsed:0,duration:.44};
     emy.reaction=0;
     f.dodged=true;cues.push({kind:'evade',at:{x:nx,y:floor,z:nz}});break;
    }
   }
  }
  const base=groundHeight(prop.x,prop.z,prop.floor,world.hatch?.amount>.92);
  // Swept segment against solid furniture and walls: objects no longer pass
  // through tabletops or barriers simply because the floor is lower.
  const struck=world.boxes.find(box=>box.solid&&
   Math.abs(box.x-(prev.x+prop.x)*.5)<box.w/2+.6&&
   Math.abs(box.z-(prev.z+prop.z)*.5)<box.d/2+.6&&
   Math.abs(box.y-(prev.y+prop.y)*.5)<box.h/2+.6&&
   segmentHitsBox(prev,prop,box,.035));
  const hitSurface=Boolean(struck);
  // A wall impact wins over an enemy overlap behind the wall.
  hitEnemy=hitEnemy&&!hitSurface;
  const landed=!Number.isFinite(base)||prop.y<=base+.055||hitSurface||f.ttl<=0||hitEnemy;
  if(landed){
   prop.x=hitSurface?prev.x:prop.x;prop.z=hitSurface?prev.z:prop.z;
   prop.y=hitSurface?prev.y:Number.isFinite(base)?base+.055:prev.y;
   const impactSpeed=Math.hypot(f.vx,f.vy,f.vz);
   const floorSurface=world.boxes.find(box=>!box.solid&&
    Math.abs(box.x-prop.x)<box.w/2&&Math.abs(box.z-prop.z)<box.d/2&&
    Math.abs(box.y-base)<.09&&['carpet','velvet'].includes(box.mat));
   const surface=hitEnemy?'soft':surfaceMaterial(struck?.mat||floorSurface?.mat||'tile');
   const response=impactResponse(prop.form,surface,impactSpeed);
   prop.flight=null;
   const breaks=prop.fragile&&f.throwing&&impactSpeed>=prop.breakThreshold&&surface!=='soft';
   prop.broken=breaks;prop.spent=breaks;prop.interactable=!breaks;
   if(breaks){
    const floor=Number.isFinite(base)?base:prop.floor;
    for(const [i,shard] of prop.shards.entries()){
     const a=i*2.399963+Math.atan2(f.vx,f.vz),v=.35+(i%4)*.23;
     Object.assign(shard.box,{x:prop.x+Math.sin(a)*.025,y:Math.max(floor+.04,prop.y),z:prop.z+Math.cos(a)*.025,yaw:a,roll:a*.3});
     Object.assign(shard,{active:true,floor,vx:Math.sin(a)*v,vz:Math.cos(a)*v,vy:.7+(i%3)*.35,spin:(i%2?1:-1)*(3+i)});
    }
    prop.floor=floor;
   }
   else if(hitSurface&&!hitEnemy&&f.ttl>0&&f.impacts<3){
    prop.flight={vx:-f.vx*.20,vy:Math.min(0,f.vy)*.35,vz:-f.vz*.20,ttl:Math.min(.85,f.ttl),impacts:f.impacts+1,throwing:f.throwing,dodged:f.dodged};
    prop.interactable=false;
   }
   if(!prop.flight&&Number.isFinite(base)){prop.floor=base;if(!breaks&&hitSurface)prop.y=base+.055;}
   if(hitEnemy)pursuer.stun(2.0);
   else pursuer?.hearNoise({x:prop.x,y:Number.isFinite(base)?base:prop.floor,z:prop.z},response.alert);
   cues.push({kind:hitEnemy?'stun':'impact',
    at:{x:prop.x,y:prop.y,z:prop.z,material:response.material,surface:response.surface},
    level:response.level,material:response.material,surface:response.surface,alert:response.alert});
  }
  Object.assign(prop.box,{x:prop.x,y:prop.y,z:prop.z,roll:prop.broken?0:prop.flight?prop.box.roll+step*9:1.2,pitch:prop.flight?prop.box.pitch+step*8:0});
 }
 return cues;
}
