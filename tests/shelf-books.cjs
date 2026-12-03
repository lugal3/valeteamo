const assert=require('node:assert/strict');
(async()=>{
 const {installShelfBooks,shelfImpact,releaseShelfBooks,bumpBookShelves,advanceBookShelves,shelfPartPose,shelfCanFall,captureShelfStates,restoreShelfStates}=await import('../src/lab/shelf-books.js');
 const fixture=()=>({boxes:[{id:'study-shelf-back',x:1,y:1,z:3,w:.7,h:2,d:.15,yaw:-Math.PI/2,solid:true},...Array.from({length:4},(_,i)=>({id:'study-shelf-shelf-'+i,x:1.18,y:.2+i*.5,z:3,w:.72,h:.08,d:.5,yaw:-Math.PI/2,solid:true})),...Array.from({length:16},(_,i)=>({id:'study-shelf-book-'+Math.floor(i/4)+(i%4),x:1.18,y:.39+Math.floor(i/4)*.5,z:3+(i%4)*.15,w:.1,h:.3,d:.26,mat:'pink',yaw:-Math.PI/2,solid:false}))],objects:[]});
 const world=fixture(),props=[];installShelfBooks(world,props);assert.equal(props.length,16);assert.equal(world.boxes.length,5);assert.equal(world.objects.length,16);
 const shelf=world.bookShelves[0],p={x:1.65,y:0,z:3};assert(shelfImpact(shelf,p,-.1,0,true,3));assert(!shelfImpact(shelf,p,.1,0,true,3));assert(!shelfImpact(shelf,p,-.1,0,false,3));
 assert(shelfCanFall(world,shelf));props[0].held=true;props[1].x+=.5;
 const cues=bumpBookShelves(world,p,-.1,0,true,3,.016);assert.equal(cues[0].count,14);assert(cues[0].fall);assert(!props[0].flight&&!props[1].flight);assert(props.slice(2).every(x=>x.flight.vx>0&&x.flight.vy>0));assert.equal(releaseShelfBooks(shelf),0);
 let landed=0;for(let i=0;i<180;i++)landed+=advanceBookShelves(world,1/60).length;
 assert.equal(world.navigationRevision,1,'One topology revision for the entire fall');
 assert.equal(landed,1);assert.equal(shelf.state,'down');assert(shelf.wood.every(p=>p.proxy.walkSurface&&Number.isFinite(p.visual.box.y)));assert.deepEqual(captureShelfStates(world),['study-shelf']);
 const restored=fixture();installShelfBooks(restored,[]);restoreShelfStates(restored,captureShelfStates(world));assert.equal(restored.bookShelves[0].state,'down');assert.equal(restored.navigationRevision,1);
 const blocked=fixture();blocked.boxes.push({id:'obstacle',x:2.3,y:.65,z:3,w:.4,h:1.3,d:1,solid:true});installShelfBooks(blocked,[]);assert(!shelfCanFall(blocked,blocked.bookShelves[0]));assert.equal(bumpBookShelves(blocked,p,-.1,0,true,3,.016)[0].fall,false);assert.equal(blocked.navigationRevision,undefined);
 // An obstruction entering after the first passable frame restores the
 // upright collider and invalidates the graph exactly once more.
 const reversed=fixture();installShelfBooks(reversed,[]);
 assert(bumpBookShelves(reversed,p,-.1,0,true,3,.016)[0].fall);
 advanceBookShelves(reversed,.016);assert.equal(reversed.navigationRevision,1);
 reversed.boxes.push({id:'late-obstruction',x:1.3,y:1,z:3,w:1.5,h:2,d:1.5,solid:true});
 advanceBookShelves(reversed,.016);
 assert.equal(reversed.bookShelves[0].state,'upright');assert.equal(reversed.navigationRevision,2);
 assert(reversed.bookShelves[0].wood.every(p=>!p.proxy.walkSurface));
 console.log('PASS shelf hinge, collision refusal, books, one landing cue, stable save and restore');
})().catch(e=>{console.error(e);process.exitCode=1;});
