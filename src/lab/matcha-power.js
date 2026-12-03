// Seven minutes of active gameplay per complete correct recipe. Counters do not spend time.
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
 // complete recipe can start another effect, and never while one is active.
 if(state.remaining>0||(state.used&&!freshRecipe))return false;
 state.used=true;state.remaining=MATCHA_SECONDS;state.burst=MATCHA_BURST_SECONDS;return true;
}
// The counter can repeat after the actor has recovered, until the timer expires.
// The actor owns its KO/retreat guard; never reset or debit the power here.
export function tryMatchaCounter(state,actor,player){
 return state.remaining>0&&actor.beginMatchaKnockout(player);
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

// Persist recipe debit without serializing an unsafe held position.
export function checkpointConsumedMatcha(saved,vesselId,power){
 if(!saved)return saved;
 const environment=saved.environment;
 const props=Array.isArray(environment?.props)?environment.props:null;
 const updated=props?.some(p=>p.id===vesselId)?{...environment,props:props.map(p=>p.id===vesselId?{...p,waterAmount:0,matchaScoops:0,matchaMilk:false,matchaMilkFraction:0,matchaSipped:0,carefulWater:false}:p)}:environment;
 return {...saved,environment:updated,matchaPower:snapshotMatchaPower(power)};
}
// Save each physical landing independently of timer changes.
// Only a matching narrative phase may receive it.
export function checkpointLandedMatcha(saved,actor,phase,landTime){
 if(!saved||saved.pursuit?.phase!==phase||!actor?.available||actor.mode!=='matcha-ko'||!Number.isFinite(actor.matchaAge)||actor.matchaAge<landTime)return null;
 return {...saved,pursuit:{...saved.pursuit,actor:actor.checkpoint()}};
}
