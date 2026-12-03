// Production-only PRE-04 benchmark; no game debug hooks or unlock bypass.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=path.resolve('dist'),plan=JSON.parse(fs.readFileSync(path.join(root,'preload-plan.json'),'utf8'));
assert.equal(plan.countdown.length,1);
const motion=plan.countdown[0].url,planPath='preload-plan.json';let motionRequests=0;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.mp4':'video/mp4','.webm':'video/webm','.ogg':'audio/ogg','.mp3':'audio/mpeg','.m4a':'audio/mp4','.wav':'audio/wav','.flac':'audio/flac','.bin':'application/octet-stream'};
const server=http.createServer((req,res)=>{
 let relative;
 try{relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '');}catch{res.writeHead(400).end();return;}
 if(relative===motion)motionRequests++;
 const file=path.resolve(root,relative||'index.html');
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 const size=fs.statSync(file).size,headers={'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':relative.startsWith('assets/')?'public, max-age=31536000, immutable':'no-store, max-age=0','Accept-Ranges':'bytes'};
 let start=0,end=size-1,status=200;
 if(req.headers.range){
  const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if(!m||(!m[1]&&!m[2])){res.writeHead(416,{'Content-Range':'bytes */'+size}).end();return;}
  if(!m[1])start=Math.max(0,size-Number(m[2]));else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}
  if(start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size}).end();return;}
  status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
 }
 headers['Content-Length']=Math.max(0,end-start+1);res.writeHead(status,headers);
 if(req.method==='HEAD'||size===0){res.end();return;}
 const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
});
// Override only Date; Playwright Clock masks native performance marks and resource timing.
const initWallClock=(page,date)=>page.addInitScript(epoch=>{
 const NativeDate=Date;window.__qaWallClock=epoch;
 window.Date=new Proxy(NativeDate,{
  construct(target,args){return Reflect.construct(target,args.length?args:[window.__qaWallClock]);},
  apply(){return new NativeDate(window.__qaWallClock).toString();},
  get(target,key,receiver){return key==='now'?()=>window.__qaWallClock:Reflect.get(target,key,receiver);}
 });
},Date.parse(date));
const setWallClock=(page,date)=>page.evaluate(epoch=>{window.__qaWallClock=epoch;},Date.parse(date));
const sample=async(page,ms)=>page.evaluate(duration=>new Promise(resolve=>{
 const frames=[],tasks=[];let raf=0,last=0,observer;
 try{observer=new PerformanceObserver(list=>{for(const e of list.getEntries())tasks.push(e.duration);});observer.observe({entryTypes:['longtask']});}catch{observer=null;}
 const tick=t=>{if(last)frames.push(t-last);last=t;raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);
 setTimeout(()=>{cancelAnimationFrame(raf);observer?.disconnect();const sorted=frames.slice().sort((a,b)=>a-b),q=n=>sorted.length?sorted[Math.min(sorted.length-1,Math.ceil(sorted.length*n)-1)]:null;resolve({frames:frames.length,p50:q(.5),p95:q(.95),p99:q(.99),hitches:frames.filter(x=>x>50).length,longTasks:observer?tasks.length:null});},duration);
}),ms);
const capture=async(page)=>page.evaluate(({motion,planPath})=>{
 const resources=performance.getEntriesByType('resource');
 const matches=(e,p)=>new URL(e.name).pathname==='/'+p;
 const entries=p=>resources.filter(e=>matches(e,p)).map(e=>({initiator:e.initiatorType,transfer:e.transferSize,encoded:e.encodedBodySize,duration:e.duration}));
 return {wallClock:new Date().toISOString(),countdown:document.querySelector('[role="timer"]')?.textContent??null,motion:entries(motion),manifest:entries(planPath),marks:performance.getEntriesByType('mark').filter(m=>m.name.startsWith('preload:')||m.name.startsWith('valeteamo:')).map(m=>({name:m.name,time:m.startTime})),totalTransfer:resources.reduce((n,e)=>n+e.transferSize,0),resources:resources.length,visible:!document.hidden,focused:document.hasFocus(),memory:navigator.deviceMemory??null,connection:navigator.connection?.effectiveType??null,saveData:navigator.connection?.saveData??null,canvasCount:document.querySelectorAll('canvas').length,heap:performance.memory?.usedJSHeapSize??null};
},{motion,planPath});
async function run(){
 let browser;const rows=[],engine=process.env.PRELOAD_QA_ENGINE==='webkit'?'webkit':'chromium';
 const repetitions=Math.max(1,Math.min(5,Number(process.env.PRELOAD_QA_REPEATS)||3));
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const base='http://127.0.0.1:'+server.address().port+'/';
  browser=await (engine==='webkit'?webkit:chromium).launch({headless:true});
  // Probe first mount AFTER the threshold, separately from the benchmark's
  // existing live-clock crossing. Observe browser APIs, never force fetches.
  const probe=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
   const page=await probe.newPage(),requests=[],errors=[];
   page.on('request',req=>{if(/preload-plan\.json|galaxy-motion-/.test(req.url()))requests.push({url:req.url(),type:req.resourceType()});});
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
    const mark=performance.mark.bind(performance);window.__qaMarks=[];
    performance.mark=(name,...args)=>{window.__qaMarks.push(name);return mark(name,...args);};
   });
   await initWallClock(page,'2026-12-04T18:01:00-03:00');
   await page.goto(base+'?preload-diagnostics',{waitUntil:'domcontentloaded'});await page.bringToFront();
   await page.getByRole('timer',{name:'Tiempo para abrir el regalo'}).waitFor();
   const frames=await sample(page,10000),observed=await capture(page);
   const runtime=await page.evaluate(()=>({href:location.href,now:Date.now(),opens:Date.parse('2026-12-05T00:00:00-03:00'),hasDiagnostic:new URLSearchParams(location.search).has('preload-diagnostics'),markCalls:window.__qaMarks,focus:document.hasFocus()}));
   console.log('PRELOAD_FRESH_THRESHOLD '+JSON.stringify({runtime,observed,frames,requests,errors}));
   assert.equal(await page.getByRole('button',{name:'Abrir mi sorpresa'}).count(),0);
   assert.deepEqual(errors,[]);
   // Verify the actual build contains both policy and instrumentation.
   const js=fs.readdirSync(path.join(root,'assets')).filter(f=>f.endsWith('.js'));
   const matches=js.map(file=>({file,source:fs.readFileSync(path.join(root,'assets',file),'utf8')})).filter(x=>x.source.includes('preload-diagnostics')||x.source.includes('2026-12-05T00:00:00-03:00'));
   console.log('PRELOAD_BUILD_TRACE '+JSON.stringify(matches.map(x=>({file:x.file,diagnostic:x.source.includes('preload-diagnostics'),clock:x.source.includes('2026-12-05T00:00:00-03:00'),snippets:['preload-diagnostics','2026-12-05T00:00:00-03:00'].flatMap(key=>{const at=x.source.indexOf(key);return at<0?[]:[x.source.slice(Math.max(0,at-230),at+230)];})}))));
  }finally{await probe.close();}
  if(process.env.PRELOAD_QA_PROBE_ONLY==='1')return;
  for(let iteration=0;iteration<repetitions;iteration++)for(const enabled of iteration%2?[false,true]:[true,false]){
   // A new browser context for each trial: cold browser cache; only enabled
   // trials may warm it through the real countdown scheduler.
   const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
   try{
    const page=await context.newPage(),errors=[],startRequests=motionRequests;page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>performance.setResourceTimingBufferSize(2000));
    await initWallClock(page,'2026-12-04T17:59:00-03:00');
    await page.goto(base+'?preload-diagnostics'+(enabled?'':'&no-preload'),{waitUntil:'domcontentloaded'});await page.bringToFront();
    await page.getByRole('timer',{name:'Tiempo para abrir el regalo'}).waitFor();
    const beforeFrames=await sample(page,3000),before=await capture(page);
    assert.equal(await page.getByRole('button',{name:'Abrir mi sorpresa'}).count(),0,'Gift remains locked before threshold');
    assert.equal(before.manifest.length,0,'No preload plan before threshold');
    assert.equal(before.motion.length,0,'No speculative motion before threshold');
    await setWallClock(page,'2026-12-04T18:01:00-03:00');
    const countdownFrames=await sample(page,8000),warm=await capture(page);
    assert.equal(await page.getByRole('button',{name:'Abrir mi sorpresa'}).count(),0,'Preload must not unlock gift');
    if(!enabled){assert.equal(warm.manifest.length,0,'Disabled scheduler must not fetch plan');assert.equal(warm.motion.length,0,'Disabled scheduler must not fetch motion');}
    const ready=warm.motion.some(e=>['fetch','link','script'].includes(e.initiator))&&warm.marks.filter(e=>e.name==='preload:countdown:ready').length>=2;
    const warmRequests=motionRequests-startRequests;
    await setWallClock(page,'2026-12-05T00:00:01-03:00');
    const gift=page.getByRole('button',{name:'Abrir mi sorpresa'});await gift.waitFor();
    const begin=await page.evaluate(()=>performance.now());await gift.click();
    await page.getByRole('button',{name:'Abrir la caja de regalo'}).waitFor({timeout:45000});
    const giftReadyMs=await page.evaluate(t=>performance.now()-t,begin),demand=await capture(page);
    await page.getByRole('button',{name:'Abrir la caja de regalo'}).click();
    const enter=page.getByRole('button',{name:/ENTRAR A NUESTRO UNIVERSO/});await enter.waitFor({timeout:15000});
    const galaxyStart=await page.evaluate(()=>performance.now());await enter.click();
    await page.locator('[data-galaxy-target="heart"]').waitFor({state:'attached',timeout:60000});
    const galaxyReadyMs=await page.evaluate(t=>performance.now()-t,galaxyStart);
    const galaxyFrames=await sample(page,8000),galaxy=await capture(page);
    const motionDemand=demand.motion.slice(warm.motion.length),demandRequests=motionRequests-startRequests-warmRequests;
    if(ready)assert.equal(demandRequests,0,'Preloaded motion must not trigger second network request');
    if(!enabled)assert.equal(warmRequests,0,'No early network request with preload disabled');
    const row={iteration,enabled,preloadReady:ready,motionDemand,warmRequests,demandRequests,measurement:enabled&&!ready?'inconclusive-no-completed-speculation':'observed',beforeFrames,countdownFrames,galaxyFrames,before,warm,demand,galaxy,giftReadyMs,galaxyReadyMs,pageErrors:errors};
    rows.push(row);console.log(JSON.stringify({iteration,enabled,preloadReady:ready,giftReadyMs,galaxyReadyMs,motionDemand,warmRequests,demandRequests,countdownP95:countdownFrames.p95,galaxyP95:galaxyFrames.p95,preloadTransfer:warm.totalTransfer-before.totalTransfer,diagnostic:{wallClock:warm.wallClock,countdown:warm.countdown,focused:warm.focused,visible:warm.visible,memory:warm.memory,connection:warm.connection,saveData:warm.saveData,marks:warm.marks.map(m=>m.name),manifest:warm.manifest,motion:warm.motion},pageErrors:errors.length}));
    assert.equal(errors.length,0,'Unhandled page errors in production flow');
   }finally{await context.close();}
  }
 }finally{
  fs.mkdirSync('artifacts/preload-production',{recursive:true});
  fs.writeFileSync('artifacts/preload-production/'+engine+'.json',JSON.stringify({engine,repetitions,profile:'844x390 touch, local production server, Firebase-like immutable asset cache; not physical iPhone',rows},null,2));
  await browser?.close();if(server.listening)await new Promise(resolve=>server.close(resolve));
 }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
