// Production-only PRE-04 benchmark; no game debug hooks or unlock bypass.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=path.resolve('dist'),plan=JSON.parse(fs.readFileSync(path.join(root,'preload-plan.json'),'utf8'));
assert.equal(plan.countdown.length,1);
const motion=plan.countdown[0].url,planPath='preload-plan.json';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.mp4':'video/mp4','.webm':'video/webm','.ogg':'audio/ogg','.mp3':'audio/mpeg','.m4a':'audio/mp4','.wav':'audio/wav','.flac':'audio/flac','.bin':'application/octet-stream'};
const server=http.createServer((req,res)=>{
 let relative;
 try{relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '');}catch{res.writeHead(400).end();return;}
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

const stages=async page=>page.evaluate(plan=>{
 const resources=performance.getEntriesByType('resource');
 const result={};
 for(const stage of ['garden','house'])result[stage]=plan[stage].map(item=>({url:item.url,bytes:item.bytes,entries:resources.filter(e=>new URL(e.name).pathname==='/'+item.url).map(e=>({initiator:e.initiatorType,transfer:e.transferSize,encoded:e.encodedBodySize,duration:e.duration}))}));
 return {resources:result,marks:performance.getEntriesByType('mark').filter(e=>/^(preload|valeteamo):/.test(e.name)).map(e=>({name:e.name,time:e.startTime})),measures:performance.getEntriesByType('measure').filter(e=>e.name.startsWith('valeteamo:')).map(e=>({name:e.name,ms:e.duration}))};
},plan);
async function run(){
 let browser;const rows=[],engine=process.env.PRELOAD_QA_ENGINE==='webkit'?'webkit':'chromium';
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const base='http://127.0.0.1:'+server.address().port+'/';
  browser=await (engine==='webkit'?webkit:chromium).launch({headless:true});
  for(const enabled of [true,false]){
   const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   try{
    // Same valid checkpoint fixture in a new disposable context, never a real user save.
    // The player returns to the galaxy and continues the public slot at the 2D window.
    await initWallClock(page,'2026-12-05T00:01:00-03:00');
    await page.addInitScript(()=>{
     performance.setResourceTimingBufferSize(4000);
     localStorage.setItem('valeteamo-galaxy-open-v1','1');
     localStorage.setItem('valeteamo-last-slot-v1','1');
     localStorage.setItem('valeteamo-story-acts-1-2-v1',JSON.stringify({version:2,stage:'window',hp:6,clues:3,completed:false,fedGreyCat:true,metCouple:true,discoveries:[]}));
    });
    await page.goto(base+'?preload-diagnostics'+(enabled?'':'&no-preload'));await page.bringToFront();
    const galaxy=page.locator('canvas.cosmos-video-canvas[data-arrival-stage="explore"]');
    await galaxy.waitFor({timeout:90000});
    const galaxyFrames=await sample(page,8000);
    // Activate existing accessible galaxy navigation, not a debug/game-state hook.
    await page.locator('[data-galaxy-target="letter"]').evaluate(el=>el.click());
    await page.locator('.cosmos-memory-content').waitFor();
    const letterFrames=await sample(page,10000),letter=await stages(page);
    await page.getByRole('button',{name:/Volver a las estrellas/}).click();
    await galaxy.waitFor({timeout:90000});
    await page.locator('[data-galaxy-target="heart"]').evaluate(el=>el.click());
    await page.getByRole('dialog',{name:/Comenzamos nuestra aventura/}).waitFor();
    const demand2D=await page.evaluate(()=>performance.now());
    await page.locator('[data-save-slot="1"]').click();
    const prologue=page.locator('.story-prologue[data-prologue-stage="window"]');
    await prologue.locator('.adventure-canvas canvas').waitFor({timeout:90000});
    const manual=page.getByRole('dialog',{name:'Manual de controles del jardín'});
    if(await manual.isVisible())await manual.getByRole('button',{name:'Entendido'}).click();
    await prologue.locator('.adventure-objective').waitFor();
    const ready2D=await page.evaluate(t=>performance.now()-t,demand2D);
    // Allow genuine quiet-window scheduling before taking the final walking route.
    const gardenFrames=await sample(page,12000),garden=await stages(page);
    const guide=prologue.getByRole('button',{name:/Guiarme caminando/});
    const windowAction=page.getByRole('button',{name:/Entrar por la ventana/});
    await page.locator('.story-prologue[data-transition="none"][data-rescue-map="night_neighborhood"]').waitFor({timeout:30000});
    // Wait for the route UI after the asynchronous saved-map transition.
    if(!await windowAction.isVisible()){
     await guide.waitFor({state:'visible',timeout:30000});
     await guide.click();
     await prologue.getByRole('button',{name:/Detener guía/}).or(windowAction).first().waitFor({state:'visible',timeout:30000});
    }
    await windowAction.waitFor({timeout:90000});
    assert(await windowAction.isVisible(),'Saved window route reaches actual action without teleportation');
    await windowAction.click();
    const dialog=page.getByRole('dialog',{name:'Conversación'});
    await dialog.waitFor();
    for(let i=0;i<30&&await dialog.isVisible();i++)await dialog.getByRole('button',{name:/Mostrar todo|Continuar/}).click();
    await dialog.waitFor({state:'hidden',timeout:30000});
    await page.locator('#lab-canvas').waitFor({timeout:90000});
    await page.waitForFunction(()=>performance.getEntriesByName('valeteamo:3d:first-submit','mark').length>0,null,{timeout:90000});
    const houseFrames=await sample(page,5000),house=await stages(page);
    assert.equal(await page.locator('.lab-error').count(),0);
    assert.equal(await page.locator('#vale-blank-recovery').isVisible(),false);
    assert.deepEqual(errors,[]);
    if(!enabled)assert(!house.marks.some(e=>e.name.startsWith('preload:')),'Disabled scheduler emits no speculative marks');
    const row={engine,enabled,ready2D,galaxyFrames,letterFrames,gardenFrames,houseFrames,letter,garden,house,errors};rows.push(row);
    console.log('PRELOAD_SCENES '+JSON.stringify(row));
   }catch(e){console.error('SCENE_DIAGNOSTIC '+JSON.stringify({engine,enabled,errors,body:(await page.locator('body').innerText().catch(()=>'' )).slice(0,1600),stages:await stages(page).catch(()=>null)}));throw e;}
   finally{await context.close();}
  }
 }finally{
  fs.mkdirSync('artifacts/preload-scenes',{recursive:true});fs.writeFileSync('artifacts/preload-scenes/'+engine+'.json',JSON.stringify(rows,null,2));
  await browser?.close();if(server.listening)await new Promise(resolve=>server.close(resolve));
 }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
