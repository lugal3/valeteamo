const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const server=await(await import('vite')).createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0},plugins:[{name:'quick-house-smoke',configureServer(s){s.middlewares.use((req,res,next)=>{if(req.url!='/__quick-house')return next();res.setHeader('Content-Type','text/html');res.end('<html><body><button id="launch">Entrar</button><script type="module">import {launchHouse} from "/src/lab/house.js";document.querySelector("#launch").onclick=()=>{window.stopHouse=launchHouse(()=>{},"ground",{demo:true,trial:true});};</script></body></html>');});}}]});
 await server.listen();let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
  page.on('console',m=>{if(m.type()==='error')console.error('BROWSER',m.text());});
  page.on('pageerror',e=>errors.push(e.message));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__quick-house');
  await page.click('#launch');await page.click('[data-act=start]');
  await page.waitForFunction(()=>window.__rescueHouse&&!window.__rescueHouse.snapshot().paused,{},{timeout:45000});
  await page.evaluate(()=>window.__rescueHouse.setPose({x:6,y:0,z:8,yaw:0,pitch:0}));
  const startFrames=await page.evaluate(()=>window.__rescueHouse.snapshot().renderedFrames);
  try{
   await page.waitForFunction(start=>{const s=window.__rescueHouse.snapshot();return !!s.graphicsError||s.renderedFrames>=start+3;},startFrames,{timeout:45000});
  }catch(e){console.error('STARTUP_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({snapshot:window.__rescueHouse?.snapshot(),dialog:document.querySelector('#lab-dialog')?.innerText}))),errors);throw e;}
  const rendered=await page.evaluate(()=>window.__rescueHouse.snapshot());
  assert.equal(rendered.graphicsError,null,'No captured graphics failure: '+JSON.stringify(rendered.graphicsError));
  assert(rendered.renderedFrames>=startFrames+3,'Three real gameplay frames rendered');
  assert(!rendered.paused,'Gameplay remains active');
  await page.waitForTimeout(2000);
  assert.equal(await page.locator('#lab3d canvas').count(),1);
  assert.deepEqual(errors,[],'No runtime errors during real 3D startup');
  console.log('PASS real 3D startup');
  // Only aim via the existing DEV helper; activate with real keyboard input.
  for(const [id,line] of [['study-books','¿Por qué alguien tendría tantas cosas sobre Louis? Esto empieza a parecerme extraño…'],['oven','Con todo esto del rescate, hasta se me olvidó comer algo.']]){
   await page.evaluate(id=>window.__rescueHouse.interactWith(id,false),id);
   await page.waitForFunction(id=>window.__rescueHouse.snapshot().target===id,id,{timeout:45000});
   assert.notEqual(await page.locator('#kitty-dialog span').textContent(),line,'Aiming alone must not trigger the object dialogue');
   await page.keyboard.press('e');
   await page.waitForFunction(line=>{const el=document.querySelector('#kitty-dialog');return !el.hidden&&el.lastElementChild.textContent===line;},line,{timeout:45000});
   assert.equal((await page.evaluate(()=>window.__rescueHouse.snapshot())).paused,false,'The object dialogue must not pause the house');
  }
  assert.deepEqual(errors,[],'No runtime errors during object interactions');
  console.log('PASS real object dialogues: explicit interaction, correct text, nonblocking');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
