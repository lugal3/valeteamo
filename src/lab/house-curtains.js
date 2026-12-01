// Window curtains share the small environmental prop buffer; the existing
// boards, opening colliders and rain panes remain entirely untouched.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function mesh(id,x,y,z,w,h,d,color,shape='rounded-box'){
 return {box:{id,x,y,z,w,h,d,color,mat:'velvet',shape,roundness:.26,segments:6,rings:3,solid:false,dynamic:true},held:false};
}
function pose(curtain){
 const {x,y,z,vertical,width,height,inside}=curtain.window;
 const a=clamp(curtain.amount,0,1),ease=a*a*(3-2*a),span=width+.20,half=span/2,foldWidth=half/5;
 const scale=1-.74*ease,flutter=curtain.flutter||0;
 for(const part of curtain.lightSlits||[]){
  part.box.y=a>.04?part.homeY:-100;
  part.box.scaleX=Math.max(.001,ease*.82);part.box.scaleY=.5+.5*ease;
 }
 for(const part of curtain.pleats){
  const offset=part.side*(half-(part.index+.5)*foldWidth*scale);
  const ripple=.013*(part.index%2?1:-1)+.02*ease*Math.sin(part.index*1.65)+flutter*Math.sin(part.index*.9+part.side*.7);
  const b=part.box;
  Object.assign(b,{x:x+(vertical?inside+ripple:offset),y:y-.025,z:z+(vertical?offset:inside+ripple),yaw:vertical?Math.PI/2:0,scaleX:scale,scaleY:1,scaleZ:1+.35*ease});
 }
}
export function installCurtains(world,props){
 props.renderExtras??=[];
 for(const curtain of world.objects.filter(o=>o.kind==='curtain')){
  const {x,y,z,vertical,width,height,inside,color}=curtain.window;
  curtain.open=false;curtain.amount=0;curtain.pleats=[];curtain.flutter=0;curtain.settle=0;
  const cx=x+(vertical?inside:0),cz=z+(vertical?0:inside),rodY=y+height/2+.11;
  const rod=mesh(curtain.id+'-rod',cx,rodY,cz,.035,.035,width+.38,[.46,.36,.31],'box');
  rod.box.yaw=vertical?0:Math.PI/2;rod.box.mat='wood';props.renderExtras.push(rod);
  for(const sign of [-1,1]){
   const offset=sign*(width+.38)/2;
   props.renderExtras.push(mesh(curtain.id+'-rod-cap-'+sign,cx+(vertical?0:offset),rodY,cz+(vertical?offset:0),.075,.075,.075,[.67,.49,.36],'box'));
   for(let i=0;i<5;i++){
    const tint=color.map(v=>v*(i%2?.86:1));
    // A low-cost overlapping cloth panel preserves the full opaque coverage.
    // The alternating depth and tint retain pleats without rounding every mesh.
    const part=mesh(curtain.id+'-fold-'+sign+'-'+i,cx,y,cz,(width+.20)/10+.026,height+.12,.071,tint,'box');
    part.side=sign;part.index=i;curtain.pleats.push(part);props.renderExtras.push(part);
   }
  }
  // Thin, depth-tested cool light on the three actual gaps between boards.
  // These are small aperture glints, not new lamps or a volumetric pass.
  curtain.lightSlits=[.19,.535,.84].map((level,i)=>{
   const part=mesh(curtain.id+'-night-slit-'+i,x+(vertical?inside*.38:0),y-height/2+height*level,z+(vertical?0:inside*.38),width*.90,.055,.004,[.37,.49,.68],'box');
   part.box.yaw=vertical?Math.PI/2:0;part.box.liquidStyle=118;part.homeY=part.box.y;part.box.y=-100;props.renderExtras.push(part);return part;
  });
  curtain.label='Apartar cortina';pose(curtain);
 }
}
export function toggleCurtain(curtain,reduced=false){
 if(curtain?.kind!=='curtain')return false;
 curtain.open=!curtain.open;curtain.label=curtain.open?'Cerrar cortina':'Apartar cortina';
 curtain.settle=reduced?0:1.15;curtain.flutter=0;
 if(reduced){curtain.amount=Number(curtain.open);pose(curtain);}
 return true;
}
export function advanceCurtains(world,dt,reduced=false){
 for(const c of world.objects){
  if(c.kind!=='curtain'||c.amount===Number(c.open)&&!c.settle&&!c.flutter)continue;
  const step=Math.max(0,Math.min(.1,dt||0)),goal=Number(c.open),delta=reduced?1:step/.72;
  c.amount=c.open?Math.min(goal,c.amount+delta):Math.max(goal,c.amount-delta);
  c.settle=reduced?0:Math.max(0,(c.settle||0)-step);
  c.flutter=c.settle?Math.sin((1.15-c.settle)*16)*.024*Math.min(1,c.settle/.5):0;
  pose(c);
 }
}

// A render-only lean. The caller cancels it on movement, menus or danger;
// never translate the collision body or the saved camera position.
export function curtainPeek(camera,window,age){
 const t=clamp(age/.82,0,1),weight=Math.sin(Math.PI*t)**2;
 const dx=window.x-camera.x,dz=window.z-camera.z,distance=Math.hypot(dx,dz);
 const reach=Math.min(.085,Math.max(0,distance-.42))*weight;
 return {...camera,x:camera.x+dx/Math.max(.01,distance)*reach,z:camera.z+dz/Math.max(.01,distance)*reach,pitch:camera.pitch-.025*weight};
}
