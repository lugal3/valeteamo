const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const server=await(await import('vite')).createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0},plugins:[{name:'phone-chat-harness',configureServer(s){s.middlewares.use((req,res,next)=>{if(req.url!='/__chat')return next();res.setHeader('Content-Type','text/html');res.end(`<html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body><button id="launch">Entrar</button><script type="module">import {launchHouse} from "/src/lab/house.js";document.querySelector("#launch").onclick=()=>{window.stopHouse=launchHouse(()=>{},"ground",{demo:true,fieldTutorials:true,checkpointStore:{checkpoint:JSON.parse(sessionStorage.getItem('qa-chat-save')||'null')||{version:2,stage:'explore',picked:['key'],tutorials:['movement','phone','threat']},save:value=>{window.savedCheckpoint=value;sessionStorage.setItem('qa-chat-save',JSON.stringify(value));return true;}}});};</script></body></html>`);});}}]});
 await server.listen();let browser,page;
 try{
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{window.testPad={id:'QA Standard Controller',mapping:'standard',connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.padEpoch=0;window.padSeen=-1;Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{window.padSeen=window.padEpoch;return [window.testPad];}});});
  const story=()=>page.evaluate(()=>window.__rescueHouse.story());
  const wait=async(fn,description,timeout=120000)=>{const end=Date.now()+timeout;while(Date.now()<end){if(await page.evaluate(fn))return;await new Promise(resolve=>setTimeout(resolve,250));}throw Error(description);};
  const press=async i=>{for(const down of [true,false]){const epoch=await page.evaluate(({i,down})=>{window.testPad.buttons[i]={pressed:down,value:Number(down)};return ++window.padEpoch;},{i,down});await wait(()=>window.padSeen===window.padEpoch,'controller was not sampled');}};
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__chat');
  await page.click('#launch');
  if(await page.locator('[data-act=start]').isVisible())await page.locator('[data-act=start]').click();
  await wait(()=>window.__rescueHouse?.story().tutorial==='phone-chat','automatic first message tutorial');
  let state=await story();assert.equal(state.equipment,'phone');assert(state.phoneOpen&&state.phoneApp==='messages');
  assert.equal(state.messages[0].from,'Amigos :)');assert(state.messages[0].text.includes('llegar'));
  await press(0);await wait(()=>!window.__rescueHouse.story().tutorial,'controller closes field guide');
  await wait(()=>window.__rescueHouse.story().messages.some(m=>m.from==='Tú'),'automatic reply');
  await wait(()=>document.activeElement?.matches('[data-phone-hint]'),'hint receives controller focus');
  const before=(await story()).messages.length;
  await press(0);
  await wait(()=>window.__rescueHouse.story().messages.some(m=>m.from==='Tú'&&m.text.includes('llave')),'controller sends hint request');
  state=await story();assert.equal(state.messages[before].from,'Tú');assert(state.messages[before].text.includes('llave'));
  await press(1);await press(1);
  await wait(()=>!window.__rescueHouse.story().phoneOpen,'controller closes phone');
  await wait(()=>window.__rescueHouse.story().unread===1,'unread response');
  assert.equal(await page.locator('.house-hotbar .phone-badge').textContent(),'1');
  assert(await page.locator('.house-hotbar .phone-badge').isVisible(),'unread badge remains visible with controller');
  await wait(()=>{const saved=JSON.parse(sessionStorage.getItem('qa-chat-save')||'null');return saved?.chat?.messages.filter(m=>m.from!=='Tú'&&!m.read).length===1&&saved.tutorials.includes('phone-chat');},'chat saved with unread response');
  const messages=(await story()).messages;
  // Recreate the actual house from a serialized save rather than reusing
  // the phone instance or its transient WeakSet of read message objects.
  await page.reload();await page.click('#launch');
  if(await page.locator('[data-act=start]').isVisible())await page.locator('[data-act=start]').click();
  await wait(()=>window.__rescueHouse?.story().unread===1&&!window.__rescueHouse.snapshot().paused,'restored unread response');
  assert.deepEqual((await story()).messages,messages,'Saved conversation is restored verbatim');
  assert.equal((await story()).tutorial,null,'Previously seen phone tutorial does not replay');
  await press(15);await wait(()=>window.__rescueHouse.story().phoneOpen&&window.__rescueHouse.story().phoneApp==='messages','right D-pad opens unread conversation');
  await wait(()=>window.__rescueHouse.story().unread===0,'read clears badge');
  assert.equal((await story()).messages.at(-1).from,'Amigos :)');
  assert.equal(await page.locator('.phone-chat .outgoing').count(),3);
  assert(await page.locator('.phone-composer [data-phone-hint]').isVisible());
  assert.equal(await page.locator('.phone-hint').count(),0);
  assert((await page.locator('.phone-shell header b').textContent()).includes('Amigos :)'));
  assert.deepEqual(errors,[]);
  const folder='artifacts/targeted/phone';fs.mkdirSync(folder,{recursive:true});
  const session=await page.context().newCDPSession(page);try{const {data}=await session.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});fs.writeFileSync(path.join(folder,'amigos-chat.png'),Buffer.from(data,'base64'));}finally{await session.detach();}
  console.log('PASS first-message tutorial, automatic reply, contextual hint, unread count and DualShock-style navigation');
 }catch(error){if(page)console.error('PHONE_CHAT_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({story:window.__rescueHouse?.story(),snapshot:window.__rescueHouse?.snapshot(),body:document.body.innerText.slice(0,1600)})).catch(()=>null)));throw error;}
 finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
