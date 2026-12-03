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
