// Reusable seated interaction. Keep the navigation body at the clear front
// approach while the first-person camera settles onto the cushion.
import {blocked,groundHeight} from './world.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=t=>t*t*(3-2*t);
const lerp=(a,b,t)=>a+(b-a)*t;
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
export function seatApproach(world,player,seat){
 if(!seat||Math.abs(player.y-seat.floor)>.18||Math.hypot(player.x-seat.stand.x,player.z-seat.stand.z)>1.45)return false;
 const distance=Math.hypot(player.x-seat.stand.x,player.z-seat.stand.z),steps=Math.max(1,Math.ceil(distance/.07));
 for(let i=1;i<=steps;i++){
  const x=lerp(player.x,seat.stand.x,i/steps),z=lerp(player.z,seat.stand.z,i/steps);
  if(Math.abs(groundHeight(x,z,player.y)-seat.floor)>.08||blocked(world.boxes,x,seat.floor,z,.19,1.65))return false;
 }
 return true;
}
export function beginSeat(player,seat){
 return {seat,phase:'approach',age:0,from:{x:player.x,z:player.z,yaw:player.yaw,pitch:player.pitch,eye:player.eye},weight:0};
}
export function leaveSeat(state){
 if(!state||state.phase==='rise')return;
 state.phase='rise';state.age=0;state.startWeight=state.weight;
}
export function advanceSeat(state,player,dt,reduced=false){
 if(!state)return null;
 const {seat,from}=state;
 state.age+=dt;
 if(state.phase==='approach'){
  const t=smooth(reduced?1:clamp(state.age/.52,0,1));
  player.x=lerp(from.x,seat.stand.x,t);player.z=lerp(from.z,seat.stand.z,t);
  player.yaw=turn(from.yaw,seat.yaw,t);player.pitch=lerp(from.pitch,-.06,t);
  player.eye=lerp(from.eye,1.63,t);player.crouched=false;
  if(t===1){state.phase='sit';state.age=0;}
 }else if(state.phase==='sit'){
  state.weight=smooth(reduced?1:clamp(state.age/.52,0,1));
  if(state.weight===1){state.phase='rest';state.age=0;}
 }else if(state.phase==='rise'){
  state.weight=state.startWeight*(1-smooth(reduced?1:clamp(state.age/.42,0,1)));
  if(state.weight===0)return null;
 }
 return state;
}
export function seatCamera(player){
 const state=player.seated;if(!state)return null;
 const {seat,weight}=state;
 return {x:lerp(player.x,seat.camera.x,weight),z:lerp(player.z,seat.camera.z,weight),y:lerp(player.y+player.eye,seat.camera.y,weight),yaw:player.yaw,pitch:player.pitch};
}
