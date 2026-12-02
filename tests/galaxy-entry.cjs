const assert=require('node:assert/strict');
(async()=>{
 const {GIFT_OPENS_AT,canReturnToGalaxy,rememberGalaxyOpened}=await import('../src/experience/galaxy-entry.js');
 const {lastCampaignSlot,selectCampaignSlot,getCampaignSlot,campaignStorage}=await import('../src/demo/campaign-slots.js');
 const {deviceLookMultiplier}=await import('../src/lab/camera-controls.js');
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 assert(!canReturnToGalaxy(storage,GIFT_OPENS_AT));assert(!rememberGalaxyOpened(storage,GIFT_OPENS_AT-1));
 assert(rememberGalaxyOpened(storage,GIFT_OPENS_AT));assert(canReturnToGalaxy(storage,GIFT_OPENS_AT));assert(!canReturnToGalaxy(storage,GIFT_OPENS_AT-1));
 assert(!canReturnToGalaxy({getItem(){throw Error('blocked')}},GIFT_OPENS_AT));
 assert.equal(lastCampaignSlot(storage),1);selectCampaignSlot(3,storage);assert.equal(lastCampaignSlot(storage),3);assert.equal(getCampaignSlot(),3);
 const lease=campaignStorage(3,storage);selectCampaignSlot(2,storage);lease.setItem('test','three');assert.equal(campaignStorage(2,storage).getItem('test'),null);
 assert.equal(deviceLookMultiplier('touch'),1.35);assert.equal(deviceLookMultiplier('gamepad'),1.34*1.35);assert.equal(deviceLookMultiplier('mouse'),1);
 console.log('PASS public galaxy gate, last slot, isolated lease and +35% look defaults');
})().catch(e=>{console.error(e);process.exitCode=1});
