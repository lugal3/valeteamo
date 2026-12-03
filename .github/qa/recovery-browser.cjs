// Targeted regression of the actual index.html watchdog, not a mocked detector.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
(async()=>{
 const {preview}=await import('vite');
 const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:0,strictPort:true}});
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/?diag';
 try{
  for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
   const browser=await type.launch({headless:true});
   try{
    const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-02T12:00:00-03:00'));
    await page.goto(url);await page.getByRole('button',{name:'Administración',exact:true}).click();
    await page.getByLabel('Código de acceso').fill('LP');await page.getByRole('dialog',{name:'Administración'}).getByRole('button',{name:'Entrar'}).click();
    await page.locator('[data-trial-id="arcade"]').click();
    await page.locator('.adventure-canvas canvas').waitFor({timeout:45000});
    await page.getByRole('button',{name:'Pausar aventura'}).waitFor();
    const recovery=page.locator('#vale-blank-recovery');
    await page.waitForTimeout(5500);
    assert(await recovery.isHidden(),'Live arcade canvas was misclassified as blank');
    await page.getByRole('button',{name:'Pausar aventura'}).click();
    await page.getByRole('heading',{name:'Una pequeña pausa'}).waitFor();
    await page.waitForTimeout(4500);assert(await recovery.isHidden(),'Pause is not blank');
    await page.getByRole('button',{name:'Continuar',exact:true}).click();
    // Hide only the rendered root to exercise a real blank classification,
    // then restore it. No game variables, saves or test-only production hooks.
    await page.locator('#root').evaluate(el=>el.style.visibility='hidden');
    await recovery.waitFor({state:'visible',timeout:8000});
    await page.locator('#root').evaluate(el=>el.style.visibility='');
    await recovery.waitFor({state:'hidden',timeout:8000});
    await page.locator('#vale-diag-open').click();
    await recovery.waitFor({state:'visible'});
    await page.waitForTimeout(4500);
    assert(await recovery.isVisible(),'User-requested diagnostic should not auto-close');
    assert.deepEqual(errors,[]);
    console.log('PASS RECOVERY '+engine+' live 2D, pause, true blank, automatic clear, manual diagnostic');
   }finally{await browser.close();}
  }
 }finally{await new Promise(resolve=>server.httpServer.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
