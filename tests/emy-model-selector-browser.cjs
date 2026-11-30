const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{chromium,webkit}=require('playwright');
(async()=>{
 const server=await(await import('vite')).createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0},plugins:[{name:'emy-model-phone-qa',configureServer(s){s.middlewares.use((req,res,next)=>{
  if(req.url!='/__emy-model-phone')return next();
  res.setHeader('Content-Type','text/html;charset=utf-8');
  res.end('<!doctype html><html><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><body><script type="module">import {launchHouse} from "/src/lab/house.js";window.closeHouse=launchHouse(()=>{},"ground",{demo:true,checkpointStore:{checkpoint:{version:2,stage:"explore",picked:[],ventOpen:false,powered:true,emy:{stage:"following",x:5.1,y:0,z:10.65,yaw:3.14159}},save(value){window.lastSave=value;}}});</script></body></html>');
 });}}]});
 let browser;
 const output=process.env.EMY_MODEL_QA_DIR||'artifacts/emy-model-selector';
 try{
  await server.listen();
  const engine=process.env.EMY_MODEL_ENGINE==='webkit'?webkit:chromium,mobile=process.env.EMY_MODEL_VIEWPORT!=='desktop';
  browser=await engine.launch({headless:true,args:engine===chromium?['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]});
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',deviceScaleFactor:1});
  page.setDefaultTimeout(45000);const errors=[];
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('console',e=>{if(e.type()==='error'&&/shader|WebGL/i.test(e.text()))errors.push(e.text());if(e.type()==='warning'&&/Emy model selector/i.test(e.text()))console.log('SELECTOR_WARNING',e.text());});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__emy-model-phone');
  await page.waitForFunction(()=>!!window.__rescueHouse&&document.querySelector('#lab-canvas')?.width>300);
  if(await page.locator('#lab-dialog [data-act=start]').isVisible())await page.locator('#lab-dialog [data-act=start]').click();
  await page.waitForFunction(()=>!window.__rescueHouse.snapshot().paused&&window.__rescueHouse.emyModel().ready);
  await fs.mkdir(output,{recursive:true});
  const state=()=>page.evaluate(()=>window.__rescueHouse.emyModel());
  const snap=()=>page.evaluate(()=>({puzzle:window.__rescueHouse.snapshot().puzzle,position:window.__rescueHouse.snapshot().position,stage:window.__rescueHouse.emy().companion}));
  assert.equal((await state()).id,'original','original starts as the only active representation');
  const open=async()=>{
   await page.locator('[data-equip=phone]').click();
   await page.waitForFunction(()=>window.__rescueHouse.story().equipment==='phone');
   await page.locator('#house-use-phone').click();
   await page.waitForFunction(()=>window.__rescueHouse.story().phoneOpen);
   if(!(await page.locator('[data-app=emy]').isVisible()))await page.locator('button[data-home-page="1"]').click();
   await page.locator('[data-app=emy]').click();
  };
  await open();
  const before=await snap();
  assert.equal(before.stage,'following');
  const select=async id=>{
   const previous=(await state()).id;
   await page.locator('[data-emy-model="'+id+'"]').click();
   assert.equal((await state()).id,previous,'preview does not apply');
   if(previous!==id)await page.locator('[data-emy-apply]').click();
   try{await page.waitForFunction(id=>{const m=window.__rescueHouse.emyModel();return m.id===id&&m.grey===id&&m.selected===id&&m.phone===id&&m.ready&&!m.failed&&document.querySelector('[data-emy-model="'+id+'"]')?.getAttribute('aria-pressed')==='true';},id);}
   catch(error){console.error('EMY_SWITCH_DIAGNOSTIC',JSON.stringify({requested:id,state:await state(),status:await page.locator('.phone-emy-models [role=status]').textContent().catch(()=>null),errors}));await page.screenshot({path:path.join(output,'failed-'+id+'.png')});throw error;}
   const actual=await state(),after=await snap();
   assert.equal(actual.neural,id!=='original');assert(actual.vertices<=65530);
   assert.equal(after.stage,before.stage,'companion stage preserved');
   assert.deepEqual(after.puzzle,before.puzzle,'puzzle state preserved');
   assert(Math.hypot(after.position.x-before.position.x,after.position.z-before.position.z)<.05,'no player teleport');
   await page.screenshot({path:path.join(output,id+'.png')});
   console.log('PASS',id,JSON.stringify(actual));
  };
  await select('polish');
  await page.locator('[data-emy-preview=full]').click();
  await page.locator('.emy-full-view canvas').waitFor({state:'visible'});
  await page.locator('[data-emy-preview=plus]').click();
  assert.equal((await state()).id,'polish');
  await page.locator('[data-emy-preview=back]').click();
  await page.locator('.emy-full-view').waitFor({state:'detached'});
  // Deliberate download failure, before the corrected atlas has been cached.
  const bad=/\/emy-variants\/corrected\/assets\/emy\/neural-coat\.png(?:\?.*)?$/;
  await page.route(bad,route=>route.abort());
  await page.locator('[data-emy-model=corrected]').click();
  await page.locator('[data-emy-apply]').click();
  await page.waitForFunction(()=>document.querySelector('.phone-emy-models [role=status]')?.textContent.includes('Se conserva el anterior'));
  assert.equal((await state()).id,'polish','failed load retains previous representation');
  await page.unroute(bad);
  await select('corrected');
  await select('original');
  await select('corrected');
  await select('polish');
  await select('original');
  await page.locator('.phone-shell header [data-app=close]').click();
  await page.waitForFunction(()=>!window.__rescueHouse.story().phoneOpen);
  assert.equal((await state()).id,'original');
  await page.evaluate(()=>window.closeHouse());
  assert.deepEqual(errors,[],'No runtime or shader errors');
  console.log('PASS phone selector and failed download rollback');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
