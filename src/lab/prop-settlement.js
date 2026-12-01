import {sweepProp,contactPosition} from './prop-collision.js';
// Startup-only placement. It shares the live swept collider but deliberately
// does not dispatch gameplay impacts, breakage, AI alerts or audio.
const EPS=.003;
function local(b,x,z){const c=Math.cos(b.yaw||0),s=Math.sin(b.yaw||0),dx=x-b.x,dz=z-b.z;return [dx*c+dz*s,-dx*s+dz*c];}
export function fitsSupport(b,p,x=p.x,z=p.z){
 const [u,v]=local(b,x,z),a=(p.box.yaw||0)-(b.yaw||0),c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
 const w=p.box.w/2,d=p.box.d/2;
 return Math.abs(u)+w*c+d*s<=b.w/2+.002&&Math.abs(v)+w*s+d*c<=b.d/2+.002;
}
function overlaps(a,b){
 const pa=a.box,pb=b.box;
 if(Math.abs(a.y-b.y)>=(pa.h+pb.h)/2-.002)return false;
 // Separating axes for the actual oriented horizontal rectangles.
 for(const angle of [pa.yaw||0,(pa.yaw||0)+Math.PI/2,pb.yaw||0,(pb.yaw||0)+Math.PI/2]){
  const project=q=>{const d=angle-(q.yaw||0);return (Math.abs(Math.cos(d))*q.w+Math.abs(Math.sin(d))*q.d)/2;};
  if(Math.abs((a.x-b.x)*Math.cos(angle)+(a.z-b.z)*Math.sin(angle))>=project(pa)+project(pb)-.002)return false;
 }
 return true;
}
export function supportBounds(b){
 return b.spawnFootprint?{...b,w:b.spawnFootprint[0],d:b.spawnFootprint[1],h:.024,y:b.spawnTop-.012,pitch:0}:b;
}
export function settleInitialProps(world,props){
 const byId=new Map(world.boxes.map(b=>[b.id,b])),settled=[],results=[];
 for(const p of props){
  if(!p.spawnSupport||p.held||p.flight||p.broken||p.hung||p.mounted||p.environmentRest||p.spawnSettled)continue;
  const original=byId.get(p.spawnSupport);
  const support=original&&supportBounds(original);
  if(!support){results.push({id:p.id,status:'missing-support'});continue;}
  // Textile overlay is only a support if the entire footprint fits.
  const runner=p.spawnSupport==='coffee-table'?byId.get('table-runner'):null;
  const base=runner&&fitsSupport(runner,p)?runner:support;
  const top=base.spawnTop??base.y+base.h/2,half=p.box.h/2;
  const surface={...base,y:top-.015,h:.03,solid:true};
  // Stable, deterministic small offsets. Never move a stored slot or a
  // deliberate soft cushion from its authored location.
  const offsets=p.fridgeSlot||p.form==='fabric'?[[0,0]]:[[0,0],[.04,0],[-.04,0],[0,.04],[0,-.04],[.08,0],[-.08,0],[0,.08],[0,-.08],[.07,.07],[-.07,.07],[.07,-.07],[-.07,-.07]];
  let target=null;
  for(const [dx,dz] of offsets){
   const x=p.x+dx,z=p.z+dz,y=top+half+EPS,candidate={...p,x,y,z};
   if(!fitsSupport(base,p,x,z)&&p.form!=='fabric')continue;
   if(settled.some(q=>overlaps(candidate,q)))continue;
   // Do not move into a solid wall, appliance or shelf above the support.
   if(world.boxes.some(b=>b!==base&&b!==support&&b!==original&&b.solid&&!b.dynamic&&!(p.form==='fabric'&&b.id.startsWith('sofa-'))&&overlaps(candidate,{x:b.x,y:b.y,z:b.z,box:b})))continue;
   // Ignore hidden scenery and contact surfaces; avoid the visible static
   // tabletop clutter except for deliberately nested fridge/cushion groups.
   if(!p.fridgeSlot&&p.form!=='fabric'&&world.boxes.some(b=>b!==base&&b!==support&&b!==original&&!b.solid&&!b.dynamic&&!b.hiddenGeometry&&/^(v2-|v3-|living-magazine|cup-coffee|cup-saucer|study-papers|study-lamp|reading-light|bedroom-writing-book|prep-recipe|island-towel|record-deck|record-player|record-arm)/.test(b.id)&&overlaps(candidate,{x:b.x,y:b.y,z:b.z,box:b})))continue;
   target={x,y,z};break;
  }
  if(!target){results.push({id:p.id,status:'no-clear-footprint',support:base.id});continue;}
  // Simulate a tiny vertical fall on the nominated real surface. There is
  // no random impulse or tumbling: stable authored orientation is retained.
  let from={...target,y:target.y+.08},vy=0,hit=null;
  for(let i=0;i<60;i++){
   vy-=9.8/120;const to={...from,y:from.y+vy/120};
   hit=sweepProp([surface],from,to,0,half);
   if(hit){from=contactPosition(from,to,hit);break;}
   from=to;
  }
  if(!hit||hit.normal.y<.7){results.push({id:p.id,status:'no-contact',support:base.id});continue;}
  Object.assign(p,{x:from.x,y:from.y,z:from.z,spawnSettled:true});
  Object.assign(p.box,from);settled.push(p);
  results.push({id:p.id,status:'settled',support:base.id});
 }
 world.spawnSettlement=results;
 return results;
}
// Static multipart decorations stay static: align their base to a known
// physical support and translate the whole assembly together.
export function alignDecorationGroup(boxes,ids,baseId,supportId){
 const base=boxes.find(b=>b.id===baseId),support=boxes.find(b=>b.id===supportId);
 if(!base||!support)return false;
 const delta=(support.spawnTop??support.y+support.h/2)+.001-(base.y-base.h/2);
 for(const b of boxes)if(ids.includes(b.id))b.y+=delta;
 return true;
}
