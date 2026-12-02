const assert=require('node:assert/strict');
(async()=>{
 const w=await import('../src/lab/world.js'),{navigate,PLAYER_RADIUS,smoothAxis,getStairDirection}=await import('../src/lab/navigation.js');
 const world=w.createHouse();for(const door of world.objects.filter(o=>o.kind==='door'))w.setDoor(door,true);
 let s={x:w.STAIR.centerX,z:w.STAIR.zBottom+.3,y:0};for(let i=0;i<100;i++)navigate(s,world,0,-.06);
 assert(s.z<w.STAIR.zTop&&Math.abs(s.y-w.HEIGHT)<.02,'Stairwell reaches the actual upper landing');
 for(let i=0;i<100;i++)navigate(s,world,0,.06);assert(s.z>w.STAIR.zBottom&&s.y<.05,'Stairwell descends without jumps');
 for(const door of world.objects.filter(o=>o.kind==='door')){
  const y=door.box.y-1.1,horizontal=door.box.w>door.box.d;
  const start=horizontal?{x:door.origin.x,y,z:door.origin.z-.70}:{x:door.origin.x+(door.origin.x<6?.70:-.70),y,z:door.origin.z};
  const dx=horizontal?0:door.origin.x<6?-.05:.05,dz=horizontal?.05:0;
  for(let i=0;i<22;i++)navigate(start,world,dx,dz);
  assert(horizontal?start.z>door.origin.z+.2:door.origin.x<6?start.x<door.origin.x-.2:start.x>door.origin.x+.2,door.id+' has a physically passable doorway');
 }
 // Reproduce the kitchen doorway jam: actors at the threshold can open
 // and traverse the leaf immediately, without reserving its swing arc.
 const {animateFurniture:openDoor,updateFurniture:stepDoor}=await import('../src/lab/furniture-motion.js');
 const kitchen=w.createHouse(),leaf=kitchen.objects.find(o=>o.id==='cocina'),threshold={x:leaf.origin.x,y:0,z:leaf.origin.z};
 assert(leaf.box.solid);assert(openDoor(leaf,true,{player:threshold}).started);assert(!leaf.box.solid);
 const kitchenWalker={x:leaf.origin.x-.55,y:0,z:leaf.origin.z};for(let i=0;i<20;i++){navigate(kitchenWalker,kitchen,.055,0);stepDoor(kitchen.objects,1/60,kitchenWalker);}
 assert(kitchenWalker.x>leaf.origin.x+.25,'Kitchen doorway remains traversable during opening');
 for(let i=0;i<8;i++)stepDoor(kitchen.objects,.1);assert(leaf.open&&!leaf.box.solid);
 assert(openDoor(leaf,false,{actors:[threshold]}).reason==='blocked');
 const hall={x:5.95,y:0,z:9.2};for(let i=0;i<130;i++)navigate(hall,world,0,-.06);assert(hall.z<1.5&&hall.y===0,'No staircase or furniture interrupts the central hall');
 const route={x:6,y:0,z:10.7};for(let i=0;i<100;i++)navigate(route,world,.06,0);for(let i=0;i<100;i++)navigate(route,world,0,-.06);
 assert(route.y>w.HEIGHT-.05,'The stair entrance is reachable from the hall without teleporting: '+JSON.stringify(route));
 assert.equal(w.groundHeight(6,w.HOUSE.depth+2,w.HEIGHT),0,'Exterior ground never inherits upstairs altitude');
 const {HATCH,poseHatch}=await import('../src/lab/basement.js');
 const mouth={x:HATCH.x,y:0,z:HATCH.minZ-.28},walker={...mouth};
 for(let i=0;i<26;i++)navigate(walker,world,0,.04);
 assert.equal(walker.y,0,'The shut hatch supports the player');
 Object.assign(walker,mouth);poseHatch(world.hatch,1);
 for(let i=0;i<268;i++)navigate(walker,world,0,.04);
 const louis=world.objects.find(o=>o.id==='rescue-louis');
 assert(walker.y<-3&&Math.hypot(walker.x-louis.x,walker.z-louis.z)<1.1,'The shaft and tunnel reach the captive on foot');
 assert.equal(w.groundHeight(walker.x,6.4,0,true),0,'The bathroom above keeps its own floor');
 for(let i=0;i<268;i++)navigate(walker,world,0,-.04);
 assert(Math.abs(walker.z-mouth.z)<.05&&walker.y===0,'The same shaft can be walked back to the kitchen');
 assert(Number.isNaN(w.groundHeight(w.STAIR.wellX+.15,7,w.HEIGHT)),'The unsupported stairwell edge is not an invisible upstairs floor');
 const wallWorld={boxes:[{id:'thin-wall',x:2,y:1.5,z:0,w:.12,h:3,d:8,solid:true}]},fast={x:0,y:0,z:0};navigate(fast,wallWorld,9,1);assert(fast.x<1.8&&fast.z>.9);assert(!w.blocked(wallWorld.boxes,fast.x,fast.y,fast.z,PLAYER_RADIUS,1.64));
 assert(smoothAxis(0,1,.016)>0&&smoothAxis(0,1,.016)<1);assert.equal(getStairDirection({x:w.STAIR.centerX,z:7,y:1.5}),'Escaleras');
 const {canApproachDoor}=await import('../src/lab/interactions.js'),{animateFurniture,updateFurniture}=await import('../src/lab/furniture-motion.js');
 for(const id of ['estudio','bano']){
  const scene=w.createHouse(),door=scene.objects.find(o=>o.id===id),sign=id==='estudio'?-1:1,p={x:door.x-sign*2.15,y:0,z:door.z};
  for(let i=0;i<80;i++){updateFurniture(scene.objects,1/60,p);navigate(p,scene,sign*2.6/60,0);if(canApproachDoor(scene,p,door))animateFurniture(door,true,{player:p});}
  assert(door.open&&(id==='estudio'?p.x<4.2:p.x>7.7),'Automatic opening leaves space for an approaching player: '+id+' '+JSON.stringify(p));
 }
 // New nook must fit the existing walkable floor without blocking the
 // stair approach, central route, music door or the piano seat.
 const {NEWSPAPER_ID,READING_NOOK,newspaperHTML}=await import('../src/lab/upstairs-reading.js');
 const {pickupGeometry}=await import('../src/lab/pickup-models.js');
 const upstairs=w.createHouse(),paper=upstairs.objects.find(o=>o.id===NEWSPAPER_ID);
 assert(paper&&paper.kind==='note'&&!paper.taken&&paper.newspaper);
 const parts=upstairs.boxes.filter(b=>b.id.startsWith('landing-reading-'));
 assert(parts.length>=25);assert(parts.filter(b=>b.id.includes('rug')).every(b=>!b.solid));
 const top=parts.find(b=>b.id==='landing-reading-table-top');
 assert(Math.abs(paper.y-.054-(top.y+top.h/2))<1e-6,'Newspaper rests on the actual table');
 for(const [x,z] of [[12,4.2],[6,2.8],[6,5.8],[6,8],[9.6,8],[5.7,10.4]])assert(!w.blocked(parts,x,w.HEIGHT,z,.18,1.72),'Nook cannot block route '+x+','+z);
 const mesh=pickupGeometry([paper]);assert(mesh.length>12&&mesh.every(b=>b.dynamic&&b.source===paper&&!b.solid));
 assert(mesh.every(b=>b.y-b.h/2>=top.y+top.h/2-.001),'Printed sheet stays above the table');
 paper.taken=true;assert.equal(pickupGeometry([paper]).length,0,'Collected newspaper disappears');
 assert(newspaperHTML().includes('FICCIÓN · SÁTIRA')&&newspaperHTML().includes('No es un anuncio real')&&newspaperHTML().includes('<svg'));
 await require('./house-space-audit.cjs')();
 console.log('PASS V5: eight doorways, generous stairs/landings, connected rooms/objectives, grounded exterior and swept collision');
})().catch(e=>{console.error(e);process.exitCode=1;});
