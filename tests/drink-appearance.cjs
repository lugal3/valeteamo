const assert=require('node:assert/strict');
(async()=>{
 const {drinkAppearance,matchaColor}=await import('../src/lab/matcha-recipe.js');
 const water={form:'cup',held:true,waterAmount:.72,matchaScoops:0};
 const tea={...water,matchaScoops:3},partial={...tea,matchaMilkFraction:.5,waterAmount:.835},milk={...tea,matchaMilk:true,waterAmount:.95};
 const a=drinkAppearance(water),b=drinkAppearance(tea),c=drinkAppearance(partial),d=drinkAppearance(milk);
 assert.equal(a.bodyStyle,120);assert.equal(a.surfaceStyle,121);assert.equal(b.bodyStyle,124);assert.equal(b.surfaceStyle,125);
 assert(a.body[2]>a.body[0]);assert(b.body[1]>b.body[0]&&b.body[1]>b.body[2]);
 assert(c.body[0]>b.body[0]&&d.body[0]>c.body[0]);assert(d.body[2]>b.body[2]);
 assert.deepEqual(d.body,matchaColor(milk));assert.equal(drinkAppearance({...milk,held:false}).bodyStyle,122);
 assert.equal(drinkAppearance({...water,held:false}).bodyStyle,113);
 assert.notDeepEqual(drinkAppearance({...tea,matchaScoops:1}).body,b.body);
 const fs=require('node:fs');assert(fs.readFileSync('src/lab/renderer.js','utf8').includes('box.renderLiquidStyle??box.liquidStyle'));
 console.log('PASS drink appearance: water, scoop strength, gradual milk, held and placed styles');
})().catch(e=>{console.error(e);process.exitCode=1;});
