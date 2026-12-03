const assert=require('node:assert/strict');
(async()=>{const {qteButton,qteTiming,qteAnchorFor,QTE_CONTROLLER_RATE,QTE_LEAD}=await import('../src/lab/piano-qte.js');
 const score=[[16,1],[16.8,6],[17.24,8],[17.69,9],[18.04,8],[18.34,6],[18.74,2]];
 assert.equal(new Set(score.map((_,i)=>qteButton(i))).size,4);
 const anchor=QTE_LEAD-score[0][0];
 for(let i=0;i<score.length;i++){const target=anchor+score[i][0];assert(qteTiming(score,i,anchor,target).ready);assert(!qteTiming(score,i,anchor,target-.5).ready);assert(qteTiming(score,i,anchor,target+.4).late);}
 const a=qteTiming(score,1,anchor,anchor+score[1][0]);assert(a.progress>=a.windowStart&&a.progress<a.windowEnd);
 const rate=QTE_CONTROLLER_RATE,slowAnchor=qteAnchorFor(score,0,0,rate);
 assert.equal(rate,.65);
 for(let i=0;i<score.length;i++){
  const target=anchor+score[i][0],slowTarget=slowAnchor+score[i][0]/rate;
  assert(Math.abs(slowTarget-target/rate)<1e-9,'Controller note times are stretched by 1/rate');
  assert(qteTiming(score,i,slowAnchor,slowTarget,rate).ready);
  assert(!qteTiming(score,i,slowAnchor,slowTarget-.5/rate,rate).ready);
  assert(qteTiming(score,i,slowAnchor,slowTarget+.4/rate,rate).late);
  assert(Math.abs(qteTiming(score,i,slowAnchor,slowTarget,rate).progress-qteTiming(score,i,anchor,target).progress)<1e-9);
 }
 console.log('PASS piano QTE face mapping, original timing and 35% slower controller timing');
})().catch(e=>{console.error(e);process.exitCode=1;});
