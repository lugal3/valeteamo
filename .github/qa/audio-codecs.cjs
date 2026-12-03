// AUD-001/M6: real authored recordings, both codecs and browser decoding.
// This is QA only: no replacement audio, no gameplay state or deploy.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const music=['2d-antes-secuestro','2d-despues-secuestro','3d-exploracion','3d-peligro'];
const custom=['galaxy-space','heartbeat','emy-meow','emy-purr',
 ...Array.from({length:6},(_,i)=>'kitty-step-'+(i+1)),
 ...Array.from({length:6},(_,i)=>'pursuer-step-'+(i+1)),
 ...Array.from({length:4},(_,i)=>'object-fall-'+(i+1)),
 'matcha-bonus','matcha-punch','matcha-sip','matcha-stir','clock-tick','drawer-motion','faucet-water','fridge-motor'];
const sourceRoot='src/lab/audio',extensions=['ogg','m4a'];
const definitions=[...music.map(id=>({id,dir:'music'})),...custom.map(id=>({id,dir:'custom'}))];
const sprite={id:'user-sprite',dir:'',extensions:['ogg','mp3']};
const danger={id:'danger-alert',dir:'custom',optional:true};
const filename=(d,ext)=>[sourceRoot,d.dir,d.id+'.'+ext].filter(Boolean).join('/');
const engine=process.env.AUDIO_QA_ENGINE==='webkit'?'webkit':'chromium';
const report={engine,files:[],errors:[],missing:[],fallbacks:[],optionalDanger:[],lifecycle:[]};
const output='artifacts/audio-codecs';
(async()=>{
 let server,browser;
 try{
  const {createServer}=await import('vite');
  server=await createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0},plugins:[{name:'audio-qa',configureServer(s){s.middlewares.use((req,res,next)=>{
   if(req.url!=='/__audioqa')return next();
   res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<!doctype html><html><body><button id="start">Start audio</button><script type="module">import {HouseSound} from "/src/lab/sound.js";import {measurePCM,calibrationGain} from "/src/lab/audio-mastering.js";import {Sound,rescueMixFor} from "/src/audio.ts";window.qa={HouseSound,measurePCM,calibrationGain,Sound,rescueMixFor};document.querySelector("#start").onclick=()=>{const C=window.AudioContext||window.webkitAudioContext;window.audioContext=new C();window.audioContext.resume().catch(()=>{});};</script></body></html>');
  });}}]});
  await server.listen();
  browser=await (engine==='webkit'?webkit:chromium).launch({headless:true});
  const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__audioqa');await page.waitForFunction(()=>!!window.qa);await page.click('#start');await page.waitForFunction(()=>window.audioContext?.state==='running');
  for(const definition of [...definitions,sprite,danger]){
   const variants=[];
   for(const ext of definition.extensions||extensions){
    const file=filename(definition,ext);
    if(!fs.existsSync(file)){
     (definition.optional?report.optionalDanger:report.missing).push(file);
     continue;
    }
    const size=fs.statSync(file).size;
    const result=await page.evaluate(async({file,id,ext})=>{
     const {measurePCM,calibrationGain}=window.qa;
     try{
      const response=await fetch('/'+file);if(!response.ok)throw Error('HTTP '+response.status);
      const bytes=await response.arrayBuffer();
      const buffer=await window.audioContext.decodeAudioData(bytes);
      // Report actual PCM; calibration is the same function as the game.
      const metrics=measurePCM(buffer),gain=calibrationGain('custom:'+id,metrics);
      return {ok:true,ext,duration:buffer.duration,channels:buffer.numberOfChannels,sampleRate:buffer.sampleRate,metrics,gain};
     }catch(error){return {ok:false,ext,error:String(error)};}
    },{file,id:definition.id,ext});
    variants.push(result);report.files.push({id:definition.id,file,size,...result});
    if(result.ok){assert(Number.isFinite(result.duration)&&result.duration>0);assert(result.metrics.peakDb>-65,'Silent recording: '+file);}
   }
   if(definition.optional&&!variants.length)continue;
   assert(variants.some(v=>v.ok),'No decodable variant: '+definition.id+' '+JSON.stringify(variants));
   if(!variants[0]?.ok)report.fallbacks.push(definition.id);
  }
  assert.deepEqual(report.missing,[],'Authored recordings missing');
  await page.evaluate(()=>window.audioContext.close());
  // HouseSound is the production loader and score mixer, not a mock. Open
  // it from another genuine button press, wait for the real queue, inspect
  // transitions and ensure pause/destroy stop scheduled work.
  await page.evaluate(()=>{document.querySelector('#start').onclick=()=>{window.house=new window.qa.HouseSound();window.houseStarted=window.house.start();};});
  await page.click('#start');
  const loaded=await page.evaluate(async()=>{
   const sound=window.house;const ok=await window.houseStarted;await sound.recordings.loadPromise;
   return {ok,state:sound.context.state,mood:sound.scoreMood,ids:[...sound.recordings.buffers.keys()],errors:sound.recordings.errors,queue:sound.recordings.loadMetrics};
  });
  report.lifecycle.push({houseLoaded:loaded});
  assert(loaded.ok&&loaded.state==='running');assert(loaded.ids.includes('ambient')&&loaded.ids.includes('tension'));
  for(const id of custom.filter(id=>id!=='galaxy-space'))assert(loaded.ids.includes('custom:'+id),'Live house loader missing '+id);
  assert.equal(loaded.queue.failed,0,'Live queue had failures');assert(loaded.queue.peak<=3);
  const transitions=await page.evaluate(()=>{
   const s=window.house,rows=[];for(const [phase,threat] of [['explore',false],['arrival',false],['hide',true],['patrol',false],['hunt',true],['hunt',false],['escape',true]]){
    s.setStoryPhase(phase);s.setThreat(threat);rows.push({phase,threat,mood:s.scoreMood});
   }
   const before=s.effectCount||0;s.set('muted',true);const mutedAlert=s.playDangerAlert();s.set('muted',false);const alert=s.playDangerAlert();const duplicate=s.playDangerAlert();
   return {rows,mutedAlert,alert,duplicate,effects:(s.effectCount||0)-before};
  });
  report.lifecycle.push({houseTransitions:transitions});
  assert.deepEqual(transitions.rows.map(r=>r.mood),['ambient','silent','silent','silent','tension','silent','silent']);
  assert.equal(transitions.mutedAlert,false);assert.equal(transitions.alert,true);assert.equal(transitions.duplicate,false);assert.equal(transitions.effects,1);
  const stopped=await page.evaluate(async()=>{const s=window.house,ctx=s.context,recordings=s.recordings;s.pause();const pausedTimer=s.musicTimer;s.destroy();await new Promise(r=>setTimeout(r,250));return {pausedTimer,closed:ctx.state,dead:recordings.dead,active:recordings.loadMetrics.active,timer:s.musicTimer};});
  report.lifecycle.push({houseStopped:stopped});assert.equal(stopped.pausedTimer,null);assert.equal(stopped.timer,null);assert.equal(stopped.closed,'closed');assert(stopped.dead);assert.equal(stopped.active,0);
  // The actual 2D score loader receives the same authored URLs as GardenPrologue.
  const urls=Object.fromEntries([['before',music[0]],['after',music[1]]].map(([kind,id])=>[kind,extensions.map(ext=>'/'+filename({id,dir:'music'},ext))]));
  await page.evaluate(urls=>{document.querySelector('#start').onclick=()=>{const {Sound,rescueMixFor}=window.qa;window.garden=new Sound({},undefined,undefined,urls);window.garden.setRescueMix(rescueMixFor('intro','morning_garden',0,false));window.gardenStarted=window.garden.start();};},urls);
  await page.click('#start');assert(await page.evaluate(()=>window.gardenStarted));await page.waitForFunction(()=>window.garden.scoreBuffers.size===2);
  await page.waitForFunction(()=>window.garden.scoreLoops.has('before'));
  await page.evaluate(()=>window.garden.setRescueMix(window.qa.rescueMixFor('ribbon','dusk_search',1,false)));
  await page.waitForFunction(()=>window.garden.scoreLoops.has('after'));
  const garden=await page.evaluate(async()=>{const s=window.garden,ctx=s.ctx;s.setRescueMix(window.qa.rescueMixFor('disappearance','dusk_search',1,false));s.muted=true;const muted=s.muted;s.destroy();await new Promise(r=>setTimeout(r,250));return {muted,loops:s.scoreLoops.size,closed:ctx.state};});
  report.lifecycle.push({garden});assert(garden.muted);assert.equal(garden.loops,0);assert.equal(garden.closed,'closed');
  assert.deepEqual(report.errors,[],'Unhandled browser audio errors');
  console.log('PASS audio codecs '+engine+' '+JSON.stringify({variants:report.files.length,decoded:report.files.filter(f=>f.ok).length,missingOptionalDanger:report.optionalDanger,fallbacks:report.fallbacks,queue:loaded.queue}));
 }finally{
  fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,engine+'.json'),JSON.stringify(report,null,2));
  await browser?.close();await server?.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
