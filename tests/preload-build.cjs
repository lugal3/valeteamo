const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const plan=JSON.parse(fs.readFileSync('dist/preload-plan.json','utf8'));
assert.equal(plan.version,1);
assert.equal(plan.countdown.length,1,'Expected isolated motion-only production chunk');
assert(/^assets\/galaxy-motion-[A-Za-z0-9_-]+\.js$/.test(plan.countdown[0].url),'Only motion before unlock');
for(const stage of ['countdown','garden','house']){
 assert(Array.isArray(plan[stage])&&plan[stage].length<=6);
 for(const item of plan[stage]){
  assert(/^assets\/[A-Za-z0-9_.-]+\.(?:js|bin)$/.test(item.url));
  assert(fs.existsSync(path.join('dist',item.url)),'Generated URL exists');
  assert(item.bytes>0&&item.bytes<=1800000);
 }
}
console.log('PASS build preload plan:',JSON.stringify(plan));
