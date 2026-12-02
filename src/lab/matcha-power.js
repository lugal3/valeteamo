// One seven-minute charge per complete correct recipe. Time is charged only during active play.
export const MATCHA_SECONDS=420;
export const MATCHA_BURST_SECONDS=2.4;
export function matchaGameplayActive({suspended=false,cinematic=false,emyShot=false,finalCutscene=false,phase='explore'}={}){
 return !suspended&&!cinematic&&!emyShot&&!finalCutscene&&!['arrival','car-preview','hide','safe','failed','ending'].includes(phase);
}
export function createMatchaPower(saved){
 const used=saved?.used===true;
 return {used,remaining:used?Math.max(0,Math.min(MATCHA_SECONDS,Number(saved.remaining)||0)):0,burst:0};
}
export function activateMatchaPower(state,freshRecipe=false){
 // Ordinary callers cannot renew an already-used reward; only a newly consumed
 // complete recipe can grant another charge, and never while one is active.
 if(state.remaining>0||(state.used&&!freshRecipe))return false;
 state.used=true;state.remaining=MATCHA_SECONDS;state.burst=MATCHA_BURST_SECONDS;return true;
}
export function consumeMatchaPower(state){
 if(!(state.remaining>0))return false;
 state.remaining=0;state.burst=0;return true;
}
export function advanceMatchaPower(state,dt,active){
 if(!active)return false;
 const d=Number.isFinite(dt)?Math.max(0,dt):0,before=state.remaining;
 state.remaining=Math.max(0,before-d);state.burst=Math.max(0,state.burst-d);
 return before>0&&state.remaining===0;
}
export function snapshotMatchaPower(state){
 // Pre-debit up to five seconds, so a reload cannot extend the effect.
 return {used:state.used,remaining:Math.max(0,Math.floor(state.remaining)-5)};
}
export function matchaClock(seconds){const n=Math.ceil(Math.max(0,seconds));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
