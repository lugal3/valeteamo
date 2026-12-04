const assert=require('node:assert/strict');
(async()=>{
 const {ADVENTURE_OPEN_KEY,hasOpenedAdventure,rememberAdventureOpened}=await import('../src/experience/making-of-entry.js');
 const {collectMakingOfStats}=await import('../scripts/vite-making-of.mjs');
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 assert.equal(hasOpenedAdventure(storage),false);assert(rememberAdventureOpened(storage));assert(hasOpenedAdventure(storage));assert.equal(data.get(ADVENTURE_OPEN_KEY),'1');
 assert.equal(hasOpenedAdventure({getItem(){throw Error('blocked');}}),false);
 assert.equal(rememberAdventureOpened({setItem(){throw Error('quota');}}),false);
 const stats=collectMakingOfStats();assert(stats.files>=312&&stats.lines>10000);assert.equal(stats.mergedPullRequests,67);
 console.log('PASS making-of independent unlock, storage errors and actual source stats',JSON.stringify(stats));
})().catch(e=>{console.error(e);process.exitCode=1;});
