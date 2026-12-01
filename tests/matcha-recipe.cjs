const assert=require('node:assert/strict');(async()=>{
 const m=await import('../src/lab/matcha-recipe.js');
 const p={form:'cup',held:true,waterAmount:0};
 for(let i=0;i<3;i++)assert(m.addScoop(p));
 assert.equal(m.scoopsOf(p),3);assert(!m.addScoop(p));assert.equal(m.matchaWaterLimit(p),.72);
 assert(!m.addMilk(p));p.held=false;p.waterAmount=.72;assert(m.addMilk(p));assert(m.matchaReady(p));assert(!m.addMilk(p));assert(p.waterAmount<=1);
 const q={form:'glass',held:true,waterAmount:.4};assert(m.addScoop(q));q.held=false;assert(m.addMilk(q));assert(!m.matchaReady(q));
 m.clearMatcha(p);assert(!m.matchaReady(p));assert.equal(m.scoopsOf(p),0);
 assert(m.hasRecipe({inventory:{notes:[{id:m.MATCHA_NOTE_ID}]}}));assert(!m.hasRecipe({inventory:{notes:[]}}));
 const tin={id:'matcha-tin'},cup={id:'noise-cup-kitchen',form:'cup',waterAmount:0,held:false},board={id:'matcha-board'};
 const world={objects:[tin,board],noiseProps:[cup]};
 assert.equal(m.matchaGuidance(world,null,'Cocina').target,cup);
 assert.equal(m.matchaGuidance(world,null,'Estudio'),null);
 cup.held=true;assert.equal(m.matchaGuidance(world,cup,'Cocina').target,tin);
 console.log('PASS physical matcha recipe and contextual guidance');
})().catch(e=>{console.error(e);process.exitCode=1});
