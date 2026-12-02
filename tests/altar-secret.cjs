const assert=require('node:assert/strict');
(async()=>{
 const {altarSecret,inspectAltarSecret,playAltarSecret,ALTAR_REWARD}=await import('../src/lab/altar-secret.js');
 for(const order of [['altar-ticket','altar-house-sketch'],['altar-house-sketch','altar-ticket']]){
  const s=altarSecret();assert(!playAltarSecret(s));assert(!inspectAltarSecret(s,'other'));
  assert(inspectAltarSecret(s,order[0]));assert(!inspectAltarSecret(s,order[0]));assert(!playAltarSecret(s));
  const restored=altarSecret(JSON.parse(JSON.stringify(s)));assert(inspectAltarSecret(restored,order[1]));assert(playAltarSecret(restored));assert(!playAltarSecret(restored));
  assert(altarSecret(JSON.parse(JSON.stringify(restored))).unlocked);
 }
 assert(!altarSecret({clues:['bad'],unlocked:true}).unlocked);assert(!altarSecret({clues:['altar-ticket','altar-ticket'],unlocked:true}).unlocked);assert(ALTAR_REWARD.id);
 const {openRescueEntrySave,RESCUE_SAVE_KEY}=await import('../src/demo/progression.js');
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 const entry=openRescueEntrySave(storage);assert(entry.enter());const house=entry.openHouse();
 assert(house.save({version:2,stage:'explore',picked:[],altarSecret:{clues:['altar-ticket','altar-house-sketch'],unlocked:true}}));
 assert(house.finish());const record=JSON.parse(storage.getItem(RESCUE_SAVE_KEY));assert(record.altarSecret.unlocked);assert(record.rescued);assert(!record.houseCheckpoint);
 console.log('PASS optional altar secret: both orders, unique reward, reload, canonical finish preserves discovery');
})().catch(e=>{console.error(e);process.exitCode=1});
