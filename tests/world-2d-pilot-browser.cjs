const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium,webkit}=require('playwright');
(async()=>{
 const {createServer}=await import('vite');
 const server=await createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0,strictPort:true}});
 let browser;
 try{
  await server.listen();
  const engine=process.env.WORLD_2D_ENGINE==='webkit'?'webkit':'chromium';
  browser=await (engine==='webkit'?webkit:chromium).launch({headless:true});
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/emy-preview.html',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Probar encuentro en el jardín 2D'}).click();
  await page.waitForFunction(()=>!!window.__valePrologue?.scene()?.storyCat?.active,null,{timeout:30000});
  const read=()=>page.evaluate(()=>{
   const s=window.__valePrologue.scene(),key='world2d:water-iso82x40',terrain='world2d:terrain-iso82x40';
   const list=s.children.list.filter(o=>o.texture?.key===key),grass=s.children.list.filter(o=>o.texture?.key===terrain);
   return {map:s.storyMap,water:list.length,grass:grass.length,plants:s.children.list.filter(o=>o.texture?.key==='world2d:flora-plants'||o.texture?.key==='world2d:flora-reactive').length,animals:s.children.list.filter(o=>['world2d:wildlife-ground','world2d:wildlife-flying'].includes(o.texture?.key)).map(o=>({frame:o.frame.name,visible:o.visible})),aquatic:s.children.list.filter(o=>o.texture?.key==='world2d:water-life').length,trees:s.children.list.filter(o=>o.texture?.key==='world2d:flora-trees').length,petals:s.children.list.filter(o=>o.texture?.key==='world2d:weather-particles').length,frames:list.map(o=>o.frame.name),textures:[key,terrain].map(k=>s.textures.exists(k)?s.textures.get(k).getFrameNames().length:0),emy:s.storyCat.texture.key};
  });
  const first=await read();
  assert.equal(first.map,'morning_garden');assert(first.water>0&&first.grass>0,'Real atlas sprites in actual scene');assert.deepEqual(first.textures,[32,74]);assert(first.plants>0,'Actual atlas flora in the garden');assert.equal(first.animals.length,7);assert(first.animals.some(a=>a.visible));assert(first.animals.every(a=>!a.frame.includes('__BASE')));assert.equal(first.aquatic,8);assert.equal(first.water,102,'Full river surface');assert(first.trees>0);assert(first.petals>0);assert.match(first.emy,/^rescue-emy-v2-/);
  assert.equal(new Set(first.frames).size,1,'All water tiles synchronized');
  await page.waitForFunction(old=>{const s=window.__valePrologue.scene();return s.children.list.some(o=>o.texture?.key==='world2d:water-iso82x40'&&o.frame.name!==old);},first.frames[0],{timeout:5000});
  const next=await read();assert.equal(new Set(next.frames).size,1);
  fs.mkdirSync('artifacts',{recursive:true});await page.screenshot({path:'artifacts/world2d-garden-'+engine+'.png'});
  console.log('PASS real meadow and water atlas, synchronized animation, Emy preserved:',JSON.stringify(next));
  const culling=await page.evaluate(()=>{
   const s=window.__valePrologue.scene(),w=s.storyWorld,t=s.clock+100;
   w.update(t,s.storyDusk,{u:1,v:4.5});const edge=w.artStats();
   w.update(t+200,s.storyDusk,{u:1,v:4.5});const next=w.artStats();
   w.update(t+400,s.storyDusk,{u:12,v:4.5});const middle=w.artStats();
   return {edge,next,middle};
  });
  assert(culling.edge.particlesDrawn<culling.edge.particlesTotal,'Far particles must not be drawn');
  assert(culling.middle.particlesDrawn>=culling.edge.particlesDrawn,'More particles in the center');
  assert.equal(culling.middle.waterTiles,102);
  console.log('PASS decorative culling counters:',JSON.stringify(culling));
  // Exercise real scene construction and destruction with the loaded release.
  // This is a map lifecycle check, not a replacement for a story playthrough.
  const lifecycle=await page.evaluate(()=>{
   const s=window.__valePrologue.scene();
   const atlasObjects=()=>s.children.list.filter(o=>o.texture?.key?.startsWith('world2d:'));
   const rows=[];
   for(const map of ['afternoon_meeting','dusk_search','night_neighborhood','morning_garden']){
    const before=atlasObjects();
    s.changeStoryMap(map);
    s.storyWorld.update(s.clock+100,s.storyDusk,s.p);
    const now=atlasObjects();
    const counts={};
    for(const o of now)counts[o.texture.key]=(counts[o.texture.key]||0)+1;
    rows.push({map,actual:s.storyMap,old:before.length,remaining:before.filter(o=>o.active||s.children.list.includes(o)).length,counts,invalid:now.filter(o=>!o.texture.has(o.frame.name)||o.frame.name==='__BASE').length});
   }
   return rows;
  });
  for(const row of lifecycle){
   assert.equal(row.actual,row.map);assert.equal(row.remaining,0,'No old atlas sprites after '+row.map);assert.equal(row.invalid,0);
   assert(row.counts['world2d:wildlife-flying']>0,row.map+' has real wildlife');
   assert(row.counts['world2d:flora-plants']>0,row.map+' has real plants');
   if(row.map!=='morning_garden')assert(!row.counts['world2d:water-iso82x40'],'River must not leak into '+row.map);
   if(row.map==='dusk_search'||row.map==='night_neighborhood')assert(row.counts['world2d:atmosphere']>0);
   if(row.map==='afternoon_meeting'||row.map==='night_neighborhood'){
    assert.equal(row.counts['world2d:neighborhood-facades'],row.map==='afternoon_meeting'?4:3,'Decorative facades only');
    assert(row.counts['world2d:neighborhood-props']>0);
    assert(row.counts['world2d:neighborhood-light']>0);
   }
  }
  assert.equal(lifecycle.at(-1).counts['world2d:water-iso82x40'],102);
  console.log('PASS real atlas lifecycle across all four maps:',JSON.stringify(lifecycle));
  // Open a fresh page with the preference already set, so the scene reads
  // reduced motion at construction rather than changing settings mid-scene.
  const still=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
  still.on('pageerror',e=>errors.push(e.message));
  await still.goto('http://127.0.0.1:'+server.httpServer.address().port+'/emy-preview.html',{waitUntil:'domcontentloaded'});
  await still.getByRole('button',{name:'Probar encuentro en el jardín 2D'}).click();
  await still.waitForFunction(()=>!!window.__valePrologue?.scene()?.storyCat?.active,null,{timeout:30000});
  const frozen=()=>still.evaluate(()=>{
   const s=window.__valePrologue.scene();
   return {clock:s.clock,frames:s.children.list.filter(o=>o.texture?.key==='world2d:water-iso82x40'||o.texture?.key==='world2d:flora-trees').map(o=>o.frame.name)};
  });
  const early=await frozen();
  assert(early.frames.length>102);assert(early.frames.every(f=>f.endsWith('-00')));
  await still.waitForFunction(t=>window.__valePrologue.scene().clock>t+350,early.clock,{timeout:12000});
  const late=await frozen();assert.deepEqual(late.frames,early.frames,'Water and tree cycles are static with reduced motion');
  await still.screenshot({path:'artifacts/world2d-reduced-'+engine+'.png'});
  await still.close();
  assert.deepEqual(errors,[]);
  console.log('PASS reduced motion freezes real water and tree frames');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
