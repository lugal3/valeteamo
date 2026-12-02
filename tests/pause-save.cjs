const assert=require('node:assert/strict');
(async()=>{
 const {canSaveOnPause}=await import('../src/lab/pause-save.js');
 const base={ready:true,phase:'explore'};
 assert(canSaveOnPause(base));
 for(const phase of ['arrival','hide','failed','safe','ending','car-preview'])assert(!canSaveOnPause({...base,phase}));
 for(const field of ['cinematic','emyShot','poseTransition','captureShot','finalCutscene','matchaPrep','matchaPunch','loisShotDirector','remote','held','threat','caught'])assert(!canSaveOnPause({...base,[field]:true}),field);
 assert(!canSaveOnPause({...base,ready:false}));
 const {openRescueHouseSave,RESCUE_SAVE_KEY,START}=await import('../src/demo/progression.js');
 const initial=JSON.stringify({...START,heart:true,abducted:true,trail:true,house:true});
 let raw=initial,readable=true,writable=true;
 const storage={getItem(key){assert.equal(key,RESCUE_SAVE_KEY);if(!readable)throw Error('denied');return raw;},
  setItem(key,value){assert.equal(key,RESCUE_SAVE_KEY);if(!writable)throw Error('quota');raw=value;}};
 const lease=openRescueHouseSave(storage),point={stage:'explore',picked:['key']};
 assert.equal(lease.checkpointStatus(),'none');
 writable=false;assert.equal(lease.saveResult(point),'unavailable');assert.equal(lease.checkpointStatus(),'none');
 writable=true;assert.equal(lease.saveResult(point),'written');assert.equal(lease.saveResult(point),'unchanged');
 assert.equal(lease.save(point),false);assert.equal(lease.checkpointStatus(),'saved');
 writable=false;assert.equal(lease.saveResult({stage:'rest'}),'unavailable');
 assert.deepEqual(JSON.parse(raw).houseCheckpoint,point);assert.equal(lease.checkpointStatus(),'saved');
 readable=false;assert.equal(lease.checkpointStatus(),'unavailable');readable=true;writable=true;
 const oldTab=openRescueHouseSave(storage);assert(lease.finish());assert.equal(lease.saveResult(point),'finished');
 assert.equal(oldTab.saveResult(point),'conflict');assert.equal(oldTab.checkpointStatus(),'conflict');
 raw=null;assert.equal(oldTab.saveResult(point),'conflict');assert.equal(raw,null);
 console.log('PASS pause save safety policy');
})().catch(e=>{console.error(e);process.exitCode=1});
