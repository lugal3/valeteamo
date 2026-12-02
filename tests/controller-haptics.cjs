const assert=require('node:assert/strict');
(async()=>{
 const {createPadRumble}=await import('../src/adaptive-input.js');
 const {createHaptics}=await import('../src/lab/hud-feedback.js');
 let time=0,id=0,enabled=true;const timers=new Map(),calls=[];
 const actuator={playEffect(type,params){calls.push({time,type,...params});return Promise.resolve('complete');},reset(){calls.push({time,reset:true});return Promise.resolve();}};
 const rumble=createPadRumble({schedule:(fn,ms)=>{timers.set(++id,{fn,at:time+ms});return id;},cancel:i=>timers.delete(i),allowed:()=>enabled});
 function advance(ms){const end=time+ms;while(true){const item=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!item||item[1].at>end)break;timers.delete(item[0]);time=item[1].at;item[1].fn();}time=end;}
 const h=createHaptics({now:()=>time,enabled:()=>enabled,vibrate:(p,profile)=>rumble.play(actuator,p,profile)});
 assert(h.pulse('key'));advance(160);
 const key=calls.filter(c=>c.duration);assert.deepEqual(key.map(c=>c.time),[0,80]);assert.equal(key[0].strongMagnitude,.12);
 advance(1200);assert(h.pulse('arrival'));advance(420);assert.equal(calls.filter(c=>c.duration&&c.strongMagnitude===.35).length,3);
 advance(1200);assert(h.pulse('capture'));const before=calls.filter(c=>c.duration).length;h.stop();advance(650);assert.equal(calls.filter(c=>c.duration).length,before);assert(calls.some(c=>c.reset));
 enabled=false;assert(!h.pulse('capture'));assert(!rumble.play(actuator,[20]));enabled=true;
 assert(!rumble.play({},[20]));assert(rumble.play(actuator,[100,90,100]));enabled=false;advance(250);assert.equal(timers.size,0);
 enabled=true;let legacy=[];assert(rumble.play({pulse:(strength,duration)=>{legacy.push({strength,duration});return Promise.resolve();}},[20],{strong:.2,weak:.5}));assert.deepEqual(legacy,[{strength:.5,duration:20}]);rumble.stop();
 console.log('PASS controller vibration: pulse gaps, profiles, priority, cancellation, unsupported and legacy actuators');
})().catch(e=>{console.error(e);process.exitCode=1;});
