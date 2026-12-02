const assert=require('node:assert/strict');
(async()=>{
 const {campaignStorage}=await import('../src/demo/campaign-slots.js');
 const {slotSummary,exportSlot,importSlot,deleteSlot,validateBackup}=await import('../src/demo/slot-management.js');
 const {openRescueEntrySave}=await import('../src/demo/progression.js');
 const {safeSavedPose}=await import('../src/lab/safe-save-pose.js');
 const m=new Map(),base={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 const a=campaignStorage(1,base),b=campaignStorage(2,base);assert.equal(slotSummary(a).progress,0);
 const e=openRescueEntrySave(a);assert(e.enter());assert(e.openHouse().save({version:2,stage:'rest',picked:[]}));
 assert.equal(slotSummary(a).progress,52);assert(slotSummary(a).updated>0);assert.equal(slotSummary(b).progress,0);
 assert(importSlot(b,exportSlot(a)));assert.equal(slotSummary(b).progress,52);assert(deleteSlot(b));assert.equal(slotSummary(b).progress,0);assert.equal(slotSummary(a).progress,52);
 assert.throws(()=>validateBackup('{"format":"x"}'));assert.throws(()=>validateBackup('x'.repeat(2000001)));
 const p={x:4,y:0,z:5,yaw:7,pitch:.1};assert(safeSavedPose(p,()=>0,()=>false));assert(!safeSavedPose(p,()=>1,()=>false));assert(!safeSavedPose(p,()=>0,()=>true));assert(!safeSavedPose({...p,x:99},()=>0,()=>false));
 console.log('PASS slot metadata, backup, isolation and safe pose');
})().catch(e=>{console.error(e);process.exitCode=1;});
