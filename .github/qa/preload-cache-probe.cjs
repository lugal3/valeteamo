// Test actual production chunk request reuse, independent of animation/render speed.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=path.resolve('dist'),plan=JSON.parse(fs.readFileSync(path.join(root,'preload-plan.json'),'utf8'));
const motion='/'+plan.countdown[0].url,requests=[];
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/probe'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'}).end('<!doctype html><title>Production module cache probe</title>');return;}
 const file=path.resolve(root,u.pathname.slice(1));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 requests.push({url:u.pathname,destination:req.headers['sec-fetch-dest']||null,mode:req.headers['sec-fetch-mode']||null,cacheControl:req.headers['cache-control']||null});
 res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':'application/octet-stream','Content-Length':fs.statSync(file).size,'Cache-Control':'public, max-age=31536000, immutable'});
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
   const browser=await type.launch({headless:true});
   try{
    for(const mode of ['cold','fetch','preload','modulepreload']){
     const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
     try{
      const page=await context.newPage(),start=requests.length;
      await page.goto(base+'/probe');
      const speculative=await page.evaluate(async({url,mode})=>{
       if(mode==='cold')return {completed:false};
       if(mode==='fetch'){const r=await fetch(url,{mode:'cors',credentials:'same-origin',cache:'default',priority:'low'});await r.arrayBuffer();return {completed:r.ok};}
       const link=document.createElement('link');link.rel=mode;link.href=url;link.crossOrigin='anonymous';link.fetchPriority='low';
       if(mode==='preload')link.as='script';
       if(!link.relList.supports(mode))return {completed:false,unsupported:true};
       return new Promise(resolve=>{const t=setTimeout(()=>resolve({completed:false,timeout:true}),4000);link.onload=()=>{clearTimeout(t);resolve({completed:true});};link.onerror=()=>{clearTimeout(t);resolve({completed:false,error:true});};document.head.append(link);});
      },{url:motion,mode});
      const specRequests=requests.slice(start).filter(r=>r.url===motion);
      // Reproduce Vite's demand link (same credentials), followed by actual import.
      const demanded=await page.evaluate(async url=>{
       const begin=performance.now();const supported=document.createElement('link').relList.supports('modulepreload');
       if(supported){const link=document.createElement('link');link.rel='modulepreload';link.href=url;link.crossOrigin='anonymous';document.head.append(link);}
       else await fetch(url,{credentials:'same-origin',mode:'cors'});
       const m=await import(url);
       return {exports:Object.keys(m).length,ms:performance.now()-begin,supported,resources:performance.getEntriesByType('resource').filter(e=>new URL(e.name).pathname===url).map(e=>({initiator:e.initiatorType,transfer:e.transferSize,encoded:e.encodedBodySize}))};
      },motion);
      const all=requests.slice(start).filter(r=>r.url===motion);
      console.log('PRELOAD_CACHE '+JSON.stringify({engine,mode,speculative,specRequests:specRequests.length,demandRequests:all.length-specRequests.length,network:all,demanded}));
      assert(demanded.exports>0,'Actual module must import');
      if(mode==='cold')assert(all.length>=1);
     }finally{await context.close();}
    }
   }finally{await browser.close();}
  }
 }finally{if(server.listening)await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
