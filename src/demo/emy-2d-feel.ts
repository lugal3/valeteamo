import type {Emy2DPose} from './emy-2d-atlas';

// All durations use the scene clock, never wall-clock timers.
export const EMY_FEEL={petMs:2400,alertMs:460,fearMs:780,waveMs:1500,leaveMs:2400,restMs:2200,groomMs:6600,restCycleMs:10500} as const;
export function emyDeparturePose(age:number):Emy2DPose|null{
 if(age<0)return null;
 if(age<EMY_FEEL.alertMs)return 'alert';
 if(age<EMY_FEEL.alertMs+EMY_FEEL.fearMs)return 'fear';
 return null;
}
export function emyRestPose(stillMs:number,reduced:boolean):Emy2DPose{
 if(stillMs<EMY_FEEL.restMs)return 'idle';
 if(reduced)return 'sit';
 const age=(stillMs-EMY_FEEL.restMs)%EMY_FEEL.restCycleMs;
 return age>=EMY_FEEL.groomMs&&age<EMY_FEEL.groomMs+1700?'groom':'sit';
}
export function emyChaseMode(gap:number,running:boolean){
 return running?gap>1.8:gap>2.6;
}

// Emy's safe appearance policy is independent of sprite/animation state.
// In the peaceful postgame, the same maps are used without combat.
export const EMY_SAFE_GARDEN_END=30;
export function emySafePresence(stage:string,map:string,peaceful:boolean,hostile:boolean){
 if(hostile)return false;
 if(peaceful)return true;
 return (map==='morning_garden'&&(stage==='feed-cat'||stage==='cat-fed'))||
  (map==='afternoon_meeting'&&(stage==='cat-fed'||stage==='meet-couple'));
}
export function emySafeLeadU(u:number,map:string,peaceful:boolean){
 return !peaceful&&map==='afternoon_meeting'?Math.min(u,EMY_SAFE_GARDEN_END-.3):u;
}
export function emyCanPet(distance:number,visible:boolean,busy:boolean){
 return visible&&!busy&&Number.isFinite(distance)&&distance<=2.35;
}
