import {supportBounds} from './prop-settlement.js';
import {propExtent} from './prop-collision.js';
// Lightweight contact shadow fans share the existing environmental mesh.
const hidden=-100;
function inside(b,x,z){
 const c=Math.cos(b.yaw||0),s=Math.sin(b.yaw||0),dx=x-b.x,dz=z-b.z;
 return Math.abs(dx*c+dz*s)<=b.w/2+.003&&Math.abs(-dx*s+dz*c)<=b.d/2+.003;
}
export function installPropContactShadows(world,props){
 world.propShadowSupports=world.boxes.filter(b=>(b.solid||b.spawnFootprint||/floor|rug|carpet|runner/.test(b.id))&&b.w>.08&&(b.d>.08||b.spawnFootprint)&&!b.dynamic).map(supportBounds);
 const extras=[];
 for(const p of props){
  const b=p.box;if(!b)continue;
  const shadow={box:{id:p.id+'-contact',x:p.x,y:hidden,z:p.z,w:Math.min(.48,b.w*1.12+.02),h:.001,d:Math.min(.48,b.d*1.12+.02),shape:'prop-contact',liquidStyle:116,color:[.025,.019,.026],solid:false,dynamic:true},held:false};
  p.contactShadow=shadow;extras.push(shadow);
 }
 props.renderExtras=[...(props.renderExtras||[]),...extras];
 advancePropContactShadows(world,props);
}
export function advancePropContactShadows(world,props){
 for(const p of props){
  const shadow=p.contactShadow?.box;if(!shadow)continue;
  const b=p.box;
  if(p.held||p.flight||p.broken||p.concealed||p.hung||p.mounted||p.placementMotion||p.mountMotion||p.holidayMotion||!Number.isFinite(p.y)){
   shadow.y=hidden;p.contactShadowDirty=true;continue;
  }
  const flatFrame=p.portableFrame&&Math.abs(Math.sin(b.pitch||0))>.9;
  const yaw=b.yaw||0,pitch=b.pitch||0,roll=b.roll||0;
  const key=p.contactShadowPose??=new Float64Array(6).fill(NaN);
  if(p.contactShadowDirty||key[0]!==p.x||key[1]!==p.y||key[2]!==p.z||key[3]!==yaw||key[4]!==pitch||key[5]!==roll){
   p.contactShadowDirty=false;key[0]=p.x;key[1]=p.y;key[2]=p.z;key[3]=yaw;key[4]=pitch;key[5]=roll;
   const bottom=p.y-propExtent(p).half;
   let best=null;
   for(const support of world.propShadowSupports||[]){
    const top=support.y+support.h/2;
    if(top>bottom+.022||top<bottom-.06||!inside(support,p.x,p.z))continue;
    if(!best||top>best.top)best={support,top};
   }
   p.contactShadowSupport=best;
  }else continue;
  const hit=p.contactShadowSupport;
  if(!hit){shadow.y=hidden;continue;}
  // Shrink at edges to prevent a shadow decal floating over a shelf edge.
  const b0=hit.support,c=Math.cos(b0.yaw||0),s=Math.sin(b0.yaw||0),dx=p.x-b0.x,dz=p.z-b0.z;
  const edge=Math.min(b0.w/2-Math.abs(dx*c+dz*s),b0.d/2-Math.abs(-dx*s+dz*c));
  const depth=flatFrame?Math.min(.48,b.h*1.12+.02):Math.min(.48,b.d*1.12+.02);
  const ratio=depth/shadow.d;
  const scale=Math.min(1,Math.max(0,edge)/Math.max(shadow.w/2,depth/2));
  if(scale<.08){shadow.y=hidden;continue;}
  Object.assign(shadow,{x:p.x,y:hit.top+.0025,z:p.z,yaw:b.yaw||0,scaleX:scale,scaleZ:scale*ratio});
 }
}
