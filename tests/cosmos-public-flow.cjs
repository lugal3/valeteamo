const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');

async function main(){
 const {createServer}=await import('vite');
 const {makingOfStats,collectMakingOfStats}=await import('../scripts/vite-making-of.mjs');
 const expectedStats=collectMakingOfStats();
 const server=await createServer({configFile:false,plugins:[makingOfStats()],server:{host:'127.0.0.1',port:0,strictPort:true},logLevel:'silent'});
 let browser;
 try{
  await server.listen();
  const port=server.httpServer.address().port;
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({
   viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1
  });
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.testPad={id:'QA Standard Controller',mapping:'standard',connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
   window.padEpoch=0;window.padSeen=-1;Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{window.padSeen=window.padEpoch;return [window.testPad];}});
  });
  const press=async i=>{for(const down of [true,false]){
   const epoch=await page.evaluate(({i,down})=>{window.testPad.buttons[i]={pressed:down,value:Number(down)};return ++window.padEpoch;},{i,down});
   await page.waitForFunction(epoch=>window.padSeen===epoch,epoch,{timeout:15000});
  }};
  fs.mkdirSync('artifacts',{recursive:true});

  const themes=['blossom','constellation','letter','garden','pixel','aurora','music','finale'];
  await page.clock.setFixedTime(new Date('2026-11-27T15:00:00Z'));
  await page.goto('http://127.0.0.1:'+port+'/');
  const root=page.locator('main.birthday-countdown');
  const messages=new Set();
  for(let i=0;i<themes.length;i++){
   // Advance the same mounted page across Chilean civil midnights.
   await page.clock.setFixedTime(new Date(Date.UTC(2026,10,27+i,3)));
   await page.locator('main.birthday-countdown[data-daily-theme="'+themes[i]+'"]').waitFor();
   await page.waitForFunction(expected=>document.querySelector('.birthday-time dd')?.textContent===expected,String(8-i).padStart(2,'0'));
   assert.equal(await page.getByRole('timer').locator('dd').first().innerText(),String(8-i).padStart(2,'0'));
   assert.equal(await page.getByRole('button',{name:'Abrir mi sorpresa'}).count(),0);
   assert.equal(await page.locator('.daily-preview').count(),0,'public has no theme selector');
   messages.add(await root.locator('.daily-message p').innerText());
   assert.equal(await root.locator('.daily-particle').count(),32,'bounded themed particle field');
   if(themes[i]==='music'){
    // December 3 intentionally replaces the generic SVG with the interactive record player.
    assert.equal(await root.locator('.daily-art').count(),0,'music uses its own composition');
    assert.equal(await root.locator('.ed-music-stage:visible').count(),1,'record player composition');
    assert.equal(await root.locator('.ed-dancers svg').count(),2,'both animated characters are present');
    assert.equal(await root.locator('.ed-eq i').count(),8,'equalizer bars');
    assert.match(await root.locator('.ed-track').innerText(),/Vivo por ti/);
    const playButton=root.getByRole('button',{name:'Reproducir disco',exact:true});
    assert.equal(await playButton.count(),1);
    assert(await playButton.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'Dancers must not obstruct the playback button');
    assert.equal(await root.getByRole('slider',{name:'Posición de reproducción'}).count(),1);
    assert.equal(await root.getByRole('slider',{name:'Volumen'}).count(),1);
    const audio=root.locator('audio');
    assert.equal(await audio.count(),1);
    const audioURL=await audio.evaluate(el=>el.src);
    assert.match(audioURL,/\/audio\/vivo-por-ti\.m4a$/);
    const track=await context.request.get(audioURL,{headers:{Range:'bytes=0-31'}});
    assert([200,206].includes(track.status()),'the actual music file must be available');
    const header=await track.body();
    assert(header.length>=12&&header.subarray(4,8).toString()==='ftyp','track is a real MP4/M4A container');
    await track.dispose();
   }else assert.equal(await root.locator('.daily-art').count(),1,'individual decorative composition: '+themes[i]);
   if(i===0){assert.equal(await root.locator('.ed-falling-petal').count(),18);assert.equal(await root.locator('.ed-warm-spark').count(),14);}
   assert(await root.locator('.birthday-time').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'timer fits viewport');
   await page.screenshot({path:'artifacts/daily-'+(i+1)+'-'+themes[i]+'.png'});
  }
  assert.equal(messages.size,8,'eight distinct public messages');

  // Simulate Chilean midnight on Dec 5 without touching the project date,
  // production config, visitor storage, or actual server clock.
  await page.clock.setFixedTime(new Date('2026-12-05T02:59:58.000Z'));
  await page.goto('http://127.0.0.1:'+port+'/');
  await page.getByRole('timer',{name:/Tiempo para abrir el regalo/}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Abrir mi sorpresa'}).count(),0,
   'public visitor cannot open before Chilean midnight');
  assert.equal(await page.getByRole('button',{name:'Ajustes de la galaxia'}).count(),0,
   'LP test gear is not visible to public visitors');
  await page.screenshot({path:'artifacts/public-countdown-locked.png'});

  await page.clock.setFixedTime(new Date('2026-12-05T03:00:03.000Z'));
  await page.getByRole('button',{name:'Abrir mi sorpresa'}).waitFor({timeout:9000});
  await page.getByRole('button',{name:'Abrir mi sorpresa'}).click();
  await page.getByRole('heading',{name:/Hay algo/}).waitFor();
  await page.screenshot({path:'artifacts/public-gift-after-unlock.png'});

  await page.getByRole('button',{name:/Toca para abrir/}).click();
  await page.getByRole('heading',{name:/Una Galaxia de/}).waitFor({timeout:9000});
  await page.getByRole('button',{name:/ENTRAR A NUESTRO UNIVERSO/}).click();
  const canvas=page.locator('canvas.cosmos-video-canvas');
  await canvas.locator('xpath=..').waitFor();
  await page.waitForFunction(()=>Number(document.querySelector('canvas.cosmos-video-canvas')?.getAttribute('data-cinematic-seconds')||0)>=.85,null,{timeout:14000});
  await page.screenshot({path:'artifacts/public-tunnel.png'});
  await page.waitForFunction(()=>Number(document.querySelector('canvas.cosmos-video-canvas')?.getAttribute('data-cinematic-seconds')||0)>=1.92,null,{timeout:14000});
  await page.locator('canvas.cosmos-video-canvas[data-arrival-stage="explore"]').waitFor({timeout:18000});
  await page.screenshot({path:'artifacts/public-galaxy.png'});

  assert.equal(await page.locator('.cosmos-preview-controls').count(),0,
   'old LP bottom bar is not rendered in the public experience');
  assert.equal(await page.getByRole('button',{name:'Ajustes de la galaxia'}).count(),0,
   'no admin gear displayed on the unlocked public galaxy');
  assert.equal(await page.locator('.cosmos-bottomline,.cosmos-decor-side,.cosmos-topbar').count(),0,
   'no decorative bars surrounding the public galaxy');
  assert.equal(await page.locator('main.cosmos-galaxy button:visible').count(),5,
   'four memory targets and the replay gift utility');
  await page.locator('[data-galaxy-target="making-of"]').click();
  await page.getByText('Making of está bloqueado',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Volver a la galaxia',exact:true}).click();
  const beforeArchive=await page.evaluate(()=>JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith('valeteamo-daily-v1:')).sort().map(k=>[k,localStorage.getItem(k)])));
  await page.locator('[data-galaxy-target="portadas"]').click();
  await page.getByRole('dialog',{name:'Portadas'}).waitFor();
  assert.equal(await page.locator('.vt-cover-tabs button').count(),8);
  for(const date of ['27 NOV','28 NOV','29 NOV','30 NOV','01 DIC','02 DIC','03 DIC','04 DIC']){
   await page.getByRole('button',{name:date,exact:true}).click();
   assert.equal(await page.getByRole('button',{name:date,exact:true}).getAttribute('aria-pressed'),'true');
  }
  await page.getByRole('button',{name:'03 DIC',exact:true}).click();
  await page.locator('.vt-cover-body .ed-deck').waitFor();
  assert.equal(await page.locator('.vt-cover-body audio').count(),1);
  await page.getByRole('button',{name:'Volver a la galaxia',exact:true}).click();
  assert.equal(await page.locator('.vt-extra-panel').count(),0);
  // Navigate using the real standard gamepad polling and spatial menu.
  await press(8);
  await page.waitForFunction(()=>document.activeElement.matches('[data-galaxy-target="heart"]'));
  await press(15);
  await page.waitForFunction(()=>document.activeElement.matches('[data-galaxy-target="letter"]'));
  await press(15);
  await page.waitForFunction(()=>document.activeElement.matches('[data-galaxy-target="making-of"]'));
  await press(0);
  await page.getByText('Making of está bloqueado',{exact:true}).waitFor();
  await press(1);
  await page.waitForFunction(()=>!document.querySelector('.vt-extra-panel')&&document.activeElement.matches('[data-galaxy-target="heart"]'));
  for(const target of ['letter','making-of','portadas']){
   await press(15);
   await page.waitForFunction(target=>document.activeElement.getAttribute('data-galaxy-target')===target,target);
  }
  // Replay is an ordered secondary action; neither wrapping nor a
  // modal round trip may skip the archive or strand focus.
  await press(15);await page.waitForFunction(()=>document.activeElement.matches('[data-galaxy-target="gift"]'));
  await press(15);await page.waitForFunction(()=>document.activeElement.matches('[data-galaxy-target="heart"]'));
  await press(14);await page.waitForFunction(()=>document.activeElement.matches('[data-galaxy-target="gift"]'));
  await press(14);await page.waitForFunction(()=>document.activeElement.matches('[data-galaxy-target="portadas"]'));
  await press(0);
  await page.locator('[data-archive-theme="blossom"]').waitFor();
  await press(5);
  await page.locator('[data-archive-theme="constellation"]').waitFor();
  await press(4);
  await page.locator('[data-archive-theme="blossom"]').waitFor();
  await press(1);
  await page.locator('.vt-extra-panel').waitFor({state:'detached'});
  console.log('PASS standard gamepad: stars, lock, archive shoulders, back');
  assert.equal(await page.evaluate(()=>JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith('valeteamo-daily-v1:')).sort().map(k=>[k,localStorage.getItem(k)]))),beforeArchive,'archive must not modify countdown progress');
  assert.equal(await page.locator('main.cosmos-galaxy').getAttribute('data-visual-version'),
   'directional-tunnel-v3');

  const heart=await canvas.evaluate(el=>({
   x:Number(el.dataset.heartX),y:Number(el.dataset.heartY),
   ready:el.dataset.heartSelectable
  }));
  assert.equal(heart.ready,'true');
  const view=await canvas.evaluate(el=>({width:el.clientWidth,height:el.clientHeight}));
  assert(heart.x>20&&heart.x<view.width-20&&heart.y>20&&heart.y<view.height-20,
   'heart remains physically tappable in the LANDSCAPE iPhone viewport');
  await page.mouse.click(heart.x,heart.y);
  await page.getByRole('dialog',{name:/Comenzamos nuestra aventura/}).waitFor();
  await page.screenshot({path:'artifacts/public-heart-2d-choice.png'});
  assert.equal(await page.locator('.cosmos-save-slot').count(),3,'three independently selectable slots');
  assert.equal(await page.locator('.vt-slot-picture').count(),3,'three illustrated save cards');
  assert.equal(await page.locator('.vt-slot-route').count(),3,'each save has a four-step visual route');
  assert.equal(await page.locator('.vt-slot-route i').count(),12);
  assert.equal(await page.locator('.vt-slot-route [data-reached=true]').count(),0,'fresh saves must not claim reached chapters');
  await page.screenshot({path:'artifacts/public-scrapbook-slots.png'});
  const menuBounds=await page.locator('.vt-save-menu').boundingBox();assert(menuBounds&&menuBounds.x>=0&&menuBounds.y>=0&&menuBounds.x+menuBounds.width<=844&&menuBounds.y+menuBounds.height<=390,'save menu fits landscape');
  await page.getByRole('button',{name:'Seguir explorando'}).click();
  const base=await canvas.evaluate(el=>({x:Number(el.dataset.heartBaseX),y:Number(el.dataset.heartBaseY)}));
  assert(Number.isFinite(base.x)&&Number.isFinite(base.y),'projected nucleus has a target');
  await page.touchscreen.tap(base.x,base.y);
  await page.getByRole('dialog',{name:/Comenzamos nuestra aventura/}).waitFor();
  assert.equal(await page.locator('.cosmos-save-slot').count(),3,'base opens the same save menu');
  await page.getByRole('button',{name:'Álbum de partida 02'}).click();
  await page.getByRole('heading',{name:'Álbum de recuerdos'}).waitFor();
  assert.equal(await page.locator('.campaign-album-endings .unlocked').count(),0,'fresh slot has no ending');
  await page.getByRole('button',{name:'Volver a las partidas'}).click();
  await page.getByRole('button',{name:/Partida 01/}).click();
  const rescueCover=page.locator('.valeteamo-splash');
  await rescueCover.getByRole('button',{name:'Presiona cualquier botón para iniciar'}).waitFor();
  assert.equal(await rescueCover.locator('img[src="./demo-assets/portada-v2.webp"]').count(),1,'picnic cover belongs to 2D rescue entry');
  await page.screenshot({path:'artifacts/public-rescue-cover.png'});
  await rescueCover.getByRole('button',{name:'Presiona cualquier botón para iniciar'}).click();
  await page.locator('.story-prologue .adventure-canvas canvas').waitFor({timeout:25000});
  const manual=page.getByRole('dialog',{name:'Manual de controles del jardín'});
  await manual.waitFor({timeout:12000});await manual.getByRole('button',{name:'Entendido'}).click();
  await page.locator('.story-prologue .adventure-objective').waitFor({timeout:12000});
  assert.equal(await page.locator('.story-prologue').getAttribute('data-prologue-stage'),'intro');
  await page.screenshot({path:'artifacts/public-unified-story-prologue.png'});
  // Persist an actual narrative milestone through public slot 01.
  await page.waitForFunction(()=>!!window.__valePrologue?.scene()?.player);
  await page.evaluate(()=>window.__valePrologue.teleport(0));
  await page.getByRole('button',{name:/Recoger Churu/}).tap();
  await page.locator('.story-prologue[data-prologue-stage="feed-cat"]').waitFor();
  const saveKey='valeteamo-story-acts-1-2-v1';
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||'null')?.stage==='feed-cat',saveKey);
  const saved=await page.evaluate(k=>localStorage.getItem(k),saveKey);
  await page.reload();
  await page.locator('main.cosmos-loading').waitFor({timeout:25000});
  assert.equal(await page.locator('main.birthday-countdown:not([role="status"])').count(),0,'returning visitor bypasses countdown');
  assert.equal(await page.locator('main.cosmos-gift,main.cosmos-intro').count(),0,'returning visitor bypasses gift and introduction');
  await page.locator('canvas.cosmos-video-canvas[data-arrival-stage="explore"]').waitFor({timeout:25000});
  assert.equal(await page.locator('.story-prologue').count(),0,'reopen goes to galaxy, not directly into a save');
  assert.equal(await page.locator('.cosmos-save-slot').count(),0,'slots are closed until the heart is selected');
  await page.locator('[data-galaxy-target="making-of"]').click();
  await page.getByRole('dialog',{name:'Making of'}).waitFor();
  assert.equal(await page.getByText('Making of está bloqueado',{exact:true}).count(),0,'starting the public campaign unlocks credits');
  await page.getByRole('button',{name:'Siguiente',exact:true}).click();
  await page.getByRole('button',{name:'Siguiente',exact:true}).click();
  await page.getByText('Líneas fuente no vacías (incluye comentarios)',{exact:true}).waitFor();
  await page.locator('.vt-making-stat strong').first().filter({hasText:expectedStats.lines.toLocaleString('es-CL')}).waitFor();
  assert.equal(await page.locator('.vt-making-stat strong').nth(1).innerText(),expectedStats.files.toLocaleString('es-CL'),'actual counted source files rendered');
  await page.getByRole('button',{name:'Anterior',exact:true}).click();
  await page.getByRole('button',{name:'Anterior',exact:true}).click();
  for(let i=1;i<=6;i++){
   const slide=page.locator('[data-making-slide="'+i+'"]');await slide.waitFor();
   assert.equal(await slide.locator('.vt-making-art').count(),1,'each slide has an illustration');
   await page.screenshot({path:'artifacts/public-making-of-'+i+'.png'});
   if(i<6)await page.getByRole('button',{name:'Siguiente',exact:true}).click();
  }
  await page.getByRole('button',{name:'Volver a la galaxia',exact:true}).click();
  await page.locator('[data-galaxy-target="heart"]').click();
  await page.getByRole('dialog',{name:/Comenzamos nuestra aventura/}).waitFor();
  assert.match(await page.locator('[data-save-slot="1"] strong').innerText(),/Última/);
  assert.match(await page.locator('[data-save-slot="2"]').innerText(),/Nueva aventura/);
  await page.locator('[data-save-slot="1"]').click();
  await page.locator('.story-prologue[data-prologue-stage="feed-cat"] .adventure-canvas canvas').waitFor({timeout:25000});
  assert.equal(await page.locator('.valeteamo-splash').count(),0,'saved campaign skips the new-game cover');
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),saved,'resuming preserves the saved story');
  assert.equal(await page.evaluate(k=>localStorage.getItem('valeteamo-slot-2:'+k),saveKey),null,'slot 02 remains independent');
  await page.reload();
  await page.locator('canvas.cosmos-video-canvas[data-arrival-stage="explore"]').waitFor({timeout:25000});
  const beforeReplay=await page.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
  await page.getByRole('button',{name:'Repetir sorpresa',exact:true}).click();await page.getByRole('heading',{name:/Hay algo/}).waitFor();
  assert.equal(await page.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),beforeReplay,'repeating the gift does not reset storage');
  assert.deepEqual(errors,[],'No JavaScript exceptions in the locked → unlocked → 2D flow');
  await context.close();
  console.log('PASS: public birthday countdown, heart and NEW 2D rescue prologue; classic mode preserved in LP.');
 }finally{await browser?.close();await server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
