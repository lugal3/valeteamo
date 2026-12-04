const assert=require('node:assert/strict');
const stages=['outside','return-path','reunion','celebration'];
const keys=['w','a','s','d'];
const waitScene=async(page,stage)=>{
 try{
  await page.locator('.garden-epilogue[data-epilogue-stage="'+stage+'"]').waitFor({timeout:120000});
  await page.waitForFunction(()=>{const e=window.__valeEpilogue?.();return !!e?.ready&&e.companions.every(Boolean)&&!document.querySelector('.adventure-progress');},null,{timeout:120000,polling:250});
  await page.getByRole('button',{name:'Pausar aventura'}).waitFor({timeout:120000});
 }catch(error){
  console.error('EPILOGUE_BOOT_DIAGNOSTIC',stage,await page.evaluate(()=>({body:document.body.innerText.slice(0,1800),scene:window.__valeEpilogue?.(),house:!!document.querySelector('#lab3d'),canvases:document.querySelectorAll('canvas').length,visibility:document.visibilityState,progress:document.querySelector('.adventure-progress')?.getAttribute('aria-valuenow')})).catch(()=>null));
  throw error;
 }
};
async function walkToMarker(page){
 // Plan a route using the actual collision function, not scene mutation.
 // The player is moved only by browser keyboard events.
 const route=await page.evaluate(async()=>{
  const {constrainRescue}=await import('/src/demo/rescue-overworld.ts');
  const {p,target,map}=window.__valeEpilogue();
  const dist=(a,b)=>Math.hypot(a.u-b.u,a.v-b.v);
  const free=q=>dist(constrainRescue(q,map),q)<1e-6;
  const clear=(a,b)=>{const count=Math.max(1,Math.ceil(dist(a,b)/.12));for(let i=0;i<=count;i++){const f=i/count;if(!free({u:a.u+(b.u-a.u)*f,v:a.v+(b.v-a.v)*f}))return false;}return true;};
  if(clear(p,target))return [target];
  const grid=.25,key=(u,v)=>u+','+v,start={u:Math.round(p.u/grid),v:Math.round(p.v/grid)};
  const q=[start],prev=new Map([[key(start.u,start.v),null]]);let found;
  for(let i=0;i<q.length&&i<18000;i++){
   const a=q[i],point={u:a.u*grid,v:a.v*grid};
   if(dist(point,target)<.6&&clear(point,target)){found=a;break;}
   for(const [du,dv] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const u=a.u+du,v=a.v+dv,k=key(u,v);
    if(prev.has(k)||!free({u:u*grid,v:v*grid}))continue;
    prev.set(k,a);q.push({u,v});
   }
  }
  if(!found)throw Error('No collision-safe epilogue route');
  const points=[target];for(let a=found;a;a=prev.get(key(a.u,a.v)))points.push({u:a.u*grid,v:a.v*grid});points.reverse();
  const out=[];let anchor=p;
  for(let i=0;i<points.length;){let j=points.length-1;while(j>i&&!clear(anchor,points[j]))j--;out.push(points[j]);anchor=points[j];i=j+1;}
  return out;
 });
 let held=new Set();
 const release=async()=>{for(const k of held)await page.keyboard.up(k);held.clear();};
 try{
  for(let index=0;index<route.length;index++){
   const goal=route[index],tolerance=index===route.length-1?.65:.28;
   let reached=false;
   for(let attempt=0;attempt<170;attempt++){
    const current=await page.evaluate(()=>window.__valeEpilogue());
    const du=goal.u-current.p.u,dv=goal.v-current.p.v;
    if(Math.hypot(du,dv)<tolerance){reached=true;break;}
    // Choose the closest of eight actual WASD directions in world-space.
    let best=-Infinity,desired=[];
    for(const x of [-1,0,1])for(const y of [-1,0,1]){
     if(!x&&!y)continue;
     const u=x/82+y/40,v=y/40-x/82;
     const score=(u*du+v*dv)/Math.hypot(u,v);
     if(score>best){best=score;desired=[...(x?[x>0?'d':'a']:[]),...(y?[y>0?'s':'w']:[])];}
    }
    for(const k of [...held])if(!desired.includes(k)){await page.keyboard.up(k);held.delete(k);}
    for(const k of desired)if(!held.has(k)){await page.keyboard.down(k);held.add(k);}
    await page.waitForFunction(clock=>window.__valeEpilogue()?.clock>=clock+100,current.clock,{timeout:12000});
   }
   assert(reached,'Kitty reached actual waypoint '+JSON.stringify(goal));
   await release();
  }
 }finally{await release();for(const key of keys)await page.keyboard.up(key);}
 await page.locator('.epilogue-action').waitFor({timeout:30000});
}
// Match the real input strategy used by the 3D checkpoint suite. Browser
// elementFromPoint verifies the target at the coordinates immediately before
// native mouse input; no forced click, JS click or direct state mutation.
async function physicalClick(page,locator){
 await locator.waitFor({state:'visible'});
 const point=await locator.evaluate(el=>{
  const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,top=document.elementFromPoint(x,y);
  return {x,y,ok:!el.disabled&&el.contains(top),top:top?.outerHTML.slice(0,240),stack:document.elementsFromPoint(x,y).slice(0,8).map(n=>({tag:n.tagName,cls:n.className,z:getComputedStyle(n).zIndex,pointer:getComputedStyle(n).pointerEvents}))};
 });
 assert(point.ok,'epilogue target must receive native input: '+JSON.stringify(point));
 await page.mouse.move(point.x,point.y);
 const afterHover=await locator.evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),point);
 assert(afterHover,'hover must not move the target under a different element');
 await page.mouse.down();
 try{
  const afterDown=await locator.evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),point);
  assert(afterDown,'active style must not move the button under the canvas');
 }finally{await page.mouse.up();}
}
async function dialogue(page){
 await physicalClick(page,page.locator('.epilogue-action'));
 const box=page.locator('.epilogue-dialog');
 await box.waitFor();
 for(let i=0;i<18&&await box.isVisible();i++){
  await physicalClick(page,box.getByRole('button',{name:/Mostrar todo|Continuar/}));
 }
 await box.waitFor({state:'hidden'});
}
async function completeChapter(page,stage,shots){
 await waitScene(page,stage);
 const snapshot=await page.evaluate(()=>window.__valeEpilogue());
 assert.equal(snapshot.enemies,0);assert.deepEqual(snapshot.companions,[true,true]);
 assert(Array.isArray(snapshot.worldAtlases)&&snapshot.worldAtlases.length>0,'Real world art loaded');
 assert.equal(snapshot.worldAtlases.includes('world2d:water-life'),stage==='celebration');
 assert.equal(snapshot.worldAtlases.includes('world2d:birthday-props'),stage==='celebration');
 assert.equal(snapshot.worldAtlases.includes('world2d:neighborhood-facades'),stage==='outside'||stage==='reunion');
 await walkToMarker(page);
 if(shots)await page.screenshot({path:shots+'/epilogue-'+stage+'.png'});
 await dialogue(page);
 if(stage==='celebration'){
  const art=await page.evaluate(()=>window.__valeEpilogue().partyArt);
  assert.equal(art.flames,3,'Three real cake flames');assert.equal(art.lit,3);assert(art.loops>=6,'Real animated celebration props');
  await physicalClick(page,page.getByRole('button',{name:/sopla las velas/}));
  await page.waitForFunction(()=>window.__valeEpilogue()?.partyArt?.lit===0);
  await page.waitForFunction(()=>/^rescue-emy-v2-love-/.test(window.__valeEpilogue()?.emyTexture??''),null,{timeout:5000});
  // Idle animation selection is nondeterministic; the owner verified it manually.
  // Keep the actual petting interaction and wait for its control, not a specific idle sprite.
  const pet=page.getByRole('button',{name:'Acariciar a Emy',exact:true,disabled:false});
  await pet.waitFor({state:'visible',timeout:30000});
  await physicalClick(page,pet);
  await page.waitForFunction(()=>/^rescue-emy-v2-love-/.test(window.__valeEpilogue()?.emyTexture??''),null,{timeout:5000});
  await page.waitForFunction(()=>document.querySelector('.epilogue-picnic-tools button:nth-child(2)')?.disabled===true,null,{timeout:5000});
  // Petting cannot be repeatedly restarted while the same reaction is active.
  if(shots)await page.screenshot({path:shots+'/epilogue-emy-birthday.png'});
  await physicalClick(page,page.getByRole('button',{name:'Leer carta'}));
  await page.locator('.epilogue-letter').waitFor();
  await physicalClick(page,page.getByRole('button',{name:'Cerrar carta'}));
  await physicalClick(page,page.getByRole('button',{name:'Foto grupal'}));
  const postal=page.getByRole('dialog',{name:'Feliz cumpleaños, Vale'});
  await postal.locator('img').waitFor({timeout:10000});
  assert.match(await postal.locator('img').getAttribute('src'),/^data:image\/png;base64,/);
  assert.equal(await postal.getByRole('link',{name:'Guardar imagen'}).getAttribute('download'),'ValeTeAmo-postal.png');
  if(shots)await page.screenshot({path:shots+'/epilogue-postcard.png'});
  await physicalClick(page,postal.getByRole('button',{name:'Volver al jardín'}));
  await physicalClick(page,page.getByRole('button',{name:'Terminar aventura'}));
  await page.locator('.garden-epilogue[data-epilogue-stage="complete"][data-picnic-live="true"]').waitFor({timeout:20000});
  const before=await page.evaluate(()=>window.__valeEpilogue());
  await page.waitForFunction(clock=>window.__valeEpilogue()?.clock>clock+500,before.clock);
  await page.setViewportSize({width:844,height:390});
  await physicalClick(page,page.getByRole('button',{name:'Sentarse',exact:true}));
  await page.waitForFunction(()=>window.__valeEpilogue()?.texture==='rescue-kitty-seat-2');
  const sitting=await page.evaluate(()=>window.__valeEpilogue());
  await page.waitForFunction(clock=>window.__valeEpilogue()?.clock>clock+1600,sitting.clock);
  assert.equal((await page.evaluate(()=>window.__valeEpilogue())).texture,'rescue-kitty-seat-2','Kitty can sit indefinitely');
  // Move with native WASD after the final save. The live map must remain
  // responsive, without direct Phaser calls or changing saved progress.
  let moved=false;
  for(const key of ['d','w','a','s']){
   const start=await page.evaluate(()=>window.__valeEpilogue());
   await page.keyboard.down(key);
   try{await page.waitForFunction(clock=>window.__valeEpilogue()?.clock>clock+520,start.clock);}finally{await page.keyboard.up(key);}
   const end=await page.evaluate(()=>window.__valeEpilogue());
   if(Math.hypot(end.p.u-start.p.u,end.p.v-start.p.v)>.2){moved=true;break;}
  }
  assert(moved,'completed picnic remains physically walkable');
  assert(!(await page.evaluate(()=>window.__valeEpilogue())).texture.startsWith('rescue-kitty-seat-'),'moving stands Kitty up');
  const freeTouchArea=await page.locator('.adventure-canvas canvas').evaluate(canvas=>{const r=canvas.getBoundingClientRect();return document.elementFromPoint(r.left+r.width*.16,r.top+r.height*.80)===canvas;});
  assert(freeTouchArea,'left thumb area remains available for mobile movement');
  assert.equal((await page.evaluate(()=>window.__valeEpilogue())).enemies,0);
  if(shots)await page.screenshot({path:shots+'/epilogue-live-picnic.png'});
 }else await waitScene(page,stages[stages.indexOf(stage)+1]);
}
module.exports={completeChapter,waitScene,stages};
