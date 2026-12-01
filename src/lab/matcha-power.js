// Single-use seven-minute reward. Time is charged only during active play.
export const MATCHA_SECONDS=420;
export function createMatchaPower(saved){
 const used=saved?.used===true;
 return {used,remaining:used?Math.max(0,Math.min(MATCHA_SECONDS,Number(saved.remaining)||0)):0,burst:0};
}
export function activateMatchaPower(state){
 if(state.used)return false;
 state.used=true;state.remaining=MATCHA_SECONDS;state.burst=2.4;return true;
}
export function advanceMatchaPower(state,dt,active){
 if(!active)return false;
 const d=Math.max(0,Math.min(1,dt||0)),before=state.remaining;
 state.remaining=Math.max(0,before-d);state.burst=Math.max(0,state.burst-d);
 return before>0&&state.remaining===0;
}
export function snapshotMatchaPower(state){
 // Pre-debit up to five seconds, so a reload cannot extend the effect.
 return {used:state.used,remaining:Math.max(0,Math.floor(state.remaining)-5)};
}
export function matchaClock(seconds){const n=Math.ceil(Math.max(0,seconds));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
