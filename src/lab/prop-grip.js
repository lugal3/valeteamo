// One shared grip description drives carried objects, paw contact and free-hand actions.
export function propGrip(prop){
 const b=prop.box,form=prop.form,wide=!!prop.portableFrame||form==='plate'||form==='fabric'||prop.holidayMount?.kind==='gift'||Math.max(b.w,b.d)>.24;
 if(prop.portableFrame)return {wide:true,reach:1.02,side:.04,drop:.27,roll:0,pitch:.08,kind:'frame'};
 if(form==='plate')return {wide:true,reach:.76,side:.02,drop:.30,roll:0,pitch:.015,kind:'tray'};
 if(form==='fabric'||prop.holidayMount?.kind==='gift')return {wide:true,reach:.81,side:.03,drop:.25,roll:0,pitch:.03,kind:'cradle'};
 if(form==='cup')return {wide:false,reach:.71,side:.21,drop:.24,roll:.03,pitch:0,kind:'handle'};
 if(form==='glass'||form==='glass-jar'||form==='metal'||prop.id?.includes('bottle')||prop.id?.includes('milk'))return {wide:false,reach:.73,side:.20,drop:.24,roll:.025,pitch:0,kind:'side'};
 if(form==='paper'||form==='wood')return {wide,reach:.72,side:wide?.04:.19,drop:.27,roll:.04,pitch:.06,kind:'tray'};
 return {wide,reach:.70,side:wide?.04:.20,drop:.22,roll:.05,pitch:.06,kind:'cradle'};
}
export function canUseFreePaw(prop){return !!prop&&!propGrip(prop).wide;}
export function propGripContact(prop,left=false){
 const b=prop.box,g=propGrip(prop),sign=left?1:-1;
 // Contact points are local to the object and follow its actual orientation.
 if(g.kind==='frame')return [sign*b.w*.39,-b.h*.26,-b.d*.32];
 // The handle extends outside the porcelain rim. Grip its lower outer arc
 // so the mitten and thumb do not sit above the liquid surface.
 if(g.kind==='handle')return [b.w*.5+.023,-Math.min(.035,b.h*.24),0];
 if(g.kind==='side')return [-b.w*.43,-Math.min(.055,b.h*.18),b.d*.08];
 if(g.kind==='tray')return [g.wide?sign*b.w*.38:0,-b.h*.5,0];
 return [g.wide?sign*b.w*.38:0,-b.h*.36,b.d*.10];
}
export function propContactWorld(prop,left=false){
 const b=prop.box,[x,y,z]=propGripContact(prop,left),r=b.roll||0,p=b.pitch||0,a=b.yaw||0;
 const rx=x*Math.cos(r)-y*Math.sin(r),ry=x*Math.sin(r)+y*Math.cos(r);
 const py=ry*Math.cos(p)-z*Math.sin(p),pz=ry*Math.sin(p)+z*Math.cos(p);
 return [b.x+rx*Math.cos(a)-pz*Math.sin(a),b.y+py,b.z+rx*Math.sin(a)+pz*Math.cos(a)];
}
