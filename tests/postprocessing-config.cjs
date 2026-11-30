const assert=require('node:assert/strict');
(async()=>{const {defaults,validateSettings,EFFECTS}=await import('../src/lab/postprocessing/schema.js');const {PRESETS,preset}=await import('../src/lab/postprocessing/presets.js');
 const original=defaults();assert.equal(original.presetId,'A00');assert.equal(original.enabled,false);assert.equal(Object.keys(EFFECTS).length,15);assert(Object.values(original.effects).every(e=>!e.enabled));
 for(const id of Object.keys(PRESETS)){const value=preset(id);assert.deepEqual(validateSettings(value),value);assert.equal(value.enabled,id!=='A00');}
 assert.throws(()=>validateSettings({...original,version:2}));assert.throws(()=>validateSettings({...original,effects:{unknown:{enabled:true,params:{}}}}));
 console.log('PASS postprocessing original default, 15 effects, presets and settings validation');
})().catch(e=>{console.error(e);process.exitCode=1;});
