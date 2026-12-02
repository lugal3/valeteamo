const assert=require('node:assert/strict');
(async()=>{
 const {canSaveOnPause}=await import('../src/lab/pause-save.js');
 const base={ready:true,phase:'explore'};
 assert(canSaveOnPause(base));
 for(const phase of ['arrival','hide','failed','safe','ending','car-preview'])assert(!canSaveOnPause({...base,phase}));
 for(const field of ['cinematic','emyShot','poseTransition','captureShot','finalCutscene','matchaPrep','matchaPunch','loisShotDirector','remote','held','threat','caught'])assert(!canSaveOnPause({...base,[field]:true}),field);
 assert(!canSaveOnPause({...base,ready:false}));
 console.log('PASS pause save safety policy');
})().catch(e=>{console.error(e);process.exitCode=1});
