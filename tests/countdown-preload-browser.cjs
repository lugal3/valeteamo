const assert=require('node:assert/strict');
const {chromium}=require('playwright');

(async()=>{
 const {preview}=await import('vite');
 const {PRELOAD_AT,UNLOCK_AT_MS}=await import('../src/staged-preload.js');
 const requests=[];
 let aborted=false;
 const server=await preview({configFile:false,base:'/',preview:{host:'127.0.0.1',port:0},
  plugins:[{name:'observe-countdown-download',configurePreviewServer(server){
   server.middlewares.use((req,res,next)=>{
    if(req.url==='/preload-plan.json')requests.push('plan');
    if(!/^\/assets\/galaxy-motion-.*\.js$/.test(req.url))return next();
    if(req.headers['sec-fetch-dest']==='empty'){
     requests.push('speculative');
     // Keep the real fetch in flight so the user can leave the idle state.
     res.writeHead(200,{'Content-Type':'text/javascript'});res.write('/* downloading */');
     res.on('close',()=>{aborted=true;});
     return;
    }
    requests.push('demand');next();
   });
  }}]});
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const page=await browser.newPage();
  await page.addInitScript(now=>{window.testCountdownTime=now;Date.now=()=>window.testCountdownTime;},PRELOAD_AT-60000);
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?preload-diagnostics');
  await page.getByRole('timer').waitFor();
  await page.waitForTimeout(1800);
  assert.deepEqual(requests,[],'Outside the six-hour window');
  const download=page.waitForResponse(response=>response.url().includes('/assets/galaxy-motion-'));
  await page.evaluate(now=>{window.testCountdownTime=now;},PRELOAD_AT);
  try{await download;}catch(error){console.error(requests,await page.evaluate(()=>performance.getEntriesByType('mark').map(entry=>entry.name)));throw error;}
  await page.waitForTimeout(1800);
  assert.deepEqual(requests,['plan','speculative'],'One pending motion download');
  await page.getByRole('button',{name:/iPhone:/}).click();
  await page.locator('.birthday-iphone-panel').waitFor();
  await page.evaluate(now=>{window.testCountdownTime=now;},UNLOCK_AT_MS);
  await page.getByRole('button',{name:'Abrir mi sorpresa'}).click();
  await page.getByRole('button',{name:'Abrir la caja de regalo'}).waitFor();
  assert(aborted,'The speculative HTTP stream closed');
  assert.deepEqual(requests,['plan','speculative','demand']);
  console.log('PASS countdown: zero early requests, one speculative motion request cancelled, one normal module request');
 }finally{await browser?.close();await new Promise(resolve=>server.httpServer.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
