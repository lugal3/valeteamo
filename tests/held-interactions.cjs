const assert=require('node:assert/strict');
(async()=>{
 const {resolveHeldAction}=await import('../src/lab/held-interactions.js');
 const prop={form:'glass'},tap={kind:'tap',on:true};
 assert.equal(resolveHeldAction({prop,tap,surface:true}).label,'Cerrar grifo');
 assert.equal(resolveHeldAction({prop,surface:true}).label,'Colocar vaso');
 assert.equal(resolveHeldAction({prop}).kind,'throw');
 assert.equal(resolveHeldAction({prop,tap,allowed:false}).kind,'throw');
 assert.equal(resolveHeldAction({prop,target:{kind:'light-switch'},freePaw:true,tap}).kind,'switch');
 console.log('PASS contextual held actions');
})().catch(e=>{console.error(e);process.exitCode=1});
