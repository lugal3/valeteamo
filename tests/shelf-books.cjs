const assert=require('node:assert/strict');
(async()=>{
 const {installShelfBooks,shelfImpact,releaseShelfBooks,bumpBookShelves}=await import('../src/lab/shelf-books.js');
 const world={boxes:[{id:'study-shelf-back',x:1,y:1,z:3,w:.7,h:2,d:.15,yaw:-Math.PI/2,solid:true},...Array.from({length:16},(_,i)=>({id:'study-shelf-book-'+Math.floor(i/4)+(i%4),x:1.18,y:.39+Math.floor(i/4)*.5,z:3+(i%4)*.15,w:.1,h:.3,d:.26,mat:'pink',yaw:-Math.PI/2,solid:false}))],objects:[]},props=[];
 installShelfBooks(world,props);assert.equal(props.length,16);assert.equal(world.boxes.length,1);assert.equal(world.objects.length,16);
 const shelf=world.bookShelves[0],p={x:1.65,y:0,z:3};assert(shelfImpact(shelf,p,-.1,0,true,3));assert(!shelfImpact(shelf,p,.1,0,true,3));assert(!shelfImpact(shelf,p,-.1,0,false,3));
 props[0].held=true;props[1].x+=.5;const cues=bumpBookShelves(world,p,-.1,0,true,3,.016);assert.equal(cues[0].count,14);assert(!props[0].flight&&!props[1].flight);
 assert(props.slice(2).every(x=>x.flight.vx>0&&x.flight.vy>0));assert.equal(releaseShelfBooks(shelf),0);
 console.log('PASS shelf books promotion, strong contact, outward release and held book protection');
})().catch(e=>{console.error(e);process.exitCode=1;});
