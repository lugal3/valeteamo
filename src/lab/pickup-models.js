import {screwdriverModel} from './study-vent.js';
import {BEVEL_PROFILE} from './chibi-geometry.js';
import {notePieces} from './equipment.js';
import {rcCarModel} from './rc-car.js';
import {louisModel} from './louis-escape.js';
import {NEWSPAPER_ID} from './upstairs-reading.js';

function noteModel(piece,note){
 const yaw=note.mirrored?.25:-.12,c=Math.cos(yaw),s=Math.sin(yaw);
 const paper=[.96,.86,.69],crease=[.69,.55,.43],ink=[.23,.16,.22];
 const sheet=(id,x,y,z,w,h,d,color,extra={})=>piece(id,x*c-z*s,y,x*s+z*c,w,h,d,'paper',{color,yaw,...extra});
 return [
  sheet('edge',0,-.045,0,.37,.012,.255,[.78,.65,.49]),
  sheet('face',0,-.035,.008,.365,.008,.24,paper),
  sheet('fold-shadow',0,-.030,-.065,.35,.002,.01,crease),
  sheet('fold',0,-.028,-.097,.357,.012,.057,[1,.9,.73],{pitch:.13}),
  sheet('margin',-.132,-.029,.023,.004,.002,.145,[.74,.41,.40]),
  ...[[.000,.001,.215],[.015,.027,.185],[-.006,.053,.196],[-.031,.077,.146]].map(([x,z,w],i)=>
   sheet('ink-'+i,x,-.029,z,w,.002,.004,ink)),
  sheet('ink-sign',.093,-.029,.102,.050,.002,.007,[.67,.35,.43],{yaw:yaw+.22})
 ];
}

function batteryModel(piece){
 const metal=[.69,.72,.76],copper=[.86,.49,.23];
 const roll=1.12,yaw=.48;
 const section=(id,y,w,h,d,mat,extra)=>{
  const x=-y*Math.sin(roll);
  return piece(id,x*Math.cos(yaw),y*Math.cos(roll)-.012,x*Math.sin(yaw),w,h,d,mat,{roll,yaw,...extra});
 };
 const ring=(id,y,diameter,height,color,mat='torchmetal')=>section(id,y,diameter,height,diameter,mat,{color,shape:'lathe',profile:BEVEL_PROFILE,segments:16});
 return [
  ring('base',-.114,.136,.028,metal),
  ring('wrapper',-.031,.138,.148,[.22,.29,.40],'paper'),
  ring('label-stripe',-.055,.140,.028,[.47,.62,.70],'paper'),
  ring('shoulder',.066,.138,.053,copper),
  ring('insulator',.096,.132,.009,[.19,.20,.24]),
  ring('positive',.110,.064,.028,metal),
  section('plus-vertical',.125,.005,.002,.031,'paper',{color:[.24,.23,.26]}),
  section('plus-horizontal',.125,.031,.002,.005,'paper',{color:[.24,.23,.26]})
 ];
}

function keyModel(piece,{red,master}){
 const pieces=[];
 const tint=red?{color:[.79,.14,.15],glow:true}:{glow:true};
 for(let i=0;i<8;i++){
  const angle=i*Math.PI/4;
  pieces.push(piece('ring-'+i,Math.cos(angle)*.065,0,Math.sin(angle)*.065-.055,.045,.025,.045,'brass',tint));
 }
 pieces.push(piece('shaft',0,0,.08,.035,.025,.18,'brass',tint),piece('tooth',.028,0,.13,.07,.025,.025,'brass',tint));
 if(master)pieces.push(piece('crest',0,0,-.138,.054,.030,.052,'brass',tint),
  piece('ward',.04,0,.078,.094,.028,.026,'brass',tint));
 else if(!red)pieces.push(piece('bow-left',-.045,.025,-.055,.065,.035,.04,'pink',{glow:true,baseYaw:-.15}),piece('bow-right',.045,.025,-.055,.065,.035,.04,'pink',{glow:true,baseYaw:.15}));
 return pieces;
}

export function pickupGeometry(objects){
 return objects.flatMap(o=>{
  // Louis' "concealed" state is a REAL crouch behind the kitchen counter,
  // not removal of his character mesh. Preserve him across unrelated scene
  // rebuilds (puzzle/RC updates) while leaving ordinary hidden pickups alone.
  if(o.taken||(o.concealed&&!o.dynamic&&o.kind!=='louis-companion'))return [];
  const piece=(id,dx,dy,dz,w,h,d,mat,extra)=>({id:'pickup-'+o.id+'-'+id,x:o.x+dx,y:o.y+dy,z:o.z+dz,w,h,d,mat,
   solid:false,dynamic:true,source:o,sourceOffset:[dx,dy,dz],...extra});
  if(o.kind==='rc-car')return rcCarModel(piece,o.mode==='packed');
  if(o.kind==='louis-companion'){
   // Exactly one mesh: the approved Photo-A model before AND after rescue.
   // Saved visualVariant values from older releases do not resurrect old art.
   return louisModel(piece,{quality:'mobile'}).map(box=>({...box,baseRoll:box.roll||0,basePitch:box.pitch||0,baseYaw:box.yaw||0}));
  }
  if(o.kind==='note'&&o.mirrored)return notePieces()
   .filter(part=>part.id==='paper'||part.id.startsWith('ink-back'))
   .map(part=>piece(part.id,part.x,.044-part.z,part.y-.12,part.w,part.d,part.h,'paper',{color:part.color}));
  if(o.kind==='note'&&o.id===NEWSPAPER_ID){
   const paper=[.86,.82,.70],ink=[.29,.27,.24],parts=[];
   const sheet=(id,x,y,z,w,h,d,color)=>parts.push(piece(id,x,y,z,w,h,d,'paper',{color}));
   sheet('edge',0,-.047,0,.35,.012,.265,[.64,.60,.51]);
   sheet('page',0,-.037,0,.35,.008,.26,paper);
   sheet('masthead',0,-.031,-.100,.30,.002,.014,ink);
   sheet('rule',0,-.031,-.082,.31,.002,.003,ink);
   sheet('headline',0,-.031,-.059,.30,.002,.014,ink);
   sheet('photo',-.075,-.031,.011,.135,.002,.087,[.45,.43,.39]);
   for(const dx of [-.103,-.047])sheet('photo-person-'+dx,dx,-.029,.01,.035,.002,.062,[.71,.67,.59]);
   for(let row=0;row<7;row++)sheet('column-'+row,.078,-.031,-.028+row*.014,row%3===2?.095:.132,.002,.004,ink);
   for(let row=0;row<3;row++)sheet('footer-'+row,-.02,-.031,.082+row*.012,.26-row*.03,.002,.003,ink);
   return parts;
  }
  if(o.kind==='note')return noteModel(piece,o);
  if(o.kind==='screwdriver')return screwdriverModel((id,x,y,z,...shape)=>piece(id,z-.15,y,x,...shape.slice(0,4),{...shape[4],yaw:Math.PI/2}));
  if(o.kind==='battery')return batteryModel(piece);
  if(o.kind==='key')return keyModel(piece,o);
  if(o.kind==='flashlight')return [
   piece('body',0,-.02,0,.075,.075,.19,'torchmetal',{shape:'cylinder',segments:8,color:[.24,.32,.43]}),
   piece('bezel',0,-.02,.101,.111,.111,.061,'brass',{shape:'cylinder',segments:8}),
   piece('lens',0,-.013,.138,.079,.079,.012,'torchglass',{shape:'round',glow:true,color:[.82,.95,1]})
  ];
  return [];
 });
}
