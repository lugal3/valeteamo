const assert=require('node:assert/strict'),fs=require('node:fs/promises'),{chromium}=require('playwright');
(async()=>{
 const server=await(await import('vite')).createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0}});
 let browser,page;
 try{
  await server.listen();browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:{width:960,height:540},hasTouch:true,reducedMotion:'reduce'});page.setDefaultTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-02T15:00:00Z'));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/');
  await page.getByRole('button',{name:'Administración'}).click();
  await page.getByLabel('Código de acceso').fill('LP');
  await page.getByRole('dialog',{name:'Administración'}).getByRole('button',{name:'Entrar'}).click();
  const keys=()=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>/valeteamo-(slot-|rescue-v2|prologue|album-v1)/.test(k)).map(k=>[k,localStorage.getItem(k)])));
  const baseline=await keys();
  const wait=(fn)=>page.waitForFunction(fn,null,{timeout:120000,polling:250});
  const shot=async name=>{await fs.mkdir('artifacts/v5',{recursive:true});await page.screenshot({path:'artifacts/v5/'+name+'.png',timeout:10000}).catch(()=>{});};
  const start=async id=>{await page.locator('[data-trial-id="'+id+'"]').click();await page.locator('#lab-dialog [data-act=start]').click();await wait(()=>!!window.__rescueHouse);};
  const exit=async()=>{await page.keyboard.press('Escape');await page.locator('#lab-dialog [data-act=exit]').click();await page.locator('#lab3d').waitFor({state:'detached'});await page.locator('[data-admin-panel=lp]').waitFor();};
  await start('v5-matcha');
  await wait(()=>{const m=window.__rescueHouse.emyModel();return m.id==='mega'&&m.selected==='mega'&&m.phone==='mega'&&m.ready&&!m.failed;});
  await wait(()=>window.__rescueHouse.story().pursuer.mode==='matcha-ko');
  assert((await page.evaluate(()=>window.__rescueHouse.matcha())).remaining>0);
  await wait(()=>{const p=window.__rescueHouse.story().pursuer;return p.mode==='matcha-ko'&&p.matchaAge>=1.56;});
  const actor=await page.evaluate(()=>window.__rescueHouse.story().pursuer);
  assert([actor.x,actor.y,actor.z].every(Number.isFinite));assert(!actor.caught);assert(!actor.recoveryQuarantined);
  await shot('matcha-landed');await exit();assert.deepEqual(await keys(),baseline);
  console.log('PASS V5 LP real counter, landing, pause and trial isolation');
  await start('v5-look');
  await wait(()=>window.__rescueHouse.emyModel().id==='mega'&&window.__rescueHouse.emyModel().ready&&window.__rescueHouse.postprocessing.diagnostics().active);
  assert.equal(await page.evaluate(()=>window.__rescueHouse.postprocessing.settings().presetId),'A05');
  assert((await page.evaluate(()=>window.__rescueHouse.amenities().lights)).includes('salon'));
  await shot('onirico');await page.keyboard.press('Escape');await page.getByRole('button',{name:'Terror A02',exact:true}).click();
  await wait(()=>window.__rescueHouse.postprocessing.settings().presetId==='A02'&&window.__rescueHouse.postprocessing.diagnostics().active);
  assert.equal(await page.evaluate(()=>window.__rescueHouse.emyModel().id),'mega');
  await shot('terror');await exit();assert.deepEqual(await keys(),baseline);assert.deepEqual(errors,[]);
  console.log('PASS V5 LP real Mega Emi, both profiles and compositor active');
 }catch(e){if(page)console.error('V5_LP_DIAGNOSTIC',await page.evaluate(()=>({body:document.body.innerText.slice(0,1000),story:window.__rescueHouse?.story(),model:window.__rescueHouse?.emyModel(),graphics:window.__rescueHouse?.postprocessing.diagnostics()})).catch(()=>null));throw e;}
 finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
