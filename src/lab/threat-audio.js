// Pure narrative audio policy; no clocks, timers or AudioContext.
export function threatAudioState(kitty,foe,{roomAt,hidden=false,paused=false,finale=false}={}){
 const active=!!foe&&(foe.available||foe.active)&&!['dormant','matcha-ko','matcha-retreat','trapped'].includes(foe.mode)&&!finale;
 const distance=active?Math.hypot(foe.x-kitty.x,foe.z-kitty.z):Infinity;
 const sameFloor=active&&Math.abs(foe.y-kitty.y)<.8;
 const sameRoom=!!sameFloor&&roomAt(kitty.x,kitty.z,kitty.y)===roomAt(foe.x,foe.z,foe.y);
 const nearHide=!!hidden&&sameFloor&&distance<4.5&&foe.mode!=='sleeping';
 return {heartbeat:!paused&&sameRoom,quiet:nearHide,nearHide:nearHide&&!paused,distance};
}
export function stepAcoustics({otherFloor=false,occluded=false,otherRoom=false}={}){
 return otherFloor?650:occluded?950:otherRoom?4800:18000;
}
export function roomReflection(room){
 return room==='Baño'?.20:room==='Sótano'?.24:room==='Dormitorio'?.035:room==='Jardín y vecindario'?0:.075;
}
