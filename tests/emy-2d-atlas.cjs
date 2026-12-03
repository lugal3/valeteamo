const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const source=ts.transpileModule(fs.readFileSync('src/demo/emy-2d-atlas.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const context={exports:{}};vm.runInNewContext(source,context);
const {EMY_ATLAS_ANIMATIONS:A,EMY_ATLAS_KEY,emyAtlasFrame,installEmyAtlas,emyTextureAt,hasEmyAtlas}=context.exports;
let next=0;
for(const [pose,m] of Object.entries(A)){
 assert.equal(m.start,next);next+=m.count;
 assert.equal(emyAtlasFrame(pose,0),0);
 assert.equal(emyAtlasFrame(pose,Infinity),0);
 assert.equal(emyAtlasFrame(pose,100000,true),0);
 assert.equal(emyAtlasFrame(pose,(m.count+.01)*1000/m.fps),m.loop?0:m.count-1);
 assert.equal(emyAtlasFrame(pose,(m.count-.01)*1000/m.fps),m.count-1);
}
assert.equal(next,57);
const images=new Map(),draws=[],sizes=[];
const scene={textures:{exists:k=>images.has(k),get:k=>images.get(k),remove:k=>images.delete(k),createCanvas(k,w,h){sizes.push([w,h]);const tex={getContext:()=>({drawImage(...args){draws.push(args.slice(1));}}),refresh(){}};images.set(k,tex);return tex;}}};
assert(!installEmyAtlas(scene));
assert.equal(emyTextureAt(scene,'walk',999,7),'rescue-grey-cat-walk-3');
assert.equal(emyTextureAt(scene,'fear',999,7,true),'rescue-grey-cat-idle-0');
images.set(EMY_ATLAS_KEY,{getSourceImage:()=>({width:512,height:512})});
assert(installEmyAtlas(scene));assert(hasEmyAtlas(scene));
assert.equal(draws.length,57);assert(sizes.every(([w,h])=>w===64&&h===64));
for(let i=0;i<57;i++)assert.deepEqual(draws[i],[(i%8)*64,Math.floor(i/8)*64,64,64,0,0,64,64]);
assert(installEmyAtlas(scene));assert.equal(draws.length,57,'No repeated allocation');
assert.equal(emyTextureAt(scene,'walk',1000,0),'rescue-emy-v2-walk-1');
assert.equal(emyTextureAt(scene,'fear',10000,0),'rescue-emy-v2-fear-3');
assert.equal(emyTextureAt(scene,'love-walk',10000,0,true),'rescue-emy-v2-love-walk-0');
console.log('PASS Emy 2D atlas layout, time-based cycles, reduced motion, fallback and one-time allocation');
