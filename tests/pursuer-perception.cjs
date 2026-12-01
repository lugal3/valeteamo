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
 for(let i=0;i<32&&knockout.mode==='matcha-ko';i++)knockout.update(.05,player);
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
  if(fixture.playerBlocks)kitty={x:actor.x+Math.sin(actor.matchaFlightYaw)*.5,y:0,z:actor.z+Math.cos(actor.matchaFlightYaw)*.5};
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
