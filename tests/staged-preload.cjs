const assert=require('node:assert/strict');
(async()=>{
 const {createStagedPreloader,countdownPreloadAllowed,networkAllows,PRELOAD_AT,UNLOCK_AT_MS}=await import('../src/staged-preload.js');
 const {stagedPreloadPlan}=await import('../scripts/vite-preload-plan.mjs');
 assert.equal(PRELOAD_AT,Date.parse('2026-12-04T18:00:00-03:00'));
 assert(!countdownPreloadAllowed(PRELOAD_AT-1));assert(countdownPreloadAllowed(PRELOAD_AT));assert(countdownPreloadAllowed(UNLOCK_AT_MS));
 assert(!networkAllows({saveData:true},8));assert(!networkAllows({effectiveType:'3g'},8));assert(!networkAllows(undefined,2));assert(networkAllows(undefined,undefined));
 const chunk=(name,ids)=>({type:'chunk',name,fileName:'assets/'+name+'.js',moduleIds:ids,imports:[],dynamicImports:[],code:'x'.repeat(100)});
 let output;
 stagedPreloadPlan().generateBundle.call({emitFile:x=>output=JSON.parse(x.source)},null,{
  motion:chunk('galaxy-motion',['/repo/src/experience/galaxy-arrival.ts','/repo/src/experience/tunnel-perspective.ts']),
  garden:chunk('garden',['/repo/src/demo/RescueDemo.tsx']),
  house:chunk('house',['/repo/src/lab/house.js']),
  private:chunk('letters',['/repo/src/story-content.ts']),
  atlas:{type:'asset',fileName:'assets/mega-coat.png',source:new Uint8Array(30)}
 });
 assert.deepEqual(output.countdown,[{url:'assets/galaxy-motion.js',bytes:100}]);assert.equal(output.garden.length,1);assert.equal(output.house.length,1);
 assert(!JSON.stringify(output).includes('letters'));assert(!JSON.stringify(output).includes('mega-coat'));
 let time=0,serial=0,visible=true,allowed=true,connection,enabled=true;
 const frames=new Map(),idles=new Map(),pending=[],events=new EventTarget();
 const env={base:'/',origin:'https://game.test/',now:()=>time,visible:()=>visible,connection:()=>connection,memory:()=>undefined,mobile:()=>true,enabled:()=>enabled,
  frame:fn=>{frames.set(++serial,fn);return serial;},cancelFrame:id=>frames.delete(id),
  idle:fn=>{idles.set(++serial,fn);return serial;},cancelIdle:id=>idles.delete(id),events,
  fetch:(url,opts)=>new Promise((resolve,reject)=>{
   const req={url,opts,resolve,reject};pending.push(req);opts.signal.addEventListener('abort',()=>reject(Error('abort')),{once:true});
  })};
 const scheduler=createStagedPreloader(env);
 const settle=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
 const pump=async(n=100,dt=16.67)=>{for(let i=0;i<n;i++){time+=dt;const f=[...frames.values()];frames.clear();for(const fn of f)fn(time);const idle=[...idles.values()];idles.clear();for(const fn of idle)fn({timeRemaining:()=>5});await settle();}};
 const stop=scheduler.attach('countdown',()=>allowed);
 await pump(30);assert.equal(pending.length,0,'Wait for calm frame window');
 await pump(80);assert.equal(pending.length,1);assert(pending[0].url.endsWith('preload-plan.json'));
 const plan={...output,house:[{url:'assets/house.js',bytes:800000},{url:'assets/mega-mesh.bin',bytes:500000},{url:'https://evil.test/asset.js',bytes:1}]};
 pending[0].resolve({ok:true,json:async()=>plan});await settle();await pump(10);
 assert.equal(pending.length,2);assert(pending[1].url.endsWith('galaxy-motion.js'));
 await pump(100);assert.equal(pending.length,2,'Only one in-flight request');
 events.dispatchEvent(new Event('pointerdown'));await settle();assert(pending[1].opts.signal.aborted);
 await pump(150);assert.equal(pending.length,3);assert.equal(pending[2].url,pending[1].url);
 pending[2].resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});await settle();await pump(15);
 assert.equal(frames.size,0,'Completed stage stops RAF');stop();
 const stopGarden=scheduler.attach('garden');await pump(100);assert.equal(pending.length,4);
 scheduler.promote('garden');assert(!pending[3].opts.signal.aborted,'Demand promotion does not abort existing fetch');
 stopGarden();pending[3].resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});await settle();
 const stopHouse=scheduler.attach('house',()=>allowed);allowed=false;await pump(100);assert.equal(pending.length,4);
 allowed=true;connection={saveData:true};await pump(100);assert.equal(pending.length,4);
 connection=undefined;await pump(100,65);assert.equal(pending.length,4,'No loading under frame pressure');
 await pump(120);assert.equal(pending.length,5);assert(pending[4].url.endsWith('house.js'));
 visible=false;await pump(2);assert(pending[4].opts.signal.aborted);visible=true;await pump(120);
 assert.equal(pending.length,6);pending[5].resolve({ok:false,status:404});await settle();await pump(110);
 assert.equal(pending.length,6,'404 does not loop or exceed mobile byte budget');
 assert.equal(scheduler.report().peak,1);assert.equal(scheduler.report().aborted,2);assert.equal(scheduler.report().failed,1);
 stopHouse();enabled=false;scheduler.attach('house');assert.equal(frames.size,0);
 // A browser-owned script preload cannot be reliably cancelled. Reserve the
 // slot until it settles; no competing speculative request on input, blur or
 // stage change. The existing abortable fetch behavior above remains intact.
 enabled=true;visible=true;allowed=true;connection=undefined;
 const scripts=[];
 const linkScheduler=createStagedPreloader({...env,preloadScript:url=>new Promise((resolve,reject)=>scripts.push({url,resolve,reject}))});
 const initialPending=pending.length;
 const stopLink=linkScheduler.attach('countdown');await pump(100);
 assert.equal(pending.length,initialPending+1);
 pending.at(-1).resolve({ok:true,json:async()=>plan});await settle();await pump(12);
 assert.equal(scripts.length,1);assert(scripts[0].url.endsWith('galaxy-motion.js'));
 events.dispatchEvent(new Event('pointerdown'));visible=false;await pump(120);
 assert.equal(scripts.length,1);assert.equal(linkScheduler.report().active,'countdown');
 stopLink();visible=true;linkScheduler.attach('garden');await pump(120);
 assert.equal(scripts.length,1,'Do not overlap previous browser-managed request');
 scripts[0].resolve();await settle();await pump(120);
 assert.equal(scripts.length,2);linkScheduler.promote('garden');scripts[1].resolve();await settle();
 assert.equal(linkScheduler.report().active,null);assert.equal(linkScheduler.report().completed,3);
 console.log('PASS staged preload clock, allowlist, frame pressure, dedupe, promotion, cancellation, 404, mobile budget and browser-owned link serialization');
})().catch(e=>{console.error(e);process.exitCode=1;});
