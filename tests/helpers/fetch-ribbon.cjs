module.exports=async page=>{
 const use=id=>page.evaluate(id=>window.__rescueHouse.interactWith(id),id);
 // Poll the real suspension state from Node instead of scheduling an in-page
 // waitForFunction on a saturated software-WebGL event loop. No game time,
 // flags or puzzle state are changed by this helper.
 const waitActive=async(timeout=120000)=>{
  const deadline=Date.now()+timeout;
  let state;
  do{
   state=await page.evaluate(()=>{const api=window.__rescueHouse;return api?{paused:api.snapshot().paused,vent:api.vent()}:null;});
   if(state&&!state.paused)return;
   await new Promise(resolve=>setTimeout(resolve,250));
  }while(Date.now()<deadline);
  throw Error('House did not become active: '+JSON.stringify(state));
 };
 if(await page.evaluate(()=>window.__rescueHouse.emy().companion==='waiting')){
  try{
   await waitActive();
   await use('salon');
   // Entrance may be interrupted by a real pause dialog or loss of browser
   // focus. Resume through the visible UI, never by mutating simulation flags.
   await page.bringToFront();
   const resume=page.locator('#lab-dialog [data-act=resume]');
   if(await resume.isVisible())await resume.click();
   // The entrance advances using capped simulation deltas, not wall time.
   // Sparse Node-side polling avoids adding RAF work to software WebGL.
   // Require genuine progress and completion, not a modified game clock.
   const deadline=Date.now()+360000;
   let lastAge=-1,lastProgress=Date.now();
   while(true){
    const state=await page.evaluate(()=>{const api=window.__rescueHouse;return api?{emy:api.emy(),suspended:api.vent().suspended}:null;});
    if(!state)throw Error('House closed during Emy entrance');
    if(state.emy.companion==='following')break;
    if(state.emy.companion!=='entrance')throw Error('Unexpected Emy entrance stage: '+state.emy.companion);
    if(Number.isFinite(state.emy.entrance)&&state.emy.entrance>lastAge){lastAge=state.emy.entrance;lastProgress=Date.now();}
    if(state.suspended&&await resume.isVisible())await resume.click();
    if(Date.now()>deadline||Date.now()-lastProgress>90000)
     throw Error('Emy entrance did not complete: '+JSON.stringify(state));
    await new Promise(resolve=>setTimeout(resolve,500));
   }
  }catch(error){console.log('RIBBON_ENTRANCE_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({emy:window.__rescueHouse.emy(),story:window.__rescueHouse.story(),snapshot:window.__rescueHouse.snapshot(),visibleOverlay:document.querySelector('.field-overlay:not([hidden])')?.textContent,dialog:document.querySelector('#lab-dialog')?.innerText,focused:document.hasFocus(),visibility:document.visibilityState}))));throw error;}
 }
 const studyOpen=await page.evaluate(()=>window.__rescueHouse.snapshot().doors.find(o=>o.id==='estudio').open);
 if(!studyOpen)await use('estudio');
 if(!await page.evaluate(()=>window.__rescueHouse.emy().ventOpen)){
  try{
   await waitActive();
   if(!await page.evaluate(()=>window.__rescueHouse.vent().toolOwned)){
    if(!await page.evaluate(()=>window.__rescueHouse.snapshot().drawer.amount===1))await use('drawer');
    await use('screwdriver');
   }
   const before=await page.evaluate(()=>window.__rescueHouse.vent());
   if(!before.unlatched&&!before.toolOwned)throw Error('Screwdriver pickup did not complete');
   // Production interact() automatically equips the required tool on aim.
   // Do not click a toggling slot while that same automatic equip can occur.
   if(!before.unlatched)await use('emy-vent');
   const started=await page.evaluate(()=>window.__rescueHouse.vent());
   if(!started.unlatched)throw Error('Vent interaction did not start: '+JSON.stringify(started));
   if(started.reduced&&started.amount!==1)throw Error('Reduced-motion grate must open immediately');
   await page.waitForFunction(()=>window.__rescueHouse.vent().amount===1,null,{timeout:120000,polling:250});
   const done=await page.evaluate(()=>window.__rescueHouse.vent());
   if(done.toolOwned)throw Error('Consumed screwdriver remains available');
  }catch(error){console.log('RIBBON_GRATE_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({vent:window.__rescueHouse.vent(),emy:window.__rescueHouse.emy(),story:window.__rescueHouse.story(),snapshot:window.__rescueHouse.snapshot()}))));throw error;}
 }
 await use('emy-vent');
 // The renderer caps simulation deltas to preserve collision accuracy.
 // Under software WebGL, 90 wall seconds may represent only 11 game seconds.
 // Keep an independent wall ceiling, and fail immediately for a real mission
 // failure or excessive simulated duration. Never alter the production clock.
 try{
  const started=await page.evaluate(()=>window.__rescueHouse.emy().fetch?.age);
  if(!Number.isFinite(started))throw Error('Ribbon mission did not start');
  const handle=await page.waitForFunction(started=>{
   const api=window.__rescueHouse;if(!api)return 'house-closed';
   if(api.snapshot().puzzle.key)return 'delivered';
   const emy=api.emy(),job=emy.fetch;
   if(!job||emy.companion!=='fetch')return 'mission-failed';
   if(job.age-started>75)return 'simulation-timeout';
   return false;
  },started,{timeout:360000,polling:500});
  const result=await handle.jsonValue();await handle.dispose();
  if(result!=='delivered')throw Error('Ribbon mission: '+result);
 }catch(error){console.log('RIBBON_FETCH_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({emy:window.__rescueHouse.emy(),story:window.__rescueHouse.story(),snapshot:window.__rescueHouse.snapshot()}))));throw error;}
 // The first-message tutorial legitimately hides the hotbar. Require the
 // inventory slot to exist, not that it is visible behind the phone overlay.
 await page.locator('.house-hotbar [data-equip=key]').waitFor({state:'attached'});
 return {puzzle:(await page.evaluate(()=>window.__rescueHouse.snapshot())).puzzle};
};
