const assert=require('node:assert/strict');
(async()=>{
 const {createCampaignLook}=await import('../src/lab/postprocessing/campaign-look.js');
 const look=createCampaignLook(),applied=[],controller={applyPreset:id=>applied.push(id)};
 assert(look.sync('explore',controller));assert(!look.sync('explore',controller));
 assert(look.sync('arrival',controller));
 for(const phase of ['hide','patrol','sleep','hunt','evaded','rc-setup','escape','ending'])assert(!look.sync(phase,controller));
 assert.deepEqual(applied,['A05','A02']);
 look.reset();assert(look.sync('hunt',controller));assert.equal(applied.at(-1),'A02');
 console.log('PASS campaign look: onset, intruder arrival, reload and manual override');
 require('./threat-audio.cjs');
})().catch(error=>{console.error(error);process.exitCode=1});
