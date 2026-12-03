// No browser resources are created until a real, eligible scene subscribes.
export const PRELOAD_AT=Date.parse('2026-12-04T18:00:00-03:00');
export const UNLOCK_AT_MS=Date.parse('2026-12-05T00:00:00-03:00');
export const countdownPreloadAllowed=(now,unlock=UNLOCK_AT_MS)=>Number.isFinite(now)&&now>=unlock-6*3600000;
export function networkAllows(connection,memory,enabled=true){
 return enabled&&!connection?.saveData&&!['slow-2g','2g','3g'].includes(connection?.effectiveType)&&!(Number.isFinite(memory)&&memory<=2);
}
export function createStagedPreloader(env){
 const states=new Map(),promoted=new Set(),metrics={started:0,completed:0,aborted:0,failed:0,bytes:0,peak:0};
 let owner=null,active=null,plan=null,manifestFailures=0;
 const base=new URL(env.base,env.origin);
 const manifestURL=new URL('preload-plan.json',base).href;
 const resolve=record=>{
  if(!record||typeof record.url!=='string'||!/^assets\/[a-zA-Z0-9_.-]+\.(?:js|bin)$/.test(record.url)||!Number.isFinite(record.bytes)||record.bytes<=0||record.bytes>1800000)return null;
  return {...record,url:new URL(record.url,base).href};
 };
 const abort=()=>{if(active&&!active.promoted&&!active.browserManaged&&!active.controller.signal.aborted)active.controller.abort();};
 function next(stage,mobile){
  if(promoted.has(stage))return null;
  if(!plan)return manifestFailures<2?{url:manifestURL,bytes:0,manifest:true}:null;
  const budget=mobile?1200000:3000000;
  let total=0;
  for(const raw of plan[stage]||[]){
   const item=resolve(raw);if(!item||total+item.bytes>budget)continue;
   total+=item.bytes;
   const state=states.get(item.url);
   if(!state||state.status==='aborted'&&state.attempts<2)return item;
  }
  return null;
 }
 async function run(item,stage){
  const previous=states.get(item.url),controller=new AbortController();
  // Keep the countdown download abortable until the gift is opened.
  const browserManaged=stage!=='countdown'&&!item.manifest&&item.url.endsWith('.js')&&typeof env.preloadScript==='function';
  const job={item,stage,controller,promoted:false,browserManaged};active=job;
  const state={status:'loading',attempts:(previous?.attempts||0)+1};states.set(item.url,state);
  metrics.started++;metrics.peak=Math.max(metrics.peak,1);env.mark?.('preload:'+stage+':start');
  try{
   if(browserManaged){
    // Link preload is browser-owned; unlike fetch it has no reliable abort API.
    // Keep the one occupied slot until load/error/timeout, never start another
    // speculative request during input or frame pressure. Demand can reuse it.
    await env.preloadScript(item.url);
   }else{
   const response=await env.fetch(item.url,{signal:controller.signal,credentials:'same-origin',mode:'cors',cache:item.manifest?'no-store':'default',priority:'low'});
   if(!response.ok)throw Error('HTTP '+response.status);
   if(item.manifest){
    const data=await response.json();
    if(data?.version!==1||!['countdown','garden','house'].every(k=>Array.isArray(data[k])&&data[k].length<=6))throw Error('invalid preload manifest');
    plan=data;
   }else if(response.body?.getReader){
    const reader=response.body.getReader();
    try{while(!(await reader.read()).done){if(controller.signal.aborted)throw Error('aborted');}}finally{reader.releaseLock();}
   }else await response.arrayBuffer();
   }
   if(controller.signal.aborted)throw Error('aborted');
   state.status='ready';metrics.completed++;metrics.bytes+=item.bytes;env.mark?.('preload:'+stage+':ready');
  }catch(error){
   state.status=controller.signal.aborted?'aborted':'failed';
   if(state.status==='aborted')metrics.aborted++;else{metrics.failed++;if(item.manifest)manifestFailures=2;}
   if(item.manifest&&state.status==='aborted')manifestFailures++;
  }finally{if(active===job)active=null;}
 }
 return {
  attach(stage,allowed=()=>true){
   if(!['countdown','garden','house'].includes(stage)||promoted.has(stage)||!env.enabled())return ()=>{};
   if(owner)owner.stop();
   let alive=true,raf=0,idle=null,last=0,stableSince=0,blockedUntil=0,frames=[];
   // Diagnostics are opt-in and emit each reason at most once per attach.
   const reasons=env.diagnostic?new Set():null;
   const note=reason=>{if(reasons&&!reasons.has(reason)){reasons.add(reason);env.diagnostic(stage,reason);}};
   note('attached');
   const clearIdle=()=>{if(idle!==null){env.cancelIdle(idle);idle=null;}};
   const stop=()=>{if(!alive)return;alive=false;env.cancelFrame(raf);clearIdle();for(const name of ['pointerdown','pointermove','touchstart','keydown','wheel','blur','visibilitychange'])env.events.removeEventListener(name,input);if(owner?.stop===stop)owner=null;abort();};
   const input=e=>{if(e?.type==='pointermove'&&!e.buttons&&e.pointerType!=='touch')return;blockedUntil=env.now()+1000;stableSince=0;clearIdle();abort();};
   const eligible=()=>{try{
    if(!alive||promoted.has(stage))return false;
    if(!env.visible()){note('hidden-or-unfocused');return false;}
    if(!networkAllows(env.connection(),env.memory(),env.enabled())){note('network-or-memory');return false;}
    if(!allowed()){note('scene-busy');return false;}
    if(env.now()<blockedUntil){note('recent-input');return false;}
    return true;
   }catch{note('eligibility-error');return false;}};
   const tick=now=>{
    if(!alive)return;
    raf=env.frame(tick);
    if(last){const dt=now-last;if(dt>0){frames.push(dt);if(frames.length>24)frames.shift();}}
    last=now;
    if(!eligible()){stableSince=0;frames=[];clearIdle();abort();return;}
    if(frames.length<12)return;
    const sorted=frames.slice().sort((a,b)=>a-b),median=sorted[Math.floor(sorted.length/2)],p90=sorted[Math.floor(sorted.length*.9)];
    if(median>45||p90>Math.max(24,median*1.65)||frames.at(-1)>Math.max(45,median*2.2)){note('frame-pressure');stableSince=0;clearIdle();abort();return;}
    if(!stableSince)stableSince=now;
    if(now-stableSince<900||active||idle!==null)return;
    const item=next(stage,env.mobile());if(!item){note('queue-complete');stop();return;}
    note('idle-requested');idle=env.idle(deadline=>{
     idle=null;
     if(!eligible()||active)return;
     if(deadline.timeRemaining()<3){note('idle-budget');return;}
     note('idle-accepted');void run(item,stage);
    });
   };
   owner={stage,stop};for(const name of ['pointerdown','pointermove','touchstart','keydown','wheel','blur','visibilitychange'])env.events.addEventListener(name,input,{passive:true});
   raf=env.frame(tick);return stop;
  },
  promote(stage){promoted.add(stage);if(active?.stage===stage)active.promoted=true;if(owner?.stage===stage)owner.stop();},
  report(){return {...metrics,states:Array.from(states,([url,state])=>({url,...state})),active:active?.stage??null};}
 };
}
// Script-destination preload shares WebKit's module cache/request semantics.
// No module evaluation or execution: as=script is a download hint, unlike
// import() or modulepreload which may parse/compile the module.
export function createBrowserScriptPreload(d,w){
 try{if(!d.createElement('link').relList.supports('preload'))return undefined;}catch{return undefined;}
 return url=>new Promise((resolve,reject)=>{
  const link=d.createElement('link');link.rel='preload';link.as='script';link.crossOrigin='anonymous';link.href=url;link.fetchPriority='low';
  let done=false,timer=0;
  const finish=error=>{
   if(done)return;done=true;w.clearTimeout(timer);link.onload=null;link.onerror=null;
   if(error){link.remove();reject(error);}else resolve();
  };
  // Keep successful hints in the document so a later module request can
  // consume the preload entry. The manifest bounds their number and size.
  link.onload=()=>finish();link.onerror=()=>finish(Error('script preload failed'));
  timer=w.setTimeout(()=>finish(Error('script preload timeout')),15000);
  try{d.head.append(link);}catch(error){finish(error);}
 });
}
let browser;
function browserPreloader(){
 if(browser)return browser;
 const w=window,d=document,n=navigator;
 // A build-specific manifest is absent in development; cold loading works normally.
 if(import.meta.env.DEV)return null;
 browser=createStagedPreloader({
  base:import.meta.env.BASE_URL,origin:w.location.href,
  fetch:(url,options)=>fetch(url,options),
  preloadScript:createBrowserScriptPreload(d,w),
  now:()=>performance.now(),visible:()=>!d.hidden&&d.hasFocus(),
  connection:()=>n.connection,memory:()=>n.deviceMemory,mobile:()=>w.matchMedia('(pointer:coarse)').matches,
  enabled:()=>!new URLSearchParams(w.location.search).has('no-preload'),
  frame:fn=>w.requestAnimationFrame(fn),cancelFrame:id=>w.cancelAnimationFrame(id),
  idle:fn=>typeof w.requestIdleCallback==='function'?w.requestIdleCallback(fn):w.setTimeout(()=>fn({timeRemaining:()=>5}),50),
  cancelIdle:id=>typeof w.cancelIdleCallback==='function'?w.cancelIdleCallback(id):w.clearTimeout(id),
  events:{addEventListener:(name,fn,opts)=> (name==='visibilitychange'?d:w).addEventListener(name,fn,opts),removeEventListener:(name,fn)=>(name==='visibilitychange'?d:w).removeEventListener(name,fn)},
  mark:name=>performance.mark(name),
  diagnostic:new URLSearchParams(w.location.search).has('preload-diagnostics')?(stage,reason)=>performance.mark('preload:'+stage+':diagnostic:'+reason):undefined
 });
 return browser;
}
export const startStagePreload=(stage,allowed)=>browserPreloader()?.attach(stage,allowed)??(()=>{});
export const promoteStagePreload=stage=>browserPreloader()?.promote(stage);
export const preloadReport=()=>browser?.report()??null;
