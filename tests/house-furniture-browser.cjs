const passBirthdayCountdown=require('./helpers/pass-birthday-countdown.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
 // Regress the shared hide-transition clock at ordinary and very low frame
 // rates. A genuine pause consumes no time for either entry or exit.
 const {hideExitDelta,HIDE_SECONDS}=await import('../src/lab/hiding.js');
 for(const intervals of [[16,16,16],[500,500,500],[2000]]){
  const clock={lastExitTick:0};let elapsed=0,now=0;
  for(const ms of intervals){now+=ms;elapsed+=hideExitDelta(clock,now);}
  assert.equal(Math.min(HIDE_SECONDS,elapsed),Math.min(HIDE_SECONDS,now/1000));
 }
 const clock={lastExitTick:0};assert.equal(hideExitDelta(clock,500),.5);
 assert.equal(hideExitDelta(clock,20500,true),0);
 assert.equal(hideExitDelta(clock,20750),.25);
 const entryClock={lastExitTick:1000};assert.equal(hideExitDelta(entryClock,1750),.75);
 assert.equal(hideExitDelta(entryClock,21750,true),0);
 assert.equal(hideExitDelta(entryClock,22000),.25);
 const {createServer}=await import('vite');
 const server=await createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0}});
 await server.listen();let browser;
 try{
  browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[],posters=[];
  page.setDefaultTimeout(90000);page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(/poster-(titanes|archivo)\.jpg$/.test(response.url()))posters.push(response.status());});
  await page.clock.setFixedTime(new Date('2026-11-16T15:00:00Z'));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/',{waitUntil:'domcontentloaded'});await passBirthdayCountdown(page);
  await page.locator('.playtest-menu[data-admin-panel="lp"]').waitFor();
  await page.locator('#lp-tres-d details').evaluateAll(groups=>groups.forEach(group=>{group.open=true;}));
  await page.getByRole('button',{name:/^Casa 3D(?:\s|·|$)/}).click();
  await page.locator('#lab-dialog [data-act=start]').click();
  const skip=page.locator('[data-act=skip-intro]');if(await skip.isVisible())await skip.click();
  const guide=page.locator('.field-overlay:not([hidden])');
  await guide.getByRole('heading',{name:'Primeros pasos',exact:true}).waitFor();
  await guide.locator('[data-field-close]').click();
  await page.waitForFunction(()=>window.__rescueHouse&&!window.__rescueHouse.snapshot().paused);
  console.log('PASS furniture QA: current LP entry, movement guide and real 3D startup');
  const use=(id,activate=true)=>page.evaluate(([id,activate])=>window.__rescueHouse.interactWith(id,activate),[id,activate]);
  const snapshot=()=>page.evaluate(()=>window.__rescueHouse.snapshot());
  const amenities=()=>page.evaluate(()=>window.__rescueHouse.amenities());
  const waitState=async(fn,label,timeout=180000,arg)=>{const end=Date.now()+timeout;let value;do{value=await page.evaluate(fn,arg);if(value)return value;await new Promise(resolve=>setTimeout(resolve,250));}while(Date.now()<end);value=await page.evaluate(fn,arg);if(value)return value;throw Error('State not reached: '+label);};
  const pose=(x,z,yaw=0,pitch=0,extra={})=>page.evaluate(({x,z,yaw,pitch,extra})=>window.__rescueHouse.setPose({x,y:0,z,yaw,pitch,...extra}),{x,z,yaw,pitch,extra});
  const close=()=>page.keyboard.press('Escape');
  const shot=async name=>{
   if(!process.env.HOUSE_QA_DIR)return;
   fs.mkdirSync(process.env.HOUSE_QA_DIR,{recursive:true});
   const session=await page.context().newCDPSession(page);try{const {data}=await session.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});fs.writeFileSync(path.join(process.env.HOUSE_QA_DIR,name+'.png'),Buffer.from(data,'base64'));}finally{await session.detach();}
  };

  assert(await page.locator('[data-equip=flashlight]').isHidden());
  assert(await page.locator('#house-lock-mouse').isHidden());
  await use('landing-cabinet');await use('media-flashlight');
  assert(await page.locator('[data-equip=flashlight]').isVisible());
  await use('piano');await page.locator('[data-piano-mode="free"]').waitFor();await close();
  await require('./helpers/solve-mirror-safe.cjs')(page);await use('piano-sheet');await close();
  await use('piano');await page.getByRole('dialog',{name:'Piano antiguo'}).waitFor();
  assert((await snapshot()).view.y>4,'The piano seat is upstairs');
  await require('./helpers/play-piano-phrase.cjs')(page,['w','t','y','h','y','t','s','j','j','h','y','h','y','t'],0);
  await page.waitForFunction(()=>window.__rescueHouse.pianoPuzzle().solved,null,{timeout:180000,polling:250});
  await page.getByRole('dialog',{name:'Piano antiguo'}).waitFor({state:'hidden'});await shot('piano');
  console.log('PASS furniture piano and secret compartment');
  // The piano auto-equips the score. Re-equip the lamp via the real hotbar
  // before expecting battery drain, and verify its beam is enabled.
  if(await page.evaluate(()=>window.__rescueHouse.story().equipment!=='flashlight'))await require('./helpers/press-slot.cjs')(page,'flashlight');
  await page.waitForFunction(()=>window.__rescueHouse.story().equipment==='flashlight');
  if(!(await snapshot()).flashlight)await page.keyboard.press('f');
  assert((await snapshot()).flashlight,'Battery scenario requires the active flashlight');
  const spares=(await amenities()).battery.spares;
  await page.evaluate(()=>{
   const {position,camera}=window.__rescueHouse.snapshot();
   window.__rescueHouse.setPose({...position,yaw:camera.yaw,pitch:camera.pitch,battery:.02});
  });
  // The replacement can finish between browser polls on a loaded runner.
  // Accept either the active swap or its completed state, but require consumption.
  await waitState(()=>{const b=window.__rescueHouse.amenities().battery;return b.swap!==null||b.charge>50;},'battery replacement started or completed');
  assert.equal((await amenities()).battery.spares,spares-1);
  await waitState(()=>{const b=window.__rescueHouse.amenities().battery;return b.charge>50&&b.swap===null;},'completed battery swap');
  assert.equal((await amenities()).battery.swap,null);
  console.log('PASS furniture battery depletion and replacement');
  await use('hide-trunk');
  await waitState(()=>{const s=window.__rescueHouse.snapshot();return s.hideType==='trunk'&&!s.poseTransition&&!s.paused;},'trunk entry settled');
  await page.keyboard.press('e');
  await waitState(()=>{const s=window.__rescueHouse.snapshot();return !s.hidden&&!s.poseTransition&&!s.paused;},'trunk exit settled');

  await use('television',false);
  const tvButton=page.getByRole('button',{name:'Encender tele',exact:true});
  await tvButton.waitFor({state:'visible'});
  // Inject real touchscreen events, as in the sprint test below. Playwright's
  // tap completion can stall behind the busy software WebGL compositor.
  const tvRect=await tvButton.boundingBox();assert(tvRect&&tvRect.width>0&&tvRect.height>0,'Visible contextual TV control');
  // Capture only the failing real gesture, not the entire session. No
  // synthetic click, retry or bypass is used to make the assertion pass.
  await page.evaluate(()=>{
   window.__tvTouchTrace=[];
   const describe=node=>node instanceof Element?{tag:node.tagName,id:node.id,act:node.closest('[data-act]')?.dataset.act,text:node.textContent?.trim().slice(0,80)}:null;
   for(const type of ['pointerdown','pointerup','pointermove','pointercancel','gotpointercapture','lostpointercapture','touchstart','touchend','touchcancel','click']){
    window.addEventListener(type,e=>{
     if(window.__tvTouchTrace.length>=100)return;
     const touch=e.changedTouches?.[0],x=touch?.clientX??e.clientX,y=touch?.clientY??e.clientY,button=document.querySelector('#lab-interact');
     const row={type,time:performance.now(),trusted:e.isTrusted,pointerId:e.pointerId,pointerType:e.pointerType,detail:e.detail,x,y,target:describe(e.target),hit:Number.isFinite(x)&&Number.isFinite(y)?describe(document.elementFromPoint(x,y)):null,
      mode:document.querySelector('#lab3d')?.dataset.inputMode,button:button?{disabled:button.disabled,hidden:button.hidden,rect:button.getBoundingClientRect().toJSON(),pointerEvents:getComputedStyle(button).pointerEvents}:null,
      captured:!!e.target?.hasPointerCapture?.(e.pointerId),tv:window.__rescueHouse?.amenities().television.on};
     window.__tvTouchTrace.push(row);
     queueMicrotask(()=>{row.prevented=e.defaultPrevented;row.tvAfter=window.__rescueHouse?.amenities().television.on;});
    },{capture:true});
   }
  });
  const tvTouch=await page.context().newCDPSession(page);
  try{await tvTouch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tvRect.x+tvRect.width/2,y:tvRect.y+tvRect.height/2}]});await tvTouch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}finally{await tvTouch.detach();}
  await page.waitForFunction(()=>{const tv=window.__rescueHouse.amenities().television;return tv.on&&tv.duration===2&&tv.frame>1;});
  console.log('TV_TOUCH_TRACE',JSON.stringify(await page.evaluate(()=>window.__tvTouchTrace)));
  assert.equal(await page.evaluate(()=>window.__rescueHouse.story().audio.lastEffect),'tv-static');
  assert.equal(await page.locator('iframe').count(),0);
  await pose(1.64,7.83,.96,-.18);await shot('televisor-en-el-salon');
  await use('television');await page.waitForFunction(()=>!window.__rescueHouse.amenities().television.on);
  await use('television');await page.waitForFunction(()=>window.__rescueHouse.amenities().television.on);
  await use('picture-living-tour',false);await shot('poster-titanes');
  await pose(5.9,6.9);await page.waitForFunction(()=>!window.__rescueHouse.amenities().television.on);

  await pose(9.41,9.06,Math.PI,-.06);await shot('interruptor-general');
  await use('house-power');assert.equal((await amenities()).power,false);assert.deepEqual((await amenities()).lights,[]);
  await use('switch-recibidor');assert.deepEqual((await amenities()).lights,[]);
  await use('television');assert.equal((await amenities()).television.on,false);
  await use('house-power');assert.equal((await amenities()).power,true);assert((await amenities()).lights.includes('recibidor'));
  await pose(6.05,1.35,Math.PI,.19);
  const {clock}=await amenities();
  // The LP gate uses a fixed calendar date. Advance the actual Date source
  // explicitly here so the real clock and its tick cue can be exercised.
  await page.clock.setFixedTime(new Date((clock.second+2)*1000));
  await page.waitForFunction(second=>window.__rescueHouse.amenities().clock.second>second,clock.second);
  assert.notDeepEqual((await amenities()).clock.hands,clock.hands);
  assert.equal(await page.evaluate(()=>window.__rescueHouse.story().audio.lastEffect),'clock-tick');await shot('reloj-del-pasillo');

  await require('./helpers/press-slot.cjs')(page,'phone');await page.keyboard.press('p');
  const phoneGuide=page.getByRole('dialog',{name:'Tu teléfono',exact:true});
  await phoneGuide.getByRole('button',{name:'Entendido',exact:true}).click();
  await phoneGuide.waitFor({state:'hidden'});
  await page.getByRole('button',{name:'WhatsApp',exact:true}).click();
  await page.getByText('Hace varias horas').waitFor();await page.locator('.phone-chat .incoming').filter({hasText:/Vi las marcas de ruedas cerca de la casa/}).waitFor();
  assert(await page.locator('.phone-composer [data-phone-hint]').isVisible());await shot('telefono-chat-previo');
  await close();await require('./helpers/press-slot.cjs')(page,'flashlight');

  await pose(23.5,8);
  const initialStamina=(await amenities()).stamina;
  assert(initialStamina>3.5,'Sprint starts with a recovered reserve');
  try{
   await page.keyboard.down('Shift');await page.keyboard.down('w');
   await waitState(()=>window.__rescueHouse.amenities().sprinting,'keyboard sprint begins');
   await page.getByRole('meter',{name:'Estamina'}).waitFor();
   // The actual exhaustion latch persists while Shift is held. The numeric
   // zero is transient because the reserve recovers after sprinting stops.
   await waitState(()=>{const a=window.__rescueHouse.amenities();return a.exhausted&&!a.sprinting;},'full stamina depletion and sprint lockout',180000);
   assert((await amenities()).exhausted,'Holding Shift cannot bypass exhaustion');
  }finally{
   await page.keyboard.up('w');await page.keyboard.up('Shift');
  }
  await waitState(()=>{const a=window.__rescueHouse.amenities();return !a.exhausted&&a.stamina>1;},'release and stamina recovery');
  await pose(23.5,10);const ring=await page.locator('.lab-stick-ring').boundingBox(),touchX=ring.x+ring.width/2,touchY=ring.y+ring.height/2;
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:touchX,y:touchY}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:touchX,y:touchY-ring.width*.68}]});
  await page.waitForFunction(()=>window.__rescueHouse.amenities().sprinting);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
  await page.waitForFunction(()=>!window.__rescueHouse.amenities().sprinting);

  await pose(10.39,6.83,Math.PI/2,-.23);await page.keyboard.press('c');
  await page.keyboard.down('w');await page.waitForFunction(()=>window.__rescueHouse.snapshot().position.x>10.98);await page.keyboard.up('w');
  await page.keyboard.press('c');assert.equal(await page.locator('#lab-crouch').getAttribute('aria-pressed'),'true');
  // Keep the real movement assertion, then settle at a known crouched pose
  // inside the refuge's low ceiling. Software-WebGL CI can deliver keyboard-up late.
  await pose(10.98,6.83,Math.PI/2,-.23,{crouched:true,eye:1.03});
  await page.waitForFunction(()=>window.__rescueHouse.snapshot().target==='understairs');
  await page.getByRole('button',{name:'Esconderse bajo la escalera',exact:true}).click();
  // Software WebGL can delay a browser rAF poll past a settled transition.
  // Observe the runtime from the runner, including movement after release.
  await waitState(()=>window.__rescueHouse.snapshot().hideType==='understairs','understairs entry settled',90000);await shot('escondite-escalera');
  const understairsExit=page.getByRole('button',{name:'Salir del escondite',exact:true});
  await understairsExit.click();
  const exitStarted=await waitState(()=>{const state=window.__rescueHouse.snapshot();return !state.hidden||state.poseTransition?.entering===false;},'under-stairs exit started',4000).then(()=>true).catch(()=>false);
  const exitDiagnostic=()=>page.evaluate(()=>({snapshot:window.__rescueHouse.snapshot(),story:window.__rescueHouse.story(),
   focus:{hasFocus:document.hasFocus(),hidden:document.hidden,visibility:document.visibilityState,
    active:document.activeElement?.outerHTML?.slice(0,240)},root:document.querySelector('#lab3d')?.className,
   button:(()=>{const b=document.querySelector('#lab-interact');return b?{act:b.dataset.act,disabled:b.disabled,hidden:b.hidden,text:b.innerText}:null;})()}));
  if(!exitStarted)console.error('UNDERSTAIRS_EXIT_NOT_STARTED',JSON.stringify(await exitDiagnostic()));
  assert(exitStarted,'The under-stairs exit button must start a real exit transition');
  try{await waitState(()=>{const state=window.__rescueHouse.snapshot();return !state.hidden&&!state.poseTransition&&!state.paused;},'under-stairs exit settled',90000);}
  catch(error){console.error('UNDERSTAIRS_EXIT_STALLED',JSON.stringify(await exitDiagnostic()));throw error;}

  assert.equal(await page.locator('#lab-crouch').getAttribute('aria-pressed'),'true');
  const exitPosition=(await snapshot()).position;
  await page.keyboard.down('s');
  try{
   await waitState(start=>{
    const {x,z}=window.__rescueHouse.snapshot().position;
    return Math.hypot(x-start.x,z-start.z)>.15;
   },'movement after under-stairs exit',15000,exitPosition);
  }finally{await page.keyboard.up('s');}

  await use('bano');await use('switch-bano');
  await use('hide-shower');await waitState(()=>window.__rescueHouse.snapshot().hideType==='shower','shower entry settled',90000);
  const showerExitState=await page.evaluate(()=>({phoneOpen:window.__rescueHouse.story().phoneOpen,
   focused:document.activeElement?.tagName,focusId:document.activeElement?.id}));
  assert.equal(showerExitState.phoneOpen,false,'The phone must be closed before gameplay keyboard input');
  // The previous phone/chat and touch-control steps may leave a UI control
  // focused. Return keyboard ownership to the real game canvas before E.
  await page.evaluate(()=>document.activeElement?.blur());
  await page.locator('#lab-canvas').focus();
  await page.keyboard.press('e');
  await waitState(()=>{const state=window.__rescueHouse.snapshot();return !state.hidden&&!state.poseTransition&&!state.paused;},'shower keyboard exit settled',90000);
  await assert.rejects(use('bath-battery',false),/No line-of-sight/);
  await use('basin-cabinet',false);
  await page.getByRole('button',{name:'Abrir cajón',exact:true}).waitFor();
  await use('basin-cabinet');await use('bath-battery',false);await shot('lavamanos-abierto');
  await use('bath-battery');await use('bath-note');
  await page.getByRole('dialog',{name:'Papel bajo el lavamanos'}).waitFor();await close();
  await use('basin-cabinet');await use('bath-tap');
  await page.getByRole('button',{name:'Cerrar llave',exact:true}).waitFor();await use('bath-tap');
  assert(!(await snapshot()).puzzle.drawer,'The bathroom drawer does not advance the desk puzzle');

  await use('cocina');await use('switch-cocina');
  await pose(10.20,4.09,Math.PI/2,-.09);await page.keyboard.press('c');
  await page.waitForFunction(()=>window.__rescueHouse.snapshot().target==='hide-kitchen');
  await page.keyboard.press('e');await page.waitForFunction(()=>window.__rescueHouse.snapshot().hideType==='kitchen');
  await page.keyboard.press('e');await page.waitForFunction(()=>!window.__rescueHouse.snapshot().hidden);
  await assert.rejects(use('basement-hatch',false),/No line-of-sight/);
  await use('hatch-rug');await page.waitForFunction(()=>window.__rescueHouse.amenities().rug===1);
  await use('basement-hatch');assert.equal((await amenities()).hatch,0);
  await use('red-key');assert(await page.locator('[data-equip=red-key]').isVisible());
  await use('basement-hatch',false);await page.getByRole('button',{name:'Abrir candado',exact:true}).click();
  await page.waitForFunction(()=>window.__rescueHouse.amenities().hatch===1);await shot('trampilla-revelada');
  assert(await page.locator('[data-equip=red-key]').isHidden());
  await use('basement-hatch');await page.waitForFunction(()=>window.__rescueHouse.amenities().hatch===0);
  await use('hatch-rug');await page.waitForFunction(()=>window.__rescueHouse.amenities().rug===0);
  await use('kitchen-drawer');await use('pantry-note');await close();
  await use('fridge');await use('fridge-list');await page.getByRole('dialog',{name:'Lista en el refrigerador'}).waitFor();await close();
  await use('fridge');await assert.rejects(use('fridge-list',false),/No line-of-sight/);
  await use('lectura');await use('reading-cabinet');await use('reading-battery');
  await use('habitación');await use('switch-musica');await use('louis-altar',false);await shot('altar-de-louis');
  await use('picture-archive',false);await shot('poster-archivo');
  await use('louis-altar');await page.getByText(/Louis Tomlinson está en el centro/).waitFor();await close();
  await use('altar-mechon');await page.getByText(/Mechón — L. T./).waitFor();await close();
  await use('altar-registro');await page.getByText(/31\/01\/2020/).waitFor();await close();
  await use('president-dossier');await page.getByText(/Friedrich Weiss, presidente alemán/).waitFor();await close();
  assert.equal(await page.locator('#lab-canvas').evaluate(c=>c.getContext('webgl').getError()),0);
  assert.deepEqual(errors,[]);
  assert.deepEqual(posters,[200,200]);
  console.log('PASS casa 3D: tele, corriente, reloj, carrera PC/táctil, escondite, trampilla, teléfono y muebles');
 }catch(error){
  const page=browser?.contexts()[0]?.pages()[0];
  if(page){console.error('FURNITURE_QA_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({body:document.body.innerText.slice(0,1200),snapshot:window.__rescueHouse?.snapshot(),amenities:window.__rescueHouse?.amenities(),tvTouchTrace:window.__tvTouchTrace})).catch(()=>null)));const dir=process.env.HOUSE_QA_DIR||'artifacts/final/furniture';fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,'failure.png'),timeout:7000}).catch(()=>{});}
  throw error;
 }finally{await browser?.close();await server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
