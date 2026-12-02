// Face-button sequence is independent of pitch; the actual score remains authoritative.
export const QTE_GLYPHS=Object.freeze(['✕','○','□','△']);
const SEQUENCE=Object.freeze([2,3,0,1,3,2,1,0,2,1,0,3]);
export const QTE_LEAD=.95;
export const QTE_CONTROLLER_RATE=.65;
export const qteAnchorFor=(score,index,now,rate=1)=>now+(QTE_LEAD-score[index][0])/rate;
export function qteButton(index){return SEQUENCE[index%SEQUENCE.length];}
export function qteTiming(score,index,anchor,now,rate=1){
 const target=anchor+score[index][0]/rate,previous=index?score[index][0]-score[index-1][0]:QTE_LEAD;
 const following=index+1<score.length?score[index+1][0]-score[index][0]:QTE_LEAD;
 const early=Math.min(.22,Math.max(.10,previous*.43)),late=Math.min(.28,Math.max(.12,following*.48));
 const lead=Math.max(early+.05,Math.min(QTE_LEAD,previous));
 const span=lead+late,offset=(now-target)*rate;
 return {target,early,late:offset>late,ready:offset>=-early&&offset<=late,progress:Math.max(0,Math.min(1,(offset+lead)/span)),windowStart:(lead-early)/span,windowEnd:1};
}
