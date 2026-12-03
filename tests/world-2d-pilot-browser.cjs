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
  assert.deepEqual(errors,[]);
  console.log('PASS real meadow and water atlas, synchronized animation, Emy preserved:',JSON.stringify(next));
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
