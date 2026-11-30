// Added scenery has no collision. Small mesh details share the existing
// static batch and deliberately avoid the window entry and door sweeps.
export function installHolidayAmbience(add,obj,height){
 const decor=(id,x,y,z,w,h,d,mat,extra={})=>add('v3-'+id,x,y,z,w,h,d,mat,false,{castShadow:false,...extra});
 // Curtains use the interactive window system; do not duplicate its fabric.
 // Quiet holiday wreaths on wall surfaces, never on moving doors.
 for(const [id,x,y,z,yaw] of [['hall',6.98,1.91,11.84,0],['reading',2.48,height+1.88,11.83,0]]){
  decor('wreath-'+id,x,y,z,.50,.50,.085,'foliage',{shape:'torus',majorRadius:.19,tubeRadius:.058,segments:10,tubeSegments:4,yaw,color:[.31,.48,.35]});
  for(const [i,dx,dy] of [[0,-.14,.11],[1,.14,.11],[2,-.14,-.12],[3,.14,-.12]])decor('wreath-berry-'+id+i,x+dx,y+dy,z-.05,.065,.065,.035,'bow',{color:[.83,.24,.35]});
  decor('wreath-bow-'+id,x,y-.20,z-.06,.24,.075,.055,'bow',{color:[.91,.45,.56]});
  decor('wreath-hook-'+id,x,y+.255,z+.025,.035,.04,.07,'brass');
 }
 // Actual art tiles in small tabletop frames, books with paper edges.
 const picture=(id,x,y,z,art)=>{
  decor('photo-back-'+id,x,y,z,.24,.28,.035,'wood',{roll:.05});
  decor('photo-face-'+id,x,y,z+.023,.205,.24,.009,'paper',{art,front:'south',roll:.05});
  decor('photo-foot-'+id,x,y-.136,z-.023,.19,.018,.105,'wood',{color:[.44,.30,.24]});
  decor('photo-prop-'+id,x,y-.065,z-.039,.035,.14,.024,'wood',{pitch:.28});
 };
 picture('study',2.42,1.053,4.48,12);
 picture('reading',2.05,height+.983,5.12,2);
 // Small counter appliances and optional inspection text. Surface coordinates
 // come from the real counters; no changes to refrigerator/oven geometry.
 decor('kettle-body',11.55,1.0875,.51,.22,.25,.22,'torchmetal',{shape:'round',segments:8,rings:4,color:[.43,.49,.53]});
 decor('kettle-lid',11.55,1.215,.51,.15,.034,.15,'dark');
 decor('kettle-spout',11.67,1.105,.51,.16,.055,.063,'torchmetal',{roll:.37});
 decor('kettle-handle',11.42,1.12,.51,.072,.16,.052,'dark');
 obj('inspect-kettle','inspect','Hervidor',11.55,1.11,.70,{text:'Está desenchufado. Una gota de agua quedó junto al interruptor.'});
 decor('toaster',11.91,1.0525,.51,.31,.18,.20,'torchmetal',{shape:'rounded-box',roundness:.14,segments:5,rings:3});
 for(const x of [11.85,11.97])decor('toaster-slot-'+x,x,1.15,.51,.022,.009,.125,'dark');
 obj('inspect-toaster','inspect','Tostadora',11.91,1.12,.69,{text:'Dos ranuras vacías. Nadie ha preparado el desayuno.'});
 // Bath ceramic accents, a tiled backsplash and a glass-side vapor mask.
 for(let i=0;i<5;i++)decor('bath-tile-border-'+i,7.62,.45+i*.23,7.22,.024,.213,.28,'tile',{surface:'glaze',color:i%2?[.48,.63,.66]:[.63,.75,.77]});
 // No suspended dust or vapor geometry in the playable house.
}
