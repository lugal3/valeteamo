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

// Units are tiles/second. Acceleration is independent of frame rate.
// Keep the farewell's proven pace; no teleport or forced story wait.
export function emyMoveSpeed(previous:number,gap:number,running:boolean,dtMs:number,departing=false){
 const dt=Math.max(0,Math.min(65,Number.isFinite(dtMs)?dtMs:0))/1000;
 const old=Math.max(0,Math.min(4,Number.isFinite(previous)?previous:0));
 const target=departing?3.65:Math.min(running?3.65:2.65,Math.max(.65,(gap-.82)*3.6));
 const maxChange=(target>old?11:15)*dt;
 return old+Math.max(-maxChange,Math.min(maxChange,target-old));
}
export function emyShadowStyle(pose:Emy2DPose,flip:boolean,scale:number,alpha:number){
 const size=pose==='sit'||pose==='groom'?.84:pose==='run'?1.08:1;
 return {offset:(flip?3:-3)*scale,width:25*scale*size,height:7*scale,
  alpha:.23*Math.max(0,Math.min(1,alpha))};
}

// Reunions, not a metronome: arm after a genuine separation, greet only
// when Kitty is near and Emy has settled. No randomness, new timer or save.
export type EmySocialState={away:number;near:number;armed:boolean;nextAt:number;until:number};
export function makeEmySocial(now=0):EmySocialState{
 return {away:0,near:0,armed:false,nextAt:now+8000,until:0};
}
export function stepEmySocial(s:EmySocialState,now:number,dtMs:number,gap:number,moving:boolean,blocked:boolean){
 const dt=Math.max(0,Math.min(65,Number.isFinite(dtMs)?dtMs:0));
 if(blocked||!Number.isFinite(gap)){s.near=0;s.away=0;s.until=0;return false;}
 if(gap>2.8){
  s.away+=dt;s.near=0;
  if(s.away>=700)s.armed=true;
 }else{
  s.away=0;
  s.near=gap<=1.55&&!moving?s.near+dt:0;
 }
 if(!s.armed||s.near<320||now<s.nextAt)return false;
 s.armed=false;s.near=0;s.until=now+1250;s.nextAt=now+18000;
 return true;
}
export function emyAffectionEffect(age:number,reduced:boolean){
 if(age<0||age>=1250)return {visible:false,y:0,scale:1,alpha:0};
 const t=age/1250;
 return {visible:true,y:reduced?0:Math.sin(t*Math.PI/2)*8,
  scale:reduced?1:.83+.17*Math.sin(Math.min(1,t*3)*Math.PI/2),
  alpha:Math.min(1,age/100,(1250-age)/320)};
}
