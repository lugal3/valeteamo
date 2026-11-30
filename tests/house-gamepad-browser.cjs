const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const server=await(await import('vite')).createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0},plugins:[{name:'gamepad-harness',configureServer(s){s.middlewares.use((req,res,next)=>{if(req.url!='/__gamepad')return next();res.setHeader('Content-Type','text/html');res.end('<html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body><button id="launch">Entrar</button><script type="module">import {launchHouse} from "/src/lab/house.js";document.querySelector("#launch").onclick=()=>{window.stopHouse=launchHouse(()=>{},"ground",{demo:true,trial:true});};</script></body></html>');});}}]});
 await server.listen();let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.testPad={id:'QA Standard Controller',mapping:'standard',connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
   window.padEpoch=0;window.padSeen=-1;Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{window.padSeen=window.padEpoch;return [window.testPad];}});
  });
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__gamepad');
  await page.click('#launch');await page.click('[data-act=start]');
  await page.waitForFunction(()=>!window.__rescueHouse.snapshot().paused);
  await page.evaluate(()=>window.__rescueHouse.setPose({x:6,y:0,z:8,yaw:0,pitch:0}));
  // Software WebGL can stall for longer than a physical tap. Hold each
  // simulated input until the actual gamepad polling loop observes it;
  // do not dispatch DOM clicks or bypass the production menu controller.
  const sampled=async change=>{
   const epoch=await page.evaluate(change=>{if(change.button!==undefined)window.testPad.buttons[change.button]={pressed:change.down,value:Number(change.down)};else window.testPad.axes[change.axisIndex??0]=change.axis;return ++window.padEpoch;},change);
   await page.waitForFunction(epoch=>window.padSeen===epoch,epoch,{timeout:15000});
  };
  const press=async i=>{await sampled({button:i,down:true});await sampled({button:i,down:false});};
  await sampled({axis:0});
  // A real game poll consumes the synthetic standard pad, not a DOM click.
  await press(8);
  await page.waitForFunction(()=>document.querySelector('#lab3d').dataset.inputMode==='gamepad'&&!!document.querySelector('#lab-dialog [data-pad-selected=true]'));
  assert((await page.evaluate(()=>window.__rescueHouse.snapshot())).paused);
  await press(1);
  await page.waitForFunction(()=>!window.__rescueHouse.snapshot().paused).catch(async e=>{console.error('PAD_CLOSE_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({mode:document.querySelector('#lab3d').dataset.inputMode,dialog:document.querySelector('#lab-dialog').innerText,seen:window.padSeen,epoch:window.padEpoch,snapshot:window.__rescueHouse.snapshot()}))));throw e;});
  const hud=await page.evaluate(()=>{const root=document.querySelector('#lab3d'),strip=document.querySelector('#lab-focus'),hotbar=root.querySelector('.house-hotbar');return {mode:root.dataset.inputMode,stripHidden:!strip.textContent.trim(),hotbarHidden:getComputedStyle(hotbar).visibility==='hidden',canvasCount:root.querySelectorAll('canvas').length};});
  assert.equal(hud.mode,'gamepad');
  assert(hud.stripHidden&&hud.hotbarHidden,'controller idle HUD is immersive '+JSON.stringify(hud));
  assert.equal(hud.canvasCount,1,'portrait allocates no canvas outside its dialog');
  await press(5);
  await page.waitForFunction(()=>window.__rescueHouse.story().equipment==='phone');
  await page.waitForFunction(()=>{const e=document.querySelector('.pad-equipment-carousel');return e&&getComputedStyle(e).display!=='none'&&e.querySelectorAll('.pad-equipment-item.active').length===1;});
  await page.waitForFunction(()=>!document.querySelector('#lab3d').classList.contains('house-equipment-reveal'),null,{timeout:7000});
  await press(3);
  await page.waitForFunction(()=>window.__rescueHouse.story().phoneOpen&&!!document.querySelector('.phone-screen main [data-pad-selected=true]'));
  const first=await page.evaluate(()=>document.activeElement.getAttribute('data-app'));
  await sampled({axis:.95});await sampled({axis:0});
  const after=await page.evaluate(()=>document.activeElement.getAttribute('data-app'));
  assert(first&&after&&first!==after,'phone stick changes visual selection');
  // Navigate the new viewer using only synthetic standard-pad input.
  await press(5);
  await page.waitForFunction(()=>document.activeElement.matches('[data-app=weather]'));
  await press(13);
  await page.waitForFunction(()=>document.activeElement.matches('[data-app=emy]'));
  await press(0);
  await page.waitForFunction(()=>window.__rescueHouse.emyViewer()?.ready&&document.activeElement.matches('[data-emy-preview=full]'));
  await press(0);
  await page.waitForFunction(()=>window.__rescueHouse.emyViewer()?.full&&document.activeElement.matches('[data-emy-preview=back]'));
  const initialView=await page.evaluate(()=>window.__rescueHouse.emyViewer());
  await sampled({axisIndex:2,axis:.95});await sampled({axisIndex:2,axis:0});
  await press(7);
  const moved=await page.evaluate(()=>window.__rescueHouse.emyViewer());
  assert(Math.abs(moved.yaw-initialView.yaw)>.001,'right stick rotates real viewer');
  assert(moved.zoom>initialView.zoom,'right trigger zooms real viewer');
  await press(3);
  await page.waitForFunction(()=>Math.abs(window.__rescueHouse.emyViewer().yaw-.65)<.001&&window.__rescueHouse.emyViewer().zoom===1);
  await press(1);
  await page.waitForFunction(()=>!window.__rescueHouse.emyViewer()?.full&&document.activeElement.matches('[data-emy-preview=full]'));
  await press(1);
  await page.waitForFunction(()=>!window.__rescueHouse.emyViewer()&&!!document.querySelector('.phone-apps'));
  await press(1);
  await page.waitForFunction(()=>!window.__rescueHouse.story().phoneOpen);
  assert.equal(await page.locator('#lab3d canvas').count(),1,'viewer disposes its extra WebGL canvas');
  console.log('PASS gamepad Emy viewer open, orbit, zoom, reset, return and resource cleanup');
  // Empty hand is a real equip state, reachable in both directions.
  await press(5);
  await page.waitForFunction(()=>window.__rescueHouse.story().equipment==='empty'&&document.querySelector('.pad-equipment-carousel small')?.textContent==='Manos libres');
  const carouselSize=await page.locator('.pad-equipment-item.active').evaluate(el=>el.getBoundingClientRect().width);
  assert(carouselSize>=46,'controller carousel is enlarged');
  await press(4);
  await page.waitForFunction(()=>window.__rescueHouse.story().equipment==='phone'&&document.querySelector('#pad-use-hint span').textContent==='Abrir teléfono');
  // Contextual action geometry: the square glyph must not cover the label.
  await page.evaluate(()=>window.__rescueHouse.interactWith('media-flashlight',false));
  await page.waitForFunction(()=>window.__rescueHouse.snapshot().target==='media-flashlight'&&!document.querySelector('#lab-interact').disabled);
  const action=await page.locator('#lab-interact').evaluate(el=>{
   const a=el.querySelector('kbd').getBoundingClientRect(),b=el.querySelector('small').getBoundingClientRect();
   return {separated:a.right<=b.left,font:parseFloat(getComputedStyle(el.querySelector('small')).fontSize),glyph:a.width};
  });
  assert(action.separated&&action.font>=15&&action.glyph>=24,JSON.stringify(action));
  await press(2);
  await page.waitForFunction(()=>window.__rescueHouse.story().equipment==='flashlight'&&document.querySelector('#pad-use-hint span').textContent==='Apagar linterna');
  await press(3);
  await page.waitForFunction(()=>!window.__rescueHouse.snapshot().flashlight&&document.querySelector('#pad-use-hint span').textContent==='Encender linterna');
  await press(3);
  await page.waitForFunction(()=>window.__rescueHouse.snapshot().flashlight);
  await press(4);
  await page.waitForFunction(()=>window.__rescueHouse.story().equipment==='empty');
  // Bathroom hint and the actual D-pad emote menu.
  await page.evaluate(()=>window.__rescueHouse.setPose({x:8.35,y:0,z:5.55,yaw:Math.PI/2,pitch:0}));
  await page.locator('#pad-emote-hint').waitFor({state:'visible'});
  await press(12);
  await page.waitForFunction(()=>!document.querySelector('#house-emotes').hidden&&!!document.querySelector('#house-emotes [data-pad-selected=true]'));
  await press(1);
  await page.waitForFunction(()=>document.querySelector('#house-emotes').hidden);
  // Play all chromatic notes through a linear controller selection, not
  // spatial DOM guessing between the staggered white/black keys.
  await page.evaluate(()=>window.__rescueHouse.interactWith('piano',false));
  await page.waitForFunction(()=>window.__rescueHouse.snapshot().target==='piano'&&!document.querySelector('#lab-interact').disabled);
  await press(2);
  await page.waitForFunction(()=>document.querySelector('[data-piano-mode=free]')&&document.querySelector('[data-act="piano:0"][data-pad-selected=true]'));
  await page.locator('.piano-pad-help').waitFor({state:'visible'});
  await press(15);
  await page.waitForFunction(()=>document.querySelector('[data-act="piano:1"][data-pad-selected=true]'));
  await page.evaluate(()=>{
   const key=document.querySelector('[data-act="piano:1"]');window.padPianoPlayed=false;
   const observer=new MutationObserver(records=>{if(records.some(r=>r.oldValue?.includes('pressed'))||key.classList.contains('pressed')){window.padPianoPlayed=true;observer.disconnect();}});
   observer.observe(key,{attributes:true,attributeFilter:['class'],attributeOldValue:true});
  });
  await press(0);
  await page.waitForFunction(()=>window.padPianoPlayed);
  await press(4);await page.waitForFunction(()=>document.querySelector('[data-act="piano:0"][data-pad-selected=true]'));
  await press(4);await page.waitForFunction(()=>document.querySelector('[data-act="piano:12"][data-pad-selected=true]'));
  await press(1);
  await page.waitForFunction(()=>!document.querySelector('.house-piano-dialog'));
  console.log('PASS controller empty hands, HUD geometry, contextual triangle, bathroom emotes and chromatic piano');
  // Exercise the real PianoSession with the authored score, real DOM and a
  // deterministic time source. This avoids SwiftShader timing variability.
  const qte=await page.evaluate(async()=>{
   const {PianoSession}=await import('/src/lab/piano-session.js');
   const {pianoKeyboard,PIANO_INTRO}=await import('/src/lab/piano-recital.js');
   const {qteButton}=await import('/src/lab/piano-qte.js');
   const dialog=document.createElement('section');
   dialog.innerHTML='<div class="piano-score"></div><span class="piano-page-label"></span><div class="piano-time"><i></i></div><div class="piano-keys">'+pianoKeyboard()+'</div><output class="piano-result"></output><div class="piano-qte"><span data-qte-count></span><div data-qte-notes></div><span data-qte-status></span></div><button data-act="close">Close</button>';
   document.body.append(dialog);
   const object={scorePlaced:true,solved:false,keys:Array.from({length:13},()=>({y:0})),keyHeights:Array(13).fill(0),keyLights:Array.from({length:13},()=>({y:0})),scoreDots:Array.from({length:7},()=>({y:0,z:0})),scoreLight:{},floor:0};
   const played=[];let segment=false;const sound={stopPiano(){},piano(note){played.push(note)},pianoSegment(){segment=true}};
   try{
    const session=new PianoSession(object,dialog,sound,()=>{});
    session.tick(0);session.setControllerMode(true);
    session.press(PIANO_INTRO[0][1],0);const blocked=session.index===0;
    session.pressQte(qteButton(0),10);const early=session.index===0;
    session.pressQte((qteButton(0)+1)%4,Math.round(session.qteState().target*1000));const wrong=session.index===0;
    for(let i=0;i<PIANO_INTRO.length;i++){
     const target=session.qteState().target;session.pressQte(qteButton(i),Math.round(target*1000));
     if(i<PIANO_INTRO.length-1&&session.index!==i+1)throw Error('QTE did not advance at note '+i);
    }
    return {blocked,early,wrong,performed:session.mode==='performance'&&segment,played,expected:PIANO_INTRO.map(n=>n[1])};
   }finally{dialog.remove();}
  });
  assert(qte.blocked&&qte.early&&qte.wrong&&qte.performed,JSON.stringify(qte));
  assert.deepEqual(qte.played,qte.expected);
  console.log('PASS score QTE rejects early/wrong/direct note input, plays original score and triggers recital');
  const original=await page.evaluate(()=>window.__rescueHouse.postprocessing.settings());
  assert.equal(original.presetId,'A00');assert.equal(original.enabled,false);
  await page.evaluate(async()=>{
   const {preset}=await import('/src/lab/postprocessing/presets.js');
   window.__rescueHouse.postprocessing.apply(preset('A07'));
  });
  await page.waitForFunction(()=>{const d=window.__rescueHouse.postprocessing.diagnostics();return d.active&&d.passes>=2&&!d.error;},null,{timeout:60000});
  const capture=await page.evaluate(()=>window.__rescueHouse.postprocessing.capture());
  assert(capture.startsWith('data:image/png;base64,'));
  await page.evaluate(()=>window.__rescueHouse.postprocessing.reset());
  await page.waitForFunction(()=>{const d=window.__rescueHouse.postprocessing.diagnostics();return !d.active&&d.passes===0&&!d.error;});
  console.log('PASS postprocessing Original, actual mobile preset rendering, capture and return to Original');
  // Verify spatial focus, disabled buttons, repeat timing, and restoration
  // after a real DOM reconstruction independently of frame/render timing.
  const results=await page.evaluate(async()=>{
   const {createHouseMenu}=await import('/src/lab/gamepad-menu.js');
   const menu=createHouseMenu(),scope=document.createElement('section');document.body.append(scope);
   scope.style.cssText='position:fixed;top:20px;left:20px;z-index:9999;display:grid;grid-template-columns:100px 100px;gap:10px';
   const html='<button data-act="a">A</button><button data-act="b">B</button><button data-act="c">C</button><button data-act="d" disabled>D</button>';
   scope.innerHTML=html;
   const neutral={moveX:0,moveY:0,pressed:Array(17).fill(false),buttons:Array(17).fill(false)};
   const pad=(i)=>({...neutral,pressed:neutral.pressed.map((v,j)=>j===i)});
   const active=()=>document.activeElement.dataset.act;
   try{
    menu.step(scope,neutral,{now:0});const initial=active()==='a';
    menu.step(scope,pad(15),{now:1});const right=active()==='b';
    scope.innerHTML=html;menu.step(scope,neutral,{now:2});const restored=active()==='b';
    menu.step(scope,{...neutral,moveX:-.9},{now:3});const left=active()==='a';
    menu.step(scope,neutral,{now:4});
    menu.step(scope,pad(13),{now:5});const down=active()==='c';
    let count=0;scope.querySelector('[data-act=c]').onclick=()=>count++;
    menu.step(scope,pad(0),{now:6});const activated=count===1;
    menu.clear();const cleared=!scope.querySelector('[data-pad-selected]');
    return {initial,right,restored,left,down,activated,cleared};
   }finally{scope.remove();}
  });
  assert(Object.values(results).every(Boolean),JSON.stringify(results));
  assert.deepEqual(errors,[]);
  await page.evaluate(()=>window.stopHouse());console.log('PASS gamepad HUD, inventory, phone, spatial focus and redraw');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
