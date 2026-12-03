const assert=require('node:assert/strict');
(async()=>{
 const {installNoiseProps,grabNoiseProp,holdNoiseProp,releaseNoiseProp,kickNoiseProp,canKickNoiseProp,stepNoiseProps,fridgePlacement,storeNoiseProp,animatePropPlacement,recoverNoiseProp,rememberPropOrigins}=await import('../src/lab/noise-props.js');
 const {liquidGeometry}=await import('../src/lab/liquid-geometry.js');
 const vessel={w:.105,h:.18,d:.105,roll:.08,yaw:.7};
 let last=1;
 for(const pitch of [0,.25,.6,1,1.4,2]){
  const mesh=liquidGeometry({...vessel,pitch},.8),ys=mesh.surface.filter((_,i)=>i%6===1);
  assert(mesh.capacity<=last+.001,'Overflow capacity decreases with tilt');last=mesh.capacity;
  assert(mesh.shell.length/6<=240&&mesh.surface.length/6<=96);
  assert([...mesh.shell,...mesh.surface].every(Number.isFinite));
  assert(!ys.length||Math.max(...ys)-Math.min(...ys)<1e-6,'At rest water surface is horizontal');
 }
 const {installKitchenWater,advanceKitchenWater,placeGlassAtTap}=await import('../src/lab/kitchen-water.js');
 const {installCurtains,toggleCurtain,advanceCurtains,curtainPeek}=await import('../src/lab/house-curtains.js');
 const {installMovableFrames,beginFrameMount,advanceMovableFrames}=await import('../src/lab/movable-frames.js');
 const {installPortableHoliday,advancePortableHoliday,canOpenPortableGift}=await import('../src/lab/portable-holiday.js');
 const {beginGift,advanceGift}=await import('../src/lab/holiday-collectibles.js');
 const {beginSeat,leaveSeat,advanceSeat,seatCamera,seatApproach}=await import('../src/lab/seating.js');
 const {sweepProp,contactPosition,propExtent,fitCarriedPose,propPoseBlocked,sweepActor}=await import('../src/lab/prop-collision.js');
 const {propGrip,propContactWorld,canUseFreePaw}=await import('../src/lab/prop-grip.js');
 const handBox={x:1,y:1.4,z:2,w:.24,h:.04,d:.24,yaw:Math.PI};
 const plateGrip={form:'plate',box:handBox};assert(propGrip(plateGrip).wide&&!canUseFreePaw(plateGrip));
 assert(propContactWorld(plateGrip)[0]>handBox.x&&propContactWorld(plateGrip,true)[0]<handBox.x,'Paws grip correct sides even when object faces camera');
 const mugGrip={form:'cup',box:{...handBox,yaw:0}};assert(canUseFreePaw(mugGrip));assert(propContactWorld(mugGrip)[0]>mugGrip.box.x,'Mug held by right-facing handle');
 const glassGrip={form:'glass',box:{...handBox,yaw:Math.PI}};assert(canUseFreePaw(glassGrip));assert(propContactWorld(glassGrip)[0]>glassGrip.box.x);
 const fixture={boxes:[],objects:[]};
 const props=installNoiseProps(fixture);
 const step=(world,props,frames=180)=>{for(let i=0;i<frames;i++)stepNoiseProps(props,1/60,world,null,null);};
 const at=(p,x,y,z)=>{Object.assign(p,{x,y,z,floor:0});Object.assign(p.box,{x,y,z});};
 const cam={x:1,y:1.6,z:1,yaw:0,pitch:0};
 const glass=props[0];assert(grabNoiseProp(glass));at(glass,1,1,1);
 assert(releaseNoiseProp(glass,cam,false));step(fixture,props);
 assert(!glass.broken&&!glass.flight&&Math.abs(glass.y-.093)<.012,'Soft drop settles without breaking');
 const wall={id:'wall',x:1,y:1,z:2,w:2,h:2,d:.10,solid:true,mat:'tile'};
 fixture.boxes.push(wall);
 const hit=sweepProp(fixture.boxes,{x:1,y:1,z:1},{x:1,y:1,z:3},.05,.09);
 assert(hit&&hit.t<.5&&hit.normal.z<0,'Swept collision selects near wall face');
 const inside={x:1,y:1,z:1.96},away={x:1,y:1,z:1.8};
 const overlap=sweepProp([wall],inside,away,.05,.09,true);
 assert(overlap?.penetration>0&&contactPosition(inside,away,overlap).z<1.9,'Moving collider overlap resolves to the nearest free face');
 const tumbling={portableFrame:true,box:{w:.6,h:.8,d:.1,pitch:0}};
 assert(Math.abs(propExtent(tumbling).half-.4)<1e-8);tumbling.box.pitch=-Math.PI/2;
 assert(Math.abs(propExtent(tumbling).half-.05)<1e-8,'Frame collision height follows the actual orientation');
 const expiring={...glass,id:'expiry-fixture',x:1,y:1.8,z:1,floor:0,box:{...glass.box,x:1,y:1.8,z:1},shards:[],parts:[],broken:false,spent:false,held:false,flight:{throwing:true,impacts:0,vx:0,vy:-4.5,vz:0,ttl:.001}};
 const expiryCues=stepNoiseProps([expiring],1/60,fixture,null,null);
 assert(!expiring.broken&&expiring.flight&&expiryCues.length===0,'Flight timer expiry is not a physical impact');
 const trapped={...expiring,id:'trapped-fixture',x:1,y:1,z:2,box:{...expiring.box,x:1,y:1,z:2},flight:{},parts:[],shards:[]};
 assert(recoverNoiseProp(fixture,trapped)&&!trapped.flight&&!propPoseBlocked(fixture.boxes,trapped,trapped.box),'Stalled prop can escape initial wall overlap to a real floor patch');
 const frame={box:{w:.86,h:.9,d:.10}};
 const fit=fitCarriedPose(fixture,frame,cam,{x:1,y:1.45,z:2.3,yaw:0,pitch:0,roll:0});
 assert(fit&&fit.z<2&&!propPoseBlocked(fixture.boxes,frame,fit),'Wide frame retracts before wall');
 const firstActor=sweepActor({x:1,y:1,z:1},{x:1,y:1,z:3},{x:1,y:0,z:1.5},.05,.09);
 const behindWall=sweepActor({x:1,y:1,z:1},{x:1,y:1,z:3},{x:1,y:0,z:2.8},.05,.09);
 assert(firstActor&&firstActor.t<hit.t&&behindWall&&behindWall.t>hit.t,'First contact distinguishes actor in front of wall from actor behind it');
 const {placementOccupied,surfacePlacement}=await import('../src/lab/noise-props.js');
 const support={id:'test-desk-top',x:2,y:.9,z:3,w:1,h:.1,d:1,solid:true};
 const placingGlass={held:true,box:{w:.1,h:.1,d:.1}};
 const aimEdge={x:2.48,y:1.6,z:2.5,yaw:0,pitch:-Math.atan2(.597,.5)};
 const aligned=surfacePlacement({boxes:[support],objects:[],noiseProps:[]},placingGlass,aimEdge);assert(aligned&&aligned.x<=2.45,'Small edge error is corrected to supported footprint');
 assert(!surfacePlacement({boxes:[support],objects:[],noiseProps:[]},placingGlass,{...aimEdge,x:2.65}));
 // A long object may reach an upright that lies outside its center and narrow side.
 const longBook={held:true,box:{w:.60,h:.08,d:.10}};
 const aimCenter={x:2,y:1.6,z:2.5,yaw:0,pitch:-Math.atan2(.607,.5)};
 const upright={id:'cabinet-post',x:2.26,y:1.05,z:3,w:.04,h:.2,d:.08,solid:true};
 const shelfWorld={boxes:[support],objects:[],noiseProps:[]};
 assert(surfacePlacement(shelfWorld,longBook,aimCenter),'Long object fits when the shelf is clear');
 const resting=surfacePlacement(shelfWorld,longBook,aimCenter);
 shelfWorld.noiseProps.push({flight:{},box:placingGlass.box,environmentRest:resting});
 assert.equal(surfacePlacement(shelfWorld,longBook,aimCenter),null,'An airborne object keeps its checkpoint landing space');
 shelfWorld.noiseProps.length=0;
 shelfWorld.boxes.push(upright);
 assert.equal(surfacePlacement(shelfWorld,longBook,aimCenter),null,'Full width must clear the cabinet post');
 const clutter={id:'v3-toaster',x:1,y:1,z:1,w:.3,h:.2,d:.2,solid:false};
 assert(placementOccupied({boxes:[clutter]},frame,{x:1,y:1,z:1,yaw:0,pitch:0,roll:0}),'Static decor reserves placement without blocking player movement');
 assert(!placementOccupied({boxes:[clutter]},frame,{x:3,y:1,z:1,yaw:0,pitch:0,roll:0}));
 assert(grabNoiseProp(glass));at(glass,1,1,1.2);assert(releaseNoiseProp(glass,cam,true));
 step(fixture,props);assert(glass.broken&&!glass.flight&&!grabNoiseProp(glass));
 assert.equal(glass.shards.length,7);assert(glass.shards.every(s=>!s.active&&Number.isFinite(s.box.y)&&s.box.z<2.1));
 const can=props.find(p=>p.form==='metal');
 assert(grabNoiseProp(can));at(can,1,1,1.2);releaseNoiseProp(can,cam,true);
 step(fixture,props,240);assert(!can.broken&&!can.flight&&canKickNoiseProp(can));assert(kickNoiseProp(can,cam));
 step(fixture,props,240);assert(grabNoiseProp(can),'Resistant object survives repeated use');
 const tap={id:'tap',kind:'tap',on:true,flowOrigin:{x:3,y:1.189,z:3},basinY:.905};fixture.objects.push(tap);
 installKitchenWater(fixture,props);
 const cup=props.find(p=>p.form==='glass'&&!p.broken);at(cup,3,.998,3);
 Object.assign(cup.box,{roll:0,pitch:0});
 for(let i=0;i<180;i++)advanceKitchenWater(fixture,props,1/60);
 assert(cup.waterAmount>.99);assert(cup.waterVisual.box.y>-50);
 assert(cup.spillPool.some(p=>p.life>0),'Overfull glass deposits excess water without reducing fill');
 const oldPuddle=cup.spillPool.find(p=>p.life>0),oldLocation={x:oldPuddle.box.x,z:oldPuddle.box.z};
 tap.on=false;tap.flow.amount=0;tap.flow.handleAmount=0;
 at(cup,4,.998,3);cup.box.pitch=1.3;advanceKitchenWater(fixture,props,.05);
 assert(cup.spillPool.some(p=>p!==oldPuddle&&p.life>0),'A new spill uses a separate puddle');
 assert.equal(oldPuddle.box.x,oldLocation.x);assert.equal(oldPuddle.box.z,oldLocation.z);
 at(cup,3,.998,3);cup.box.pitch=0;cup.waterAmount=1;
 tap.on=false;assert(grabNoiseProp(cup));holdNoiseProp(cup,{x:3,y:1.63,z:3,yaw:0,pitch:-1.10},0,1,true);
 for(let i=0;i<60;i++)advanceKitchenWater(fixture,props,1/60);
 assert(cup.waterAmount<.5,'Deliberate downward tilt spills water');
 cup.broken=true;advanceKitchenWater(fixture,props,.05);assert.equal(cup.waterAmount,0);
 const curtain={id:'curtain',kind:'curtain',window:{x:0,y:1.6,z:2,vertical:true,width:1.4,height:1.5,inside:.175,color:[.8,.6,.6]}};
 fixture.objects.push(curtain);installCurtains(fixture,props);
 assert(!curtain.open&&curtain.amount===0,'Curtain begins fully closed');assert(curtain.lightSlits.every(p=>p.box.y<-50));
 assert(toggleCurtain(curtain));for(let i=0;i<60;i++)advanceCurtains(fixture,1/60);
 assert.equal(curtain.amount,1);assert.equal(curtain.pleats.length,10);assert(curtain.lightSlits.every(p=>p.box.y>-50));
 for(let i=0;i<20;i++)advanceCurtains(fixture,1/60);assert.equal(curtain.flutter,0);
 const view={x:.8,y:1.63,z:2,pitch:0,yaw:-Math.PI/2},lean=curtainPeek(view,curtain.window,.41);assert(lean.x<view.x&&view.x-lean.x<=.086);assert.equal(view.x,.8);
 toggleCurtain(curtain,true);assert.equal(curtain.amount,0);assert(curtain.lightSlits.every(p=>p.box.y<-50));
 toggleCurtain(curtain,true);assert.equal(curtain.amount,1);
 const player={x:2,y:0,z:1,yaw:0,pitch:0,eye:1.63},seat={floor:0,stand:{x:1,z:1},camera:{x:.7,y:1.29,z:1},yaw:Math.PI/2};
 let state=beginSeat(player,seat);for(let i=0;i<80;i++)state=advanceSeat(state,player,1/60);
 assert.equal(state.phase,'rest');player.seated=state;assert(Math.abs(seatCamera(player).y-1.29)<.001);
 leaveSeat(state);for(let i=0;i<40;i++)state=advanceSeat(state,player,1/60);assert.equal(state,null);
 const {captureEnvironment,restoreEnvironment,rememberEnvironmentalProps}=await import('../src/lab/environment-checkpoint.js');
 const savedProp=props.find(p=>p.form==='cup');at(savedProp,1,1,1);rememberEnvironmentalProps(props);
 assert(grabNoiseProp(savedProp));at(savedProp,2,1,2);
 const snapshot=captureEnvironment(fixture,props);
 savedProp.held=false;assert(restoreEnvironment(snapshot,fixture,props,{toggleCurtain}));
 assert.equal(savedProp.x,1,'Held object restores to last stable location');
 assert(glass.broken,'Broken glass stays broken');
 const carriedGlass={...cup,broken:false,held:false,flight:null,box:{...cup.box},waterAmount:.75};
 // The old x=2,z=2 fixture intersected the wall's end face. Use a
 // genuinely free resting pose to test exact restoration of liquid state.
 at(carriedGlass,3,.093,2);Object.assign(carriedGlass.box,{pitch:0,roll:0});
 assert(!propPoseBlocked(fixture.boxes,carriedGlass,carriedGlass.box),'Liquid checkpoint starts on a free floor patch');
 rememberEnvironmentalProps([carriedGlass]);
 const beforeSpill=captureEnvironment(fixture,[carriedGlass]);
 carriedGlass.held=true;at(carriedGlass,4,1.3,4);carriedGlass.waterAmount=.25;
 const afterSpill=captureEnvironment(fixture,[carriedGlass]);
 assert.equal(beforeSpill.props[0].waterAmount,.75,'Later spills cannot mutate an earlier checkpoint');
 assert(restoreEnvironment(afterSpill,fixture,[carriedGlass]));
 assert.deepEqual([carriedGlass.x,carriedGlass.y,carriedGlass.z,carriedGlass.waterAmount],[3,.093,2,.25]);
 // Separately preserve the M3 safety contract: a legacy liquid checkpoint
 // inside the wall must recover without discarding its saved fill level.
 const blockedLiquid={...afterSpill,props:afterSpill.props.map(p=>({...p,x:2,y:.093,z:2}))};
 assert(propPoseBlocked(fixture.boxes,carriedGlass,blockedLiquid.props[0]));
 assert(restoreEnvironment(blockedLiquid,fixture,[carriedGlass]));
 assert(!propPoseBlocked(fixture.boxes,carriedGlass,carriedGlass.box)&&carriedGlass.interactable&&!carriedGlass.flight);
 assert.equal(carriedGlass.waterAmount,.25,'Collision recovery preserves liquid state');
 carriedGlass.flight={};carriedGlass.waterAmount=0;
 assert.equal(captureEnvironment(fixture,[carriedGlass]).props[0].waterAmount,0,'An empty airborne glass stays empty');
 assert.equal(curtain.open,true);
 const moving={...savedProp,id:'placing-fixture',held:false,box:{...savedProp.box},shards:[],placementMotion:{to:{x:3,y:1,z:1,yaw:0,pitch:0,roll:0}},carryHidden:true};
 const placing=captureEnvironment(fixture,[moving]);
 assert.equal(placing.props[0].x,3,'A confirmed placement persists its destination instead of the animation midpoint');
 assert(restoreEnvironment(placing,fixture,[moving],{toggleCurtain}));
 assert.equal(moving.x,3);assert(!moving.placementMotion&&!moving.carryHidden);
 const mounting={...savedProp,id:'mounting-fixture',box:{...savedProp.box},portableFrame:true,frameHome:{x:3,y:1.5,z:1,yaw:1},mountMotion:{age:.1},shards:[]};
 const mounted=captureEnvironment(fixture,[mounting]);assert(mounted.props[0].hung&&mounted.props[0].yaw===1);
 restoreEnvironment(mounted,fixture,[mounting]);assert(mounting.hung&&!mounting.mountMotion&&mounting.box.pitch===0);
 // Malformed input and impossible physics: never propagate NaN into collision
 // or create a second object. Use a known stable authored origin if needed.
 const cleanWorld={boxes:[],objects:[],noiseProps:[],navigationRevision:0};
 const makeProbe=(id='physics-probe')=>({id,form:'metal',x:3,y:.11,z:3,floor:0,box:{x:3,y:.11,z:3,w:.1,h:.2,d:.1},held:false,broken:false,spent:false,interactable:true,parts:[],shards:[]});
 const malformed=makeProbe();cleanWorld.noiseProps.push(malformed);rememberPropOrigins([malformed]);
 assert(grabNoiseProp(malformed));
 assert(!releaseNoiseProp(malformed,{...cam,yaw:NaN}));assert(malformed.held&&!malformed.flight);
 assert(!releaseNoiseProp(malformed,cam,true,NaN));assert(malformed.held);
 assert(releaseNoiseProp(malformed,cam,false));
 malformed.x=NaN;malformed.box.x=NaN;malformed.flight.vx=NaN;malformed.floor=NaN;
 stepNoiseProps([malformed],.016,cleanWorld,null,null);
 assert(!malformed.flight&&malformed.interactable&&!malformed.concealed);
 assert([malformed.x,malformed.y,malformed.z,malformed.floor].every(Number.isFinite));
 assert(!kickNoiseProp(malformed,{...cam,yaw:NaN}));assert(!malformed.flight);
 const prison={id:'all-blocked',x:7,y:1,z:7,w:100,h:20,d:100,solid:true};
 cleanWorld.boxes.push(prison);
 malformed.flight={vx:NaN,vy:0,vz:0,ttl:1};
 stepNoiseProps([malformed],.016,cleanWorld,null,null);
 assert(malformed.recoveryPending&&malformed.concealed&&!malformed.interactable&&!malformed.flight);
 const parked={x:malformed.x,y:malformed.y,z:malformed.z};
 for(let j=0;j<10;j++)stepNoiseProps([malformed],.016,cleanWorld,null,null);
 assert.deepEqual({x:malformed.x,y:malformed.y,z:malformed.z},parked);
 const pendingSave=captureEnvironment(cleanWorld,[malformed]);assert(pendingSave.props[0].recoveryPending);
 cleanWorld.boxes.length=0;cleanWorld.navigationRevision++;
 stepNoiseProps([malformed],.016,cleanWorld,null,null);
 assert(!malformed.recoveryPending&&malformed.interactable&&!malformed.concealed);
 assert.equal(cleanWorld.noiseProps.length,1);
 // A corrupt but finite saved position inside a solid is relocated, not
 // accepted as a permanently uncollectable stable pose.
 const corrupt=makeProbe('corrupt-save');rememberPropOrigins([corrupt]);cleanWorld.noiseProps=[corrupt];
 cleanWorld.boxes.push({id:'solid-save',x:4,y:.5,z:4,w:.3,h:1,d:.3,solid:true});
 assert(restoreEnvironment({version:1,props:[{id:corrupt.id,x:4,y:.5,z:4,floor:0}]},cleanWorld,[corrupt]));
 assert(corrupt.interactable&&!corrupt.flight&&!propPoseBlocked(cleanWorld.boxes,corrupt,corrupt.box));
 const fragile={...makeProbe('broken-probe'),fragile:true,broken:true,spent:true,interactable:false,flight:{vx:NaN,vy:0,vz:0,ttl:1}};
 stepNoiseProps([fragile],.016,cleanWorld,null,null);assert(fragile.broken&&fragile.spent&&!fragile.interactable&&!fragile.flight);
 console.log('PASS environmental isolated physics, water, curtains, seating and checkpoint persistence');
 // Real house integration: use actual furniture, routes and render geometry.
 const {createHouse}=await import('../src/lab/world.js');
 const {HouseRenderer}=await import('../src/lab/renderer.js');
 const world=createHouse(),all=installNoiseProps(world);
 // Upright shelves use conservative collision proxies. Reloading a pristine
 // checkpoint must not scatter the books into the room.
 const shelfSave=captureEnvironment(world,all);
 const reopened=createHouse(),reopenedProps=installNoiseProps(reopened);
 assert(restoreEnvironment(shelfSave,reopened,reopenedProps));
 const isShelfBook=p=>/^noise-(study-shelf|reading-books|music-books)-book-/.test(p.id);
 const sameBooks=captureEnvironment(reopened,reopenedProps).props.filter(isShelfBook);
 assert(sameBooks.length>0,'The checkpoint includes real shelf books');
 assert.deepEqual(sameBooks,shelfSave.props.filter(isShelfBook),'Books stay in place on upright shelves after reload');
 const {settleInitialProps,supportBounds,fitsSupport}=await import('../src/lab/prop-settlement.js');
 const report=world.spawnSettlement;
 assert(report.some(r=>r.status==='settled'));
 for(const r of report.filter(r=>r.status==='settled')){
  const p=all.find(p=>p.id===r.id),b=supportBounds(world.boxes.find(b=>b.id===r.support));
  assert(Math.abs(p.y-p.box.h/2-(b.spawnTop??b.y+b.h/2))<.005,r.id+' has a physical support contact');
  assert(!p.broken&&!p.flight&&p.shards.every(s=>!s.active),r.id+' spawn does not trigger breakage or gameplay physics');
 }
 assert.equal(all.filter(p=>p.id.startsWith('noise-island-fruit-')).length,3);
 assert(!world.boxes.some(b=>/^island-fruit-\\d$/.test(b.id)),'Fruit geometry is not duplicated');
 const initialFruit=all.find(p=>p.id==='noise-island-fruit-0');assert(initialFruit.spawnSettled,'Fruit rests on dish');
 assert(grabNoiseProp(initialFruit),'Fruit on island is manipulable');initialFruit.held=false;initialFruit.interactable=true;
 const originalFruitY=initialFruit.y;initialFruit.environmentRest={x:initialFruit.x,y:initialFruit.y,z:initialFruit.z};
 settleInitialProps(world,[initialFruit]);assert.equal(initialFruit.y,originalFruitY,'Saved placement is not resettled');
 console.log('PASS startup gravity (no breakage), real supports and reusable island fruit',JSON.stringify(report.filter(r=>r.status!=='settled')));
 const {floorSurface,FloorSounds}=await import('../src/lab/floor-sounds.js');
 for(const [point,expected] of [[{x:2.05,y:0,z:9.12},'carpet'],[{x:4.08,y:0,z:11.2},'wood'],[{x:8.75,y:0,z:5.9},'tile'],[{x:11.8,y:0,z:1.8},'tile'],[{x:2,y:3.15,z:8},'carpet']]){
  assert.equal(floorSurface(point,world),expected,'Physical walking surface at '+JSON.stringify(point));
  assert.equal(new FloorSounds().advance(.5,point,.9,world)[0].kind,expected);
 }
 const {surfaceMaterial,impactResponse}=await import('../src/lab/noise-materials.js');
 assert.equal(surfaceMaterial('floor'),'wood');assert.equal(surfaceMaterial('carpet'),'soft');assert.equal(surfaceMaterial('tile'),'hard');
 assert(impactResponse('glass','soft',4).alert<impactResponse('glass','hard',4).alert,'Carpet dampens AI noise');
 console.log('PASS physical floor overlays, distinct footsteps and impact materials');
 installMovableFrames(world,all);installPortableHoliday(world,all);installKitchenWater(world,all);installCurtains(world,all);
 assert(all.every(p=>!world.boxes.includes(p.box)),'No prop enters the main dynamic batch');
 assert.equal(new Set(all.map(p=>p.id)).size,all.length);
 assert.equal(all.filter(p=>p.fridgeSlot).length,9);assert.equal(all.filter(p=>p.portableFrame).length,2);
 assert.equal(all.filter(p=>p.holidayMount).length,9);assert.equal(world.objects.filter(o=>o.kind==='curtain').length,15);
 const curtains=world.objects.filter(o=>o.kind==='curtain');
 for(const curtain of curtains){
  const win=curtain.window;
  assert(!curtain.open&&curtain.amount===0);
  assert(Math.sign(win.inside)===((win.vertical?win.x:win.z)===0?1:-1),'Curtain stays on the interior face');
  const boardId=curtain.id.slice('curtain-'.length),split=boardId.lastIndexOf('-'),prefix=boardId.slice(0,split),suffix=boardId.slice(split+1);
  const boards=world.boxes.filter(b=>b.id===prefix+'-board-low-'+suffix||b.id===prefix+'-board-high-'+suffix);
  assert.equal(boards.length,2,curtain.id+' covers actual boarded window');
  const along=win.vertical?'z':'x';
  const coverage=curtain.pleats.map(p=>({min:p.box[along]-p.box.w/2,max:p.box[along]+p.box.w/2})).sort((a,b)=>a.min-b.min);
  assert(coverage[0].min<=win[along]-win.width/2&&coverage.at(-1).max>=win[along]+win.width/2);
  for(let i=1;i<coverage.length;i++)assert(coverage[i].min<=coverage[i-1].max,'No see-through gap in closed cloth');
  toggleCurtain(curtain,true);
  assert(curtain.pleats.every(p=>Math.abs(p.box[along]-win[along])>win.width*.32),'Opening exposes middle of boarded window');
  toggleCurtain(curtain,true);
 }
 assert(!curtains.some(c=>c.window.z===12&&c.window.x===2.2&&c.window.y<3),'Entry window remains uncovered');
 const fridge=world.objects.find(o=>o.id==='fridge');
 fridge.open=false;fridge.amount=0;fridge.motion=null;step(world,all,1);
 assert(all.filter(p=>p.fridgeSlot).every(p=>p.concealed&&(p.parts||[]).every(part=>part.concealed)),'Closed fridge conceals both food bodies and accessories');
 fridge.open=true;fridge.amount=1;fridge.motion=null;
 step(world,all,1);assert(all.filter(p=>p.fridgeSlot).every(p=>p.interactable));
 const food=all.find(p=>p.fridgeSlot);assert(grabNoiseProp(food));assert.equal(food.fridgeSlot,null);
 const gift=world.holiday.gift.portable;
 assert(canOpenPortableGift(world,gift));assert(beginGift(world.holiday));assert(!beginGift(world.holiday));assert(!grabNoiseProp(gift));
 assert.equal(advanceGift(world.holiday,1).id,'plush-gift');advancePortableHoliday(world,all,1/60);assert(!canOpenPortableGift(world,gift));
 assert(grabNoiseProp(gift),'Opened gift remains movable');
 const sofa=world.objects.find(o=>o.kind==='seat').seat;
 assert(seatApproach(world,{...sofa.stand,y:sofa.floor},sofa),'Sofa has a clear standing point');
 // Exercise actual WebGL1 mesh generation via the renderer method, without GPU.
 const fake={gl:{createBuffer:()=>({}),bindBuffer(){},bufferData(){}},vertexCount:0,triangleCount:0};
 HouseRenderer.prototype.setNoiseProps.call(fake,all);
 assert(fake.noiseTemplate.length/16<=65530,'Separate 16-bit prop vertex budget');
 assert(fake.noiseTemplate.every(Number.isFinite),'All prop mesh vertices are finite');
 // Both real fixtures must admit a reachable, unobstructed placement ray.
 const {installPropContactShadows,advancePropContactShadows}=await import('../src/lab/prop-contact-shadows.js');
 installPropContactShadows(world,all);advancePropContactShadows(world,all);
 const runner=world.boxes.find(b=>b.id==='table-runner');
 for(const id of ['noise-glass-living','noise-plate-living','noise-room-living-tin']){
  const p=all.find(p=>p.id===id);
  assert(Math.abs(p.y-p.box.h/2-(runner.y+runner.h/2))<.006,id+' rests on the textile rather than intersecting it');
 }
 const photoFoot=world.boxes.find(b=>b.id==='v3-photo-foot-reading'),cabinetTop=world.boxes.find(b=>b.id==='reading-cabinet-top');
 assert(Math.abs(photoFoot.y-photoFoot.h/2-(cabinetTop.y+cabinetTop.h/2))<.008,'Photo stand rests on reading cabinet');
 const anchored=all.find(p=>p.id==='noise-glass-kitchen');
 assert(anchored.contactShadow.box.y>0,'Glass has a support contact shadow');
 const {faucetPlacement}=await import('../src/lab/kitchen-water.js');
 const {blocked}=await import('../src/lab/world.js');
 const testGlass=all.find(p=>p.id==='noise-glass-kitchen');
 assert(grabNoiseProp(testGlass));advancePropContactShadows(world,all);assert(testGlass.contactShadow.box.y<-50,'Held glass has no false support shadow');
 for(const tapId of ['kitchen-tap','bath-tap']){
  const tap=world.objects.find(o=>o.id===tapId),t=tap.flow.origin;
  let camera=null;
  for(const eye of [1.63,1.03])for(const radius of [.65,.8,1,1.25,1.45])for(let i=0;i<48&&!camera;i++){
   const a=i*Math.PI*2/48,x=t.x+Math.cos(a)*radius,z=t.z+Math.sin(a)*radius;
   if(blocked(world.boxes,x,0,z,.2,eye+.07))continue;
   const pose={x,y:eye,z,yaw:Math.atan2(t.x-x,t.z-z),pitch:Math.max(-1.10,Math.atan2(tap.basinY+testGlass.box.h/2-eye,radius))};
   if(faucetPlacement(world,testGlass,pose)===tap)camera=pose;
  }
  assert(camera,'Reachable faucet placement '+tapId);
  const reserved={held:false,broken:false,x:t.x+1,y:1,z:t.z,placementMotion:{to:{x:t.x,y:tap.basinY+testGlass.box.h/2,z:t.z}}};
  world.noiseProps.push(reserved);
  assert.equal(faucetPlacement(world,testGlass,camera),null,'A put-down in progress reserves the basin');
  world.noiseProps.pop();
  assert(placeGlassAtTap(world,testGlass,camera));
  testGlass.waterAmount=0;tap.on=true;
  for(let i=0;i<150;i++)advanceKitchenWater(world,all,1/60);
  assert(testGlass.waterAmount>.99,'Full glass at '+tapId);
  assert(testGlass.meniscus.box.y>testGlass.waterVisual.box.y,'Readable upper water surface');
  tap.on=false;assert(grabNoiseProp(testGlass));
 }
 // Use a genuine open floor patch with the companion's existing rig and navigation.
 const {floorGlassPlacement,placeGlassOnFloor}=await import('../src/lab/noise-props.js');
 const {createEmyCompanion,updateEmyCompanion,restoreEmyCompanion}=await import('../src/lab/emy-companion.js');
 let placement=null,pose=null,catPose=null;
 for(const x of [5.3,5.7,6.0,6.4])for(const z of [8.0,8.6,9.0,9.6,10.2]){
  if(placement)continue;
  const camera={x,y:1.03,z,yaw:0,pitch:-.95};
  const candidate=floorGlassPlacement(world,testGlass,camera);
  if(!candidate||blocked(world.boxes,x,0,z,.22,1.12))continue;
  const c={x:x-.32,y:0,z:z+1.3,yaw:Math.PI};
  if(blocked(world.boxes,c.x,0,c.z,.16,.62))continue;
  placement=candidate;pose=camera;catPose=c;
 }
 assert(placement,'Reachable open floor placement');
 testGlass.waterAmount=1;
 assert(placeGlassOnFloor(world,testGlass,pose));
 assert(testGlass.carefulWater&&testGlass.waterAmount===1&&!testGlass.flight);
 const companion=createEmyCompanion(world.emy,{waiting:false});restoreEmyCompanion(companion,{stage:'following',...catPose});
 const drinkPlayer={x:pose.x,y:0,z:pose.z,yaw:0,eye:1.03};
 let drank=false;
 for(let i=0;i<600;i++){
  updateEmyCompanion(companion,1/60,{world,player:drinkPlayer,reduced:true});
  if(testGlass.waterAmount<.995){drank=true;break;}
 }
 assert(drank,'Emy reaches and drinks from a carefully placed glass');
 assert(companion.drink);
 updateEmyCompanion(companion,1/60,{world,player,reduced:true,optionalBusy:true});
 assert(!companion.drink&&companion.stage==='following','Explicit abilities interrupt drinking without changing following stage');
 console.log('PASS careful floor glass placement and interruptible Emy drinking');
 console.log('PASS both real house faucets fill glass and meniscus follows level');
 console.log('PASS environmental real house integration and WebGL1 prop mesh budget');
})().catch(e=>{console.error(e);process.exitCode=1});
