const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const server=await(await import('vite')).createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0},plugins:[{name:'quick-house-smoke',configureServer(s){s.middlewares.use((req,res,next)=>{if(req.url!='/__quick-house')return next();res.setHeader('Content-Type','text/html');res.end('<html><body><button id="launch">Entrar</button><script type="module">import {launchHouse} from "/src/lab/house.js";document.querySelector("#launch").onclick=()=>{window.stopHouse=launchHouse(()=>{},"ground",{demo:true,trial:true});};</script></body></html>');});}}]});
 await server.listen();let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__quick-house');
  await page.click('#launch');await page.click('[data-act=start]');
  await page.waitForFunction(()=>window.__rescueHouse&&!window.__rescueHouse.snapshot().paused,{},{timeout:45000});
  await page.evaluate(()=>window.__rescueHouse.setPose({x:6,y:0,z:8,yaw:0,pitch:0}));
  await page.waitForFunction(()=>window.__rescueHouse.snapshot().fps>0,{},{timeout:45000});
  await page.waitForTimeout(2000);
  assert.equal(await page.locator('#lab3d canvas').count(),1);
  assert.deepEqual(errors,[],'No runtime errors during real 3D startup');
  console.log('PASS real 3D startup');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
