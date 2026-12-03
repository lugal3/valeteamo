const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium,webkit}=require('playwright');

async function main(){
 const engine=process.env.EMY_2D_ENGINE==='webkit'?'webkit':'chromium';
 const mode=process.env.EMY_2D_ART_MODE||'real';
 assert(fs.existsSync('src/demo/assets/emy-2d/emy-atlas.png'),'Atlas required for the active-texture browser test');
 const {createServer}=await import('vite');
 const server=await createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0,strictPort:true}});
 let browser;
 try{
  await server.listen();
  browser=await (engine==='webkit'?webkit:chromium).launch({headless:true});
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  fs.mkdirSync('artifacts',{recursive:true});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/emy-preview.html',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Probar encuentro en el jardín 2D'}).click();
  const sceneReady=()=>!!window.__valePrologue?.scene()?.storyCat?.active;
  await page.waitForFunction(sceneReady,null,{timeout:30000});
  const result=await page.evaluate(()=>{
   const s=window.__valePrologue.scene(),c=s.storyCat;
   const groups={idle:6,walk:8,run:6,sit:3,groom:6,love:6,eat:6,'love-walk':8,alert:4,fear:4};
   const frames=[];
   for(const [pose,count] of Object.entries(groups))for(let i=0;i<count;i++){
    const key='rescue-emy-v2-'+pose+'-'+i;
    if(!s.textures.exists(key))continue;
    const tex=s.textures.get(key),image=tex.getSourceImage(),ctx=image.getContext('2d');
    const pixels=ctx.getImageData(0,0,64,64).data;
    let opaque=0,transparent=0;for(let j=3;j<pixels.length;j+=4){if(pixels[j]>0)opaque++;else transparent++;}
    frames.push({key,w:image.width,h:image.height,opaque,transparent});
   }
   return {key:c.texture.key,origin:c.originY,frames,source:s.textures.exists('rescue-emy-2d-source'),map:s.storyMap};
  });
  assert(result.source,'Vite asset actually loaded by Phaser');
  assert.match(result.key,/^rescue-emy-v2-/,'Active actor must use new atlas, not legacy fallback');
  assert.equal(result.frames.length,57);
  assert(result.frames.every(f=>f.w===64&&f.h===64&&f.opaque>0&&f.transparent>0),'Each real canvas contains visible art and transparency');
  assert.equal(result.origin,57/64);assert.equal(result.map,'morning_garden');
  await page.screenshot({path:'artifacts/emy-2d-'+mode+'-'+engine+'-garden.png'});
  const transition=await page.evaluate(()=>{
   const s=window.__valePrologue.scene();
   s.storyPetUntil=s.clock+4500;s.updateStoryCat(16);
   return s.storyCat.texture.key;
  });
  assert.equal(transition,'rescue-emy-v2-love-0','Caricia starts from its first pose');
  await page.waitForFunction(()=>/^rescue-emy-v2-love-[1-5]$/.test(window.__valePrologue.scene().storyCat.texture.key),null,{timeout:5000});
  await page.screenshot({path:'artifacts/emy-2d-'+mode+'-'+engine+'-pet.png'});
  await page.evaluate(()=>{const s=window.__valePrologue.scene();s.storyPetUntil=0;s.updateStoryCat(16);});
  await page.waitForFunction(()=>/^rescue-emy-v2-(idle|walk|sit|groom)-/.test(window.__valePrologue.scene().storyCat.texture.key));
  // Real Churu interaction; use the existing test checkpoint only to position
  // Kitty at the mandatory interactions. No save or React state shortcuts.
  await page.evaluate(()=>window.__valePrologue.teleport(0));
  await page.getByRole('button',{name:/Alimentar a Emy/}).click();
  const feeding=page.getByRole('dialog',{name:'Un Churu para Emy',exact:true});
  await feeding.waitFor();
  await page.screenshot({path:'artifacts/emy-2d-'+mode+'-'+engine+'-closeup.png'});
  await page.keyboard.press('Escape');await feeding.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>window.__valePrologue.stage()),'feed-cat','Cancel preserves feeding stage');
  await page.getByRole('button',{name:/Alimentar a Emy/}).click();
  // Observe the original Web Audio playback, without substituting the real samples.
  await page.waitForFunction(()=>{const a=window.__valePrologue.scene().audio;return a.ctx?.state==='running'&&a.samples.has('cat')&&a.samples.has('cat-purr');},null,{timeout:20000});
  const clips=await page.evaluate(()=>{
   const audio=window.__valePrologue.scene().audio,stats={};
   for(const k of ['cat','cat-purr']){
    const b=audio.samples.get(k),data=b.getChannelData(0);let peak=0,sum=0;
    for(let i=0;i<data.length;i++){peak=Math.max(peak,Math.abs(data[i]));sum+=data[i]*data[i];}
    stats[k]={duration:b.duration,peak,rms:Math.sqrt(sum/data.length)};
   }
   window.__emyAudioCalls=[];const play=audio.playSample.bind(audio);
   audio.playSample=(kind,volume,max)=>{const ok=play(kind,volume,max);if(kind==='cat'||kind==='cat-purr')window.__emyAudioCalls.push({kind,ok,context:audio.ctx?.state});return ok;};
   return stats;
  });
  assert(clips.cat.duration>.3&&clips.cat.duration<.8&&clips.cat.peak>.01,'Actual non-silent meow decoded');
  assert(clips['cat-purr'].duration>4.8&&clips['cat-purr'].rms>.0005,'Actual non-silent purr decoded');
  console.log('Decoded Emy clips:',JSON.stringify(clips));
  await require('./helpers/feed-emy.cjs')(page);
  await page.waitForFunction(()=>window.__valePrologue.stage()==='cat-fed');
  await page.waitForFunction(()=>['cat-purr','cat'].every(k=>window.__emyAudioCalls.some(c=>c.kind===k&&c.ok&&c.context==='running')),null,{timeout:7000});
  console.log('PASS actual Emy meow and purr scheduled in running AudioContext');
  // Formerly Emy vanished after 2.75 s, even if Kitty stayed still.
  await page.waitForTimeout(3200);
  const catAt=()=>page.evaluate(()=>{const s=window.__valePrologue.scene(),c=s.storyCat;return {p:{...s.storyCatPoint},player:{...s.p},target:{...s.storyTarget},key:c?.texture?.key,alpha:c?.alpha,visible:!!c?.active&&c.visible,vale:s.storyVale?{x:s.storyVale.x,y:s.storyVale.y}:null,x:c?.x,y:c?.y};});
  const fed=await catAt();assert(fed.visible&&fed.alpha===1,'Fed Emy stays with Kitty');
  // Real pet routine, at the genuine safe companion position, not just
  // forcing a love animation as the earlier atlas-only check did.
  await page.evaluate(()=>{window.__emyAudioCalls.length=0;const s=window.__valePrologue.scene();s.p={...s.storyCatPoint};s.clearInput();if(!s.beginEmyPet())throw Error('Pet action rejected');});
  await page.waitForFunction(()=>window.__emyAudioCalls.some(c=>c.kind==='cat-purr'&&c.ok&&c.context==='running'));
  await page.screenshot({path:'artifacts/emy-2d-'+mode+'-'+engine+'-real-purr.png'});
  await page.waitForFunction(()=>{const s=window.__valePrologue.scene();return s.clock>=s.storyPetUntil;},null,{timeout:15000});
  console.log('PASS real pet interaction starts decoded purr');
  assert(await page.evaluate(()=>{const s=window.__valePrologue.scene(),c=s.storyCat,h=s.emyShadow;return !!h?.active&&h.visible&&Math.abs(h.y-c.y)<2&&h.depth<c.depth;}),'One grounded cat shadow');
  await page.evaluate(()=>window.__valePrologue.exit());
  await page.waitForFunction(()=>window.__valePrologue.stage()==='meet-couple'&&window.__valePrologue.map()==='afternoon_meeting'&&!window.__valePrologue.changing(),null,{timeout:20000});
  const arrived=await catAt();
  assert(arrived.visible&&arrived.p.u>=23&&Math.hypot(arrived.p.u-arrived.player.u,arrived.p.v-arrived.player.v)<2,'Emy comes through the actual map transition');
  await page.screenshot({path:'artifacts/emy-2d-'+mode+'-'+engine+'-afternoon.png'});
  // Move Kitty using native keyboard input on the new map.
  await page.keyboard.down('d');await page.keyboard.down('s');
  try{await page.waitForTimeout(1300);}finally{await page.keyboard.up('d');await page.keyboard.up('s');}
  await page.waitForFunction(p=>{const s=window.__valePrologue.scene();return Math.hypot(s.storyCatPoint.u-p.u,s.storyCatPoint.v-p.v)>.15;},arrived.p,{timeout:7000});
  const followed=await catAt();assert.deepEqual(followed.target,arrived.target,'Emy never replaces the mandatory meeting target');
  await page.evaluate(()=>window.__valePrologue.teleport(0));
  await page.waitForFunction(()=>window.__valePrologue.luisReady(),null,{timeout:10000});
  await page.getByRole('button',{name:/Saludar a Luis y Vale/}).click();
  const dialog=page.getByRole('dialog',{name:'Conversación'});
  await dialog.waitFor();
  const meowLines=new Set();await page.evaluate(()=>window.__emyAudioCalls.length=0);
  for(let i=0;i<48&&await dialog.isVisible();i++){
   if(await dialog.getAttribute('data-speaker')==='Emy'){
    const index=await dialog.getAttribute('data-line');
    if(!meowLines.has(index)){
     meowLines.add(index);assert(await dialog.locator('.prologue-portrait img').isVisible(),'Emy uses real sprite portrait');
     await page.waitForFunction(n=>window.__emyAudioCalls.filter(c=>c.kind==='cat'&&c.ok&&c.context==='running').length>=n,meowLines.size,{timeout:5000});
     await page.screenshot({path:'artifacts/emy-2d-'+mode+'-'+engine+'-dialogue-'+meowLines.size+'.png'});
    }
   }
   await dialog.getByRole('button',{name:/Mostrar todo|Continuar/}).click();
  }
  assert.equal(meowLines.size,2,'Exactly two Emy interjections in the couple scene');
  console.log('PASS two Emy dialogue interjections with portrait and recorded meows');
  await dialog.waitFor({state:'hidden'});
  await page.waitForFunction(()=>/^rescue-emy-v2-alert-/.test(window.__valePrologue.scene().storyCat?.texture.key??''),null,{timeout:5000,polling:30});
  await page.waitForFunction(()=>/^rescue-emy-v2-fear-/.test(window.__valePrologue.scene().storyCat?.texture.key??''),null,{timeout:5000,polling:30});
  await page.waitForFunction(()=>window.__valePrologue.luisBeat()==='farewell-walk',null,{timeout:6000});
  const startLeave=await catAt();assert(startLeave.visible&&startLeave.vale);
  await page.waitForFunction(start=>{const s=window.__valePrologue.scene(),c=s.storyCat,v=s.storyVale;return !!c?.active&&!!v&&c.alpha>.65&&Math.hypot(c.x-start.x,c.y-start.y)>4&&Math.hypot(c.x-v.x,c.y-v.y)<105;},startLeave,{timeout:3500,polling:40});
  const leaving=await catAt();
  assert(leaving.visible&&Math.hypot(leaving.x-startLeave.x,leaving.y-startLeave.y)>4,'Emy physically moves and stays near Vale during farewell');
  await page.screenshot({path:'artifacts/emy-2d-'+mode+'-'+engine+'-farewell.png'});
  await page.waitForFunction(()=>window.__valePrologue.stage()==='defend',null,{timeout:10000});
  assert(!(await catAt()).visible,'No Emy left in the combat stage');
  // Verify the actual hostile reveal cannot respawn or retain a cat actor.
  await page.evaluate(()=>window.__valePrologue.teleport(0));
  await page.waitForFunction(()=>window.__valePrologue.scene().enemies.length>0,null,{timeout:7000});
  assert(!(await catAt()).visible,'No Emy during active enemies');
  assert(await page.evaluate(()=>!window.__valePrologue.scene().emyShadow),'No orphan cat shadow in combat');
  assert.equal(await page.getByRole('button',{name:/Acariciar a Emy/}).count(),0,'No cat interaction in combat');
  assert.deepEqual(errors,[]);
  console.log('PASS Emy 2D browser: '+mode+' atlas / '+engine+' / 57 live Phaser textures / real actor and pet transition');
 }finally{await browser?.close();await server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
