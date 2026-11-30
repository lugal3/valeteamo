const assert=require('node:assert/strict');
(async()=>{const {qteButton,qteTiming,QTE_LEAD}=await import('../src/lab/piano-qte.js');
 const score=[[16,1],[16.8,6],[17.24,8],[17.69,9],[18.04,8],[18.34,6],[18.74,2]];
 assert.equal(new Set(score.map((_,i)=>qteButton(i))).size,4);
 const anchor=QTE_LEAD-score[0][0];
 for(let i=0;i<score.length;i++){const target=anchor+score[i][0];assert(qteTiming(score,i,anchor,target).ready);assert(!qteTiming(score,i,anchor,target-.5).ready);assert(qteTiming(score,i,anchor,target+.4).late);}
 const a=qteTiming(score,1,anchor,anchor+score[1][0]);assert(a.progress>=a.windowStart&&a.progress<a.windowEnd);
 console.log('PASS piano QTE face mapping, timing windows and early/late rejection');
})().catch(e=>{console.error(e);process.exitCode=1;});
