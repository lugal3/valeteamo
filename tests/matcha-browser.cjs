// Exercise real contextual controls against the rendered house. DEV helpers
// only choose reachable camera poses and expose read-only state.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const server=await(await import('vite')).createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0},plugins:[{name:'matcha-harness',configureServer(s){s.middlewares.use((req,res,next)=>{if(req.url!='/__matcha')return next();res.setHeader('Content-Type','text/html');res.end('<html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body><button id="launch">Entrar</button><script type="module">import {launchHouse} from "/src/lab/house.js";document.querySelector("#launch").onclick=()=>{window.stopHouse=launchHouse(()=>{},"ground",{demo:true,fieldTutorials:false,checkpointStore:{checkpoint:{version:2,stage:"explore",picked:[],powered:true},save:value=>{window.lastMatchaSave=value;return true;}}});};</script></body></html>');});}}]});
 let browser,page;
 const out=process.env.MATCHA_QA_DIR||'artifacts/matcha';
 const shot=async name=>{await fs.mkdir(out,{recursive:true});await page.screenshot({path:path.join(out,name+'.png'),timeout:10000}).catch(()=>{});};
 try{
  await server.listen();browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce'});page.setDefaultTimeout(90000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__matcha');await page.locator('#launch').tap();
  const start=page.locator('#lab-dialog [data-act=start]');
  // Demo launch can enter the house directly; do not wait for a nonexistent dialog.
  await page.waitForFunction(()=>window.__rescueHouse||document.querySelector('#lab-dialog [data-act=start]'));
  if(await start.isVisible())await start.tap();
  await page.waitForFunction(()=>window.__rescueHouse&&!window.__rescueHouse.snapshot().paused);
  const use=(id,activate=true)=>page.evaluate(([id,activate])=>window.__rescueHouse.interactWith(id,activate),[id,activate]);
  const aim=(kind,id)=>page.evaluate(([kind,id])=>window.__rescueHouse.aimMatchaAction(kind,id),[kind,id]);
  const state=()=>page.evaluate(()=>window.__rescueHouse.matcha());
  const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:120000,polling:250});
  const action=page.locator('#lab-interact');
  const cup='noise-cup-kitchen';
  assert(!(await state()).unlocked);
  await use('picture-living-tour');await wait(()=>window.__rescueHouse.matcha().held==='picture-living-tour');
  await wait(()=>window.__rescueHouse.noiseProps().some(p=>p.id==='matcha-recipe'&&!p.concealed&&p.interactable));
  await aim('matcha-note','matcha-recipe');await action.getByText('Leer receta secreta',{exact:true}).waitFor();await page.keyboard.press('e');
  await wait(()=>window.__rescueHouse.matcha().unlocked);await page.keyboard.press('Escape');await wait(()=>!window.__rescueHouse.snapshot().paused);await shot('01-recipe');
  await page.keyboard.press('f');await wait(()=>!window.__rescueHouse.matcha().held);
  await use(cup);await wait(id=>window.__rescueHouse.matcha().held===id,cup);
  await aim('matcha-scoop','matcha-tin');
  for(let n=0;n<3;n++){
   await action.getByText('Poner cucharada · '+n+'/3',{exact:true}).waitFor();
   if(n===1)await action.tap();else await page.keyboard.press('e');
   await wait(([id,n])=>{const m=window.__rescueHouse.matcha();return !m.preparing&&m.vessels.find(p=>p.id===id)?.scoops===n;},[cup,n+1]);
  }
  await action.getByText('Matcha 3/3',{exact:true}).waitFor();await shot('02-scoops');
  await aim('tap','kitchen-tap');await page.keyboard.press('e');
  await wait(id=>window.__rescueHouse.matcha().vessels.find(p=>p.id===id)?.water>=.70,cup);
  await shot('03-water');
  await aim('place','matcha-board');await action.getByText('Dejar taza con cuidado',{exact:true}).waitFor();await action.tap();
  await wait(id=>{const m=window.__rescueHouse.matcha();return !m.held&&!m.vessels.find(p=>p.id===id)?.placing;},cup);
  await use('fridge');
  // Opening is settled before the next render tick exposes shelf contents.
  await wait(()=>{const h=window.__rescueHouse;return h.environment().fridge>=.98&&h.noiseProps().some(p=>p.id==='noise-food-milk'&&p.interactable&&!p.concealed);});
  await use('noise-food-milk');await wait(()=>window.__rescueHouse.matcha().held==='noise-food-milk');
  await aim('matcha-milk',cup);await action.getByText('Echar leche',{exact:true}).waitFor();await page.keyboard.press('e');
  await wait(id=>{const m=window.__rescueHouse.matcha();return !m.preparing&&m.vessels.find(p=>p.id===id)?.milk;},cup);await shot('04-milk');
  await page.keyboard.press('f');await wait(()=>!window.__rescueHouse.matcha().held);
  await use(cup);await wait(id=>window.__rescueHouse.matcha().held===id,cup);
  await page.evaluate(()=>{const h=window.__rescueHouse,p=h.snapshot();h.setPose({...p.position,yaw:p.camera.yaw,pitch:1.04});});
  await wait(()=>window.__rescueHouse.matcha().used&&window.__rescueHouse.matcha().remaining>0);
  assert((await state()).remaining>390);await page.locator('#matcha-power').waitFor();await shot('05-power');
  const saved=await page.evaluate(()=>window.lastMatchaSave);assert(saved.matchaPower.used);assert(saved.picked.includes('matcha-recipe'));
  assert.deepEqual(errors,[]);console.log('PASS matcha: Starfire note, shared keyboard/touch action, three scoops, held tap, board, fridge milk, drinking, timer and checkpoint');
 }catch(e){if(page){console.error('MATCHA_QA_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({matcha:window.__rescueHouse?.matcha(),snapshot:window.__rescueHouse?.snapshot(),body:document.body.innerText.slice(0,800)})).catch(()=>null)));await shot('failure');}throw e;}
 finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
