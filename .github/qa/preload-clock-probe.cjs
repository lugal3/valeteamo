// Diagnostic only: preserve real performance/RAF/resource timing; replace wall clock only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve('dist'),manifest=JSON.parse(fs.readFileSync(path.join(root,'preload-plan.json'),'utf8'));
const motion=manifest.countdown[0].url,requests=[];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 const relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '')||'index.html',file=path.resolve(root,relative);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 if(relative==='preload-plan.json'||relative===motion)requests.push(relative);
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.setHeader('Cache-Control',relative.startsWith('assets/')?'public,max-age=31536000,immutable':'no-store');
 fs.createReadStream(file).pipe(res);
});
const state=page=>page.evaluate(()=>({date:Date.now(),href:location.href,perf:performance.now(),focus:document.hasFocus(),visible:!document.hidden,marks:performance.getEntriesByType('mark').map(e=>e.name),resources:performance.getEntriesByType('resource').map(e=>({url:new URL(e.name).pathname,initiator:e.initiatorType,transfer:e.transferSize})).filter(e=>/preload-plan|galaxy-motion|app-.*\.js/.test(e.url)),timer:document.querySelector('[role="timer"]')?.textContent,gate:document.querySelector('[data-orientation-gate]')?.dataset.orientationGate}));
(async()=>{
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true});
  const base='http://127.0.0.1:'+server.address().port+'/';
  for(const mode of ['fresh','crossing','disabled']){
   const c=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});const start=requests.length;
   try{
    const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    const before=mode==='crossing'?'2026-12-04T17:59:00-03:00':'2026-12-04T18:01:00-03:00';
    await page.addInitScript(epoch=>{
     // Unlike page.clock, don't replace performance, rAF, idle callbacks or timers.
     const NativeDate=Date;window.__qaWallClock=epoch;
     window.Date=new Proxy(NativeDate,{
      construct(target,args){return Reflect.construct(target,args.length?args:[window.__qaWallClock]);},
      apply(){return new NativeDate(window.__qaWallClock).toString();},
      get(target,key,receiver){return key==='now'?()=>window.__qaWallClock:Reflect.get(target,key,receiver);}
     });
    },Date.parse(before));
    await page.goto(base+'?preload-diagnostics'+(mode==='disabled'?'&no-preload':''));await page.bringToFront();
    await page.getByRole('timer',{name:'Tiempo para abrir el regalo'}).waitFor();
    await page.waitForTimeout(mode==='crossing'?2500:10000);
    const initial=await state(page);
    if(mode==='crossing'){assert.equal(requests.length,start,'No speculative requests before threshold');await page.evaluate(epoch=>{window.__qaWallClock=epoch;},Date.parse('2026-12-04T18:01:00-03:00'));await page.waitForTimeout(10000);}
    const observed=await state(page),network=requests.slice(start);
    console.log('PRELOAD_NATIVE_CLOCK '+JSON.stringify({mode,initial,observed,network,errors}));
    assert.deepEqual(errors,[]);assert.equal(await page.getByRole('button',{name:'Abrir mi sorpresa'}).count(),0);
    if(mode==='disabled')assert.equal(network.length,0);
   }finally{await c.close();}
  }
 }finally{await browser?.close();if(server.listening)await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
