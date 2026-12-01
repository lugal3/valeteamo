// Environmental playthrough: the DEV hook only finds reachable camera poses.
// Every gameplay action below goes through the real input controller.
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const server=await(await import('vite')).createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0},plugins:[{name:'environment-browser',configureServer(s){s.middlewares.use((req,res,next)=>{if(req.url!='/__environment')return next();res.setHeader('Content-Type','text/html');res.end('<html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body><button id="launch">Entrar</button><script type="module">import {launchHouse} from "/src/lab/house.js";document.querySelector("#launch").onclick=()=>{window.stopHouse=launchHouse(()=>{},"ground",{demo:true,trial:true,initialMuted:true});};</script></body></html>');});}}]});
 await server.listen();let browser,page;
 const errors=[],dir=process.env.ENVIRONMENT_QA_DIR||'artifacts/environment';
 fs.mkdirSync(dir,{recursive:true});
 try{
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.testPad={id:'QA Standard Controller',mapping:'standard',connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
   window.padEpoch=0;window.padSeen=-1;window.padEnabled=false;
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{window.padSeen=window.padEpoch;return window.padEnabled?[window.testPad]:[];}});
  });
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__environment');
  await page.click('#launch');await page.click('[data-act=start]');
  await page.waitForFunction(()=>window.__rescueHouse&&!window.__rescueHouse.snapshot().paused,undefined,{timeout:45000});
  const env=()=>page.evaluate(()=>window.__rescueHouse.environment());
  const prop=id=>page.evaluate(id=>window.__rescueHouse.noiseProps().find(p=>p.id===id),id);
  const wait=(expr,arg)=>page.waitForFunction(expr,arg,{timeout:45000});
  const frame=async()=>{const n=(await env()).frame;await wait(n=>window.__rescueHouse.environment().frame>n,n);};
  const aim=async id=>{await page.evaluate(id=>window.__rescueHouse.interactWith(id,false),id);await wait(id=>window.__rescueHouse.snapshot().target===id,id);};
  const key=async k=>{if(k==='e')await wait(()=>window.__rescueHouse.environment().interactionAge>=270);await page.keyboard.press(k);await frame();};
  const aimPlacement=async kind=>{await page.evaluate(kind=>window.__rescueHouse.aimEnvironmentalPlacement(kind),kind);await frame();};
  const capture=async name=>{await page.screenshot({path:dir+'/'+name+'.png'});};
  const held=async id=>wait(id=>window.__rescueHouse.environment().held===id,id);
  const sampled=async (button,down)=>{
   const epoch=await page.evaluate(({button,down})=>{window.padEnabled=true;window.testPad.buttons[button]={pressed:down,value:Number(down)};return ++window.padEpoch;},{button,down});
   await wait(e=>window.padSeen===e,epoch);await frame();
  };
  const press=async b=>{await sampled(b,true);await sampled(b,false);};
  // Keyboard: switch animation with an equipped flashlight, no lost equipment.
  await aim('media-flashlight');await key('e');
  await wait(()=>window.__rescueHouse.story().equipment==='flashlight');
  await aim('switch-cocina');assert((await env()).power,'House supply must be on for switch test');const lights=await page.evaluate(()=>window.__rescueHouse.amenities().lights);
  await key('e');await wait(before=>JSON.stringify(window.__rescueHouse.amenities().lights)!==JSON.stringify(before),lights);
  assert.equal(await page.evaluate(()=>window.__rescueHouse.story().equipment),'flashlight');
  console.log('PASS environmental switch with equipped flashlight');
  // Fridge: food is concealed until opened, then can be picked and replaced.
  assert((await prop('noise-food-apple')).concealed);
  await aim('fridge');await key('e');await wait(()=>window.__rescueHouse.environment().fridge>.98);
  await aim('noise-food-apple');await key('e');await held('noise-food-apple');await capture('01-food-held');
  assert.equal((await prop('noise-food-apple')).fridgeSlot,null);
  await aimPlacement('fridge');await key('f');await held(null);
  await wait(()=>!!window.__rescueHouse.noiseProps().find(p=>p.id==='noise-food-apple').fridgeSlot);
  console.log('PASS environmental fridge pickup and storage');
  // Glass: place under faucet with contextual drop, then turn tap on.
  await aim('noise-glass-kitchen');await key('e');await held('noise-glass-kitchen');
  await aimPlacement('tap');await key('f');await held(null);
  await aim('kitchen-tap');await key('e');await wait(()=>window.__rescueHouse.environment().taps.find(t=>t.id==='kitchen-tap').on);
  await wait(()=>window.__rescueHouse.noiseProps().find(p=>p.id==='noise-glass-kitchen').waterAmount>.2);
  await capture('02-water-fill');await key('e');
  console.log('PASS environmental glass placement and filling');
  // Mando: charge while holding, disconnect cancels without releasing it.
  await aim('noise-can-kitchen');await sampled(2,false);await press(2);await held('noise-can-kitchen');
  await sampled(7,true);await wait(()=>window.__rescueHouse.environment().charging==='pad');
  await page.evaluate(()=>{window.padEnabled=false;});await wait(()=>window.__rescueHouse.environment().charging===null);
  assert.equal((await env()).held,'noise-can-kitchen');
  await sampled(7,false);await sampled(7,true);await wait(()=>window.__rescueHouse.environment().charging==='pad');await sampled(7,false);await held(null);
  console.log('PASS environmental gamepad throw and disconnect cancellation');
  // Touch: cancellation does not throw. Another input may safely release.
  await aim('noise-cup-study');await page.keyboard.press('e');await held('noise-cup-study');
  // Enter touch mode with a real trusted touch before interacting with the touch-only button.
  await page.evaluate(()=>{window.padEnabled=false;});
  await page.touchscreen.tap(420,70);
  await page.locator('#lab-charge-throw').waitFor({state:'visible',timeout:45000});
  const charge=await page.locator('#lab-charge-throw').boundingBox();
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:charge.x+charge.width/2,y:charge.y+charge.height/2,id:91}]});
  await wait(()=>window.__rescueHouse.environment().charging==='touch');
  await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
  await cdp.detach();
  await wait(()=>window.__rescueHouse.environment().charging===null);assert.equal((await env()).held,'noise-cup-study');
  await key('f');await held(null);assert.equal((await env()).chargePointer,null);
  console.log('PASS environmental touch charge cancellation');
  // Curtain through contextual interaction.
  const curtains=(await env()).curtains;
  assert.equal(curtains.length,15);assert(curtains.every(c=>!c.open&&c.amount===0));
  const curtain=curtains[0];await aim(curtain.id);await capture('03-curtain-closed');
  await key('e');
  await wait(id=>window.__rescueHouse.environment().curtains.find(x=>x.id===id).amount===1,curtain.id);await capture('04-window-boards-revealed');
  await aim(curtain.id);await key('e');
  await wait(id=>window.__rescueHouse.environment().curtains.find(x=>x.id===id).amount===0,curtain.id);await capture('05-curtain-closed-again');
  console.log('PASS closed curtains, contextual reveal and repeatable closure');
  assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>window.__rescueHouse.snapshot().graphicsError),null);
  console.log('PASS environmental browser playthrough');
 }catch(e){if(page){console.error('ENVIRONMENT_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({environment:window.__rescueHouse?.environment(),props:window.__rescueHouse?.noiseProps(),snapshot:window.__rescueHouse?.snapshot(),dialog:document.querySelector('#lab-dialog')?.innerText})).catch(()=>null)),errors);await page.screenshot({path:dir+'/failure.png'}).catch(()=>{});}throw e;}
 finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
