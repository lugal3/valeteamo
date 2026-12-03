const assert=require('node:assert/strict');
(async()=>{const {createIntruderSpeech}=await import('../src/lab/intruder-speech.js');const d=createIntruderSpeech();let chirps=0;
 assert(d.trigger('arrival'));assert(!d.trigger('arrival'));assert(!d.trigger('investigate'));
 let line=d.tick(.1,false,()=>chirps++);assert(line.shown>0);assert(line.shown<line.text.length);
 assert(d.trigger('wake'));assert.equal(d.tick(.1,false,()=>chirps++).id,'wake');
 for(let i=0;i<60;i++)d.tick(.1,false,()=>chirps++);assert(!d.active);assert(chirps>1);assert(!d.trigger('wake'));
 assert(d.trigger('trap'));assert.equal(d.tick(.1,true),null);assert(!d.active);d.clear();assert(!d.trigger('trap'));
 console.log('PASS intruder speech: priority, accelerated reveal, one-shot, interruption and bounded lifetime');
})().catch(e=>{console.error(e);process.exitCode=1;});
