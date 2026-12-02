// Pure narrative audio policy; no clocks, timers or AudioContext.
export function threatAudioState(kitty,foe,{roomAt,hidden=false,paused=false,finale=false}={}){
 const active=!!foe&&(foe.available??foe.active)&&!['dormant','matcha-ko','matcha-retreat','trapped'].includes(foe.mode)&&!finale;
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

// Exploration is narrative, not the inverse of chase. Once the arrival phase
// starts, the only automatic score allowed is a nearby active threat.
export function houseScoreMood(phase,threat=false){
 if(phase==='explore')return 'ambient';
 if(['patrol','hunt','evaded','rc-setup','resting'].includes(phase)&&threat)return 'tension';
 return 'silent';
}
export function nearbyScoreThreat(kitty,foe,previous=false){
 if(!kitty||!foe||!(foe.available??foe.active)||!['chase','investigate','trail-search','noise-investigate','search','cooldown'].includes(foe.mode))return false;
 if(![kitty.x,kitty.y,kitty.z,foe.x,foe.y,foe.z].every(Number.isFinite)||Math.abs(foe.y-kitty.y)>=.8)return false;
 const distance=Math.hypot(foe.x-kitty.x,foe.z-kitty.z);
 // Separate enter/leave thresholds avoid oscillation at a doorway.
 return distance<(previous?5.0:3.8);
}
export function scoreFallbackGain(mood,hasRecording,level){return mood==='silent'||hasRecording?0:Math.max(0,Number(level)||0)*(mood==='ambient'?.5:1);}
