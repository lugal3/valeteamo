const togglePhoneSettings=require('./helpers/toggle-phone-settings.cjs');
const passBirthdayCountdown=require('./helpers/pass-birthday-countdown.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),net=require('node:net'),{chromium}=require('playwright');
(async()=>{
 const folder=path.resolve(process.env.HOUSE_V5_QA_DIR||'docs/capturas/casa-v5');fs.mkdirSync(folder,{recursive:true});
 const reservation=net.createServer();await new Promise(r=>reservation.listen(0,'127.0.0.1',r));const port=reservation.address().port;await new Promise(r=>reservation.close(r));
 const server=await (await import('vite')).createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port,strictPort:true}});await server.listen();let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const errors=[],contexts=[],newContext=async video=>{
   const context=await browser.newContext({viewport:{width:960,height:540},hasTouch:true,isMobile:true,...(video?{recordVideo:{dir:folder,size:{width:960,height:540}}}:{})});contexts.push(context);
   await context.addInitScript(()=>{if(location.protocol==='http:'&&!localStorage.getItem('valeteamo-story-v1')){localStorage.setItem('valeteamo-story-v1',JSON.stringify({version:1,index:0,unlocked:0,character:'louis',muted:true,started:true,answers:{}}));localStorage.setItem('valeteamo-rescue-v2',JSON.stringify({version:2,phase:'trail',heart:true,abducted:true,trail:true,house:false,rescued:false}));}const Base=window.AudioContext;window.__qaContexts=[];window.AudioContext=class extends Base{constructor(...args){super(...args);this.analyser=this.createAnalyser();this.analyser.connect(this.destination);window.__qaContexts.push(this);}createGain(){const gain=super.createGain(),connect=gain.connect.bind(gain);gain.connect=(to,...args)=>connect(to===this.destination?this.analyser:to,...args);return gain;}};});return context;
  };
  const recordVideo=process.env.HOUSE_V5_QA_VIDEO==='1'||!process.env.CI;
  let context=await newContext(recordVideo),page=await context.newPage();page.on('pageerror',e=>errors.push(e.stack));
  const snap=()=>page.evaluate(()=>window.__rescueHouse.snapshot());
  const missingShots=[];
  // Capture through Chromium's compositor, not Playwright's font/animation
  // synchronization. A slow screenshot is evidence loss, not a gameplay pass
  // or failure: all functional assertions below remain mandatory.
  const shot=async name=>{
   let session,timer;
   try{
    session=await page.context().newCDPSession(page);
    const {data}=await Promise.race([session.send('Page.captureScreenshot',{format:'png',fromSurface:true}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('capture deadline')),10000);})]);
    assert(data.length>100);
    fs.writeFileSync(path.join(folder,name+'.png'),Buffer.from(data,'base64'));
   }catch(error){missingShots.push(name);console.warn('CAPTURE_UNAVAILABLE',name,String(error));}
   finally{clearTimeout(timer);if(session)void session.detach().catch(()=>{});}
  };
  const enter=async()=>{
   await page.clock.setFixedTime(new Date('2026-11-16T15:00:00Z'));
   await page.goto('http://127.0.0.1:'+port+'/');await passBirthdayCountdown(page);
   await page.locator('.playtest-menu[data-admin-panel="lp"]').waitFor();
   await page.locator('#lp-tres-d details').evaluateAll(groups=>groups.forEach(group=>{group.open=true;}));
   await page.getByRole('button',{name:/^Casa 3D(?:\s|·|$)/}).click();
   await page.locator('#lab-dialog [data-act="start"]').click();
  };
  const dismissMovement=async()=>{
   const guide=page.locator('.field-overlay:not([hidden])');
   await guide.getByRole('heading',{name:'Primeros pasos',exact:true}).waitFor({timeout:20000});
   await guide.locator('[data-field-close]').click();
   await page.waitForFunction(()=>!window.__rescueHouse.snapshot().paused);
  };
  console.log('V5: first checkpoint presents actual window climb, hands and pause');
  await enter();await page.waitForFunction(()=>window.__rescueHouse?.intro()?.elapsed>.9);
  await page.getByRole('button',{name:'Pausar entrada',exact:true}).click();await page.getByRole('dialog',{name:'Pausa',exact:true}).waitFor();const frozen=await page.evaluate(()=>window.__rescueHouse.intro());await shot('01-ventana-acercarse');await page.waitForTimeout(350);assert.deepEqual(await page.evaluate(()=>window.__rescueHouse.intro()),frozen,'Pause freezes camera, hands and sash');
  await page.keyboard.press('Escape');await page.waitForFunction(()=>window.__rescueHouse.snapshot().sound==='running');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));const blurred=await page.evaluate(()=>window.__rescueHouse.intro());await page.waitForTimeout(200);assert.deepEqual(await page.evaluate(()=>window.__rescueHouse.intro()),blurred);await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.waitForFunction(()=>window.__rescueHouse.snapshot().sound==='running');await page.waitForFunction(()=>window.__rescueHouse.intro()?.phase==='climb');const climbing=await page.evaluate(()=>window.__rescueHouse.intro());assert.equal(climbing.hands.length,2);assert(climbing.windowAmount>.95);await shot('02-ventana-trepar');
  await page.waitForFunction(()=>window.__rescueHouse.intro()?.phase==='land');await shot('03-ventana-aterrizar');await page.waitForFunction(()=>!window.__rescueHouse.snapshot().cinematic,null,{timeout:25000});await page.waitForTimeout(250);assert.deepEqual((await snap()).position,{x:2.2,y:0,z:11});await shot('04-ventana-dentro');await dismissMovement();
  await togglePhoneSettings(page);await page.locator('.lab-exit').click();await page.waitForFunction(()=>window.__qaContexts.every(c=>c.state==='closed'));const video=page.video();await context.close();if(video){await video.saveAs(path.join(folder,'entrada-por-ventana.webm'));const raw=await video.path();if(raw!==path.join(folder,'entrada-por-ventana.webm'))fs.unlinkSync(raw);}
  context=await newContext(false);page=await context.newPage();page.on('pageerror',e=>errors.push(e.stack));await page.emulateMedia({reducedMotion:'reduce'});await enter();await dismissMovement();assert.equal((await snap()).cinematic,false);assert.deepEqual((await snap()).position,{x:2.2,y:0,z:11});await page.emulateMedia({reducedMotion:'no-preference'});
  const protectedSaves=await page.evaluate(()=>({story:localStorage.getItem('valeteamo-story-v1'),rescue:localStorage.getItem('valeteamo-rescue-v2')}));
  const pose=async p=>{await page.evaluate(p=>window.__rescueHouse.setPose(p),p);await page.waitForTimeout(180);};
  const views=[['05-escalera-espacio',{x:12,y:0,z:10.9,yaw:Math.PI,pitch:.10}],['06-descansillo-superior',{x:12,y:3.15,z:4.1,yaw:0,pitch:-.30}],['07-escalera-lateral',{x:10.2,y:0,z:10.9,yaw:2.72,pitch:.12}],['08-bano',{x:8.1,y:0,z:6.2,yaw:Math.PI/2,pitch:-.35}],['09-cocina',{x:8.6,y:0,z:3.7,yaw:2.35,pitch:-.18}],['10-estudio',{x:3.65,y:0,z:3.6,yaw:-2.9,pitch:-.27}],['11-lectura',{x:3.7,y:3.15,z:10.8,yaw:-2.6,pitch:-.08}],['12-distribuidor',{x:8.7,y:3.15,z:8.5,yaw:Math.PI/2,pitch:-.15}],['13-sala',{x:3.85,y:0,z:10.8,yaw:-2.2,pitch:-.12}],['14-exterior',{x:18,y:0,z:20.5,yaw:-2.6,pitch:.22}]];
  for(const [name,p] of views){await pose(p);await shot(name);}
  console.log('V5: walking from hall across the bottom landing and both stair directions');
  await pose({x:6,y:0,z:10.7,yaw:0,pitch:0});await page.keyboard.down('d');await page.waitForFunction(()=>window.__rescueHouse.snapshot().position.x>11.9,null,{timeout:15000});await page.keyboard.up('d');const bottom=await snap();await pose({...bottom.position,yaw:Math.PI,pitch:0});await page.keyboard.down('w');await page.waitForFunction(()=>{const state=window.__rescueHouse.snapshot(),p=state.position;return p.y>3.10&&p.z<4.5&&state.animation.weight>.05&&state.animation.speed>.05;},null,{timeout:25000});await page.keyboard.up('w');await page.keyboard.down('s');await page.waitForFunction(()=>{const state=window.__rescueHouse.snapshot(),p=state.position;return p.y<.04&&p.z>10.4&&state.animation.weight>.05&&state.animation.speed>.05;},null,{timeout:25000});await page.keyboard.up('s');
  console.log('V5: bed posture and reliable stand-up recovery');
  await page.evaluate(()=>window.__rescueHouse.interactWith('bed'));
  await page.waitForFunction(()=>document.querySelector('#lab-interact')?.textContent.includes('Levantarse'),null,{timeout:7000});
  assert((await snap()).position.y>3.10,'Lying pose remains on the upper floor');
  await page.locator('#lab-canvas').focus();await page.keyboard.press('e');
  await page.waitForFunction(()=>{const p=window.__rescueHouse.snapshot().position,b=document.querySelector('#lab-interact');return p.y>3.10&&p.x>2.5&&p.z>2.3&&!b?.textContent.includes('Levantarse');},null,{timeout:7000});
  console.log('V5: independent atmosphere, exterior crickets, bathroom pipes, mute and cleanup');
  await togglePhoneSettings(page);for(const [key,value] of [['music','0'],['effects','0'],['ambient','.8']])await page.locator('#lab-camera-settings [data-setting="'+key+'"]').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));},value);await page.locator('#lab-camera-settings [data-setting="mute"]').uncheck();await togglePhoneSettings(page);
  await pose({x:5.9,y:0,z:16.5,yaw:Math.PI,pitch:0});await page.waitForFunction(()=>window.__rescueHouse.atmosphere().lastEvent==='cricket',null,{timeout:12000});
  const outside=await page.evaluate(()=>window.__rescueHouse.atmosphere());assert(outside.outdoor>.9&&outside.voices<=8&&outside.loops===3);
  const amplitude=()=>page.evaluate(()=>{const c=window.__qaContexts.at(-1),a=new Float32Array(c.analyser.fftSize);c.analyser.getFloatTimeDomainData(a);return Math.max(...a.map(Math.abs));});
  await page.waitForFunction(()=>{const c=window.__qaContexts.at(-1),a=new Float32Array(c.analyser.fftSize);c.analyser.getFloatTimeDomainData(a);return a.some(x=>Math.abs(x)>.00005);});const peak=await amplitude();
  await pose({x:8.1,y:0,z:6.2,yaw:Math.PI/2,pitch:-.2});await page.keyboard.press('Escape');await page.getByRole('button',{name:'Continuar',exact:true}).click();await page.waitForFunction(()=>window.__rescueHouse.atmosphere().lastEvent==='drip',null,{timeout:7000});const bathroom=await page.evaluate(()=>window.__rescueHouse.atmosphere());assert.equal(bathroom.room,'Baño');assert(bathroom.outdoor<.3);
  await togglePhoneSettings(page);await page.locator('#lab-camera-settings [data-setting="mute"]').check();await togglePhoneSettings(page);await page.waitForTimeout(1000);const silent=await amplitude();assert(silent<.00002,'Mute silences all atmosphere layers: '+silent);
  await togglePhoneSettings(page);await page.locator('.lab-exit').click();await page.waitForFunction(()=>window.__qaContexts.every(c=>c.state==='closed'));assert.deepEqual(await page.evaluate(()=>({story:localStorage.getItem('valeteamo-story-v1'),rescue:localStorage.getItem('valeteamo-rescue-v2')})),protectedSaves);assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(folder,'resultados.json'),JSON.stringify({browser:browser.version(),renderer:'SwiftShader software',windowClimb:true,windowPause:true,reducedMotion:true,stairWalk:true,outside,bathroom,atmosphereOnlyPeak:peak,mutedPeak:silent,normalSavesUnchanged:true,missingShots,errors},null,2)+'\n');await context.close();console.log('PASS V5: climb, spacious circulation, room atmosphere and lifecycle');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
