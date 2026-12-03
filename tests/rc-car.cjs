const assert=require('node:assert/strict');
(async()=>{
 const {createHouse,groundHeight,setDoor}=await import('../src/lab/world.js');
 const {poseHatch}=await import('../src/lab/basement.js');
 const {Pursuer,createRCRecoveryProbe}=await import('../src/lab/pursuer.js');
 const rcModule=await import('../src/lab/rc-car.js');
 const {createLouisEscape,updateLouisEscape,freeLouis,louisModel,LOUIS_UNTIE_SECONDS}=await import('../src/lab/louis-escape.js');
 const {interactionTarget}=await import('../src/lab/interactions.js');
 const {createRC,deployRC,driveRC,updateRC,stopRC,beepRC,crashRC,recoverRC,rcCamera,rcDeploymentView,canTrapPursuer,rcCarModel}=rcModule;
 const world=createHouse(),kit=world.objects.find(o=>o.id==='rc-car');
 assert.equal(world.objects.filter(item=>item.kind==='rc-car').length,1);
 assert(kit.y>0&&kit.z<4.4&&kit.x>7.5,'The kit is in the kitchen where Louis waits after the rescue');
 const rc=createRC(kit);
 assert.equal(rc.mode,'packed');
 const spawn={x:8.55,y:-3.55,z:9.8,yaw:0};
 const eye={...spawn,y:spawn.y+1.63,pitch:0};
 world.hatch.open=true;poseHatch(world.hatch,1);
 assert(deployRC(rc,spawn,world),'Deploy succeeds on the tunnel floor');
 assert.equal(rc.mode,'deploying');
 assert.equal(rcDeploymentView(rc,world,spawn,eye).hands.length,2);
 updateRC(rc,.67);
 assert.equal(rc.mode,'deploying');
 const tablet=rcDeploymentView(rc,world,spawn,eye);
 assert(!tablet.hands&&tablet.tabletLift>.7&&tablet.view.y<eye.y);
 assert.deepEqual(rcDeploymentView(rc,world,spawn,eye,true),{view:eye,hands:null,tabletLift:1});
 updateRC(rc,.38);assert.equal(rc.mode,'driving');
 assert.equal(kit.taken,false);
 assert(rcCarModel((id,x,y,z,w,h,d)=>({id,x,y,z,w,h,d})).length>16);
 assert(rcCarModel((id,x,y,z,w,h,d)=>({id,x,y,z,w,h,d}),true).length>20);
 const old={x:rc.x,z:rc.z};driveRC(rc,world,{throttle:1,steer:0},.05);
 assert(Math.hypot(rc.x-old.x,rc.z-old.z)>0,'Car moves on valid floors');
 assert(Number.isFinite(rcCamera(rc,world).pitch));
 assert(beepRC(rc));assert.equal(rc.noise,8);updateRC(rc,.1);assert(rc.noise<8);
 assert(stopRC(rc));assert.equal(rc.mode,'parked');
 assert(deployRC(rc,spawn,world));updateRC(rc,1.01);
 const relocated=crashRC(rc,world);assert.equal(rc.mode,'disabled');assert.equal(kit.interactable,true);
 assert.equal(kit.x,relocated.x);assert(recoverRC(rc));assert.equal(rc.mode,'packed');assert(kit.taken);
 const obstacles=rcModule.RC_RECOVERY_SPOTS.map((p,i)=>({id:'recovery-block-'+i,...p,y:p.y+.5,w:.6,h:1,d:.6,solid:true}));
 const obstructed={...world,boxes:[...world.boxes,...obstacles]};
 assert(deployRC(rc,spawn,world));updateRC(rc,1.01);assert(beepRC(rc));
 assert.equal(crashRC(rc,obstructed),null,'No blocked spot can become a pickup');
 assert.equal(rc.mode,'packed');assert(kit.taken);assert.equal(kit.interactable,false);
 assert.equal(rc.noise,0);assert.equal(rc.crashes,2);assert.equal(recoverRC(rc),false);
 assert.equal(kit.mode,'packed');assert.equal(world.objects.filter(o=>o.id===kit.id).length,1);
 const {captureHouseCheckpoint,restoreHouseCheckpoint}=await import('../src/lab/house-checkpoint.js');
 const saved=captureHouseCheckpoint({world,rc,s:{inventory:{rc:rc.mode==='packed',batteries:1},battery:90,lives:2},
  puzzle:{},events:{phase:'rc-setup'},mirrorSafe:{},rcTrap:{armed:true},batterySwap:null});
 const reloaded=createHouse(),restoredRC=createRC(reloaded.objects.find(o=>o.id===kit.id));
 const state={inventory:{notes:[]}},trap={};
 restoreHouseCheckpoint(saved,{world:reloaded,s:state,puzzle:{},events:{},mirrorSafe:{},rc:restoredRC,rcTrap:trap,pursuer:new Pursuer(reloaded)});
 assert.equal(state.inventory.rc,true);assert(trap.armed);assert.equal(state.lives,2);
 assert(restoredRC.object.taken);assert.equal(restoredRC.object.interactable,false);
 assert.equal(reloaded.objects.filter(o=>o.id===kit.id).length,1);
 assert(deployRC(rc,spawn,world),'The same kit can be deployed again after signal loss');
 const tunnel=world.hatch;tunnel.open=true;poseHatch(tunnel,1);
 assert(canTrapPursuer({active:true,x:8.55,y:-2.5,z:7},tunnel,true));
 assert(!canTrapPursuer({active:true,x:8.55,y:0,z:3},tunnel,true));
 assert(!canTrapPursuer({active:true,x:8.55,y:-2.5,z:7},tunnel,false));
 // Three subsequent recoveries in the actual house, including the second spot
 // that was missed during play. Never introduce a second RC object.
 updateRC(rc,1.01);
 const kitty={x:3.3,y:0,z:3.6};
 let recoveredPhysically=0;
 for(let attempt=0;attempt<3;attempt++){
  const probe=createRCRecoveryProbe(world,kitty);let checkedRoutes=0;
  const pos=crashRC(rc,world,target=>{checkedRoutes++;return probe(target);});
  assert(checkedRoutes>0,'Locally accessible recovery candidates must be checked globally');
  assert.equal(world.objects.filter(o=>o.id===kit.id).length,1);
  if(pos){
   recoveredPhysically++;
   assert.equal(rc.mode,'disabled');assert.equal(kit.taken,false);assert.equal(kit.interactable,true);
   assert.equal(kit.x,pos.x);assert.equal(kit.z,pos.z);assert.equal(kit.y,pos.y+.14);
   assert(recoverRC(rc));
  }else{
   assert.equal(rc.mode,'packed');assert.equal(kit.taken,true);assert.equal(kit.interactable,false);
  }
  assert(deployRC(rc,spawn,world));updateRC(rc,1.01);
 }
 assert(recoveredPhysically>0,'At least one real-house recovery should be reachable from the study');
 let attempted=0;
 assert.equal(crashRC(rc,world,()=>{attempted++;return false;}),null,'No global route: return the kit to inventory');
 assert(attempted>0);assert.equal(rc.mode,'packed');assert.equal(kit.mode,'packed');assert(kit.taken&&!kit.interactable);
 // Controlled partition spanning the graph's entire extent: a local free
 // patch can exist beyond the wall while the player has no route to it.
 const partition={id:'rc-test-divider',x:7,y:2,z:7.5,w:.2,h:10,d:18,solid:true};
 const partitionWorld={objects:[],boxes:[partition],hatch:{amount:0}};
 const partitionProbe=createRCRecoveryProbe(partitionWorld,kitty);
 assert(partitionProbe({x:5,y:0,z:5}));
 assert(!partitionProbe({x:9,y:0,z:5}),'A continuous partition must reject an otherwise free pickup area');
 const fixtureKit={id:'rc-fixture',x:3,y:.14,z:3},fixtureRC=createRC(fixtureKit);
 partitionWorld.objects.push(fixtureKit);
 for(let i=0;i<3;i++){
  fixtureRC.mode='driving';fixtureKit.taken=false;
  const pos=crashRC(fixtureRC,partitionWorld,createRCRecoveryProbe(partitionWorld,kitty));
  assert(pos&&pos.x<7,'Choose a physical recovery in the connected half of the map');
  assert(recoverRC(fixtureRC));assert.equal(fixtureKit.mode,'packed');
 }
 const captured={active:true,available:true,x:8.55,y:-3.55,z:12.4};
 const toy={mode:'driving',x:8.55,y:-3.55,z:12.8};
 const trapState={armed:true,closed:false},auto=rcModule.canAutoTrapPursuer;
 assert(auto(captured,tunnel,trapState,toy,'rc-setup','rc-hit'));
 assert(!auto(captured,tunnel,trapState,toy,'rc-setup','step'),'Entering alone cannot close the hatch');
 assert(!auto({...captured,available:false},tunnel,trapState,toy,'rc-setup','rc-hit'));
 assert(!canTrapPursuer({...captured,available:false},tunnel,true));
 assert(!auto({...captured,y:0,z:3},tunnel,trapState,toy,'rc-setup','rc-hit'));
 assert(!auto(captured,tunnel,trapState,{...toy,x:6,z:10,y:0},'rc-setup','rc-hit'));
 assert(!auto(captured,tunnel,{armed:false,closed:false},toy,'rc-setup','rc-hit'));
 assert(!auto(captured,tunnel,{armed:true,closed:true},toy,'rc-setup','rc-hit'));
 assert(!auto(captured,tunnel,trapState,toy,'escape','rc-hit'));
 assert(!auto(captured,tunnel,trapState,{...toy,mode:'parked'},'rc-setup','rc-hit'));
 const hunter=new Pursuer(world);hunter.start();hunter.nodes=null;
 const planned=hunter.plan({x:8.55,y:-3.55,z:12.4});
 if(!planned){
  const end=hunter.nodes.reduce((a,n)=>Math.hypot(n.x-8.55,(n.y+3.55)*2,n.z-12.4)<Math.hypot(a.x-8.55,(a.y+3.55)*2,a.z-12.4)?n:a,hunter.nodes[0]);
  const start=hunter.nodes.reduce((a,n)=>Math.hypot(n.x-hunter.x,(n.y-hunter.y)*2,n.z-hunter.z)<Math.hypot(a.x-hunter.x,(a.y-hunter.y)*2,a.z-hunter.z)?n:a,hunter.nodes[0]);
  const reachable=new Set([start.index]),queue=[start.index];for(const id of queue)for(const ni of hunter.nodes[id].neighbors)if(!reachable.has(ni)){reachable.add(ni);queue.push(ni);}
  console.log('RC_BASEMENT_ROUTE_DIAGNOSTIC',JSON.stringify({nodeReasons:[3.8,4.0,4.2,4.4,4.6].map(z=>{const y=groundHeight(8.6,z,-3.55,true);return {z,y,blocking:world.boxes.filter(box=>box.solid&&!box.walkSurface&&!(box.id.startsWith('floor-up-'))&&y<box.y+box.h/2-.02&&y+1.72>box.y-box.h/2+.02&&Math.max(0,Math.abs((8.6-box.x)*Math.cos(box.yaw||0)+(z-box.z)*Math.sin(box.yaw||0))-box.w/2)**2+Math.max(0,Math.abs(-(8.6-box.x)*Math.sin(box.yaw||0)+(z-box.z)*Math.cos(box.yaw||0))-box.d/2)**2<.16*.16).map(b=>b.id)};}),nodes:hunter.nodes.length,start,end,reachable:reachable.size,underground:hunter.nodes.filter(n=>n.y<-0.2).length,
   connectedUnderground:hunter.nodes.filter(n=>n.y<-0.2&&reachable.has(n.index)).length,
   nearby:hunter.nodes.filter(n=>Math.abs(n.x-8.6)<.45&&n.z>2.2&&n.z<5.8).map(n=>({x:n.x,y:n.y,z:n.z,connections:n.neighbors.length,reachable:reachable.has(n.index)})).slice(0,50)}));
 }
 assert(planned,'Enemy can plan a route into an OPEN basement');
 // Regression: a pursuer spawned at the real house entrance must follow a
 // continuously noisy toy, open available paths and descend the physical hatch.
 setDoor(world.objects.find(o=>o.id==='cocina'),true);
 const real=new Pursuer(world);
 real.start();real.nodes=null;
 const distantKitty={x:6.1,y:0,z:8.7,hidden:true};
 const noisyToy={active:true,noisy:true,x:8.55,y:-3.55,z:12.4,crouched:true,hidden:false};
 for(let i=0;i<600&&!(real.y<-.55&&real.z>4.35);i++){
  real.update(.05,distantKitty,()=>{},noisyToy);
  assert(Number.isFinite(real.x)&&Number.isFinite(real.y)&&Number.isFinite(real.z),'NPC position remains finite on basement route');
 }
 assert(real.y<-.55&&real.z>4.35,'NPC physically descends into the basement from its natural spawn');
 const louis=createLouisEscape(world);
 const model=louisModel((id,x,y,z,w,h,d,mat,extra)=>({id,x,y,z,w,h,d,mat,extra}));
 assert(model.some(part=>part.extra?.shape==='lois-face'&&part.extra.photoMapped),'Louis uses the current Photo-A model');
 assert.equal(louis.phase,'untying','Rescue starts with a cinematic release, not an instant teleport');
 let releases=0;
 for(let i=0;i<800&&louis.phase!=='hidden';i++){
  const cue=updateLouisEscape(louis,.05);
  if(cue==='untied'){releases++;assert(louis.age<.051,'Untying cuts to the escape only after the full sequence');}
  assert(Number.isFinite(louis.x)&&Number.isFinite(louis.y)&&Number.isFinite(louis.z),'Cinematic positions remain finite');
 }
 assert.equal(releases,1,'The rope release must happen exactly once');
 assert(LOUIS_UNTIE_SECONDS>=2.5,'Untying must show more than a single frame');
 assert.equal(louis.phase,'hidden','Louis climbs from basement and hides by the kitchen bar');
 assert(louis.crouch>.99,'Louis crouches physically while hidden');
 assert(freeLouis(louis));assert.equal(louis.phase,'follow');
 updateLouisEscape(louis,.3,{x:11.8,y:0,z:4.08,yaw:Math.PI});
 assert(louis.crouch>0&&louis.crouch<1,'Louis rises progressively from the kitchen hiding posture');
 const corridor={x:7.33,y:1.64,z:6.65,yaw:Math.PI/2,pitch:-.4};
 const target=interactionTarget(world,corridor);
 assert.notEqual(target?.id,'hide-shower','Hallway cannot activate the shower hiding spot');
 console.log('PASS RC: single kit, deploy animation state, movement, noise, crash/recovery, hatch trap, basement enemy route, Louis kitchen cinematic, shower boundary');
})().catch(e=>{console.error(e);process.exitCode=1;});
