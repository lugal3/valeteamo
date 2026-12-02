const assert=require('node:assert/strict');
(async()=>{const {threatAudioState,stepAcoustics,roomReflection}=await import('../src/lab/threat-audio.js');
const roomAt=(x,z,y)=>y>1?'upper':x<5?'bedroom':'hall',kitty={x:2,y:0,z:2},foe={x:3,y:0,z:2,active:true,mode:'patrol'};
const run=(foe,opts={})=>threatAudioState(kitty,foe,{roomAt,...opts});
assert(run(foe).heartbeat);assert(!run({...foe,x:6}).heartbeat);assert(!run({...foe,y:3}).heartbeat);assert(!run({...foe,mode:'matcha-ko'}).heartbeat);
assert(run(foe,{hidden:true}).quiet);assert(!run({...foe,y:3},{hidden:true}).quiet);assert(!run(foe,{paused:true}).heartbeat);assert(!run(foe,{finale:true}).heartbeat);
assert(stepAcoustics({otherFloor:true})<stepAcoustics({occluded:true}));assert(stepAcoustics({occluded:true})<stepAcoustics({otherRoom:true}));assert(roomReflection('Baño')>roomReflection('Dormitorio'));
console.log('PASS same-room heartbeat, hiding silence, floor-aware attenuation and room reflections');})().catch(e=>{console.error(e);process.exitCode=1});
