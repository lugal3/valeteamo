const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const compiled=ts.transpileModule(fs.readFileSync('src/demo/emy-2d-feel.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const ctx={exports:{}};vm.runInNewContext(compiled,ctx);
const {EMY_FEEL:F,emyDeparturePose,emyRestPose,emyChaseMode}=ctx.exports;
assert.equal(emyDeparturePose(-1),null);assert.equal(emyDeparturePose(0),'alert');assert.equal(emyDeparturePose(459),'alert');assert.equal(emyDeparturePose(460),'fear');assert.equal(emyDeparturePose(1239),'fear');assert.equal(emyDeparturePose(1240),null);assert(F.waveMs>F.alertMs+F.fearMs);
assert.equal(emyRestPose(0,false),'idle');assert.equal(emyRestPose(2200,false),'sit');assert.equal(emyRestPose(8800,false),'groom');assert.equal(emyRestPose(8800,true),'sit');assert.equal(emyRestPose(12700,false),'sit');
assert.equal(emyChaseMode(2.5,false),false);assert.equal(emyChaseMode(2.7,false),true);assert.equal(emyChaseMode(2.1,true),true);assert.equal(emyChaseMode(1.7,true),false);
console.log('PASS Emy feel: alert/fear timing, idle rest/groom, reduced motion, chase hysteresis');
