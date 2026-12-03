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
  const exit=async()=>{
   const game=page.locator('#lab3d'),button=page.locator('#lab-dialog [data-act=exit]');
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>!document.pointerLockElement);
   if(await game.count()){
    // Escape first releases pointer lock on some browsers. Only send the
    // second Escape when the pause/exit action has not appeared yet.
    if(!await button.isVisible()){await page.keyboard.press('Escape');await button.waitFor({state:'visible'});}
    // Exit synchronously unmounts the current house. Dispatch the native
    // button click directly so Playwright cannot retarget a detached
    // locator to a similarly named button in the next LP screen.
    await button.evaluate(el=>el.click());
    await game.waitFor({state:'detached'});
   }
   await page.locator('[data-admin-panel=lp]').waitFor();
  };
  await start('v5-matcha');
  await wait(()=>{const m=window.__rescueHouse.emyModel();return m.id==='mega'&&m.selected==='mega'&&m.phone==='mega'&&m.ready&&!m.failed;});
  await wait(()=>window.__rescueHouse.story().pursuer.mode==='matcha-ko');
  const firstRemaining=(await page.evaluate(()=>window.__rescueHouse.matcha())).remaining;
  assert(firstRemaining>400&&firstRemaining<=420,'First special counter preserves the active seven-minute effect');
  await wait(()=>{const p=window.__rescueHouse.story().pursuer;return p.mode==='matcha-ko'&&p.matchaAge>=1.56;});
  const actor=await page.evaluate(()=>window.__rescueHouse.story().pursuer);
  assert([actor.x,actor.y,actor.z].every(Number.isFinite));assert(!actor.caught);assert(!actor.recoveryQuarantined);
  const landedRemaining=(await page.evaluate(()=>window.__rescueHouse.matcha())).remaining;
  assert(landedRemaining>0&&landedRemaining<=firstRemaining,'Landing does not consume or renew the remaining effect');
  await shot('matcha-landed');await exit();assert.deepEqual(await keys(),baseline);
  console.log('PASS V5 LP real counter, landing, pause and trial isolation');
  await start('v5-look');
  await wait(()=>window.__rescueHouse.emyModel().id==='mega'&&window.__rescueHouse.emyModel().ready&&window.__rescueHouse.postprocessing.diagnostics().active);
  assert.equal(await page.evaluate(()=>window.__rescueHouse.postprocessing.settings().presetId),'A05');
  assert((await page.evaluate(()=>window.__rescueHouse.amenities().lights)).includes('salon'));
  await shot('onirico');await page.keyboard.press('Escape');
  const brightness=page.getByRole('slider',{name:'Brillo de la casa'});
  assert.equal(await brightness.inputValue(),'135','New default brightness');
  await brightness.focus();await brightness.press('Home');
  assert.equal(await brightness.inputValue(),'100');
  await page.getByRole('button',{name:'Continuar',exact:true}).click();
  await shot('onirico-brillo-min');
  await page.keyboard.press('Escape');await brightness.focus();await brightness.press('End');
  assert.equal(await brightness.inputValue(),'175');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('valeteamo-house-camera-v4')).brightness),175);
  await page.getByRole('button',{name:'Terror A02',exact:true}).click();
  await wait(()=>window.__rescueHouse.postprocessing.settings().presetId==='A02'&&window.__rescueHouse.postprocessing.diagnostics().active);
  assert.equal(await page.evaluate(()=>window.__rescueHouse.emyModel().id),'mega');
  await shot('terror-brillo-max');
  await page.keyboard.press('Escape');await brightness.focus();await brightness.press('Home');
  for(let i=0;i<7;i++)await brightness.press('ArrowRight');
  assert.equal(await brightness.inputValue(),'135');
  await page.getByRole('button',{name:'Continuar',exact:true}).click();
  await shot('terror-brillo-default');await exit();assert.deepEqual(await keys(),baseline);assert.deepEqual(errors,[]);
  console.log('PASS V5 LP real Mega Emi, both profiles and compositor active');
 }catch(e){if(page)console.error('V5_LP_DIAGNOSTIC',await page.evaluate(()=>({body:document.body.innerText.slice(0,1000),story:window.__rescueHouse?.story(),model:window.__rescueHouse?.emyModel(),graphics:window.__rescueHouse?.postprocessing.diagnostics()})).catch(()=>null));throw e;}
 finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
