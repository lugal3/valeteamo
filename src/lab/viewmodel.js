import {matchaPunchMotion} from './matcha-knockout.js';
import {propGrip,propContactWorld} from './prop-grip.js';
import {screwdriverModel} from './study-vent.js';
import {CHIBI,chibiPiece,placePieces,torchModel,grippingPaw} from './chibi-model.js';
import {geometry} from './renderer.js';
import {notePieces,phonePieces,keyPieces} from './equipment.js';
import {rcCarModel} from './rc-car.js';
import {curve,ease} from './animations/pose-tools.js';

export const BATTERY_SWAP_SECONDS=1.35;

// V4 View-Model configuration. Variant C (compact, clear reticle on mobile & desktop).
export const VIEWMODEL_CONFIG = Object.freeze({
 flashlight: Object.freeze({
  x: 0.38,
  y: -0.36,
  z: 1.10,
  scale: 0.72,
  tiltY: 0
 })
});
const noteGrip={x:.48,y:-.53,z:.92};

function rcHeldPieces(tabletOnly=false){
 const part=(id,x,y,z,w,h,d,mat,extra)=>chibiPiece(id,x,y,z,w,h,d,extra.color,{...extra,mat});
 if(!tabletOnly)return rcCarModel(part,true);
 return [
  chibiPiece('tablet-back',0,.10,0,.48,.34,.050,[.93,.49,.68],{shape:'rounded-box'}),
  chibiPiece('tablet-screen',0,.10,-.029,.42,.28,.009,[.21,.38,.51],{emissive:true}),
  chibiPiece('tablet-glass-edge',0,.214,-.036,.32,.012,.006,[.54,.80,.88],{emissive:true}),
  chibiPiece('tablet-grip-left',-.224,.071,0,.056,.26,.072,[.85,.40,.61],{shape:'rounded-box'}),
  chibiPiece('tablet-grip-right',.224,.071,0,.056,.26,.072,[.85,.40,.61],{shape:'rounded-box'}),
  chibiPiece('tablet-link-led',.145,.208,-.037,.024,.018,.007,[.61,.99,.77],{emissive:true}),
  chibiPiece('tablet-joystick-left',-.13,.075,-.038,.074,.074,.008,[.98,.88,.88],{shape:'round'}),
  chibiPiece('tablet-joystick-right',.13,.075,-.038,.074,.074,.008,[.98,.88,.88],{shape:'round'}),
  chibiPiece('paw-left',-.25,-.05,.037,.16,.16,.13,[1,.93,.91],{shape:'round'}),
  chibiPiece('paw-right',.25,-.05,.037,.16,.16,.13,[1,.93,.91],{shape:'round'}),
  chibiPiece('paw-pad-left',-.25,-.05,-.035,.07,.058,.008,[.96,.67,.73]),
  chibiPiece('paw-pad-right',.25,-.05,-.035,.07,.058,.008,[.96,.67,.73])
 ];
}
export function viewModelPieces(kind='flashlight', flash=true){
 if(kind==='prop-paw'||kind==='prop-paw-left'){
  const left=kind==='prop-paw-left',parts=left?grippingPaw().map(p=>({...p,x:-p.x,yaw:-(p.yaw||0),roll:-(p.roll||0)})):grippingPaw();
  return placePieces(parts,{x:left?-.20:.20,y:-.22,z:.72,scale:.78,prefix:kind+'-'});
 }
 if(kind==='switch-free-paw')return placePieces(grippingPaw().map(p=>({...p,x:-p.x,yaw:-(p.yaw||0),roll:-(p.roll||0)})),{x:-.32,y:-.58,z:.68,scale:.85,prefix:'switch-free-'});
 if(kind==='switch-paw')return placePieces(grippingPaw(),{x:.26,y:-.34,z:.72,scale:.85,prefix:'switch-paw-'});
 if(kind==='hop-hands')return [...placePieces(grippingPaw(),{x:-.29,y:-.46,z:.86,scale:.67,prefix:'hop-left-'}),...placePieces(grippingPaw(),{x:.29,y:-.46,z:.86,scale:.67,prefix:'hop-right-'})];
 if(kind==='rc'||kind==='rc-tablet')return placePieces(rcHeldPieces(kind==='rc-tablet'),{...noteGrip,scale:.84,prefix:'view-rc-'});
 if(kind==='screwdriver'){
  const tool=screwdriverModel((id,x,y,z,w,h,d,mat,extra)=>chibiPiece(id,x,-.025+y,.115-z,w,h,d,extra.color??[.65,.65,.62],{...extra,mat}));
  return placePieces([...tool,...grippingPaw()],{...noteGrip,prefix:'view-driver-'});
 }
 if(kind==='phone')return placePieces(phonePieces(),{x:.37,y:-.25,z:.85,scale:1,prefix:'view-phone-'});
 if(kind==='note')return placePieces(notePieces(),{...noteGrip,prefix:'view-note-'});
 if(kind==='paper')return placePieces(notePieces(.9,false),{...noteGrip,prefix:'view-paper-'});
 if(kind==='key'||kind==='red-key'||kind==='master-key')return placePieces(keyPieces(kind==='red-key'),{...noteGrip,prefix:'view-key-'});
 const cfg = VIEWMODEL_CONFIG[kind] || VIEWMODEL_CONFIG.flashlight;
 const base = [...torchModel(flash), ...grippingPaw()];
 return placePieces(base, {x: cfg.x, y: cfg.y, z: cfg.z, scale: cfg.scale, prefix: 'view-'});
}

const cache = {};
export function flashlightPieces(flash=true){
 return cache[flash?'on':'off'] ??= viewModelPieces('flashlight', flash);
}

function batterySwapPieces(){
 const cell=[
  chibiPiece('replacement-cell',0,0,-.145,.092,.092,.163,[.25,.39,.56],{joint:'cell',shape:'cylinder',segments:10}),
  chibiPiece('replacement-copper',0,0,-.072,.092,.092,.037,[.85,.52,.29],{joint:'cell',shape:'cylinder',segments:10}),
  chibiPiece('replacement-contact',0,0,-.052,.04,.04,.018,CHIBI.metal,{joint:'cell',shape:'cylinder',segments:8})
 ];
 const torch=torchModel(false).map(piece=>piece.id==='torch-end-cap'?{...piece,joint:'cap'}:piece);
 return placePieces([...torch,...grippingPaw(),...cell],{...VIEWMODEL_CONFIG.flashlight,prefix:'swap-'});
}

function animateBatterySwap(vertices,groups,offset,elapsed,reduced){
 const t=elapsed/BATTERY_SWAP_SECONDS;
 const opening=ease((t-.11)/.22)*ease((.95-t)/.19);
 const offsets={
  cap:[.15*opening,.076*opening,-.14*opening],
  cell:[
   curve([[0,0],[.32,0],[.47,-.18],[.52,-.24],[.61,-.06],[.78,0]],t),
   curve([[0,0],[.37,0],[.49,-.23],[.58,-.17],[.68,0]],t),
   curve([[0,0],[.30,0],[.45,-.28],[.57,-.31],[.76,0]],t)
  ]
 };
 for(const {joint,start,end} of groups){
  const displacement=offsets[joint];
  if(!displacement)continue;
  for(let i=start*16;i<end*16;i+=16){
   vertices[i]+=displacement[0];vertices[i+1]+=displacement[1];vertices[i+2]+=displacement[2];
  }
 }
 offset.x-=.10*opening;offset.y+=.115*opening;
 if(!reduced){offset.pitch+=.42*opening;offset.roll-=.64*opening;}
}

export function viewModelOffsets(time,motion={}){
 const act=Math.min(1,Math.max(0,motion.action||0)),click=Math.min(1,Math.max(0,motion.clickAction||0)),drop=(motion.crouched?-.040:0)+(motion.equipLift||0);
 if(motion.reduced)return {x:0,y:drop,z:0,pitch:0,roll:0};
 const speed=Math.max(0,Math.min(1.4,motion.speed||0)),weight=Math.max(0,Math.min(1,motion.walkWeight??1)),phase=motion.bob||0,brake=Math.max(-1,Math.min(1,motion.acceleration||0)),recoil=Math.sin(Math.PI*act)*.035;
 return {x:Math.cos(time*1.05)*.0012+Math.cos(phase*.5)*.007*speed*weight+(motion.swayX||0),
  y:Math.sin(time*2.1)*.0022+(1-Math.cos(phase*2))*.0045*speed*weight+(motion.swayY||0)-recoil*.35-Math.sin(Math.PI*click)*.015+drop,
  z:-recoil*.75-brake*.006,pitch:brake*.018+Math.sin(phase)*.006*weight,roll:Math.sin(phase*.5)*.009*weight};
}

export function drawViewModel(renderer, kind='flashlight', state={}){
 const {camera, right, up, forward, time=0, flash=true, motion={}} = state;
 const gl = renderer.gl;

 if(kind==='empty')return;
 const swapping=kind==='flashlight'&&Number.isFinite(motion.batterySwap);
 const cacheKey=swapping?'battery-swap':kind!=='flashlight'?kind:flash?'on':'off';
 const pieces=swapping?(cache[cacheKey]??=batterySwapPieces()):kind!=='flashlight'?(cache[kind]??=viewModelPieces(kind)):flashlightPieces(flash);
 const {vertices: base,indices,groups}=renderer.handGeometry[cacheKey]??=geometry(pieces);
 const vertices = (renderer.viewVertices??={})[cacheKey] ??= new Float32Array(base.length);
 vertices.set(base);

 const reduced = !!motion.reduced;

 // Smoothed actual speed and a small grip rotation settle naturally after a stop.
 const offset=viewModelOffsets(time,motion);
 if(kind==='prop-paw'||kind==='prop-paw-left'){
  const c=Math.max(0,Math.min(1,motion.propCharge||0)),e=c*c*(3-2*c);
  Object.assign(offset,{x:.12*e,y:.09*e,z:-.22*e,pitch:-.28*e,roll:.22-.34*e});
 }
 if(kind==='switch-free-paw'&&motion.petAction>0&&motion.petTarget){
   const t=1-motion.petAction,weight=Math.min(1,t*5,(1-t)*5),stroke=reduced?0:Math.sin(t*Math.PI*6);
   const d=[motion.petTarget.x-camera.x,motion.petTarget.y-camera.y,motion.petTarget.z-camera.z];
   const dot=v=>d[0]*v[0]+d[1]*v[1]+d[2]*v[2];
   const bound=(n,a,b)=>Math.max(a,Math.min(b,n));
   Object.assign(offset,{x:weight*bound(dot(right)+.32,-.35,.65),y:weight*bound(dot(up)+.58+.04*stroke,-.30,.65),z:weight*bound(dot(forward)-.68+.065*stroke,-.12,.60),pitch:weight*(-.32+.13*stroke),roll:weight*.18});
 }else if(kind==='switch-free-paw'||kind==='switch-paw'){
  const left=kind==='switch-free-paw',t=1-Math.max(0,Math.min(1,motion.switchAction||0));
  const reach=Number.isFinite(motion.switchTarget?.reach)?Math.max(0,Math.min(1,motion.switchTarget.reach)):ease(t/.38)*ease((1-t)/.44);
  const base=left?[-.32,-.58,.68]:[.26,-.34,.72];
  const target=motion.switchTarget;
  const bound=(n,a,b)=>Math.max(a,Math.min(b,n));
  let dx=left?.24:-.16,dy=left?.48:.29,dz=left?.32:.30;
  if(target&&[target.x,target.y,target.z].every(Number.isFinite)){
   const d=[target.x-camera.x,target.y-camera.y,target.z-camera.z];
   const dot=v=>d[0]*v[0]+d[1]*v[1]+d[2]*v[2];
   if(dot(forward)>.15){
    dx=bound(dot(right)-base[0],-.38,.48);
    dy=bound(dot(up)-base[1]+.065,-.28,.65);
    dz=bound(dot(forward)-base[2]-.04,-.10,.48);
   }
  }
  Object.assign(offset,{x:dx*reach,y:dy*reach,z:dz*reach,pitch:.24*reach,roll:(left?.16:-.12)*reach});
  if(left&&target?.preparationGrip&&[target.x,target.y,target.z].every(Number.isFinite)){
   // The spoon supplies the actual handle grip instead of a switch-button
   // target. Rotate the palm with its tilt and solve the same contact
   // offset used for carried objects in the camera's local basis.
   const d=[target.x-camera.x,target.y-camera.y,target.z-camera.z],dot=v=>d[0]*v[0]+d[1]*v[1]+d[2]*v[2];
   const gripPitch=bound((target.pitch||0)-(camera.pitch||0),-.95,.95),gripRoll=bound((target.roll||0)+.16,-.65,.65);
   const py=-.095*.85,pz=-.125*.85,ry=py*Math.cos(gripPitch)-pz*Math.sin(gripPitch),rz=py*Math.sin(gripPitch)+pz*Math.cos(gripPitch);
   if(dot(forward)>.15){
    const x=bound(dot(right),-.85,.85)-base[0]+ry*Math.sin(gripRoll);
    const y=bound(dot(up),-1.10,.50)-base[1]-ry*Math.cos(gripRoll);
    const z=bound(dot(forward),.23,1.65)-base[2]-rz;
    Object.assign(offset,{x:x*reach,y:y*reach,z:z*reach,pitch:gripPitch*reach,roll:gripRoll*reach});
   }
  }
  if(left&&target?.preparationGrip&&[target.x,target.y,target.z].every(Number.isFinite)){
   // Put the centre of the actual gripping palm on the utensil anchor.
   // The same pitch-then-roll transform is used below for the mesh.
   const d=[target.x-camera.x,target.y-camera.y,target.z-camera.z];
   const dot=v=>d[0]*v[0]+d[1]*v[1]+d[2]*v[2];
   if(dot(forward)>.15){
    const pitch=bound(.24+(target.pitch||0)*.65,-.75,.95),roll=bound(.12+(target.roll||0),-.60,.60);
    const px=-.005*.85,py=-.095*.85,pz=-.125*.85,ly=py*Math.cos(pitch)-pz*Math.sin(pitch),lz=py*Math.sin(pitch)+pz*Math.cos(pitch);
    const palmX=px*Math.cos(roll)-ly*Math.sin(roll),palmY=px*Math.sin(roll)+ly*Math.cos(roll);
    const x=bound(dot(right)-base[0]-palmX,-.95,1.20),y=bound(dot(up)-base[1]-palmY,-.85,1.15),z=bound(dot(forward)-base[2]-lz,-.48,1.22);
    Object.assign(offset,{x:x*reach,y:y*reach,z:z*reach,pitch:pitch*reach,roll:roll*reach});
   }
  }
 }
 if(Number.isFinite(motion.keyTurn)&&!reduced){
  const turn=Math.sin(Math.PI*motion.keyTurn/.52);offset.z+=.16*turn;offset.roll+=.85*turn;
 }
 if(swapping)animateBatterySwap(vertices,groups,offset,motion.batterySwap,reduced);
 if(kind==='rc-tablet'&&Number.isFinite(motion.tabletLift)){
  const lift=motion.tabletLift;
  offset.x-=.37*lift;offset.y-=.26*(1-lift);offset.z+=.10*(1-lift);
  if(!reduced)offset.pitch+=.33*(1-lift);
 }
 if(kind==='phone'&&Number.isFinite(motion.phoneTurn)){
  const turn=Math.max(0,Math.min(1,motion.phoneTurn));
  offset.roll+=Math.PI*.5*turn;offset.x-=.075*turn;offset.y+=.025*turn;offset.z+=.04*turn;
 }
 if(!reduced&&motion.hop){offset.y+=.07*motion.hop.reach-.055*motion.hop.squash/.047;offset.pitch+=.14*motion.hop.reach;offset.roll-=.12*motion.hop.reach;}
 if(!reduced&&motion.equipGesture){offset.pitch+=motion.equipGesture*.20;offset.roll-=motion.equipGesture*.26;offset.x+=motion.equipGesture*.035;}
 // The same physical object pose drives the hands, including pickup
 // interpolation. Small items are held from below; wide items use two paws.
 if((kind==='prop-paw'||kind==='prop-paw-left')&&motion.heldProp?.box){
  const prop=motion.heldProp,b=prop.box,left=kind==='prop-paw-left',grip=propGrip(prop);
  const point=propContactWorld(prop,left),d=point.map((v,k)=>v-[camera.x,camera.y,camera.z][k]),dot=v=>d[0]*v[0]+d[1]*v[1]+d[2]*v[2];
  const bound=(n,a,b)=>Math.max(a,Math.min(b,n)),baseX=left?-.20:.20;
  const cx=bound(dot(right),-.72,.72),cy=bound(dot(up),-.90,.40),cz=bound(dot(forward),.23,1.45);
  offset.pitch=bound((b.pitch||0)*.65+(grip.kind==='tray'?-.14:-.06),-.85,.85);
  offset.roll=grip.wide?(left?-.30:.30):grip.kind==='handle'?.25:bound((b.roll||0)*.8,-.35,.35);
  const py=-.095*.78,pz=-.125*.78;
  const rotatedY=py*Math.cos(offset.pitch)-pz*Math.sin(offset.pitch),rotatedZ=py*Math.sin(offset.pitch)+pz*Math.cos(offset.pitch);
  offset.x=cx-baseX+rotatedY*Math.sin(offset.roll);
  offset.y=cy+.22-rotatedY*Math.cos(offset.roll);
  offset.z=cz-.72-rotatedZ;
  const retreat=motion.propRelease??0;
  offset.y-=.48*retreat;offset.z-=.22*retreat;offset.pitch+=.12*retreat;
 }
 if(kind==='switch-paw'&&motion.matchaPunch>0){
  const {wind,hit}=matchaPunchMotion(motion.matchaPunch);
  // Keep the paw inside the camera frustum during the wind-up, then
  // drive it across the centre of the screen. Do not inherit equip lowering.
  offset.x=-.19*hit+.07*wind;offset.y=.24*hit+.13*wind;offset.z=.60*hit-.18*wind;offset.pitch=-.30*hit+.22*wind;offset.roll=.36*wind-.19*hit;
 }
 const cp=Math.cos(offset.pitch),sp=Math.sin(offset.pitch),cr=Math.cos(offset.roll),sr=Math.sin(offset.roll);
 const grip=kind==='prop-paw'||kind==='prop-paw-left'?{x:kind==='prop-paw-left'?-.20:.20,y:-.22,z:.72}:kind==='switch-free-paw'?{x:-.32,y:-.58,z:.68}:kind==='switch-paw'?{x:.26,y:-.34,z:.72}:kind==='phone'?{x:.37,y:-.25,z:.85}:kind==='flashlight'?VIEWMODEL_CONFIG.flashlight:noteGrip;

 // Transform vertices into camera-oriented world space
 for(let i=0; i<vertices.length; i+=16){
  const px = vertices[i], py = vertices[i+1], pz = vertices[i+2];

  const lx=px-grip.x,ly=(py-grip.y)*cp-(pz-grip.z)*sp,lz=(py-grip.y)*sp+(pz-grip.z)*cp;
  const x=grip.x+lx*cr-ly*sr+offset.x,y=grip.y+lx*sr+ly*cr+offset.y,z=grip.z+lz+offset.z;

  vertices[i]   = camera.x + x*right[0] + y*up[0] + z*forward[0];
  vertices[i+1] = camera.y + x*right[1] + y*up[1] + z*forward[1];
  vertices[i+2] = camera.z + x*right[2] + y*up[2] + z*forward[2];

  const baseNx=vertices[i+6],rotNy=vertices[i+7]*cp-vertices[i+8]*sp;
  const nx=baseNx*cr-rotNy*sr,ny=baseNx*sr+rotNy*cr,nz=vertices[i+7]*sp+vertices[i+8]*cp;
  vertices[i+6] = nx*right[0] + ny*up[0] + nz*forward[0];
  vertices[i+7] = nx*right[1] + ny*up[1] + nz*forward[1];
  vertices[i+8] = nx*right[2] + ny*up[2] + nz*forward[2];

  const baseTx=vertices[i+13],rotTy=vertices[i+14]*cp-vertices[i+15]*sp;
  const tx=baseTx*cr-rotTy*sr,ty=baseTx*sr+rotTy*cr,tz=vertices[i+14]*sp+vertices[i+15]*cp;
  vertices[i+13] = tx*right[0] + ty*up[0] + tz*forward[0];
  vertices[i+14] = tx*right[1] + ty*up[1] + tz*forward[1];
  vertices[i+15] = tx*right[2] + ty*up[2] + tz*forward[2];
 }

 gl.bindBuffer(gl.ARRAY_BUFFER, renderer.handVbo);
 gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, renderer.handIbo);
 if(renderer.handIndexKind !== cacheKey){
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  renderer.handIndexKind = cacheKey;
 }
 renderer.bind(renderer.handVbo, renderer.handIbo);
 if(!state.keepDepth)gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
}

