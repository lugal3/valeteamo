const assert=require('node:assert/strict');
(async()=>{
 const {campaignStorage,selectCampaignSlot}=await import('../src/demo/campaign-slots.js');
 const {RESCUE_SAVE_KEY,openRescueEntrySave,parseRescue}=await import('../src/demo/progression.js');
 const {PROLOGUE_SAVE_KEY,openPrologueSave,PROLOGUE_START,advancePrologue}=await import('../src/demo/prologue-story.js');
 const {openEpilogueSave}=await import('../src/demo/epilogue-progress.js');
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 const one=campaignStorage(1,storage),two=campaignStorage(2,storage),three=campaignStorage(3,storage);
 const old=openRescueEntrySave(one);assert(old.enter());const house=old.openHouse();assert(house.save({version:2,stage:'explore',picked:[]}));
 assert(values.has(RESCUE_SAVE_KEY));assert.equal(two.getItem(RESCUE_SAVE_KEY),null);
 const p=openPrologueSave(two);assert(p.save(advancePrologue(PROLOGUE_START,'churu')));
 assert.equal(one.getItem(PROLOGUE_SAVE_KEY),null);assert.equal(three.getItem(PROLOGUE_SAVE_KEY),null);
 selectCampaignSlot(3);assert(house.finish());assert(parseRescue(one.getItem(RESCUE_SAVE_KEY)).rescued);
 assert.equal(three.getItem(RESCUE_SAVE_KEY),null);
 assert(openEpilogueSave(one).advance('return-path'));assert.equal(openEpilogueSave(two),undefined);
 const stale=openPrologueSave(two),newer=openPrologueSave(two);assert(newer.reset());assert(!stale.save(PROLOGUE_START));
 assert(values.has(RESCUE_SAVE_KEY));assert.throws(()=>campaignStorage(4,storage),RangeError);
 console.log('PASS campaign slots: legacy save, isolated prologue/house/epilogue, captured lease, stale write rejection');
})().catch(e=>{console.error(e);process.exitCode=1});
