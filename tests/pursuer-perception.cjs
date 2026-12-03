const assert=require('node:assert/strict');
(async()=>{
 const {canHearNoise,searchAroundLastSeen,TRAIL_SEARCH_SECONDS}=await import('../src/lab/pursuer-perception.js');
 const {Pursuer}=await import('../src/lab/pursuer.js');
 const {createHouse,blocked}=await import('../src/lab/world.js');
 const a={x:0,y:0,z:0};
 assert(canHearNoise(a,{x:3,y:0,z:0},.4),'Close impacts should be audible');
 assert(!canHearNoise(a,{x:30,y:0,z:0},2.5),'Noise can never reveal events across the entire map');
 assert(canHearNoise(a,{x:11,y:0,z:0},1,false),'Open door conducts a loud sound');
 assert(!canHearNoise(a,{x:11,y:0,z:0},1,true),'A solid wall significantly damps a sound');
 assert(canHearNoise(a,{x:5,y:3.15,z:2},1.5,true),'Emy loud distraction reaches the other floor');
 assert(!canHearNoise(a,{x:5,y:12,z:2},1.5,true),'Different heights still limit hearing');
 assert(!canHearNoise(a,{x:Infinity,y:0,z:0},1),'Invalid sources cannot enter the AI');

 const pts=searchAroundLastSeen({x:5,y:0,z:5},(x,z,y)=>y,
  (x,y,z)=>x<5.5);
 assert(pts.length>=2&&pts.every(p=>p.x<5.5&&p.y===0),'Search samples only reachable local positions');
 assert(pts.every(p=>Math.hypot(p.x-5,p.z-5)<1.1),'Search never uses a second unseen player position');
 const world=createHouse(),p=new Pursuer(world);
 const knockout=new Pursuer(world),player={x:5.4,y:3.15,z:2.8,hidden:false,crouched:false,flashlight:false};
 knockout.mode='chase';knockout.caught=true;Object.assign(knockout,{x:6,y:3.15,z:2.8});
 assert(knockout.beginMatchaKnockout(player));assert(!knockout.caught);assert(!knockout.beginMatchaKnockout(player));assert(!knockout.stun(2));
 const koSignals=[];for(let i=0;i<330;i++)koSignals.push(...knockout.update(.05,player));
 assert.equal(knockout.mode,'matcha-ko');assert.equal(koSignals.filter(x=>x==='matcha-hit').length,1);assert.equal(koSignals.filter(x=>x==='matcha-ground').length,1);assert(koSignals.includes('matcha-snore'));assert(!koSignals.includes('caught'));
 // 330 + 32 ticks of .05 total 18.10 s, but MATCHA_STAND is
 // 18.11 s. Derive the deadline from the actual animation constants.
 const {MATCHA_STAND:standDeadline}=await import('../src/lab/matcha-knockout.js');
 for(let i=0,steps=Math.ceil((standDeadline-knockout.matchaAge)/.05)+1;i<steps&&knockout.mode==='matcha-ko';i++)knockout.update(.05,player);
 assert(knockout.matchaAge>=standDeadline&&knockout.matchaAge<=standDeadline+.051,'Wake must occur within one simulation step of its configured deadline');
 assert.equal(knockout.mode,'matcha-retreat');assert.equal(knockout.matchaRetreatFloor,0);assert(!knockout.caught);
 // Isolated fixture: no unrelated house geometry can hide a regression.
 const wall={id:'wall-fixture',x:6,y:1.5,z:8,w:5,h:3,d:.2,mat:'wallpaper',solid:true};
 const furniture={id:'cabinet-fixture',x:6,y:1.25,z:7.05,w:5,h:2.5,d:.45,mat:'wood',solid:true};
 for(const fixture of [
  {boxes:[wall],wall:true},
  {boxes:[{...wall,yaw:.65}],wall:true},
  {boxes:[furniture,{...wall,w:1}],wall:false},
  {boxes:[],wall:false},
  {boxes:[wall],wall:false,playerBlocks:true},
  {boxes:[{...wall,w:1}],objects:[{kind:'door',box:{...furniture,id:'door-leaf',solid:false}}],wall:false}
 ]){
  const actor=new Pursuer({boxes:fixture.boxes,objects:fixture.objects||[]});
  Object.assign(actor,{mode:'chase',x:6,y:0,z:6});
  let kitty={x:6,y:0,z:5.4};assert(actor.beginMatchaKnockout(kitty));
  assert(Math.abs(actor.matchaFlightYaw)<1e-8,'Strike direction follows Kitty, not a side wall');
  if(fixture.playerBlocks)kitty={x:actor.x+Math.sin(actor.matchaFlightYaw)*.49,y:0,z:actor.z+Math.cos(actor.matchaFlightYaw)*.49};
  const cues=[];
  for(let j=0;j<40;j++){cues.push(...actor.update(.05,kitty));assert.equal(actor.y,0);assert(!blocked(fixture.boxes,actor.x,actor.y,actor.z,.36,2.24));}
  assert.equal(cues.filter(c=>c==='matcha-wall').length,Number(fixture.wall));
  assert.equal(cues.filter(c=>c==='matcha-ground').length,1);
  assert.equal(actor.snapshot().matchaWallCue,fixture.wall);
  assert.equal(cues.filter(c=>c==='matcha-flight').length,Number(!fixture.playerBlocks),'Flight only when actor moved');
  assert.equal(cues.filter(c=>c==='matcha-rebound').length,Number(fixture.wall),'Rebound only after real wall contact and movement');
  assert(cues.indexOf('matcha-hit')<cues.indexOf('matcha-ground'));
  if(fixture.wall)assert(cues.indexOf('matcha-flight')<cues.indexOf('matcha-wall')&&cues.indexOf('matcha-wall')<cues.indexOf('matcha-rebound')&&cues.indexOf('matcha-rebound')<cues.indexOf('matcha-ground'));
  if(fixture.playerBlocks)assert.equal(actor.snapshot().matchaTravel,0);

 }
 // Regression: closer walls on either side and behind must never redirect a hit.
 for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const actor=new Pursuer({boxes:[],objects:[]});Object.assign(actor,{mode:'chase',x:6,y:0,z:6});
  const kitty={x:6-Math.sin(a)*.2,y:0,z:6-Math.cos(a)*.2};assert(actor.beginMatchaKnockout(kitty));
  assert(Math.cos(actor.matchaFlightYaw-a)>.999999);
  for(let i=0;i<20;i++)actor.update(.05,kitty);
  const dx=actor.x-6,dz=actor.z-6;assert(dx*Math.sin(a)+dz*Math.cos(a)>.1,'Overlap must separate along the strike');
  assert(Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<1e-6,'No sideways flight in open space');
 }
 // Watchdog regression: invalid transforms, delayed solid overlap, blocked
 // retreat, impossible maps and scripted/companion exclusions.
 const safeWorld={boxes:[],objects:[],lights:{power:{on:true},meter:{x:9,z:7}}},safeKitty={x:1,y:0,z:1,hidden:true};
 const safeActor=()=>{const q=new Pursuer(safeWorld);Object.assign(q,{x:6,y:0,z:6,mode:'matcha-retreat',matchaRetreatFloor:0});return q;};
 const usable=q=>assert(q.recoveryClear(q,true),'Recovery must end at a navigable position');
 let rescued=safeActor();rescued.recoverySafe={x:6,y:0,z:6};rescued.x=NaN;
 assert(rescued.update(.05,safeKitty).includes('matcha-recovered'));usable(rescued);assert.equal(rescued.recoveryCount,1);assert.equal(rescued.mode,'matcha-retreat');
 assert(Math.hypot(rescued.x-safeKitty.x,rescued.z-safeKitty.z)>=1.65);
 rescued=safeActor();rescued.mode='chase';assert(rescued.beginMatchaKnockout(safeKitty));rescued.matchaAge=NaN;
 assert(rescued.update(.05,safeKitty).includes('matcha-recovered'));assert.equal(rescued.matchaAge,1.56);assert.equal(rescued.mode,'matcha-ko');assert(!rescued.matchaWallCue);usable(rescued);
 rescued=safeActor();let recovery=null;
 for(let i=0;i<16&&!recovery;i++)recovery=rescued.recoveryTick(.35,safeKitty);
 assert.equal(recovery,'recovered');assert.equal(rescued.recoveryReason,'retreat-stalled');usable(rescued);
 const obstruction={boxes:[],objects:[]};rescued=new Pursuer(obstruction);Object.assign(rescued,{x:6,y:0,z:6,mode:'chase'});assert(rescued.beginMatchaKnockout(safeKitty));rescued.matchaAge=5;
 obstruction.boxes.push({id:'moved-cabinet',x:6,y:1,z:6,w:1,h:2,d:1,solid:true,mat:'wood'});
 assert.equal(rescued.recoveryTick(.35,safeKitty),null);assert.equal(rescued.recoveryTick(.35,safeKitty),'recovered');assert.equal(rescued.matchaAge,5);usable(rescued);
 const impossible={boxes:[{id:'everything-blocked',x:7,y:1.5,z:9,w:100,h:12,d:100,solid:true,mat:'wood'}],objects:[]};
 rescued=new Pursuer(impossible);Object.assign(rescued,{x:NaN,y:0,z:6,mode:'matcha-ko',matchaAge:NaN});
 assert.deepEqual(rescued.update(.05,safeKitty),[]);assert(rescued.recoveryQuarantined);assert(!rescued.snapshot().active);assert(!rescued.caught);
 impossible.boxes.length=0;let restored=false;for(let i=0;i<30;i++){if(rescued.update(.1,safeKitty).includes('matcha-recovered')){restored=true;break;}}
 assert(restored);assert(rescued.snapshot().active);usable(rescued);assert.equal(rescued.matchaAge,1.56);
 rescued=new Pursuer(safeWorld,{radius:.12,height:.45});Object.assign(rescued,{mode:'matcha-retreat',x:NaN});assert.equal(rescued.recoveryTick(1,safeKitty),null);
 rescued=safeActor();rescued.mode='trapped';rescued.x=NaN;assert.equal(rescued.recoveryTick(1,safeKitty),null);
 // Narrative tasks must recover while retaining their destination and mode.
 const {BED_EXIT:bedGoal}=await import('../src/lab/pursuer-model.js');
 for(const [mode,goal,origin] of [['to-bed',bedGoal,{x:6,y:3.15,z:2}],['to-entry',{x:5.8,y:0,z:11},{x:6,y:0,z:6}]]){
  const taskActor=new Pursuer(safeWorld);Object.assign(taskActor,{...origin,mode,task:{...goal},recoverySafe:{...origin}});
  taskActor.x=NaN;
  assert.equal(taskActor.recoveryTick(.05,safeKitty),'recovered');
  assert.equal(taskActor.mode,mode);assert.deepEqual(taskActor.task,goal);usable(taskActor);
  const stuckTask=new Pursuer(safeWorld);Object.assign(stuckTask,{...origin,mode,task:{...goal}});
  let cue=null;
  for(let i=0;i<16&&!cue;i++)cue=stuckTask.recoveryTick(.35,safeKitty);
  assert.equal(cue,'recovered');assert.equal(stuckTask.recoveryReason,'task-stalled');
  assert.equal(stuckTask.mode,mode);assert.deepEqual(stuckTask.task,goal);usable(stuckTask);
 }
 const waitingEntry=new Pursuer(safeWorld);Object.assign(waitingEntry,{x:5.8,y:0,z:11,mode:'to-entry',task:{x:5.8,y:0,z:11}});
 for(let i=0;i<40;i++)assert.equal(waitingEntry.recoveryTick(.35,safeKitty),null,'Waiting at entrance is intentional');
 assert.equal(waitingEntry.recoveryCount,0);
 // Checkpoint during flight/sleep: restore a grounded pose, no second
 // impact or capture, preserve remaining sleep rather than resetting it.
 const savedActor=new Pursuer(safeWorld);Object.assign(savedActor,{mode:'chase',x:6,y:0,z:6});
 assert(savedActor.beginMatchaKnockout(safeKitty));
 savedActor.update(.05,safeKitty);
 const flightSave=JSON.parse(JSON.stringify(savedActor.checkpoint())),loadedFlight=new Pursuer(safeWorld);
 assert(loadedFlight.restorePatrol(flightSave,false));assert.equal(loadedFlight.mode,'matcha-ko');assert.equal(loadedFlight.matchaAge,1.56);
 for(let i=0;i<130;i++)savedActor.update(.05,safeKitty);
 const sleepSave=JSON.parse(JSON.stringify(savedActor.checkpoint())),loadedSleep=new Pursuer(safeWorld);
 assert(loadedSleep.restorePatrol(sleepSave,false));assert.equal(loadedSleep.mode,'matcha-ko');assert.equal(loadedSleep.matchaAge,sleepSave.knockout.age);
 let loadedCues=[];for(let i=0;i<20;i++)loadedCues.push(...loadedSleep.update(.05,safeKitty));
 assert(!loadedCues.some(c=>['matcha-hit','matcha-wall','matcha-ground','caught'].includes(c)));assert.equal(loadedSleep.mode,'matcha-ko');
 assert(Math.abs(loadedSleep.matchaAge-sleepSave.knockout.age-1)<1e-6);
 const legacy=new Pursuer(safeWorld);const oldSave={...sleepSave};delete oldSave.knockout;
 assert(legacy.restorePatrol(oldSave,false));assert.equal(legacy.mode,'cooldown');
 const corrupted=new Pursuer(safeWorld);assert(corrupted.restorePatrol({...sleepSave,knockout:{age:'broken',yaw:0}},false));assert.equal(corrupted.mode,'cooldown');
 const retreated=new Pursuer(safeWorld);assert(retreated.restorePatrol({...oldSave,retreatFloor:0},false));assert.equal(retreated.mode,'matcha-retreat');assert.equal(retreated.matchaRetreatFloor,0);
 const inPlace=new Pursuer(safeWorld);Object.assign(inPlace,{mode:'chase',x:6,y:0,z:6});
 assert(inPlace.beginMatchaKnockout(safeKitty));inPlace.matchaPoseSpace=NaN;
 assert(inPlace.update(.05,safeKitty).includes('matcha-recovered'));assert.equal(inPlace.x,6);assert.equal(inPlace.z,6);assert(Number.isFinite(inPlace.matchaPoseSpace));
 // Articulated body, hierarchy and shadow regression. These probes share
 // the exact matrix hierarchy with the rendered rig, not a second animation.
 const {visitMatchaBody,posePursuer}=await import('../src/lab/pursuer-model.js');
 const {shadowNeedsUpdate}=await import('../src/lab/pursuer-shadow.js');
 const {MATCHA_HIT,MATCHA_CONTACT,MATCHA_LAND,MATCHA_WAKE,MATCHA_STAND}=await import('../src/lab/matcha-knockout.js');
 const sideWall={id:'side-fixture',x:6.62,y:1.5,z:6,w:.20,h:3,d:1.1,mat:'wallpaper',solid:true};
 for(const obstacles of [[wall],[wall,sideWall],[{...wall,yaw:.65}],[]]){
  const body=new Pursuer({boxes:obstacles,objects:[]});Object.assign(body,{mode:'chase',x:6,y:0,z:6});
  const kitty={x:6,y:0,z:5.4};assert(body.beginMatchaKnockout(kitty));let asleep=false;
  for(let i=0;i<362;i++){
   body.update(.05,kitty);if(body.mode!=='matcha-ko')break;if(body.matchaAge<MATCHA_HIT)continue;
   const snap=body.snapshot();for(const reduced of [false,true])visitMatchaBody(snap,(x,y,z,r,joint)=>{
    assert([x,y,z,r].every(Number.isFinite),'Articulated probe must remain finite: '+joint);
    assert(!blocked(obstacles,x,Math.max(0,y-r),z,r,Math.max(.02,y+r-Math.max(0,y-r))), 'Body volume enters fixture: '+joint+' reduced='+reduced);
    return true;
   },reduced);
   if(body.matchaAge>3&&body.matchaAge<MATCHA_WAKE){asleep=true;assert(body.matchaFallLimit>.65,'Open side must permit a lying pose, not a standing KO');}
  }
  assert(asleep);assert.equal(body.recoveryCount,0,'Ordinary impact never invokes emergency recovery');
 }
 // Parent-child pivots must coincide for every flight/landing/recovery sample.
 const pivotPairs=[['arm1','forearm1',[.321,1.10,0]],['thigh-1','shin-1',[-.136,.47,0]],['shin-1','foot-1',[-.136,.06,.02]],['chest','head',[0,1.52,0]]];
 for(const age of [0,.35,.7,MATCHA_CONTACT,1.24,MATCHA_LAND,6,MATCHA_WAKE+.3,MATCHA_WAKE+1.04,MATCHA_STAND])for(const clearance of [0,.4,1])for(const space of [0,.45,1]){
  const groups=[],base=new Float32Array(pivotPairs.length*2*16);
  for(const [a,b,point] of pivotPairs)for(const joint of [a,b]){const k=groups.length;base.set(point,k*16);groups.push({joint,start:k,end:k+1});}
  const out=new Float32Array(base.length);
  posePursuer(base,out,groups,{mode:'matcha-ko',matchaAge:age,age,matchaFallLimit:clearance,matchaPoseSpace:space,matchaBodyYaw:.7,matchaFallYaw:0,matchaTravel:2,matchaWallCue:true,x:6,y:0,z:6,yaw:0,facing:0,walk:0,speed:0},false);
  assert(out.every(Number.isFinite));for(let k=0;k<groups.length;k+=2)assert(Math.hypot(out[k*16]-out[(k+1)*16],out[k*16+1]-out[(k+1)*16+1],out[k*16+2]-out[(k+1)*16+2])<1e-5,'Joint pivot detaches');
 }
 const shadow={active:true,mode:'matcha-ko',x:6,y:0,z:6,facing:0,yaw:0,walk:0,bedTime:0,matchaAge:6,matchaPoseSpace:1,matchaFallLimit:1,matchaBodyYaw:0,matchaWallCue:true,recoveryCount:0,time:10};
 assert(!shadowNeedsUpdate(shadow,{...shadow,matchaAge:6.1},10.1));
 assert(shadowNeedsUpdate(shadow,{...shadow,matchaAge:6.5},10.5));
 assert(!shadowNeedsUpdate(shadow,{...shadow,matchaAge:6.5},10.5,true));
 assert(shadowNeedsUpdate(shadow,{...shadow,matchaAge:6.8},10.8,true));
 assert(shadowNeedsUpdate(shadow,{...shadow,recoveryCount:1},10.01));
 assert(shadowNeedsUpdate(shadow,{...shadow,matchaPoseSpace:.2},10.01));
 assert(shadowNeedsUpdate(shadow,{...shadow,matchaFallLimit:.4},10.01));
 assert(shadowNeedsUpdate(shadow,{...shadow,active:false},10.01));
 assert(shadowNeedsUpdate({...shadow,matchaAge:MATCHA_CONTACT-.01},{...shadow,matchaAge:MATCHA_CONTACT+.01},10.01));
 assert(shadowNeedsUpdate({...shadow,matchaAge:MATCHA_WAKE-.01},{...shadow,matchaAge:MATCHA_WAKE+.01},10.01));
 assert(!p.hearNoise({x:6,y:0,z:11}),'Asleep or dormant pursuer ignores loud objects');
 p.mode='search';Object.assign(p,{x:6,y:3.15,z:2.8,yaw:-Math.PI/2,facing:-Math.PI/2});
 const visible={x:5.4,y:3.15,z:2.8,hidden:false,crouched:false,flashlight:false};
 assert(p.canSee(visible),'The real upstairs line-of-sight must remain functional');
 p.update(.05,visible);
 assert.deepEqual(p.lastSeen,{x:visible.x,y:visible.y,z:visible.z});
 const unseen={x:2.2,y:3.15,z:3.8,hidden:true,hideId:'wardrobe'};
 p.mode='chase';p.awareness=.9;p.modeTime=4;p.witnessed=null;
 let lostCues=[],searchFound=false,searchGoal=null;
 for(let i=0;i<100;i++){
  lostCues.push(...p.update(.05,unseen));
  if(p.mode==='trail-search'){
   searchFound=true;searchGoal={...p.lastSeen};break;
  }
 }
 assert(searchFound&&lostCues.includes('lost'),'Lost sight must transition to active last-seen search');
 assert.deepEqual(searchGoal,{x:visible.x,y:visible.y,z:visible.z},
  'The pursuer must search where Kitty was ACTUALLY seen, not her hidden current position');
 assert(p.trailRemaining>0&&p.trailRemaining<=TRAIL_SEARCH_SECONDS);
 assert(p.trailPoints.every(t=>Math.hypot(t.x-visible.x,t.z-visible.z)<=1.3),
  'Trail search is bounded around confirmed evidence');
 assert.equal(p.witnessed,null,'Unseen wardrobe is not automatically revealed');
 assert.equal(p.caught,false,'Kitty hiding out of sight is not caught');
 let resumed=false;
 for(let i=0;i<200;i++){
  p.update(.05,unseen);
  if(p.mode==='cooldown'||p.mode==='search'){resumed=true;break;}
 }
 assert(resumed,'Local search ends: it cannot track Kitty indefinitely');
 assert(!p.caught,'No false capture after the search expires');
 p.reset();p.mode='search';Object.assign(p,{x:6,y:3.15,z:2.8,yaw:-Math.PI/2,facing:-Math.PI/2});
 assert(!p.hearNoise({x:65,y:0,z:65},1.3),'Noise investigation has a finite radius');
 assert(p.hearNoise({x:6.5,y:3.15,z:2.8},1));
 assert.equal(p.mode,'noise-investigate');
 assert(p.awareness<.26,'A noise alone never becomes a confirmed visual pursuit');
 assert.equal(p.witnessed,null);
 // A real, close visual sighting overrides an RC honking next to the player.
 p.mode='rc-chase';p.awareness=.7;p.modeTime=5;
 const decoy={active:true,noisy:true,x:6.2,y:3.15,z:2.7,hidden:false,crouched:true};
 p.update(.05,visible,()=>{},decoy);
 assert.notEqual(p.mode,'rc-chase','A witnessed nearby Kitty takes priority over a decoy');
 assert(p.awareness>=.7);
 // A horn should be a strong local lure, never an omniscient world ping.
 p.reset();p.mode='search';Object.assign(p,{x:6,y:3.15,z:2.8,yaw:-Math.PI/2,facing:-Math.PI/2});
 const hiddenKitty={...unseen,hidden:true};
 p.update(.05,hiddenKitty,()=>{}, {active:true,noisy:true,x:65,y:3.15,z:65,hidden:false,crouched:true});
 assert.notEqual(p.mode,'rc-chase','A distant RC horn outside hearing cannot reveal its location');
 p.update(.05,hiddenKitty,()=>{}, {active:true,noisy:true,x:7.1,y:3.15,z:2.8,hidden:false,crouched:true});
 assert.equal(p.mode,'rc-chase','A nearby horn attracts the pursuer even outside his line of sight');
 p.reset();p.mode='search';
 p.update(.05,hiddenKitty,()=>{}, {active:true,noisy:true,x:Infinity,y:0,z:0});
 assert.notEqual(p.mode,'rc-chase','Invalid decoy coordinates cannot enter navigation');
 const {difficultyProfile}=await import('../src/lab/difficulty.js');
 const {pursuerPose}=await import('../src/lab/pursuer-model.js');
 const story=difficultyProfile('story',true,3),assisted=difficultyProfile('story',true,1),normal=difficultyProfile('normal',false,3),tense=difficultyProfile('tense',false,3);
 assert(story.chase<normal.chase&&normal.chase<tense.chase);
 assert(story.sight<normal.sight&&story.grace>normal.grace);
 assert(assisted.chase<story.chase&&assisted.cooldown>story.cooldown&&assisted.grace>story.grace);
 assert.deepEqual(difficultyProfile('story',false,1),difficultyProfile('story',false,3));
 assert.equal(difficultyProfile('invalid',false).id,'story');
 p.reset();p.setDifficulty(story);p.mode='investigate';p.awareness=.99;Object.assign(p,{x:6,y:3.15,z:2.8,yaw:-Math.PI/2,facing:-Math.PI/2});
 const started=p.update(.05,visible);
 assert(started.includes('spotted')&&p.captureGrace>1);
 p.update(.05,visible);assert(!p.caught,'Story mode provides reaction time even at close range');
 assert(!p.hearNoise({x:6.2,y:3.15,z:2.8},2),'Confirmed chase does not lose Kitty to an arbitrary sound');
 p.lost=1.1;p.witnessed=null;assert(p.hearNoise({x:6.2,y:3.15,z:2.8},2));
 assert.equal(p.mode,'noise-investigate');assert(p.awareness<.26);
 p.cooldown();assert.equal(p.modeTime,story.cooldown);
 p.update(.05,visible);assert.equal(p.mode,'cooldown','Story cooldown cannot instantly reacquire Kitty');
 const doorPose=pursuerPose({...p.snapshot(),doorReach:.22,turnRate:2,walk:.2,speed:0},false);
 assert(doorPose.arm1.pitch<-.7&&Number.isFinite(doorPose.head.yaw));
 console.log('PASS V2 phase 03: finite audio range/occlusion, cross-floor cat noise, sight-backed local search, fair hidden Kitty and RC priority');
})().catch(error=>{console.error(error);process.exitCode=1});
