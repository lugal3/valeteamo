const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const compiled=ts.transpileModule(fs.readFileSync('src/demo/emy-2d-feel.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const ctx={exports:{}};vm.runInNewContext(compiled,ctx);
const {EMY_FEEL:F,emyDeparturePose,emyRestPose,emyChaseMode}=ctx.exports;
assert.equal(emyDeparturePose(-1),null);assert.equal(emyDeparturePose(0),'alert');assert.equal(emyDeparturePose(459),'alert');assert.equal(emyDeparturePose(460),'fear');assert.equal(emyDeparturePose(1239),'fear');assert.equal(emyDeparturePose(1240),null);assert(F.waveMs>F.alertMs+F.fearMs);
assert.equal(emyRestPose(0,false),'idle');assert.equal(emyRestPose(2200,false),'sit');assert.equal(emyRestPose(8800,false),'groom');assert.equal(emyRestPose(8800,true),'sit');assert.equal(emyRestPose(12700,false),'sit');
assert.equal(emyChaseMode(2.5,false),false);assert.equal(emyChaseMode(2.7,false),true);assert.equal(emyChaseMode(2.1,true),true);assert.equal(emyChaseMode(1.7,true),false);
console.log('PASS Emy feel: alert/fear timing, idle rest/groom, reduced motion, chase hysteresis');

const {emySafePresence,emySafeLeadU,emyCanPet}=ctx.exports;
assert(emySafePresence('feed-cat','morning_garden',false,false));
assert(emySafePresence('cat-fed','morning_garden',false,false));
assert(emySafePresence('cat-fed','afternoon_meeting',false,false));
assert(emySafePresence('meet-couple','afternoon_meeting',false,false));
for(const stage of ['intro','defend','talk-louis','talk-luis','walk-together','disappearance','ribbon','petals','wheel','door','window','house'])assert(!emySafePresence(stage,'afternoon_meeting',false,false),stage);
for(const map of ['dusk_search','night_neighborhood'])assert(!emySafePresence('meet-couple',map,false,false));
assert(!emySafePresence('meet-couple','afternoon_meeting',false,true));
assert(emySafePresence('house','night_neighborhood',true,false));assert(!emySafePresence('house','night_neighborhood',true,true));
assert.equal(emySafeLeadU(35,'afternoon_meeting',false),29.7);assert.equal(emySafeLeadU(28,'afternoon_meeting',false),28);assert.equal(emySafeLeadU(35,'afternoon_meeting',true),35);
assert(emyCanPet(1.1,true,false));assert(!emyCanPet(2.36,true,false));assert(!emyCanPet(1,false,false));assert(!emyCanPet(1,true,true));
console.log('PASS Emy safety allowlist, safe lead and real proximity');

const {emyMoveSpeed,emyShadowStyle}=ctx.exports;
let speed=0;for(let i=0;i<10;i++)speed=emyMoveSpeed(speed,4,true,16);
assert(speed>1.5&&speed<2);for(let i=0;i<30;i++)speed=emyMoveSpeed(speed,4,true,16);
assert(Math.abs(speed-3.65)<1e-8);let slowed=emyMoveSpeed(speed,.9,false,16);assert(slowed<speed&&slowed>3);
for(let i=0;i<20;i++)slowed=emyMoveSpeed(slowed,.9,false,16);assert(Math.abs(slowed-.65)<1e-8);
assert.equal(emyMoveSpeed(0,4,true,0),0);
assert.equal(emyShadowStyle('idle',false,1,1).offset,-3);
assert.equal(emyShadowStyle('idle',true,1,1).offset,3);
assert(emyShadowStyle('sit',false,1,1).width<emyShadowStyle('idle',false,1,1).width);
assert.equal(emyShadowStyle('run',false,1,0).alpha,0);
console.log('PASS Emy locomotion acceleration, braking and ground shadow');

const {makeEmySocial,stepEmySocial,emyAffectionEffect}=ctx.exports;
let social=makeEmySocial(0),now=9000;
for(let i=0;i<30;i++){now+=40;assert(!stepEmySocial(social,now,40,.9,false,false));}
assert(!social.armed,'No arbitrary greeting while already beside Kitty');
for(let i=0;i<18;i++){now+=40;assert(!stepEmySocial(social,now,40,3.2,true,false));}
assert(social.armed);
for(let i=0;i<8;i++){now+=40;assert(!stepEmySocial(social,now,40,1,true,false));}
let count=0;for(let i=0;i<10;i++){now+=40;if(stepEmySocial(social,now,40,1,false,false))count++;}
assert.equal(count,1);assert(social.until>now);assert(!social.armed);
assert(!stepEmySocial(social,now+40,40,1,false,true));assert.equal(social.until,0);
for(let i=0;i<20;i++){now+=40;stepEmySocial(social,now,40,4,true,false);}
for(let i=0;i<10;i++){now+=40;assert(!stepEmySocial(social,now,40,1,false,false));}
assert(social.armed,'Cooldown does not consume a genuine reunion');
assert(!emyAffectionEffect(-1,false).visible);assert(emyAffectionEffect(500,false).visible);
assert(emyAffectionEffect(500,false).y>0);assert.equal(emyAffectionEffect(500,true).y,0);
assert(!emyAffectionEffect(1250,false).visible);
console.log('PASS Emy social reunion, cooldown, busy suppression and reduced motion');

const closeup=ts.transpileModule(fs.readFileSync('src/demo/emy-feeding-state.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const cctx={exports:{}};vm.runInNewContext(closeup,cctx);
const {emyFeedingExpression:expr,emyFeedingBlink:blink,EMY_MOUTH:mouth}=cctx.exports;
assert.equal(expr(0,true,false,false),'lick');assert.equal(expr(3,true,false,false),'idle');
assert.equal(expr(3,true,false,true),'lick');assert.equal(expr(3,false,true,false),'blink');
assert.equal(expr(3,false,true,true),'idle');assert.equal(expr(100,false,false,false),'love');
assert.equal(blink(2850),true);assert.equal(blink(3000),false);assert.equal(blink(5750),true);
assert.equal(mouth.x,.485);assert.equal(mouth.y,.46);
// Indexed palette only: preserve compressed pixel indices, alpha and geometry exactly.
const originalChunks={"idle":{"IHDR":3282445512,"tRNS":74343278,"pHYs":3537731324,"IDAT":1259293786,"IEND":2923585666},"blink":{"IHDR":3282445512,"tRNS":1599805839,"pHYs":3537731324,"IDAT":1410917871,"IEND":2923585666},"lick":{"IHDR":3282445512,"tRNS":2420401617,"pHYs":3537731324,"IDAT":4022986560,"IEND":2923585666},"love":{"IHDR":3282445512,"tRNS":248416913,"pHYs":3537731324,"IDAT":707955257,"IEND":2923585666}};
for(const [pose,checks] of Object.entries(originalChunks)){
 const png=fs.readFileSync('public/sprites/emy-'+pose+'.png');
 assert.equal(png.readUInt32BE(16),512);assert.equal(png.readUInt32BE(20),512);
 for(let i=8;i<png.length;){
  const n=png.readUInt32BE(i),tag=png.toString('ascii',i+4,i+8);
  if(tag==='PLTE'){
   let green=0,gold=0;
   for(let j=i+8;j<i+8+n;j+=3){const [r,g,b]=png.subarray(j,j+3);if(g>r+7&&g>b+12)green++;if(r>g&&g>b+12&&r-b>20&&g-b>(r-b)*.65)gold++;}
   assert.equal(green,0,pose+' has no remaining green iris palette');if(pose==='idle'||pose==='lick')assert(gold>=15);
  }else assert.equal(png.readUInt32BE(i+8+n),checks[tag],pose+' unchanged '+tag);
  i+=n+12;
 }
}
console.log('PASS Emy close-up golden eyes, unchanged alpha/pixel layout and feeding animation timing');
