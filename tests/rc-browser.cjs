const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const net=require('node:net'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const reserve=net.createServer();
 await new Promise(resolve=>reserve.listen(0,'127.0.0.1',resolve));
 const port=reserve.address().port;await new Promise(resolve=>reserve.close(resolve));
 const {createServer}=await import('vite');
 const server=await createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port,strictPort:true},plugins:[{name:'rc-finale-harness',configureServer(s){
  s.middlewares.use((req,res,next)=>{
   if(req.url!='/__rc'&&req.url!='/__rc?intro')return next();
   res.setHeader('Content-Type','text/html; charset=utf-8');
   res.end(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
    <body><button id="launch">Probar RC</button><script type="module">
    import {launchHouse} from "/src/lab/house.js";
    const checkpoint={version:1,stage:"basement",pianoSolved:true,picked:["key","media-flashlight","piano-sheet","red-key"]};
    document.querySelector("#launch").onclick=()=>window.stopHouse=launchHouse(()=>{},"ground",{
      demo:true,checkpointStore:location.search?undefined:{checkpoint,save:()=>{}},onRescue:()=>window.endingVisited=true
    });
    </script></body></html>`);
  });
 }}]});
 await server.listen();
 const folder=path.resolve(process.env.RC_QA_DIR||'docs/capturas/rc-finale');
 fs.mkdirSync(folder,{recursive:true});
 let browser,page;
 try{
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  // The real non-reduced window entrance uses the same WebGL renderer as
  // the RC route. Exercise it in a fresh desktop context, then close it
  // before the long mobile RC scenario to release GPU resources.
  const intro=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'no-preference'});
  const introErrors=[];intro.on('pageerror',e=>introErrors.push(e.message));
  try{
   await intro.goto('http://127.0.0.1:'+port+'/__rc?intro');
   await intro.click('#launch');
   await intro.waitForFunction(()=>!!window.__rescueHouse?.windowIntro(),null,{timeout:60000,polling:100});
   await intro.waitForFunction(()=>{
    const w=window.__rescueHouse.windowIntro();return w&&w.elapsed>=2.35&&w.amount>0&&w.amount<1;
   },null,{timeout:60000,polling:100});
   const opening=await intro.evaluate(()=>window.__rescueHouse.windowIntro());
   assert(opening.view.x>2.7&&opening.view.z>12.8,'Camera waits outside the swinging window');
   // Observe the real timeline without blocking software WebGL on a screenshot.
   console.log('INTRO opening',JSON.stringify(opening));
   await intro.waitForFunction(()=>{const s=window.__rescueHouse.windowIntro();return !s||s.elapsed>=7;},null,{timeout:180000,polling:250});
   console.log('INTRO climb',JSON.stringify(await intro.evaluate(()=>window.__rescueHouse.windowIntro())));
   await intro.waitForFunction(()=>!window.__rescueHouse.windowIntro()&&!window.__rescueHouse.snapshot().paused,null,{timeout:180000,polling:250});
   const landed=await intro.evaluate(()=>window.__rescueHouse.snapshot());
   assert(Math.abs(landed.position.x-2.2)<.05&&Math.abs(landed.position.z-11)<.05,'Actual intro lands inside the house');
   assert.equal(await intro.locator('#lab-canvas').evaluate(canvas=>canvas.getContext('webgl').getError()),0);
   assert.deepEqual(introErrors,[],'No runtime errors in real window entrance');
   await intro.evaluate(()=>window.stopHouse());
   console.log('PASS real window entrance: moving sash, exterior camera, interior landing and WebGL');
  }catch(error){
   console.error('INTRO_QA_FAILURE',JSON.stringify(await intro.evaluate(()=>({intro:window.__rescueHouse?.windowIntro(),snapshot:window.__rescueHouse?.snapshot(),dialog:document.querySelector('#lab-dialog')?.innerText,visibility:document.visibilityState,focus:document.hasFocus()})).catch(()=>null)),introErrors);
   throw error;
  }finally{await intro.context().close();}
  page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
  page.setDefaultTimeout(60000);
  // The long interaction route tests gameplay on the supported low-quality
  // profile in software WebGL CI; the preceding intro keeps normal quality.
  // Preserve the default profile when running locally for visual captures.
  if(process.env.CI&&!process.env.RC_QA_DEFAULT_QUALITY)await page.addInitScript(()=>localStorage.setItem('valeteamo-house-camera-v4',JSON.stringify({qualityMode:'low'})));
  const errors=[];page.on('pageerror',error=>{errors.push(error.stack||error.message);console.error('PAGE ERROR:',error.message);});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:'+port+'/__rc');
  await page.click('#launch');
  await page.waitForFunction(()=>window.__rescueHouse&&!window.__rescueHouse.snapshot().paused);
  const use=(id,activate=true)=>page.evaluate(([id,activate])=>window.__rescueHouse.interactWith(id,activate),[id,activate]);
  const rc=()=>page.evaluate(()=>window.__rescueHouse.rc());
  const story=()=>page.evaluate(()=>window.__rescueHouse.story());
  assert.equal((await story()).pursuer.active,true,'The same pursuer is already patrolling before the lure');
  const louis=()=>page.evaluate(()=>window.__rescueHouse.louis());
  const shot=async name=>{
   if(process.env.RC_QA_NO_SHOTS)return;
   const session=await page.context().newCDPSession(page);
   try{const {data}=await session.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});fs.writeFileSync(path.join(folder,name+'.png'),Buffer.from(data,'base64'));}
   finally{await session.detach();}
  };

  console.log('RC browser: collectible, pink tablet, third-person camera and controls');
  // The red key now comes from the already-solved piano compartment.
   // This RC-focused checkpoint starts after that puzzle; the separate
   // checkpoint/piano test verifies earning it through real gameplay.
   assert(await page.locator('[data-equip="red-key"]').isVisible(),
    'Piano checkpoint must retain the previously earned red key');
   await use('cocina');await use('hatch-rug');
  await page.waitForFunction(()=>window.__rescueHouse.amenities().rug===1);
  await use('basement-hatch');
  await page.waitForFunction(()=>window.__rescueHouse.amenities().hatch===1);
  await page.evaluate(()=>window.__rescueHouse.setPose({x:8.55,y:0,z:2.23,yaw:0,pitch:-.17}));
  await page.keyboard.down('w');
  try{await page.waitForFunction(()=>window.__rescueHouse.snapshot().position.y<-2.8);}
  finally{await page.keyboard.up('w');}
  // View the rotated bar FROM the doorway: its broad wooden front must
  // face the player, leaving a walking lane around the north end.
  await page.evaluate(()=>window.__rescueHouse.setPose({
   x:8.35,y:0,z:2.50,yaw:Math.PI/2,pitch:-.04
  }));
  await page.locator('[data-equip="flashlight"]').click();
  await page.waitForTimeout(180);
  await shot('03a-kitchen-facing-door-before-rescue');


  // User screenshot regression: before using the rope interaction, Louis
  // must ALREADY show the approved face, not the old static captive.
  await page.evaluate(()=>window.__rescueHouse.setPose({
   x:8.55,y:-3.55,z:12.35,yaw:0,pitch:0
  }));
  // The screenshot supplied by the user has Kitty's flashlight equipped.
  // Use the same illumination rather than mistaking a dark navy shirt for a
  // missing torso while reviewing the new captive pose in the real tunnel.
  await page.locator('[data-equip="flashlight"]').click();
  await page.waitForTimeout(220);
  await shot('03b-louis-captive-photo-before-untie');
  await page.locator('#lois-talk').tap();
  await page.waitForFunction(()=>window.__rescueHouse.loisDialogue()?.context==='captive');
  await page.locator('#lois-chat-next').tap();
  assert.equal(await page.locator('#lois-chat-speaker').innerText(),'Kitty');
  assert.match(await page.locator('#lois-chat-text').innerText(),/No voy a dejarte aquí\. Vamos a salir juntos\./);
  await page.locator('#lois-chat-next').tap();
  await page.waitForFunction(()=>window.__rescueHouse.loisDialogue()?.speaker==='Louis');
  await shot('03c-dialogo-con-louis');
  await page.locator('[data-act="lois:close"]').tap();
  // Restore RC selection: the remainder of this test deploys the tablet
  // through its contextual button and must not stay in flashlight mode.


  console.log('RC browser: free Louis, climb basement steps, hide behind American-style kitchen bar');
  await use('master-key');await use('rescue-louis');
  await page.waitForFunction(()=>window.__rescueHouse.louis()?.phase==='untying');
  await shot('04a-louis-untying');
  await page.waitForFunction(()=>window.__rescueHouse.louis()?.phase==='climb',null,{timeout:60000});
  await shot('04-louis-basement');
  await page.waitForFunction(()=>window.__rescueHouse.louis()?.phase==='climb'&&
   window.__rescueHouse.louis().x>11.6&&window.__rescueHouse.louis().z<1.72,
   null,{timeout:90000,polling:250});
  await shot('04b-louis-walks-around-north-end');
  await page.waitForFunction(()=>window.__rescueHouse.louis()?.phase==='hide',null,{timeout:60000,polling:250});
  await shot('04c-louis-squatting-behind-counter');
  await page.waitForFunction(()=>window.__rescueHouse.louis()?.phase==='hidden',null,{timeout:60000,polling:250});
  const hidden=await louis();
  assert.equal(hidden.phase,'hidden');
  assert(hidden.x>11.9&&Math.abs(hidden.z-2.97)<.08,
   'Louis has moved behind center of the bar, not clipped through its side');
  assert.equal(await story().then(x=>x.phase),'rc-setup');
  await shot('05-louis-hidden-behind-front-facing-kitchen');

  await use('rc-car',false);
  await shot('00-rc-en-la-cocina');
  await use('rc-car');
  assert((await rc()).position.y===0,'Kit waits above ground in the kitchen');
  assert(await page.locator('[data-equip=rc]').isVisible(),'RC kit added to the inventory');
  await shot('01-rc-pickup');
  await page.evaluate(()=>window.__rescueHouse.setPose({x:8.55,y:-3.55,z:9.8,yaw:0,pitch:0}));
  await page.emulateMedia({reducedMotion:'no-preference'});
  // Picking up and parking the kit already selects RC; pressing its slot again would toggle it off.
  await page.locator('#house-use-phone').click();
  await page.waitForFunction(()=>{
   const {mode,elapsed}=window.__rescueHouse.rc();
   return mode==='deploying'&&elapsed>.54&&elapsed<.94&&window.__rescueHouse.snapshot().handVisible;
  });
  await shot('01b-tablet-en-las-patas');
  await page.waitForFunction(()=>window.__rescueHouse.rc().mode==='driving');
  await page.locator('#house-rc-hud').waitFor();
  await page.keyboard.press('r');
  assert.equal(await page.evaluate(()=>document.pointerLockElement),null);
  await shot('02-rc-driving');
  const initial=await rc();
  await page.keyboard.down('w');
  try{await page.waitForFunction(({x,z})=>{
   const position=window.__rescueHouse.rc().position;
   return Math.hypot(position.x-x,position.z-z)>.15;
  },initial.position);}
  finally{await page.keyboard.up('w');}
  const after=await rc();
  assert(Math.hypot(after.position.x-initial.position.x,after.position.z-initial.position.z)>.15,'Car moves through 3D world using WASD');
  await page.locator('[data-act="rc:noise"]').click();
  assert((await rc()).noise>0,'Noise button emits a timed lure');
  await page.keyboard.press('Escape');
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal((await rc()).mode,'parked');
  await shot('03-rc-stopped');

  console.log('RC browser: arm opened hatch trap');
  await use('basement-hatch');
  assert.equal((await rc()).trap.armed,true,'Kitchen hatch trap is armed');

  console.log('RC browser: lure active pursuer into basement and activate trap');
  // Kitty must take cover while operating the tablet. The old QA position
  // (6.1,0,8.7) was directly on the intruder's hallway route and got her
  // caught while still using the RC; that tested an unsafe strategy, not the
  // hatch lure. The physical study is outside the kitchen/hallway chase lane.
  await page.evaluate(()=>window.__rescueHouse.setPose({x:3.3,y:0,z:3.6,yaw:-2.8,pitch:0}));
  // Picking up and parking the kit already selects RC; pressing its slot again would toggle it off.
  await page.locator('#house-use-phone').click();
  await page.waitForFunction(()=>window.__rescueHouse.rc().mode==='driving');
  await page.evaluate(()=>window.__rescueHouse.placeRC({x:8.55,y:-3.55,z:12.4,yaw:0}));
  await page.locator('[data-act="rc:noise"]').click();
  await page.waitForFunction(()=>window.__rescueHouse.rc().pursuer.mode==='rc-chase',null,{timeout:15000});
  // Maintain the real lure using simulation time rather than a fixed count
  // of wall-clock waits (software WebGL may render below 7 FPS).
  // A bounded game-time budget still fails a genuinely stuck pursuer.
  const began=(await story()).pursuer.age,deadline=Date.now()+480000;
  let descended=false,autoClosed=false,lastLog=-Infinity;
  while(Date.now()<deadline){
   const state=await rc(),enemy=(await story()).pursuer;
   if(state.pursuer.y<-.55&&state.pursuer.z>4.35)descended=true;
   if(state.trap.closed){autoClosed=true;break;}
   assert.equal(state.mode,'driving','RC must remain controllable while luring: '+JSON.stringify(state));
   assert(enemy.age-began<55,'Pursuer exceeded simulation-time budget: '+JSON.stringify(enemy));
   if(enemy.age-lastLog>=5){console.log('RC lure progress',JSON.stringify({age:enemy.age-began,x:enemy.x,y:enemy.y,z:enemy.z,mode:enemy.mode}));lastLog=enemy.age;}
   if(state.noise<3)await page.locator('[data-act="rc:noise"]').click({timeout:15000});
   await new Promise(resolve=>setTimeout(resolve,500));
  }
  assert(descended,'Pursuer must physically enter the basement');
  assert(autoClosed,'The hit must close the hatch automatically, without a manual click');
  await page.waitForFunction(()=>window.__rescueHouse.amenities().hatch===0);
  assert.equal((await story()).phase,'escape');
  assert.equal((await rc()).trap.closed,true);
  assert.equal((await louis()).phase,'follow');
  assert.equal(await page.evaluate(()=>window.__rescueHouse.emy().hidden),true);
  await shot('06-pursuer-trapped');

  console.log('RC browser: Kitty and Louis escape using the physical front door');
  assert.equal((await page.evaluate(()=>window.__rescueHouse.snapshot())).doors.find(door=>door.id==='entrada').open,false);
  await use('entrada');
  // Validate the actual expressive camera and rig, not only reduced-motion cuts.
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>window.__rescueHouse.setPose({x:5.95,y:0,z:11.30,yaw:0,pitch:0}));

  // Frame time on headless SwiftShader varies; don't release W before Kitty
  // actually crosses the exterior trigger at z>12.35.
  await page.keyboard.down('w');
  try{await page.waitForFunction(()=>['ending','safe'].includes(window.__rescueHouse.story().phase),null,{timeout:15000});}
  finally{await page.keyboard.up('w');}
  await page.waitForFunction(()=>{const f=window.__rescueHouse.finale();return f&&f.elapsed>=1.32;},null,{timeout:20000});
  await shot('06a-primera-persona-rescate');
  await page.waitForFunction(()=>window.__rescueHouse.finale()?.playable,null,{timeout:30000});
  await page.waitForFunction(()=>window.__rescueHouse.emy().z>14.1,null,{timeout:30000});
  await shot('06b-gata-guia-al-jardin');
  const weatherBefore=await page.evaluate(()=>window.__rescueHouse.finale().weather);
  assert(weatherBefore.dawn>0&&weatherBefore.dawn<.5,'Amanecer begins only at the playable handoff');
  const beforeRun=await page.evaluate(()=>window.__rescueHouse.snapshot().position);
  assert.equal((await story()).phase,'ending','Ending cannot complete while Kitty stands still');
  assert(beforeRun.z<17.7,'Cinematic leaves the player before the garden finish line');
  await page.keyboard.down('w');
  try{
   await page.waitForFunction(()=>window.__rescueHouse.snapshot().position.z>=17.7,null,{timeout:30000});
  }finally{await page.keyboard.up('w');}
  await page.waitForFunction(()=>window.__rescueHouse.finale()?.stage==='reunion');
  await page.locator('#lois-talk').tap();
  assert.equal(await page.evaluate(()=>window.__rescueHouse.loisDialogue()?.context),'garden');
  await page.waitForFunction(()=>window.__rescueHouse.loisDialogue()?.shown>=10);
  await page.locator('#lois-chat-next').tap();
  await shot('06c-reencuentro');
  await page.waitForFunction(()=>window.__rescueHouse.louis().motion?.speed<.08);
  assert.equal((await story()).phase,'ending','Keep the conversation open while the group settles');
  await page.locator('[data-act="lois:close"]').tap();
  await page.getByRole('dialog',{name:/Kitty y Louis escaparon/}).waitFor({timeout:30000});
  assert((await louis()).z>15.4,'Louis physically follows the player into the garden');
  const weatherAfter=await page.evaluate(()=>window.__rescueHouse.finale().weather);
  assert(weatherAfter.dawn>.98&&weatherAfter.rain<.02,'Dawn and cessation of rain follow real escape');
  await shot('07-final-cinematic');
  assert.equal((await story()).phase,'safe');
  assert.deepEqual(errors,[],'No page errors through complete RC finale');
  const gl=await page.locator('#lab-canvas').evaluate(canvas=>canvas.getContext('webgl').getError());
  assert.equal(gl,0,'No WebGL errors');
  await page.evaluate(()=>window.stopHouse());
  console.log('PASS RC browser: model/equip, placement, tablet, drive, audio lure, Kitty untying, Louis climb/hide, hatch trap, enemy basement chase, playable ending');
 }catch(e){
  try{const state=await page?.evaluate(()=>({rc:window.__rescueHouse?.rc?.(),louis:window.__rescueHouse?.louis?.(),story:window.__rescueHouse?.story?.(),snapshot:window.__rescueHouse?.snapshot?.(),modal:document.querySelector('#lab-dialog')?.innerText}));console.log('RC_QA_FAILURE',JSON.stringify(state));await page?.screenshot({path:path.join(folder,'failure.png'),timeout:7000});}catch{}
  throw e;
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
