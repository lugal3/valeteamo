const assert=require('node:assert/strict');
(async()=>{
 const {campaignStorage,selectCampaignSlot}=await import('../src/demo/campaign-slots.js');
 const {openCampaignAlbum,parseAlbum}=await import('../src/demo/campaign-album.js');
 const m=new Map(),store={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 const a=openCampaignAlbum(campaignStorage(1,store)),b=openCampaignAlbum(campaignStorage(2,store));
 assert(a.ending('captured'));assert(a.ending('captured'));assert(a.ending('escape'));assert.deepEqual(a.read().endings,['escape','captured']);assert.deepEqual(b.read().endings,[]);
 const img='data:image/jpeg;base64,YQ==';
 selectCampaignSlot(3);for(let i=0;i<10;i++)assert(a.photo('p'+i,'Photo '+i,img));
 assert.equal(a.read().photos.length,8);assert.equal(a.read().photos[0].id,'p9');
 assert(a.photo('p9','Updated',img));assert.equal(a.read().photos.length,8);
 assert(!a.photo('bad','bad','javascript:alert(1)'));assert(!a.ending('bad'));assert.deepEqual(b.read().photos,[]);
 assert.equal(parseAlbum('bad').photos.length,0);
 const broken=openCampaignAlbum({getItem:()=>null,setItem:()=>{throw Error('quota');}});assert(!broken.ending('vip'));assert(!broken.photo('x','x',img));
 console.log('PASS album slots, unique endings, capped photos, safe malformed data and quota failure');
})().catch(e=>{console.error(e);process.exitCode=1});
