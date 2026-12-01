// Non-puzzle environmental props. Seed from actual furniture surfaces.
const specs=[
 ['study-book','Libro del estudio','study-desk',-.43,-.17,'paper',[.20,.046,.25],'box',[.36,.48,.59],'book'],
 ['study-pencil-box','Estuche','study-desk',.48,.15,'plastic',[.19,.055,.085],'rounded-box',[.74,.47,.58],'case'],
 ['living-tin','Caja metálica','coffee-table',-.12,.34,'metal',[.135,.085,.12],'rounded-box',[.64,.49,.39],'tin'],
 ['kitchen-spoon','Cuchara','kitchen-counter-east',-.56,.19,'metal',[.041,.018,.18],'round',[.65,.69,.73],'spoon'],
 ['kitchen-jar','Frasco','kitchen-counter-east',.82,-.14,'glass-jar',[.09,.135,.09],'upright-lathe',[.64,.78,.66],'jar'],
 ['reading-book','Libro de lectura','reading-table',.10,-.18,'paper',[.19,.041,.22],'box',[.56,.35,.43],'book'],
 ['music-box','Caja de recuerdos','music-console',.56,.02,'wood',[.22,.11,.17],'rounded-box',[.59,.36,.31],'case'],
 ['bedroom-toy','Juguete','bedroom-writing-table',-.20,-.22,'plastic',[.10,.10,.10],'round',[.90,.62,.38],'toy']
];
function component(p,name,local,size,shape,color,extra={}){
 const [x,y,z]=local,[w,h,d]=size;
 return {local,box:{id:p.id+'-'+name,x:p.x+x,y:p.y+y,z:p.z+z,w,h,d,shape,color,mat:'cream',segments:8,rings:4,dynamic:true,solid:false,...extra}};
}
function addParts(p,kind){
 const b=p.box,add=(...args)=>p.parts.push(component(p,...args));
 if(kind==='book'){
  b.mat='paper';add('pages',[0,0,.002],[b.w*.93,b.h*.66,b.d*.94],'box',[.91,.86,.73],{mat:'paper'});
  for(const y of [-b.h*.43,b.h*.43])add('cover-'+y,[0,y,0],[b.w,.008,b.d],'box',b.color,{mat:'paper'});
  add('spine',[-b.w*.47,0,0],[.014,b.h,b.d],'rounded-box',b.color,{mat:'paper'});
  b.color=[.91,.86,.73];
 }else if(kind==='case'||kind==='tin'){
  add('lid',[0,b.h*.43,0],[b.w*1.02,.012,b.d*1.02],'rounded-box',b.color.map(v=>Math.min(1,v*1.15)),{mat:b.mat,surface:kind==='case'&&p.form==='plastic'?'paint':undefined});
  add('clasp',[0,0,b.d*.51],[.035,.022,.009],'rounded-box',[.70,.65,.51],{mat:'brass'});
 }else if(kind==='spoon'){
  b.w=.033;b.d=.18;
  add('handle',[0,0,-.05],[.017,.014,.13],'rounded-box',[.71,.74,.77],{mat:'torchmetal'});
  add('bowl',[0,0,.048],[.043,.016,.065],'round',[.74,.77,.80],{mat:'torchmetal'});
 }else if(kind==='jar'){
  b.profile=[[-.5,0],[-.5,.90],[-.42,1],[.30,1],[.42,.81],[.5,.81],[.5,0]];b.liquidStyle=114;b.liquidGroup=p.id;b.segments=20;b.mat='glass';b.color=[.76,.88,.79];
  add('lid',[0,b.h*.49,0],[.078,.024,.078],'upright-cylinder',[.66,.43,.31],{mat:'torchmetal'});
  add('label',[0,0,b.d*.48],[.054,.045,.009],'rounded-box',[.92,.86,.71],{mat:'paper'});
 }else if(kind==='toy'){
  for(const side of [-1,1])add('ear-'+side,[side*.031,.044,0],[.040,.045,.034],'round',[.90,.62,.38]);
  for(const side of [-1,1])add('eye-'+side,[side*.021,.009,.046],[.012,.015,.009],'round',[.19,.14,.12]);
  add('nose',[0,-.008,.05],[.018,.012,.01],'round',[.68,.37,.32]);
 }
}
export function installRoomProps(world,props){
 for(const [name,label,supportId,dx,dz,form,size,shape,color,kind] of specs){
  const support=world.boxes.find(b=>b.id===supportId);if(!support)continue;
  const [w,h,d]=size,c=Math.cos(support.yaw||0),s=Math.sin(support.yaw||0);
  const x=support.x+dx*c-dz*s,z=support.z+dx*s+dz*c,id='noise-room-'+name;
  const runner=supportId==='coffee-table'?world.boxes.find(b=>b.id==='table-runner'):null;
  const base=runner&&Math.abs(x-runner.x)+w/2<=runner.w/2&&Math.abs(z-runner.z)+d/2<=runner.d/2?runner:support;
  const y=base.y+base.h/2+h/2+.0015;
  const floor=support.y>2?3.15:0,fragile=form==='glass-jar';
  const p={id,kind:'noise-prop',label:'Recoger '+label.toLowerCase(),form,x,y,z,floor,held:false,flight:null,spent:false,broken:false,fragile,breakThreshold:fragile?4.2:Infinity,interactable:true,spawnSupport:supportId,parts:[],shards:[],
   box:{id,x,y,z,w,h,d,shape,color,mat:form==='metal'?'torchmetal':form==='wood'?'wood':form==='paper'?'paper':'cream',surface:form==='plastic'?'paint':undefined,segments:10,rings:5,dynamic:true,solid:false}};
  addParts(p,kind);
  if(fragile)p.shards=Array.from({length:7},(_,i)=>({active:false,box:{id:id+'-shard-'+i,x:0,y:-100,z:0,w:.02+(i%3)*.008,h:.006,d:.035,mat:'glass',color:[.84+i%3*.035,.92,.97],shape:'gable',liquidStyle:114,yaw:0,roll:0,pitch:0,solid:false,dynamic:true}}));
  world.objects.push(p);props.push(p);
 }
 // Reuse the two existing sofa cushions rather than duplicate the decoration.
 for(const b of world.boxes.filter(b=>/^sofa-pillow-[lr]$/.test(b.id))){
  const id='noise-'+b.id,p={id,kind:'noise-prop',label:'Recoger cojín',form:'fabric',x:b.x,y:b.y,z:b.z,floor:0,held:false,flight:null,spent:false,broken:false,fragile:false,breakThreshold:Infinity,interactable:true,spawnSupport:'sofa',parts:[],shards:[],
   box:{...b,id,mat:'velvet',dynamic:true,solid:false}};
  world.objects.push(p);props.push(p);world.boxes.splice(world.boxes.indexOf(b),1);
 }
}
